package router

import (
	"archive/zip"
	"bytes"
	"context"
	"errors"
	"io"
	"reflect"
	"testing"
)

func entryNames(entries []archiveEntry) []string {
	names := make([]string, len(entries))
	for i, e := range entries {
		names[i] = e.Name
	}
	return names
}

func TestCollectArchiveEntriesExpandsFoldersRelativeToTheBase(t *testing.T) {
	m := newMemS3("base/a.txt", "base/docs/", "base/docs/one.txt", "base/docs/sub/two.txt", "base/other.txt")

	entries, missing, err := collectArchiveEntries(context.Background(), m, "b", "base/", []string{"base/a.txt", "base/docs/"})

	if err != nil || len(missing) != 0 {
		t.Fatalf("err %v, missing %v", err, missing)
	}
	want := []string{"a.txt", "docs/", "docs/one.txt", "docs/sub/two.txt"}
	if got := entryNames(entries); !reflect.DeepEqual(got, want) {
		t.Errorf("names = %v, want %v", got, want)
	}
	if entries[0].Size != int64(len("data:base/a.txt")) {
		t.Errorf("size of a.txt = %d", entries[0].Size)
	}
}

func TestCollectArchiveEntriesReportsMissingFiles(t *testing.T) {
	m := newMemS3("a.txt")

	_, missing, err := collectArchiveEntries(context.Background(), m, "b", "", []string{"a.txt", "gone.txt"})

	if err != nil || !reflect.DeepEqual(missing, []string{"gone.txt"}) {
		t.Fatalf("err %v, missing %v; want gone.txt missing", err, missing)
	}
}

func TestCollectArchiveEntriesRenamesDuplicates(t *testing.T) {
	m := newMemS3("x/report.txt", "y/report.txt", "z/report.txt")

	// Keys outside the base fall back to their file name, which collide.
	entries, _, err := collectArchiveEntries(context.Background(), m, "b", "elsewhere/", []string{"x/report.txt", "y/report.txt", "z/report.txt"})

	if err != nil {
		t.Fatal(err)
	}
	want := []string{"report.txt", "report (2).txt", "report (3).txt"}
	if got := entryNames(entries); !reflect.DeepEqual(got, want) {
		t.Errorf("names = %v, want %v", got, want)
	}
}

func TestCollectArchiveEntriesCapsTheNumberOfEntries(t *testing.T) {
	old := archiveMaxEntries
	archiveMaxEntries = 2
	defer func() { archiveMaxEntries = old }()
	m := newMemS3("d/1", "d/2", "d/3")

	_, _, err := collectArchiveEntries(context.Background(), m, "b", "", []string{"d/"})

	if !errors.Is(err, errTooManyEntries) {
		t.Fatalf("err = %v, want errTooManyEntries", err)
	}
}

func TestUniqueEntryName(t *testing.T) {
	used := map[string]bool{}
	for _, tc := range []struct{ in, want string }{
		{"a.txt", "a.txt"},
		{"a.txt", "a (2).txt"},
		{"a.txt", "a (3).txt"},
		{".env", ".env"},
		{".env", ".env (2)"},
		{"dir/", "dir/"},
		{"dir/", "dir (2)/"},
		{"x/archive.tar.gz", "x/archive.tar.gz"},
		{"x/archive.tar.gz", "x/archive.tar (2).gz"},
	} {
		if got := uniqueEntryName(tc.in, used); got != tc.want {
			t.Errorf("uniqueEntryName(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

func TestWriteArchiveRoundTrips(t *testing.T) {
	m := newMemS3("a.txt", "photo.jpg", "docs/one.txt")
	entries := []archiveEntry{
		{Key: "a.txt", Name: "a.txt"},
		{Key: "photo.jpg", Name: "photo.jpg"},
		{Key: "docs/", Name: "docs/"},
		{Key: "docs/one.txt", Name: "docs/one.txt"},
	}
	var buf bytes.Buffer

	if err := writeArchive(context.Background(), m, "b", entries, &buf); err != nil {
		t.Fatal(err)
	}

	zr, err := zip.NewReader(bytes.NewReader(buf.Bytes()), int64(buf.Len()))
	if err != nil {
		t.Fatal(err)
	}
	got := map[string]string{}
	for _, f := range zr.File {
		rc, err := f.Open()
		if err != nil {
			t.Fatal(err)
		}
		data, _ := io.ReadAll(rc)
		rc.Close()
		got[f.Name] = string(data)
		if f.Name == "photo.jpg" && f.Method != zip.Store {
			t.Errorf("photo.jpg method = %d, want stored", f.Method)
		}
		if f.Name == "a.txt" && f.Method != zip.Deflate {
			t.Errorf("a.txt method = %d, want deflated", f.Method)
		}
	}
	want := map[string]string{
		"a.txt": "data:a.txt", "photo.jpg": "data:photo.jpg", "docs/": "", "docs/one.txt": "data:docs/one.txt",
	}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("archive = %v, want %v", got, want)
	}
}

func TestWriteArchiveFailsWhenAnObjectCannotBeRead(t *testing.T) {
	m := newMemS3("a.txt", "b.txt")
	m.failGet = "b.txt"

	err := writeArchive(context.Background(), m, "b", []archiveEntry{{Key: "a.txt", Name: "a.txt"}, {Key: "b.txt", Name: "b.txt"}}, io.Discard)

	if err == nil {
		t.Fatal("want an error")
	}
}

func TestArchiveName(t *testing.T) {
	for _, tc := range []struct {
		prefix string
		keys   []string
		want   string
	}{
		{"", []string{"a.txt", "b.txt"}, "bucket.zip"},
		{"photos/2024/", []string{"photos/2024/a.jpg"}, "2024.zip"},
		{"", []string{"docs/"}, "docs.zip"},
		{"x/", []string{"x/docs/", "x/a.txt"}, "x.zip"},
	} {
		if got := archiveName("bucket", tc.prefix, tc.keys); got != tc.want {
			t.Errorf("archiveName(%q, %v) = %q, want %q", tc.prefix, tc.keys, got, tc.want)
		}
	}
}
