package router

import (
	"encoding/json"
	"khairul169/garage-webui/ui"
	"khairul169/garage-webui/utils"
	"log"
	"net/http"
	"os"
	"regexp"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

// Branding customizes the sign-in page. It is read from branding.json in the
// UI override folder (see ui.Overrides); every field is optional, and the
// default look is used when the file is absent or unreadable.
type Branding struct {
	// Browser tab title and the large heading on the brand panel.
	Title string `json:"title,omitempty"`
	// Small uppercase line above the title, e.g. the organization.
	Organization string `json:"organization,omitempty"`
	Description  string `json:"description,omitempty"`
	// Images: a file in the override folder ("seal.png") or an https URL.
	Logo          string `json:"logo,omitempty"`
	PanelImage    string `json:"panelImage,omitempty"`
	PanelNoteLogo string `json:"panelNoteLogo,omitempty"`
	// Brand panel background; text on it is light or dark to match.
	PanelColor string `json:"panelColor,omitempty"`
	PanelNote  string `json:"panelNote,omitempty"`
	// The sign-in form.
	SignInTitle    string `json:"signInTitle,omitempty"`
	SignInSubtitle string `json:"signInSubtitle,omitempty"`
	Notice         string `json:"notice,omitempty"`
	Footer         string `json:"footer,omitempty"`
	// Color of the Sign In button.
	Accent string `json:"accent,omitempty"`
	// "light" or "dark" forces the sign-in page's theme.
	Theme string `json:"theme,omitempty"`
}

var (
	// Plain CSS colors only: hex, or an rgb()/hsl()/oklch() of numbers.
	brandingColor = regexp.MustCompile(`^(#[0-9a-fA-F]{3,8}|(rgb|rgba|hsl|hsla|oklch)\([0-9.,%\s/]+\))$`)

	brandingCache struct {
		sync.Mutex
		modTime time.Time
		size    int64
		value   Branding
	}
)

const brandingMaxText = 500

// loadBranding reads and validates branding.json from the override folder,
// re-reading it only after it changes. Invalid values are dropped (and
// logged once) rather than failing the page.
func loadBranding(o ui.Overrides) Branding {
	file, ok := o.File("branding.json")
	if !ok {
		return Branding{}
	}
	info, err := os.Stat(file)
	if err != nil {
		return Branding{}
	}

	c := &brandingCache
	c.Lock()
	defer c.Unlock()
	if info.ModTime().Equal(c.modTime) && info.Size() == c.size {
		return c.value
	}

	var raw Branding
	data, err := os.ReadFile(file)
	if err == nil {
		err = json.Unmarshal(data, &raw)
	}
	if err != nil {
		log.Printf("Ignoring %s: %v", file, err)
		raw = Branding{}
	}
	c.modTime, c.size = info.ModTime(), info.Size()
	c.value = sanitizeBranding(raw, o, func(msg string) { log.Printf("branding.json: %s", msg) })
	return c.value
}

// sanitizeBranding trims and checks every field; warn reports what was dropped.
func sanitizeBranding(b Branding, o ui.Overrides, warn func(string)) Branding {
	text := func(field, v string) string {
		v = strings.TrimSpace(v)
		if utf8.RuneCountInString(v) > brandingMaxText {
			warn(field + " is longer than 500 characters and was shortened")
			v = string([]rune(v)[:brandingMaxText])
		}
		return v
	}
	color := func(field, v string) string {
		v = strings.TrimSpace(v)
		if v != "" && !brandingColor.MatchString(v) {
			warn(field + " is not a plain CSS color and was ignored")
			return ""
		}
		return v
	}
	image := func(field, v string) string {
		v = strings.TrimSpace(v)
		switch {
		case v == "":
			return ""
		case strings.HasPrefix(v, "https://"):
			return v
		}
		name := strings.TrimPrefix(v, "/")
		if _, ok := o.File(name); !ok {
			warn(field + ": " + v + " is not a file in the override folder or an https URL, and was ignored")
			return ""
		}
		return "/" + name
	}

	out := Branding{
		Title:          text("title", b.Title),
		Organization:   text("organization", b.Organization),
		Description:    text("description", b.Description),
		Logo:           image("logo", b.Logo),
		PanelImage:     image("panelImage", b.PanelImage),
		PanelNoteLogo:  image("panelNoteLogo", b.PanelNoteLogo),
		PanelColor:     color("panelColor", b.PanelColor),
		PanelNote:      text("panelNote", b.PanelNote),
		SignInTitle:    text("signInTitle", b.SignInTitle),
		SignInSubtitle: text("signInSubtitle", b.SignInSubtitle),
		Notice:         text("notice", b.Notice),
		Footer:         text("footer", b.Footer),
		Accent:         color("accent", b.Accent),
	}
	switch t := strings.TrimSpace(b.Theme); t {
	case "", "light", "dark":
		out.Theme = t
	default:
		warn(`theme must be "light" or "dark"; ignored`)
	}
	return out
}

// GetBranding serves the sign-in page customization. It needs no session:
// the sign-in page shows it before anyone is signed in.
func GetBranding(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-cache")
	utils.ResponseSuccess(w, loadBranding(ui.DefaultOverrides()))
}
