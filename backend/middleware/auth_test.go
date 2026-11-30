package middleware

import "testing"

func TestBucketFromBrowsePath(t *testing.T) {
	for in, want := range map[string]string{
		"/browse/photos":             "photos",
		"/browse/photos/a/b.txt":     "photos",
		"/browse/my%20bucket/x":      "my bucket",
		"/archive/photos":            "photos",
		"/archive/photos/0123abcdef": "photos",
		"/browse/":                   "",
		"/archive/":                  "",
	} {
		if got := bucketFromBrowsePath(in); got != want {
			t.Errorf("bucketFromBrowsePath(%q) = %q, want %q", in, got, want)
		}
	}
}
