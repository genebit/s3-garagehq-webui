package router

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

// The recycle bin lives in each bucket under trashPrefix. Deleting an entry
// moves it to ".trash/<id>/<original key>" and writes a manifest next to it,
// ".trash/<id>.json", describing what was deleted and when. Restoring moves
// it back; after trashRetention it is deleted for good.
const trashPrefix = ".trash/"

var (
	trashRetention     = 30 * 24 * time.Hour
	trashSweepInterval = time.Hour

	errTrashNotFound = errors.New("this item is no longer in the recycle bin")
	errTrashCorrupt  = errors.New("unreadable recycle bin entry")
	errRestoreTaken  = errors.New("something already exists at the original location")

	trashIDPattern = regexp.MustCompile(`^[0-9]+-[0-9a-f]+$`)
)

// trashItem is the manifest of one deleted file or folder.
type trashItem struct {
	ID        string    `json:"id"`
	Key       string    `json:"key"`
	IsDir     bool      `json:"isDir"`
	Size      int64     `json:"size"`
	Count     int       `json:"count"`
	DeletedAt time.Time `json:"deletedAt"`
	DeletedBy string    `json:"deletedBy"`
	ExpiresAt time.Time `json:"expiresAt"`
}

func trashDataPrefix(id string) string  { return trashPrefix + id + "/" }
func trashManifestKey(id string) string { return trashPrefix + id + ".json" }

// isTrashKey reports whether key is inside the recycle bin.
func isTrashKey(key string) bool { return strings.HasPrefix(key, trashPrefix) }

func newTrashID(now time.Time) string {
	b := make([]byte, 4)
	_, _ = rand.Read(b)
	return strconv.FormatInt(now.UnixMilli(), 10) + "-" + hex.EncodeToString(b)
}

// trashIDTime is when the item with this id was deleted, read from the id.
func trashIDTime(id string) (time.Time, bool) {
	ms, err := strconv.ParseInt(strings.SplitN(id, "-", 2)[0], 10, 64)
	if err != nil {
		return time.Time{}, false
	}
	return time.UnixMilli(ms), true
}

// moveToTrash moves a file or a folder (everything in it) to the recycle bin.
func moveToTrash(ctx context.Context, client s3API, bucket, key, deletedBy string, now time.Time) (trashItem, error) {
	item := trashItem{
		ID:        newTrashID(now),
		Key:       key,
		IsDir:     strings.HasSuffix(key, "/"),
		DeletedAt: now.UTC(),
		DeletedBy: deletedBy,
	}
	item.ExpiresAt = item.DeletedAt.Add(trashRetention)

	if item.IsDir {
		if err := forEachObject(ctx, client, bucket, key, func(size int64) {
			item.Size += size
			item.Count++
		}); err != nil {
			return item, err
		}
	} else {
		head, err := client.HeadObject(ctx, &s3.HeadObjectInput{Bucket: aws.String(bucket), Key: aws.String(key)})
		if err != nil {
			return item, err
		}
		item.Size = aws.ToInt64(head.ContentLength)
		item.Count = 1
	}

	// The manifest goes first, so whatever gets moved can be found again.
	if err := putTrashManifest(ctx, client, bucket, item); err != nil {
		return item, err
	}

	dest := trashDataPrefix(item.ID) + key
	if item.IsDir {
		_, err := moveObjectsWithPrefix(ctx, client, bucket, key, dest)
		return item, err
	}
	return item, moveSingleObject(ctx, client, bucket, key, dest, item.Size)
}

// forEachObject calls fn with the size of every object under prefix.
func forEachObject(ctx context.Context, client s3API, bucket, prefix string, fn func(size int64)) error {
	var token *string
	for {
		list, err := client.ListObjectsV2(ctx, &s3.ListObjectsV2Input{
			Bucket:            aws.String(bucket),
			Prefix:            aws.String(prefix),
			ContinuationToken: token,
		})
		if err != nil {
			return err
		}
		for _, obj := range list.Contents {
			fn(aws.ToInt64(obj.Size))
		}
		if !aws.ToBool(list.IsTruncated) {
			return nil
		}
		token = list.NextContinuationToken
	}
}

func putTrashManifest(ctx context.Context, client s3API, bucket string, item trashItem) error {
	body, err := json.Marshal(item)
	if err != nil {
		return err
	}
	_, err = client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:        aws.String(bucket),
		Key:           aws.String(trashManifestKey(item.ID)),
		Body:          bytes.NewReader(body),
		ContentLength: aws.Int64(int64(len(body))),
		ContentType:   aws.String("application/json"),
	})
	return err
}

func getTrashItem(ctx context.Context, client s3API, bucket, id string) (trashItem, error) {
	var item trashItem
	if !trashIDPattern.MatchString(id) {
		return item, errTrashNotFound
	}
	obj, err := client.GetObject(ctx, &s3.GetObjectInput{Bucket: aws.String(bucket), Key: aws.String(trashManifestKey(id))})
	if isNotFound(err) {
		return item, errTrashNotFound
	}
	if err != nil {
		return item, err
	}
	defer obj.Body.Close()
	if err := json.NewDecoder(obj.Body).Decode(&item); err != nil {
		return item, fmt.Errorf("%w %s: %v", errTrashCorrupt, id, err)
	}
	item.ID = id
	item.ExpiresAt = item.DeletedAt.Add(trashRetention)
	return item, nil
}

// listTrash returns the bucket's recycle bin, newest first. Data left without
// a manifest (an interrupted delete) is listed under its folder name so it
// can still be restored or removed.
func listTrash(ctx context.Context, client s3API, bucket string) ([]trashItem, error) {
	manifests := map[string]bool{}
	var dataIDs []string
	var token *string
	for {
		list, err := client.ListObjectsV2(ctx, &s3.ListObjectsV2Input{
			Bucket:            aws.String(bucket),
			Prefix:            aws.String(trashPrefix),
			Delimiter:         aws.String("/"),
			ContinuationToken: token,
		})
		if err != nil {
			return nil, err
		}
		for _, obj := range list.Contents {
			name := strings.TrimPrefix(aws.ToString(obj.Key), trashPrefix)
			if id, ok := strings.CutSuffix(name, ".json"); ok && trashIDPattern.MatchString(id) {
				manifests[id] = true
			}
		}
		for _, p := range list.CommonPrefixes {
			id := strings.TrimSuffix(strings.TrimPrefix(aws.ToString(p.Prefix), trashPrefix), "/")
			if trashIDPattern.MatchString(id) {
				dataIDs = append(dataIDs, id)
			}
		}
		if !aws.ToBool(list.IsTruncated) {
			break
		}
		token = list.NextContinuationToken
	}

	unknown := func(id string) trashItem {
		deletedAt, _ := trashIDTime(id)
		return trashItem{
			ID:        id,
			Key:       "(unknown)/",
			IsDir:     true,
			DeletedAt: deletedAt.UTC(),
			ExpiresAt: deletedAt.UTC().Add(trashRetention),
		}
	}

	items := []trashItem{}
	for id := range manifests {
		item, err := getTrashItem(ctx, client, bucket, id)
		switch {
		case errors.Is(err, errTrashNotFound):
			continue // restored or deleted since the listing
		case errors.Is(err, errTrashCorrupt):
			items = append(items, unknown(id))
		case err != nil:
			return nil, err
		default:
			items = append(items, item)
		}
	}
	for _, id := range dataIDs {
		if !manifests[id] {
			items = append(items, unknown(id))
		}
	}

	sort.Slice(items, func(i, j int) bool { return items[i].DeletedAt.After(items[j].DeletedAt) })
	return items, nil
}

// deleteTrashItem permanently deletes one entry of the recycle bin.
func deleteTrashItem(ctx context.Context, client s3API, bucket, id string) (int, error) {
	if !trashIDPattern.MatchString(id) {
		return 0, errTrashNotFound
	}
	n, err := deleteObjectsWithPrefix(ctx, client, bucket, trashDataPrefix(id))
	if err != nil {
		return n, err
	}
	_, err = client.DeleteObject(ctx, &s3.DeleteObjectInput{Bucket: aws.String(bucket), Key: aws.String(trashManifestKey(id))})
	return n, err
}

// purgeExpiredTrash permanently deletes every entry deleted more than
// trashRetention before now, and returns the ones it removed.
func purgeExpiredTrash(ctx context.Context, client s3API, bucket string, now time.Time) ([]trashItem, error) {
	items, err := listTrash(ctx, client, bucket)
	if err != nil {
		return nil, err
	}
	var purged []trashItem
	for _, item := range items {
		if now.Before(item.ExpiresAt) {
			continue
		}
		if _, err := deleteTrashItem(ctx, client, bucket, item.ID); err != nil {
			return purged, err
		}
		purged = append(purged, item)
	}
	return purged, nil
}

// restoreTrashItem moves an entry back to where it was deleted from. It
// refuses rather than overwrite anything that is there now.
func restoreTrashItem(ctx context.Context, client s3API, bucket, id string) (trashItem, error) {
	item, err := getTrashItem(ctx, client, bucket, id)
	if err != nil {
		return item, err
	}

	src := trashDataPrefix(id) + item.Key
	if item.IsDir {
		list, err := client.ListObjectsV2(ctx, &s3.ListObjectsV2Input{
			Bucket: aws.String(bucket), Prefix: aws.String(item.Key), MaxKeys: aws.Int32(1),
		})
		if err != nil {
			return item, err
		}
		if len(list.Contents) > 0 {
			return item, errRestoreTaken
		}
		if _, err := moveObjectsWithPrefix(ctx, client, bucket, src, item.Key); err != nil {
			return item, err
		}
	} else {
		if _, err := client.HeadObject(ctx, &s3.HeadObjectInput{Bucket: aws.String(bucket), Key: aws.String(item.Key)}); err == nil {
			return item, errRestoreTaken
		} else if !isNotFound(err) {
			return item, err
		}
		if err := moveSingleObject(ctx, client, bucket, src, item.Key, -1); err != nil {
			if isNotFound(err) {
				return item, errTrashNotFound
			}
			return item, err
		}
	}

	_, err = client.DeleteObject(ctx, &s3.DeleteObjectInput{Bucket: aws.String(bucket), Key: aws.String(trashManifestKey(id))})
	return item, err
}
