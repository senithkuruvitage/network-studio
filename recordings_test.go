package main

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func TestRecordingLifecycle(t *testing.T) {
	file = filepath.Join(t.TempDir(), "state.json")
	owner = "session"
	defer func() { owner = ""; cleanup() }()
	b, err := os.ReadFile("web/sample.bin")
	if err != nil {
		t.Fatal(err)
	}
	live = stream{State: "Stopped", Frames: 184, Data: b}
	if _, err := saveRecording("other"); err == nil {
		t.Fatal("cross-session save")
	}
	id, err := saveRecording(owner)
	if err != nil {
		t.Fatal(err)
	}
	cleanup()
	list, err := recordings()
	if err != nil || len(list) != 1 || list[0].ID != id {
		t.Fatalf("list %v %v", list, err)
	}
	if _, err = storedCapture("../"+id, false); err == nil {
		t.Fatal("accepted path")
	}
	got, err := storedCapture(id, false)
	if err != nil || !bytes.Equal(got, b) {
		t.Fatal("round trip")
	}
	if _, err = storedCapture(id, true); err != nil {
		t.Fatal(err)
	}
	if _, err = storedCapture(id, false); err == nil {
		t.Fatal("deleted recording")
	}
}
