package router

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/aws/aws-sdk-go-v2/service/s3/types"
)

var trashNow = time.Date(2026, 6, 1, 12, 0, 0, 0, time.UTC)

// visibleKeys lists the bucket outside the recycle bin.
func visibleKeys(m *memS3) []string {
	var keys []string
	for _, k := range m.sortedKeys() {
		if !isTrashKey(k) {
			keys = append(keys, k)
		}
	}
	return keys
}

func TestMoveToTrashMovesAFileAndRecordsIt(t *testing.T) {
	ctx := context.Background()
	m := newMemS3("docs/a.txt", "docs/b.txt")

	item, err := moveToTrash(ctx, m, "b", "docs/a.txt", "alice", trashNow)

	if err != nil {
		t.Fatal(err)
	}
	if got := visibleKeys(m); len(got) != 1 || got[0] != "docs/b.txt" {
		t.Errorf("visible keys = %v, want only docs/b.txt", got)
	}
	if !m.has(trashDataPrefix(item.ID) + "docs/a.txt") {
		t.Error("the file is not in the recycle bin")
	}
	items, err := listTrash(ctx, m, "b")
	if err != nil || len(items) != 1 {
		t.Fatalf("listTrash = %v, %v", items, err)
	}
	got := items[0]
	if got.Key != "docs/a.txt" || got.IsDir || got.Count != 1 || got.Size != int64(len("data:docs/a.txt")) ||
		got.DeletedBy != "alice" || !got.DeletedAt.Equal(trashNow) || !got.ExpiresAt.Equal(trashNow.Add(trashRetention)) {
		t.Errorf("listed item = %+v", got)
	}
}

func TestMoveToTrashMovesAWholeFolder(t *testing.T) {
	ctx := context.Background()
	m := newMemS3("docs/", "docs/a.txt", "docs/sub/b.txt", "other.txt")

	item, err := moveToTrash(ctx, m, "b", "docs/", "alice", trashNow)

	if err != nil {
		t.Fatal(err)
	}
	if got := visibleKeys(m); len(got) != 1 || got[0] != "other.txt" {
		t.Errorf("visible keys = %v, want only other.txt", got)
	}
	if item.Count != 3 || !item.IsDir {
		t.Errorf("item = %+v, want a folder of 3 objects", item)
	}
}

func TestRestoreTrashItemPutsEverythingBack(t *testing.T) {
	ctx := context.Background()
	m := newMemS3("docs/", "docs/a.txt", "docs/sub/b.txt", "top.txt")
	folder, _ := moveToTrash(ctx, m, "b", "docs/", "alice", trashNow)
	file, _ := moveToTrash(ctx, m, "b", "top.txt", "alice", trashNow)

	for _, id := range []string{folder.ID, file.ID} {
		if _, err := restoreTrashItem(ctx, m, "b", id); err != nil {
			t.Fatalf("restore %s: %v", id, err)
		}
	}

	want := "docs/ docs/a.txt docs/sub/b.txt top.txt"
	if got := strings.Join(m.sortedKeys(), " "); got != want {
		t.Errorf("keys after restore = %q, want %q", got, want)
	}
}

func TestRestoreTrashItemRefusesToOverwrite(t *testing.T) {
	ctx := context.Background()
	m := newMemS3("a.txt", "docs/x.txt")
	file, _ := moveToTrash(ctx, m, "b", "a.txt", "alice", trashNow)
	folder, _ := moveToTrash(ctx, m, "b", "docs/", "alice", trashNow)
	m.objects["a.txt"] = []byte("new")
	m.objects["docs/new.txt"] = []byte("new")

	for _, id := range []string{file.ID, folder.ID} {
		if _, err := restoreTrashItem(ctx, m, "b", id); !errors.Is(err, errRestoreTaken) {
			t.Errorf("restore %s: err = %v, want errRestoreTaken", id, err)
		}
	}
	if string(m.objects["a.txt"]) != "new" {
		t.Error("the new a.txt was overwritten")
	}
	if items, _ := listTrash(ctx, m, "b"); len(items) != 2 {
		t.Errorf("recycle bin has %d items, want both still there", len(items))
	}
}

func TestPurgeExpiredTrashDeletesOnlyOldItems(t *testing.T) {
	ctx := context.Background()
	m := newMemS3("old.txt", "new/", "new/a.txt")
	old, _ := moveToTrash(ctx, m, "b", "old.txt", "alice", trashNow.Add(-trashRetention-time.Minute))
	fresh, _ := moveToTrash(ctx, m, "b", "new/", "alice", trashNow.Add(-time.Hour))

	purged, err := purgeExpiredTrash(ctx, m, "b", trashNow)

	if err != nil {
		t.Fatal(err)
	}
	if len(purged) != 1 || purged[0].ID != old.ID {
		t.Fatalf("purged = %v, want only the old item", purged)
	}
	for _, k := range m.sortedKeys() {
		if strings.Contains(k, old.ID) {
			t.Errorf("%q survived the purge", k)
		}
	}
	items, _ := listTrash(ctx, m, "b")
	if len(items) != 1 || items[0].ID != fresh.ID {
		t.Errorf("recycle bin = %v, want only the fresh item", items)
	}
}

func TestDeleteTrashItemRemovesDataAndManifest(t *testing.T) {
	ctx := context.Background()
	m := newMemS3("docs/a.txt", "docs/b.txt", "keep.txt")
	item, _ := moveToTrash(ctx, m, "b", "docs/", "alice", trashNow)

	n, err := deleteTrashItem(ctx, m, "b", item.ID)

	if err != nil || n != 2 {
		t.Fatalf("deleted %d, err %v; want 2", n, err)
	}
	if got := strings.Join(m.sortedKeys(), " "); got != "keep.txt" {
		t.Errorf("keys = %q, want only keep.txt", got)
	}
}

func TestTrashRejectsBadIDs(t *testing.T) {
	ctx := context.Background()
	m := newMemS3("a.txt")
	for _, id := range []string{"", "../a", "123-xyz", "abc"} {
		if _, err := restoreTrashItem(ctx, m, "b", id); !errors.Is(err, errTrashNotFound) {
			t.Errorf("restore %q: err = %v", id, err)
		}
		if _, err := deleteTrashItem(ctx, m, "b", id); !errors.Is(err, errTrashNotFound) {
			t.Errorf("delete %q: err = %v", id, err)
		}
	}
}

func TestListTrashNewestFirst(t *testing.T) {
	ctx := context.Background()
	m := newMemS3("a.txt", "b.txt")
	first, _ := moveToTrash(ctx, m, "b", "a.txt", "alice", trashNow.Add(-time.Hour))
	second, _ := moveToTrash(ctx, m, "b", "b.txt", "alice", trashNow)

	items, err := listTrash(ctx, m, "b")

	if err != nil || len(items) != 2 || items[0].ID != second.ID || items[1].ID != first.ID {
		t.Fatalf("items = %v, err %v", items, err)
	}
}

func TestListTrashSurvivesVanishingAndBrokenManifests(t *testing.T) {
	ctx := context.Background()
	m := newMemS3("a.txt", "b.txt")
	gone, _ := moveToTrash(ctx, m, "b", "a.txt", "alice", trashNow)
	broken, _ := moveToTrash(ctx, m, "b", "b.txt", "alice", trashNow)
	m.failGet = trashManifestKey(gone.ID) // listed, then gone before it is read
	m.objects[trashManifestKey(broken.ID)] = []byte("{not json")

	items, err := listTrash(ctx, m, "b")

	if err != nil {
		t.Fatal(err)
	}
	if len(items) != 1 || items[0].ID != broken.ID || items[0].Key != "(unknown)/" {
		t.Errorf("items = %+v, want only the broken entry, as unknown", items)
	}
}

func TestIsNoSuchBucket(t *testing.T) {
	if !isNoSuchBucket(&types.NoSuchBucket{}) {
		t.Error("NoSuchBucket not recognised")
	}
	if isNoSuchBucket(errors.New("boom")) || isNoSuchBucket(nil) {
		t.Error("other errors recognised as NoSuchBucket")
	}
}
