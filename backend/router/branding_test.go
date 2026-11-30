package router

import (
	"khairul169/garage-webui/ui"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestSanitizeBranding(t *testing.T) {
	dir := t.TempDir()
	os.WriteFile(filepath.Join(dir, "seal.png"), []byte("png"), 0o644)
	o := ui.Overrides{Dir: dir}
	var warnings []string

	got := sanitizeBranding(Branding{
		Title:         "  Build Server  ",
		Logo:          "seal.png",
		PanelImage:    "https://example.com/bg.jpg",
		PanelNoteLogo: "missing.png",
		PanelColor:    "#0f1d5c",
		Accent:        "red; background:url(x)",
		Notice:        strings.Repeat("a", 600),
		Theme:         "purple",
	}, o, func(m string) { warnings = append(warnings, m) })

	if got.Title != "Build Server" {
		t.Errorf("title = %q", got.Title)
	}
	if got.Logo != "/seal.png" || got.PanelImage != "https://example.com/bg.jpg" || got.PanelNoteLogo != "" {
		t.Errorf("images = %q %q %q", got.Logo, got.PanelImage, got.PanelNoteLogo)
	}
	if got.PanelColor != "#0f1d5c" || got.Accent != "" {
		t.Errorf("colors = %q %q", got.PanelColor, got.Accent)
	}
	if len([]rune(got.Notice)) != 500 {
		t.Errorf("notice length = %d", len(got.Notice))
	}
	if got.Theme != "" {
		t.Errorf("theme = %q", got.Theme)
	}
	if len(warnings) != 4 {
		t.Errorf("warnings = %v, want 4 (missing image, bad accent, long notice, bad theme)", warnings)
	}
}

func TestSanitizeBrandingColors(t *testing.T) {
	for v, ok := range map[string]bool{
		"#fff": true, "#0f1d5c": true, "#0f1d5c80": true,
		"rgb(15, 29, 92)": true, "oklch(40% 0.1 260)": true, "hsl(230 70% 20% / 0.9)": true,
		"navy": false, "url(x)": false, "#ggg": false, "rgb(1,2,3);color:red": false,
	} {
		got := sanitizeBranding(Branding{Accent: v}, ui.Overrides{}, func(string) {})
		if (got.Accent != "") != ok {
			t.Errorf("accent %q accepted = %v, want %v", v, got.Accent != "", ok)
		}
	}
}

func TestLoadBrandingFallsBackOnBadJSON(t *testing.T) {
	dir := t.TempDir()
	o := ui.Overrides{Dir: dir}
	if got := loadBranding(o); got != (Branding{}) {
		t.Errorf("no file: %+v", got)
	}
	os.WriteFile(filepath.Join(dir, "branding.json"), []byte(`{"title": "A", "unknown": 1}`), 0o644)
	if got := loadBranding(o); got.Title != "A" {
		t.Errorf("valid file: %+v", got)
	}
	os.WriteFile(filepath.Join(dir, "branding.json"), []byte(`{"title": `), 0o644)
	if got := loadBranding(o); got != (Branding{}) {
		t.Errorf("broken file: %+v", got)
	}
}
