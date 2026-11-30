package ui

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func newOverrides(t *testing.T, files ...string) Overrides {
	t.Helper()
	dir := t.TempDir()
	for _, f := range files {
		full := filepath.Join(dir, filepath.FromSlash(f))
		if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(full, []byte("x"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	return Overrides{Dir: dir}
}

func TestOverridesFile(t *testing.T) {
	o := newOverrides(t, "favicon.ico", "img/seal.png", ".env", "index.html", "custom.css")

	for name, want := range map[string]bool{
		"favicon.ico":          true,
		"/favicon.ico":         true,
		"img/seal.png":         true,
		"custom.css":           true,
		"missing.png":          false,
		"img":                  false, // a directory
		".env":                 false, // dotfiles stay private
		"index.html":           false, // the app shell is never replaced
		"../overrides_test.go": false,
		"img/../../etc/passwd": false,
		"":                     false,
	} {
		if _, got := o.File(name); got != want {
			t.Errorf("File(%q) = %v, want %v", name, got, want)
		}
	}
}

func TestOverridesFileWithoutFolder(t *testing.T) {
	if _, ok := (Overrides{}).File("favicon.ico"); ok {
		t.Error("an unset folder must not match")
	}
	if _, ok := (Overrides{Dir: "/no/such/dir"}).File("favicon.ico"); ok {
		t.Error("a missing folder must not match")
	}
}

func TestInjectHead(t *testing.T) {
	html := "<html><head><title>x</title></head><body></body></html>"

	if got := newOverrides(t).InjectHead(html); got != html {
		t.Errorf("no overrides changed the page: %s", got)
	}

	got := newOverrides(t, "custom.css", "custom.js").InjectHead(html)
	if !strings.Contains(got, `<link rel="stylesheet" href="/custom.css?v=`) ||
		!strings.Contains(got, `<script defer src="/custom.js?v=`) {
		t.Errorf("custom files not added: %s", got)
	}
	if strings.Index(got, "custom.js") > strings.Index(got, "</head>") {
		t.Error("tags must go in the head")
	}
}
