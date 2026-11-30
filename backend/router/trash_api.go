package router

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"khairul169/garage-webui/schema"
	"khairul169/garage-webui/utils"
	"log"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"time"
)

// Trash serves the recycle bin page: every deleted file and folder in the
// buckets the user can browse.
type Trash struct{}

// trashBucket is a bucket that can hold a recycle bin.
type trashBucket struct {
	ID    string
	Alias string
}

type trashListItem struct {
	trashItem
	Bucket   string `json:"bucket"`
	BucketID string `json:"bucketId"`
}

// InitTrash reads the recycle bin settings and starts the job that
// permanently deletes expired items. TRASH_RETENTION is a number of days or
// a Go duration ("720h"); TRASH_SWEEP_INTERVAL is a Go duration.
func InitTrash() {
	if v := utils.GetEnv("TRASH_RETENTION", ""); v != "" {
		if d, err := parseRetention(v); err == nil {
			trashRetention = d
		} else {
			log.Printf("Ignoring TRASH_RETENTION=%q: %v", v, err)
		}
	}
	if v := utils.GetEnv("TRASH_SWEEP_INTERVAL", ""); v != "" {
		if d, err := time.ParseDuration(v); err == nil && d > 0 {
			trashSweepInterval = d
		} else {
			log.Printf("Ignoring TRASH_SWEEP_INTERVAL=%q", v)
		}
	}

	go func() {
		for {
			sweepTrash(context.Background())
			time.Sleep(trashSweepInterval)
		}
	}()
}

// TrashRetention is how long deleted items stay in the recycle bin.
func TrashRetention() time.Duration { return trashRetention }

func parseRetention(v string) (time.Duration, error) {
	if days, err := strconv.ParseFloat(v, 64); err == nil {
		if days <= 0 {
			return 0, errors.New("must be positive")
		}
		return time.Duration(days * float64(24*time.Hour)), nil
	}
	d, err := time.ParseDuration(v)
	if err == nil && d <= 0 {
		err = errors.New("must be positive")
	}
	return d, err
}

// trashBuckets lists the buckets with a global alias, the ones the browser
// (and so the recycle bin) can open. A non-nil user limits a developer to
// their assigned buckets.
func trashBuckets(user *schema.User) ([]trashBucket, error) {
	body, err := utils.Garage.Fetch("/v2/ListBuckets", &utils.FetchOptions{})
	if err != nil {
		return nil, err
	}
	var buckets []schema.GetBucketsRes
	if err := json.Unmarshal(body, &buckets); err != nil {
		return nil, err
	}
	var out []trashBucket
	for _, b := range buckets {
		if len(b.GlobalAliases) == 0 {
			continue
		}
		if user != nil && user.Role == schema.RoleDeveloper && !user.HasBucket(b.ID) {
			continue
		}
		out = append(out, trashBucket{ID: b.ID, Alias: b.GlobalAliases[0]})
	}
	return out, nil
}

// sweepTrash permanently deletes expired items from every bucket.
func sweepTrash(ctx context.Context) {
	buckets, err := trashBuckets(nil)
	if err != nil {
		log.Printf("Recycle bin sweep: cannot list buckets: %v", err)
		return
	}
	for _, b := range buckets {
		client, err := getS3Client(b.Alias)
		if err != nil {
			continue // no key with read & write access, so no browser either
		}
		purged, err := purgeExpiredTrash(ctx, client, b.Alias, time.Now())
		if err != nil {
			log.Printf("Recycle bin sweep of bucket %s: %v", b.Alias, err)
		}
		logPurged(b.Alias, purged)
	}
}

func logPurged(bucket string, purged []trashItem) {
	if len(purged) == 0 {
		return
	}
	keys := make([]string, len(purged))
	for i, item := range purged {
		keys[i] = item.Key
	}
	utils.Log.Event("INFO", fmt.Sprintf("Recycle bin: permanently deleted %d expired item(s) from bucket %q", len(purged), bucket), map[string]interface{}{
		"event":  "trash_purge",
		"bucket": bucket,
		"keys":   keys,
	})
}

// GetAll lists the recycle bins of every bucket the user can browse, after
// removing anything that has expired.
func (t *Trash) GetAll(w http.ResponseWriter, r *http.Request) {
	user, _ := utils.GetCurrentUser(r)
	buckets, err := trashBuckets(&user)
	if err != nil {
		utils.ResponseError(w, err)
		return
	}

	items := []trashListItem{}
	aliases := []string{}
	for _, b := range buckets {
		client, err := getS3Client(b.Alias)
		if err != nil {
			continue
		}
		aliases = append(aliases, b.Alias)
		purged, err := purgeExpiredTrash(r.Context(), client, b.Alias, time.Now())
		logPurged(b.Alias, purged)
		var list []trashItem
		if err == nil {
			list, err = listTrash(r.Context(), client, b.Alias)
		}
		if isNoSuchBucket(err) {
			continue // deleted since the bucket list was read
		}
		if err != nil {
			utils.ResponseError(w, fmt.Errorf("cannot read the recycle bin of %s: %w", b.Alias, err))
			return
		}
		for _, item := range list {
			items = append(items, trashListItem{trashItem: item, Bucket: b.Alias, BucketID: b.ID})
		}
	}
	sort.SliceStable(items, func(i, j int) bool { return items[i].DeletedAt.After(items[j].DeletedAt) })

	utils.ResponseSuccess(w, map[string]interface{}{
		"items":            items,
		"buckets":          aliases,
		"retentionSeconds": int64(trashRetention.Seconds()),
	})
}

func trashErrorStatus(err error) int {
	switch {
	case errors.Is(err, errTrashNotFound):
		return http.StatusNotFound
	case errors.Is(err, errRestoreTaken):
		return http.StatusConflict
	}
	return http.StatusInternalServerError
}

func (t *Trash) Restore(w http.ResponseWriter, r *http.Request) {
	bucket, id := r.PathValue("bucket"), r.PathValue("id")
	client, err := getS3Client(bucket)
	if err != nil {
		utils.ResponseError(w, err)
		return
	}

	item, err := restoreTrashItem(r.Context(), client, bucket, id)
	if errors.Is(err, errRestoreTaken) {
		name := lastSegment(strings.TrimSuffix(item.Key, "/"))
		err = fmt.Errorf("%q can't be restored because /%s already exists. Rename or move it first", name, item.Key)
		utils.ResponseErrorStatus(w, err, http.StatusConflict)
		return
	}
	if err != nil {
		utils.ResponseErrorStatus(w, err, trashErrorStatus(err))
		return
	}

	utils.Audit(r, "INFO", fmt.Sprintf("User %s restored %q in bucket %q from the recycle bin", utils.AuditUser(r), item.Key, bucket), map[string]interface{}{
		"event":  "trash_restore",
		"bucket": bucket,
		"key":    item.Key,
	})
	utils.ResponseSuccess(w, item)
}

func (t *Trash) Delete(w http.ResponseWriter, r *http.Request) {
	bucket, id := r.PathValue("bucket"), r.PathValue("id")
	client, err := getS3Client(bucket)
	if err != nil {
		utils.ResponseError(w, err)
		return
	}

	item, err := getTrashItem(r.Context(), client, bucket, id)
	if err != nil && !errors.Is(err, errTrashNotFound) {
		utils.ResponseError(w, err)
		return
	}
	n, err := deleteTrashItem(r.Context(), client, bucket, id)
	if err != nil {
		utils.ResponseErrorStatus(w, err, trashErrorStatus(err))
		return
	}

	utils.Audit(r, "INFO", fmt.Sprintf("User %s permanently deleted %q from the recycle bin of bucket %q", utils.AuditUser(r), item.Key, bucket), map[string]interface{}{
		"event":  "trash_delete",
		"bucket": bucket,
		"key":    item.Key,
		"count":  n,
	})
	utils.ResponseSuccess(w, map[string]int{"deleted": n})
}

// Empty permanently deletes everything in a bucket's recycle bin.
func (t *Trash) Empty(w http.ResponseWriter, r *http.Request) {
	bucket := r.PathValue("bucket")
	client, err := getS3Client(bucket)
	if err != nil {
		utils.ResponseError(w, err)
		return
	}

	n, err := deleteObjectsWithPrefix(r.Context(), client, bucket, trashPrefix)
	if err != nil {
		utils.ResponseError(w, fmt.Errorf("cannot empty the recycle bin: %w", err))
		return
	}

	utils.Audit(r, "INFO", fmt.Sprintf("User %s emptied the recycle bin of bucket %q", utils.AuditUser(r), bucket), map[string]interface{}{
		"event":  "trash_empty",
		"bucket": bucket,
		"count":  n,
	})
	utils.ResponseSuccess(w, map[string]int{"deleted": n})
}
