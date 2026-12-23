package main

import (
	"strings"
	"testing"
)

func TestLocalExercises(t *testing.T) {
	for _, name := range []string{"tcp", "udp", "ipv6", "http", "https"} {
		t.Run(name, func(t *testing.T) {
			r, e := practice(name)
			if e != nil {
				t.Fatal(e)
			}
			if r.Port < 1 || r.Summary == "" || !strings.Contains(r.Filter, "port=") {
				t.Fatal(r)
			}
			t.Log(r)
		})
	}
	if _, err := practice("https://example.com"); err == nil {
		t.Fatal("unexpected target accepted")
	}
}
