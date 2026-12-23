package main

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"
)

var snapshot string

func binary(name string) string {
	path := filepath.Join(os.Getenv("ProgramFiles"), "Wireshark", name+".exe")
	if filepath.IsAbs(path) {
		if _, e := os.Stat(path); e == nil {
			return path
		}
	}
	return name
}

type stream struct {
	Snap                   int
	Seconds                float64
	started                time.Time
	State, Device, Message string
	Frames                 int
	Bytes                  int64
	Data                   []byte
	cancel                 context.CancelFunc
	done                   chan struct{}
}

var live = stream{State: "Idle"}
var guard sync.Mutex

type Summary struct {
	Date   string
	Frames int
	Bytes  int64
}

func interfaces() ([]string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	out, e := exec.CommandContext(ctx, binary("dumpcap"), "-D").Output()
	if e != nil {
		return nil, errors.New("Cannot list interfaces. Check Wireshark dumpcap, Npcap on Windows and capture permissions.")
	}
	list := []string{}
	for _, s := range strings.Split(string(out), "\n") {
		s = strings.TrimSpace(s)
		if strings.Contains(s, ". ") {
			list = append(list, s)
		}
	}
	return list, nil
}
func halt(state string) {
	guard.Lock()
	cancel, done := live.cancel, live.done
	if cancel != nil {
		cancel()
	}
	guard.Unlock()
	if done != nil {
		<-done
	}
	guard.Lock()
	live.State = state
	guard.Unlock()
}
func readFrames(ctx context.Context, r io.Reader) string {
	header := make([]byte, 24)
	if _, e := io.ReadFull(r, header); e != nil {
		return "Capture could not start. Check interface permissions."
	}
	u := binaryLE
	magic := u(header)
	if magic == 0x0a0d0d0a {
		return "Received PCAPNG instead of classic PCAP. Check dumpcap version under Diagnostics."
	}
	if magic != 0xa1b2c3d4 && magic != 0xa1b23c4d {
		return fmt.Sprintf("Unknown PCAP signature %08x", magic)
	}
	link := u(header[20:]) & 65535
	if !slices.Contains([]uint32{0, 1, 12, 101, 108, 113, 228, 229, 276}, link) {
		return fmt.Sprintf("Unsupported link type %d. Select a different interface.", link)
	}
	guard.Lock()
	if len(live.Data) == 0 {
		live.Data = header
	} else if !bytes.Equal(live.Data[:24], header) {
		guard.Unlock()
		return "Interface format changed"
	}
	guard.Unlock()
	for ctx.Err() == nil {
		h := make([]byte, 16)
		if _, e := io.ReadFull(r, h); e != nil {
			return "Capture ended. Check the interface or start again."
		}
		n := u(h[8:])
		if n > 1536 || live.Snap > 0 && n > uint32(live.Snap) {
			return "Unexpected frame length"
		}
		b := make([]byte, n)
		if _, e := io.ReadFull(r, b); e != nil {
			return "Truncated capture stream"
		}
		guard.Lock()
		live.Data = append(live.Data, h...)
		live.Data = append(live.Data, b...)
		live.Frames++
		live.Bytes += int64(u(h[12:]))
		limit := live.Frames >= 5000
		guard.Unlock()
		if limit {
			return "5,000-frame limit reached. Save this session before starting another."
		}
	}
	return ""
}
func binaryLE(b []byte) uint32 {
	return uint32(b[0]) | uint32(b[1])<<8 | uint32(b[2])<<16 | uint32(b[3])<<24
}
func begin(device string, resume bool, snap int) error {
	list, e := interfaces()
	if e != nil {
		return e
	}
	if !slices.Contains(list, device) {
		return errors.New("Interface changed. Refresh the list.")
	}
	guard.Lock()
	defer guard.Unlock()
	if live.State == "Running" || resume && live.State != "Paused" {
		return errors.New("Check capture state")
	}
	if resume {
		snap = live.Snap
	}
	if snap == 0 {
		snap = 256
	}
	if !slices.Contains([]int{96, 256, 512, 1536}, snap) {
		return errors.New("Invalid capture size")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Minute)
	hc, finish := context.WithTimeout(ctx, 3*time.Second)
	help, _ := exec.CommandContext(hc, binary("dumpcap"), "-h").CombinedOutput()
	finish()
	format := []string{"-F", "pcap"}
	if !bytes.Contains(help, []byte("-F")) && bytes.Contains(help, []byte("-P")) {
		format = []string{"-P"}
	}
	args := append(format, "-q", "-p", "-f", "not (tcp port 47839 and host 127.0.0.1)", "-s", strconv.Itoa(snap), "-i", strings.SplitN(device, ". ", 2)[0], "-w", "-")
	cmd := exec.CommandContext(ctx, binary("dumpcap"), args...)
	pipe, e := cmd.StdoutPipe()
	if e != nil {
		cancel()
		return e
	}
	if e = cmd.Start(); e != nil {
		cancel()
		return e
	}
	if !resume {
		live = stream{Device: device, Snap: snap}
	}
	done := make(chan struct{})
	live.started = time.Now()
	live.State = "Running"
	live.cancel = cancel
	live.done = done
	live.Message = ""
	go func() {
		defer close(done)
		msg := readFrames(ctx, pipe)
		reason := ctx.Err()
		cancel()
		cmd.Wait()
		guard.Lock()
		defer guard.Unlock()
		if reason == context.DeadlineExceeded {
			msg = "30 minute segment limit reached"
		} else if reason != nil {
			msg = ""
		}
		live.Seconds += time.Since(live.started).Seconds()
		live.Message = msg
		live.State = "Stopped"
	}()
	return nil
}
func tools(q Request) (any, error) {
	guard.Lock()
	state, dev := live.State, live.Device
	guard.Unlock()
	switch q.Action {
	case "interfaces":
		return interfaces()
	case "capture", "resume":
		if q.Action == "resume" {
			q.Device = dev
		}
		if e := begin(q.Device, q.Action == "resume", q.Snap); e != nil {
			return nil, e
		}
	case "pause":
		if state == "Running" {
			halt("Paused")
		}
	case "stop":
		halt("Stopped")
	case "open":
		// Never hold guard across disk I/O or an external program launch.
		guard.Lock()
		frames := live.Frames
		data := bytes.Clone(live.Data)
		guard.Unlock()
		if frames == 0 {
			return nil, errors.New("No captured frames")
		}
		if snapshot == "" {
			dir, e := os.MkdirTemp("", "network-studio-")
			if e != nil {
				return nil, e
			}
			snapshot = dir
		}
		f, e := os.CreateTemp(snapshot, "capture-*.pcap")
		if e != nil {
			return nil, e
		}
		path := f.Name()
		_, writeErr := f.Write(data)
		closeErr := f.Close()
		if writeErr != nil || closeErr != nil {
			os.Remove(path)
			return nil, errors.Join(writeErr, closeErr)
		}
		if e = launchViewer(path); e != nil {
			os.Remove(path)
			return nil, e
		}
		return frames, nil
	}
	guard.Lock()
	defer guard.Unlock()
	v := live
	if v.State == "Running" {
		v.Seconds += time.Since(v.started).Seconds()
	}
	if q.Action == "poll" && q.Choice == live.Frames {
		v.Data = nil
	} else {
		v.Data = bytes.Clone(live.Data)
	}
	return v, nil
}

var launchViewer = func(path string) error {
	cmd := exec.Command(binary("wireshark"), "-r", path)
	if err := cmd.Start(); err != nil {
		return err
	}
	go cmd.Wait()
	return nil
}

func cleanup() {
	halt("Idle")
	guard.Lock()
	live = stream{State: "Idle"}
	guard.Unlock()
	if snapshot != "" {
		os.RemoveAll(snapshot)
		snapshot = ""
	}
}
