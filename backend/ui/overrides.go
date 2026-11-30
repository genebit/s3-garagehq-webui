package ui

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

// Overrides is a folder of files that customize the UI without rebuilding
// the image (mount it, e.g. -v ./branding:/data/ui):
//
//   - a file with the same path as a built-in one (favicon.ico, …)
//     replaces it; index.html is the exception, so the app always loads;
//   - custom.css and custom.js, when present, are added to every page;
//   - branding.json configures the sign-in page (see router/branding.go);
//   - any other file (a logo, a background) is served at its path.
type Overrides struct {
	Dir string
}

// DefaultOverrides is the folder from UI_OVERRIDE_PATH, /data/ui by default.
func DefaultOverrides() Overrides {
	dir := os.Getenv("UI_OVERRIDE_PATH")
	if dir == "" {
		dir = "/data/ui"
	}
	return Overrides{Dir: dir}
}

// File returns the on-disk path of the override for name (a URL path
// relative to the UI root), when there is one. Names that would leave the
// folder, dotfiles, directories and index.html never match.
func (o Overrides) File(name string) (string, bool) {
	if o.Dir == "" {
		return "", false
	}
	name = strings.TrimPrefix(filepath.ToSlash(filepath.Clean("/"+name)), "/")
	if name == "" || name == "." || name == "index.html" {
		return "", false
	}
	for _, part := range strings.Split(name, "/") {
		if strings.HasPrefix(part, ".") {
			return "", false
		}
	}
	full := filepath.Join(o.Dir, filepath.FromSlash(name))
	if rel, err := filepath.Rel(o.Dir, full); err != nil || strings.HasPrefix(rel, "..") {
		return "", false
	}
	info, err := os.Stat(full)
	if err != nil || !info.Mode().IsRegular() {
		return "", false
	}
	return full, true
}

// version is a cache-busting token for an override: its modification time.
func (o Overrides) version(name string) (string, bool) {
	full, ok := o.File(name)
	if !ok {
		return "", false
	}
	info, err := os.Stat(full)
	if err != nil {
		return "", false
	}
	return fmt.Sprintf("%d", info.ModTime().Unix()), true
}

// InjectHead adds custom.css and custom.js to an index.html when they exist.
// Paths are root-relative; the base path is added afterwards like the rest.
func (o Overrides) InjectHead(html string) string {
	var tags []string
	if v, ok := o.version("custom.css"); ok {
		tags = append(tags, `<link rel="stylesheet" href="/custom.css?v=`+v+`" data-ui-override>`)
	}
	if v, ok := o.version("custom.js"); ok {
		tags = append(tags, `<script defer src="/custom.js?v=`+v+`" data-ui-override></script>`)
	}
	if len(tags) == 0 {
		return html
	}
	return strings.Replace(html, "</head>", strings.Join(tags, "\n    ")+"\n  </head>", 1)
}
