package main

import (
	"context"
	"os/exec"
	"runtime"
	"strings"
	"time"
)

type Event struct{ At, Actor, Action, Subject, UID string }

func record(actor, action, subject string) {
	ev := Event{At: time.Now().Format(time.RFC3339), Actor: actor, Action: action, Subject: subject}
	if a := db.Accounts[actor]; a != nil {
		ev.UID = a.UID
	}
	db.Events = append([]Event{ev}, db.Events...)
	if len(db.Events) > 250 {
		db.Events = db.Events[:250]
	}
}
func diagnostics() map[string]string {
	out := map[string]string{"System": runtime.GOOS + " / " + runtime.GOARCH, "Network Studio": "1.3.0", "Capture format": "Classic PCAP · 96–1536 B snapshots"}
	for _, b := range []string{"dumpcap", "wireshark", "ping"} {
		_, e := exec.LookPath(binary(b))
		out[b] = "Available"
		if e != nil {
			out[b] = "Not found"
		}
	}
	return out
}
func pingLocal() string {
	ctx, cancel := context.WithTimeout(context.Background(), 7*time.Second)
	defer cancel()
	count := "-c"
	if runtime.GOOS == "windows" {
		count = "-n"
	}
	b, e := exec.CommandContext(ctx, "ping", count, "3", "127.0.0.1").CombinedOutput()
	if e != nil {
		return "Loopback ping failed: " + e.Error() + "\n" + string(b)
	}
	return strings.TrimSpace(string(b))
}

var owner string
