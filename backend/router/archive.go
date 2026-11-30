package router

import (
	"archive/zip"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"khairul169/garage-webui/utils"
	"log"
	"mime"
	"net/http"
	"path"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

var (
	// archiveMaxEntries caps how many files and folders one ZIP can hold.
	archiveMaxEntries = 10000
	archiveTokenTTL   = 15 * time.Minute

	errTooManyEntries = fmt.Errorf("a ZIP download can hold at most %d files", archiveMaxEntries)
)

// archiveEntry is one file (or folder, Name ending in "/") in a ZIP.
type archiveEntry struct {
	Key      string
	Name     string
	Size     int64
	Modified time.Time
}

// archiveJob is a prepared download, kept under a token until it expires.
type archiveJob struct {
	Bucket  string
	UserID  string
	Name    string
	Entries []archiveEntry
}

// Archive builds ZIP downloads of several files and folders. Preparing first
// checks the selection and reports problems as normal API errors; the
// download itself then streams the ZIP without holding it in memory.
type Archive struct{}

func (a *Archive) Prepare(w http.ResponseWriter, r *http.Request) {
	bucket := r.PathValue("bucket")

	var body struct {
		Keys   []string `json:"keys"`
		Prefix string   `json:"prefix"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		utils.ResponseError(w, err)
		return
	}
	if len(body.Keys) == 0 {
		utils.ResponseErrorStatus(w, errors.New("nothing selected to download"), http.StatusBadRequest)
		return
	}

	client, err := getS3Client(bucket)
	if err != nil {
		utils.ResponseError(w, err)
		return
	}

	entries, missing, err := collectArchiveEntries(r.Context(), client, bucket, body.Prefix, body.Keys)
	if errors.Is(err, errTooManyEntries) {
		utils.ResponseErrorStatus(w, err, http.StatusRequestEntityTooLarge)
		return
	}
	if err != nil {
		utils.ResponseError(w, err)
		return
	}
	if len(missing) > 0 {
		names := make([]string, len(missing))
		for i, k := range missing {
			names[i] = fmt.Sprintf("%q", lastSegment(strings.TrimSuffix(k, "/")))
		}
		verb := "no longer exists"
		if len(names) > 1 {
			verb = "no longer exist"
		}
		utils.ResponseErrorStatus(w, fmt.Errorf("%s %s; refresh the list and try again", strings.Join(names, ", "), verb), http.StatusNotFound)
		return
	}

	files, size := 0, int64(0)
	for _, e := range entries {
		if !strings.HasSuffix(e.Name, "/") {
			files++
			size += e.Size
		}
	}

	user, _ := utils.GetCurrentUser(r)
	token, err := newArchiveToken()
	if err != nil {
		utils.ResponseError(w, err)
		return
	}
	name := archiveName(bucket, body.Prefix, body.Keys)
	utils.Cache.Set("archive:"+token, archiveJob{
		Bucket:  bucket,
		UserID:  user.ID,
		Name:    name,
		Entries: entries,
	}, archiveTokenTTL)

	utils.ResponseSuccess(w, map[string]interface{}{
		"token": token,
		"name":  name,
		"files": files,
		"bytes": size,
	})
}

func (a *Archive) Download(w http.ResponseWriter, r *http.Request) {
	bucket := r.PathValue("bucket")
	user, _ := utils.GetCurrentUser(r)

	job, ok := utils.Cache.Get("archive:" + r.PathValue("token")).(archiveJob)
	if !ok || job.Bucket != bucket || job.UserID != user.ID {
		utils.ResponseErrorStatus(w, errors.New("this download has expired; select the files and download them again"), http.StatusNotFound)
		return
	}

	client, err := getS3Client(bucket)
	if err != nil {
		utils.ResponseError(w, err)
		return
	}

	utils.Audit(r, "INFO", fmt.Sprintf("User %s downloaded %d item(s) from bucket %q as %q", utils.AuditUser(r), len(job.Entries), bucket, job.Name), map[string]interface{}{
		"event":  "object_download_archive",
		"bucket": bucket,
		"name":   job.Name,
		"count":  len(job.Entries),
	})

	w.Header().Set("Content-Type", "application/zip")
	w.Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": job.Name}))
	w.Header().Set("Cache-Control", "no-store")

	if err := writeArchive(r.Context(), client, bucket, job.Entries, w); err != nil {
		log.Printf("Cannot send archive %s of bucket %s: %v", job.Name, bucket, err)
		// The headers are sent, so the only way to tell the browser is to
		// drop the connection: the download then shows as failed instead of
		// finishing as a broken ZIP.
		panic(http.ErrAbortHandler)
	}
}

func newArchiveToken() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

// archiveName names the ZIP after the one selected folder, or else after the
// folder being browsed (the bucket at its root).
func archiveName(bucket, prefix string, keys []string) string {
	name := bucket
	if len(keys) == 1 && strings.HasSuffix(keys[0], "/") {
		name = lastSegment(strings.TrimSuffix(keys[0], "/"))
	} else if prefix != "" {
		name = lastSegment(strings.TrimSuffix(prefix, "/"))
	}
	return name + ".zip"
}

// collectArchiveEntries expands the selected keys, folders with everything
// in them, into ZIP entries named relative to base (the folder being
// browsed). Selected files that no longer exist are returned in missing.
func collectArchiveEntries(ctx context.Context, client s3API, bucket, base string, keys []string) (entries []archiveEntry, missing []string, err error) {
	used := map[string]bool{}
	// add appends an entry and returns the name it got in the ZIP.
	add := func(key, name string, size int64, modified *time.Time) (string, error) {
		if len(entries) >= archiveMaxEntries {
			return "", errTooManyEntries
		}
		e := archiveEntry{Key: key, Name: uniqueEntryName(name, used), Size: size}
		if modified != nil {
			e.Modified = *modified
		}
		entries = append(entries, e)
		return e.Name, nil
	}
	relative := func(key string) string {
		if base == "" || strings.HasPrefix(key, base) {
			return strings.TrimPrefix(key, base)
		}
		name := lastSegment(strings.TrimSuffix(key, "/"))
		if strings.HasSuffix(key, "/") {
			name += "/"
		}
		return name
	}

	for _, key := range keys {
		if key == "" {
			continue
		}

		if !strings.HasSuffix(key, "/") {
			head, err := client.HeadObject(ctx, &s3.HeadObjectInput{Bucket: aws.String(bucket), Key: aws.String(key)})
			if isNotFound(err) {
				missing = append(missing, key)
				continue
			}
			if err != nil {
				return nil, nil, err
			}
			if _, err := add(key, relative(key), aws.ToInt64(head.ContentLength), head.LastModified); err != nil {
				return nil, nil, err
			}
			continue
		}

		// A folder: its own entry (so an empty folder still appears), then
		// everything under it.
		root, err := add(key, relative(key), 0, nil)
		if err != nil {
			return nil, nil, err
		}
		var token *string
		for {
			list, err := client.ListObjectsV2(ctx, &s3.ListObjectsV2Input{
				Bucket:            aws.String(bucket),
				Prefix:            aws.String(key),
				ContinuationToken: token,
			})
			if err != nil {
				return nil, nil, err
			}
			for _, obj := range list.Contents {
				objKey := aws.ToString(obj.Key)
				if objKey == key {
					continue // the folder's own marker
				}
				if _, err := add(objKey, root+strings.TrimPrefix(objKey, key), aws.ToInt64(obj.Size), obj.LastModified); err != nil {
					return nil, nil, err
				}
			}
			if !aws.ToBool(list.IsTruncated) {
				break
			}
			token = list.NextContinuationToken
		}
	}

	return entries, missing, nil
}

// uniqueEntryName returns name, or "name (2).ext", "name (3).ext"… when an
// entry already uses it, so no file in the ZIP overwrites another.
func uniqueEntryName(name string, used map[string]bool) string {
	candidate := name
	if used[candidate] {
		suffix := ""
		if strings.HasSuffix(name, "/") {
			suffix = "/"
		}
		trimmed := strings.TrimSuffix(name, "/")
		ext := ""
		if suffix == "" {
			ext = path.Ext(trimmed)
			if strings.TrimSuffix(path.Base(trimmed), ext) == "" {
				ext = "" // a dotfile such as ".env" has no extension
			}
		}
		stem := strings.TrimSuffix(trimmed, ext)
		for n := 2; used[candidate]; n++ {
			candidate = fmt.Sprintf("%s (%d)%s%s", stem, n, ext, suffix)
		}
	}
	used[candidate] = true
	return candidate
}

// Already-compressed formats are stored as they are; everything else is
// deflated.
var storedExts = map[string]bool{
	".zip": true, ".gz": true, ".tgz": true, ".bz2": true, ".xz": true, ".7z": true, ".rar": true, ".zst": true,
	".jpg": true, ".jpeg": true, ".png": true, ".gif": true, ".webp": true, ".avif": true, ".heic": true,
	".mp4": true, ".mov": true, ".mkv": true, ".webm": true, ".m4v": true, ".avi": true,
	".mp3": true, ".m4a": true, ".aac": true, ".ogg": true, ".oga": true, ".flac": true, ".opus": true,
	".pdf": true, ".docx": true, ".xlsx": true, ".pptx": true, ".odt": true, ".jar": true, ".apk": true,
}

// writeArchive streams the entries as a ZIP to w, reading each object from
// S3 as it goes.
func writeArchive(ctx context.Context, client s3API, bucket string, entries []archiveEntry, w io.Writer) error {
	zw := zip.NewWriter(w)

	for _, e := range entries {
		header := &zip.FileHeader{Name: e.Name, Modified: e.Modified}
		if strings.HasSuffix(e.Name, "/") {
			if _, err := zw.CreateHeader(header); err != nil {
				return err
			}
			continue
		}

		header.Method = zip.Deflate
		if storedExts[strings.ToLower(path.Ext(e.Name))] {
			header.Method = zip.Store
		}

		obj, err := client.GetObject(ctx, &s3.GetObjectInput{Bucket: aws.String(bucket), Key: aws.String(e.Key)})
		if err != nil {
			return fmt.Errorf("%s: %w", e.Key, err)
		}
		fw, err := zw.CreateHeader(header)
		if err == nil {
			_, err = io.Copy(fw, obj.Body)
		}
		obj.Body.Close()
		if err != nil {
			return fmt.Errorf("%s: %w", e.Key, err)
		}
	}

	return zw.Close()
}
