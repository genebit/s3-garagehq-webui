package router

import (
	"context"
	"testing"
)

func TestMoveItemsMovesFilesAndFolders(t *testing.T) {
	m := newMemS3("a.txt", "b.txt", "docs/one.txt", "docs/sub/two.txt", "target/")

	res := moveItems(context.Background(), m, "b", []string{"a.txt", "docs/"}, "target/")

	if res.Moved != 3 || len(res.Failed) != 0 {
		t.Fatalf("moved %d, failed %v; want 3 moved, none failed", res.Moved, res.Failed)
	}
	for _, key := range []string{"target/a.txt", "target/docs/one.txt", "target/docs/sub/two.txt", "b.txt"} {
		if !m.has(key) {
			t.Errorf("missing %q after move", key)
		}
	}
	for _, key := range []string{"a.txt", "docs/one.txt", "docs/sub/two.txt"} {
		if m.has(key) {
			t.Errorf("%q still at its old place", key)
		}
	}
}

func TestMoveItemsReportsFailuresAndMovesTheRest(t *testing.T) {
	m := newMemS3("a.txt", "c.txt", "target/")

	res := moveItems(context.Background(), m, "b", []string{"a.txt", "gone.txt", "c.txt"}, "target/")

	if res.Moved != 2 {
		t.Errorf("moved %d, want 2", res.Moved)
	}
	if len(res.Failed) != 1 || res.Failed[0].Item != "gone.txt" {
		t.Fatalf("failed = %v, want only gone.txt", res.Failed)
	}
	if res.Failed[0].Error != "the file no longer exists" {
		t.Errorf("error = %q", res.Failed[0].Error)
	}
	if !m.has("target/a.txt") || !m.has("target/c.txt") {
		t.Error("the other files were not moved")
	}
}

func TestMoveItemsRefusesFolderIntoItself(t *testing.T) {
	m := newMemS3("docs/one.txt", "docs/inner/")

	res := moveItems(context.Background(), m, "b", []string{"docs/"}, "docs/inner/")

	if res.Moved != 0 || len(res.Failed) != 1 || res.Failed[0].Item != "docs/" {
		t.Fatalf("moved %d, failed %v; want the folder refused", res.Moved, res.Failed)
	}
	if !m.has("docs/one.txt") {
		t.Error("the folder's content was touched")
	}
}

func TestMoveItemsSkipsItemsAlreadyThere(t *testing.T) {
	m := newMemS3("target/a.txt")

	res := moveItems(context.Background(), m, "b", []string{"target/a.txt"}, "target/")

	if res.Moved != 0 || len(res.Failed) != 0 || !m.has("target/a.txt") {
		t.Fatalf("moved %d, failed %v; want a no-op", res.Moved, res.Failed)
	}
}
