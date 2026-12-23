package main

import (
	"bytes"
	"os"
	"testing"
	"time"
)

func TestViewerDoesNotBlockStop(t *testing.T) {
	old := launchViewer
	defer func() { launchViewer = old; cleanup() }()
	live = stream{State: "Running", Frames: 1, Data: []byte{1}}
	var paths []string
	launchViewer = func(path string) error {
		if !guard.TryLock() {
			t.Error("viewer called with capture locked")
		} else {
			guard.Unlock()
		}
		paths = append(paths, path)
		return nil
	}
	done := make(chan error, 1)
	go func() {
		for _, action := range []string{"open", "stop", "open", "poll"} {
			if _, err := tools(Request{Action: action}); err != nil {
				done <- err
				return
			}
		}
		done <- nil
	}()
	select {
	case err := <-done:
		if err != nil {
			t.Fatal(err)
		}
	case <-time.After(2 * time.Second):
		panic("capture deadlock")
	}
	if live.State != "Stopped" || len(paths) != 2 || paths[0] == paths[1] {
		t.Fatal(live.State, paths)
	}
	for _, path := range paths {
		b, e := os.ReadFile(path)
		if e != nil || !bytes.Equal(b, live.Data) {
			t.Fatal("snapshot mismatch")
		}
	}
}
