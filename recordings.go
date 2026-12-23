package main

import (
	"crypto/rand"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"time"
)

// A recording is independent of summary retention. No user-supplied path
// ever reaches a file operation. Callers already hold the API mutex.
type recording struct {
	ID, Date string
	Frames   int
	Size     int64
}

var recordingName = regexp.MustCompile("^([1-9][0-9]{0,3})-([A-Z2-7]{26})[.]pcap$")

func recordDir() string { return filepath.Join(filepath.Dir(file), "recordings") }
func recordings() ([]recording, error) {
	entries, err := os.ReadDir(recordDir())
	if os.IsNotExist(err) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var out []recording
	for _, entry := range entries {
		match := recordingName.FindStringSubmatch(entry.Name())
		if match == nil || !entry.Type().IsRegular() {
			continue
		}
		info, err := entry.Info()
		if err != nil {
			return nil, err
		}
		n, _ := strconv.Atoi(match[1])
		out = append(out, recording{entry.Name(), info.ModTime().UTC().Format(time.RFC3339Nano), n, info.Size()})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Date > out[j].Date })
	return out, nil
}
func saveRecording(key string) (string, error) {
	if key == "" || owner != key {
		return "", errors.New("Select your own stopped capture.")
	}
	list, err := recordings()
	if err != nil || len(list) >= 10 {
		return "", errors.New("Check the recordings folder or delete a saved capture. Limit 10.")
	}
	guard.Lock()
	v := live
	guard.Unlock()
	if v.State != "Stopped" || v.Frames < 1 || len(v.Data) < 24 {
		return "", errors.New("Stop a capture with packets first.")
	}
	if err = os.MkdirAll(recordDir(), 0700); err != nil {
		return "", err
	}
	id := fmt.Sprintf("%d-%s.pcap", v.Frames, rand.Text())
	f, err := os.CreateTemp(recordDir(), ".saving-*")
	if err != nil {
		return "", err
	}
	defer os.Remove(f.Name())
	_, err = f.Write(v.Data)
	if err = errors.Join(err, f.Close()); err != nil {
		return "", err
	}
	return id, os.Rename(f.Name(), filepath.Join(recordDir(), id))
}
func storedCapture(id string, remove bool) ([]byte, error) {
	if !recordingName.MatchString(id) {
		return nil, errors.New("Invalid recording.")
	}
	path := filepath.Join(recordDir(), id)
	st, err := os.Lstat(path)
	if err != nil || !st.Mode().IsRegular() {
		return nil, errors.New("Recording unavailable.")
	}
	if remove {
		return nil, os.Remove(path)
	}
	const max = 24 + 5000*(1536+16)
	if st.Size() > max {
		return nil, errors.New("Recording too large.")
	}
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	return io.ReadAll(io.LimitReader(f, max))
}
