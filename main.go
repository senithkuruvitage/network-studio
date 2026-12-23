package main

import (
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"slices"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

//go:embed web/*
var ui embed.FS

//go:embed protocols.json
var seed []byte

type Protocol struct {
	ID, Name, Kind string
	Number         int
}
type Account struct {
	Results                  map[string]LabResult
	Task                     *Assignment
	Completed                bool
	UID                      string
	Salt, Hash               string
	Admin, Disabled, Capture bool
	Display                  string
}
type State struct {
	Lessons   []Assignment
	Accounts  map[string]*Account
	Protocols []Protocol
	Archive   []Protocol
	History   []Summary
	Events    []Event
}
type Request struct {
	Lab, Title, Instructions                    string
	Answers                                     []int
	UID                                         string
	Action, Name, Password, ID, Device, Current string
	Item                                        Protocol
	Rules, Archived                             []Protocol
	Choice, Snap                                int
}
type Session struct {
	Name  string
	Until time.Time
}

var db State
var file, host, secret string
var uiConnected atomic.Bool

type attempt struct {
	failures int
	until    time.Time
}

var attempts = map[string]attempt{}
var sessions = map[string]Session{}
var mu sync.Mutex
var pulse atomic.Int64
var userRE = regexp.MustCompile("^[a-z0-9._-]{3,32}$")

func hash(password, salt string) string {
	b, e := pbkdf2.Key(sha256.New, password, []byte(salt), 600000, 32)
	if e != nil {
		panic(e)
	}
	return fmt.Sprintf("%x", b)
}
func save() error {
	b, e := json.Marshal(db)
	if e != nil {
		return e
	}
	f, e := os.CreateTemp(filepath.Dir(file), "state-*")
	if e != nil {
		return e
	}
	defer os.Remove(f.Name())
	_, e = f.Write(b)
	err := f.Close()
	if e != nil {
		return e
	}
	if err != nil {
		return err
	}
	return os.Rename(f.Name(), file)
}
func valid(i Protocol) bool {
	if !regexp.MustCompile("^[A-Za-z0-9._-]{1,24}$").MatchString(i.Name) {
		return false
	}
	if i.Kind == "IP" {
		return i.Number >= 0 && i.Number <= 255
	}
	return (i.Kind == "TCP" || i.Kind == "UDP" || i.Kind == "BOTH") && i.Number > 0 && i.Number <= 65535
}
func overlap(a, b Protocol) bool {
	return a.Number == b.Number && (a.Kind == b.Kind || a.Kind == "BOTH" && b.Kind != "IP" || b.Kind == "BOTH" && a.Kind != "IP")
}
func api(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	fail := func(s string) { json.NewEncoder(w).Encode(map[string]string{"error": s}) }
	if r.Method != "POST" || r.Header.Get("X-Local") != secret || r.Header.Get("Origin") != "http://"+host {
		http.Error(w, "Denied", 403)
		return
	}
	uiConnected.Store(true)
	pulse.Store(time.Now().Unix())
	var q Request
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 262144)).Decode(&q) != nil {
		fail("Invalid input")
		return
	}
	mu.Lock()
	defer mu.Unlock()
	key := r.Header.Get("X-Session")
	s := sessions[key]
	u := db.Accounts[s.Name]
	if time.Now().After(s.Until) {
		if owner == key && key != "" {
			cleanup()
			owner = ""
		}
		delete(sessions, key)
		u = nil
	}
	result := map[string]any{}
	name := strings.ToLower(strings.TrimSpace(q.Name))
	admin := u != nil && u.Admin
	old, _ := json.Marshal(db)
	dirty := false
	switch q.Action {
	case "quit":
		fmt.Fprint(w, "{}")
		go func() { time.Sleep(400 * time.Millisecond); mu.Lock(); cleanup(); os.Exit(0) }()
		return
	case "closing":
		pulse.Store(time.Now().Unix() - 176)
		fmt.Fprint(w, "{}")
		return
	case "ping":
		json.NewEncoder(w).Encode(map[string]bool{"revoked": key != "" && u == nil})
		return
	case "state":
	case "setup", "create":
		first := len(db.Accounts) == 0
		if !(first && q.Action == "setup" || admin && q.Action == "create") {
			fail("Administrator access required")
			return
		}
		if !userRE.MatchString(name) || db.Accounts[name] != nil || len(q.Password) < 12 || len(q.Password) > 256 {
			fail("Choose a unique 3–32 character username (letters, digits, . _ -) and a password of 12–256 bytes.")
			return
		}
		salt := rand.Text()
		db.Accounts[name] = &Account{UID: rand.Text(), Salt: salt, Hash: hash(q.Password, salt), Admin: first}
		dirty = true
	case "login":
		a := db.Accounts[name]
		limit := attempts[name]
		if limit.failures >= 5 && time.Now().Before(limit.until) {
			fail("Too many attempts. Try again in one minute.")
			return
		}
		if a == nil || a.Disabled || subtle.ConstantTimeCompare([]byte(a.Hash), []byte(hash(q.Password, a.Salt))) != 1 {
			if userRE.MatchString(name) {
				if a != nil {
					if time.Now().After(limit.until) {
						limit.failures = 0
					}
					attempts[name] = attempt{limit.failures + 1, time.Now().Add(time.Minute)}
				}
				record(name, "login failed", "Local workspace")
				_ = save()
			}
			fail("Check your username and password.")
			return
		}
		delete(attempts, name)
		key = rand.Text()
		s = Session{name, time.Now().Add(4 * time.Hour)}
		sessions[key] = s
		u = a
		admin = u.Admin
		result["token"] = key
		dirty = true
	case "logout":

		if owner == key && key != "" {
			cleanup()
			owner = ""
		}
		delete(sessions, key)
		u = nil
	default:
		if u == nil {
			fail("Sign in again to continue.")
			return
		}
		{
			captureOp := slices.Contains([]string{"interfaces", "capture", "open", "pause", "resume", "stop", "poll"}, q.Action)
			self := slices.Contains([]string{"profile", "change", "diagnose", "metrics", "loopback", "gradeLab", "practice"}, q.Action)
			if !admin && !self && !(u.Capture && captureOp) {
				fail("Administrator access required")
				return
			}
			switch q.Action {
			case "gradeLab", "assignLab", "clearLab", "newLesson", "removeLesson":
				if err := train(u, q, result); err != nil {
					fail(err.Error())
					return
				}
				dirty = q.Action != "gradeLab" || !admin
			case "keepCapture", "readCapture", "deleteCapture":
				var err error
				if q.Action == "keepCapture" {
					q.ID, err = saveRecording(key)
					result["data"] = q.ID
				} else {
					result["data"], err = storedCapture(q.ID, q.Action == "deleteCapture")
				}
				if err != nil {
					fail(err.Error())
					return
				}
				dirty = true
			case "profile":
				d := strings.TrimSpace(q.Name)
				if len(d) > 64 {
					fail("Use a shorter display name")
					return
				}
				u.Display = d
				dirty = true
			case "change":
				if len(q.Password) < 12 || len(q.Password) > 256 || subtle.ConstantTimeCompare([]byte(u.Hash), []byte(hash(q.Current, u.Salt))) != 1 {
					fail("Check current password and use 12–256 bytes for the new one.")
					return
				}
				u.Salt = rand.Text()
				u.Hash = hash(q.Password, u.Salt)
				for k, t := range sessions {
					if t.Name == s.Name && k != key {
						delete(sessions, k)
					}
				}
				dirty = true
			case "metrics":
				result["data"] = resourceSample()
			case "diagnose":
				result["data"] = diagnostics()
			case "practice":
				test, err := practice(q.Lab)
				if err != nil {
					fail(err.Error())
					return
				}
				result["data"] = test
			case "loopback":
				mu.Unlock()
				answer := pingLocal()
				mu.Lock()
				if _, ok := sessions[key]; !ok {
					fail("Sign in again to continue.")
					return
				}
				result["data"] = answer
			case "grant":
				target := db.Accounts[q.ID]
				if target == nil || target.Admin {
					fail("Select a user")
					return
				}
				target.Capture = !target.Capture
				for k, t := range sessions {
					if t.Name == q.ID {
						if owner == k {
							cleanup()
							owner = ""
						}
						delete(sessions, k)
					}
				}
				dirty = true
			case "restoreWorkspace":
				if q.Rules == nil || q.Archived == nil {
					fail("Missing rule lists")
					return
				}
				all := append(slices.Clone(q.Rules), q.Archived...)
				for i, item := range all {
					if !valid(item) {
						fail("Invalid rule in backup")
						return
					}
					for _, previous := range all[:i] {
						if strings.EqualFold(previous.Name, item.Name) || overlap(previous, item) {
							fail("Conflicting rules")
							return
						}
					}
					all[i].ID = rand.Text()
				}
				db.Protocols = slices.Clone(all[:len(q.Rules)])
				db.Archive = slices.Clone(all[len(q.Rules):])
				dirty = true
			case "add":
				i := q.Item
				if !valid(i) {
					fail("Enter a valid protocol name and port or IP protocol number.")
					return
				}
				for _, l := range append(db.Protocols, db.Archive...) {
					if strings.EqualFold(l.Name, i.Name) || overlap(l, i) {
						fail("Name or rule already exists. Check archived protocols.")
						return
					}
				}
				i.ID = rand.Text()
				db.Protocols = append(db.Protocols, i)
				dirty = true
			case "remove", "restore":
				a, b := &db.Protocols, &db.Archive
				if q.Action == "restore" {
					a, b = b, a
				}
				for j, i := range *a {
					if i.ID == q.ID {
						*b = append(*b, i)
						*a = append((*a)[:j], (*a)[j+1:]...)
						dirty = true
						break
					}
				}
			case "rename", "password", "toggle", "deleteUser":
				target := db.Accounts[q.ID]
				if target == nil || target.Admin {
					fail("Select a user account")
					return
				}
				switch q.Action {
				case "deleteUser":
					if target.UID == "" || target.UID != q.UID || q.Name != q.ID {
						fail("Account changed or username did not match. Refresh Users and try again.")
						return
					}
					delete(db.Accounts, q.ID)
					delete(attempts, q.ID)
				case "rename":
					if !userRE.MatchString(name) || db.Accounts[name] != nil {
						fail("Choose a unique valid username")
						return
					}
					delete(db.Accounts, q.ID)
					db.Accounts[name] = target
				case "password":
					if len(q.Password) < 12 || len(q.Password) > 256 {
						fail("Use 12–256 bytes")
						return
					}
					target.Salt = rand.Text()
					target.Hash = hash(q.Password, target.Salt)
				case "toggle":
					target.Disabled = !target.Disabled
				}
				for k, t := range sessions {
					if t.Name == q.ID {
						if owner == k {
							cleanup()
							owner = ""
						}
						delete(sessions, k)
					}
				}
				dirty = true
			case "interfaces", "capture", "open", "pause", "resume", "poll", "stop":
				if owner != "" && time.Now().After(sessions[owner].Until) {
					cleanup()
					owner = ""
				}
				if owner != "" && owner != key && q.Action != "interfaces" {
					if q.Action == "poll" {
						result["data"] = stream{State: "Idle"}
						break
					}
					fail("A different signed-in account owns this capture. Sign out of its session first.")
					return
				}
				if owner == "" && q.Action != "interfaces" && q.Action != "capture" && q.Action != "poll" {
					fail("Start a capture first.")
					return
				}
				v, e := tools(q)
				if e != nil {
					fail(e.Error())
					return
				}
				result["data"] = v
				if q.Action == "capture" {
					owner = key
				}
				if q.Action == "stop" {
					c := v.(stream)
					db.History = append([]Summary{{time.Now().Format(time.RFC3339), c.Frames, c.Bytes}}, db.History...)
					if len(db.History) > 30 {
						db.History = db.History[:30]
					}
					dirty = true
				}
			default:
				fail("Unknown action")
				return
			}
		}
	}
	if dirty || slices.Contains([]string{"logout", "capture", "pause", "resume", "open", "loopback"}, q.Action) {
		subject := "Local workspace"
		switch q.Action {
		case "capture", "pause", "resume", "open", "stop":
			guard.Lock()
			subject = live.Device
			guard.Unlock()
		case "profile", "change", "login", "logout":
			subject = s.Name
		case "loopback":
			subject = "127.0.0.1"
		case "gradeLab":
			subject = q.Lab
		case "assignLab", "clearLab":
			subject = q.ID
		case "setup", "create":
			subject = name
		case "keepCapture", "readCapture", "deleteCapture", "deleteUser", "toggle", "password", "rename", "grant", "remove", "restore":
			subject = q.ID
		case "add":
			subject = q.Item.Name
		}
		actor := s.Name
		if actor == "" {
			actor = name
		}
		record(actor, q.Action, subject)
		if save() != nil {
			db = State{}
			json.Unmarshal(old, &db)
			fail("Could not save local data.")
			return
		}
	}
	result["first"] = len(db.Accounts) == 0
	if u != nil {
		if q.Action != "poll" {
			result["training"] = trainingView(u)
			result["lessons"] = db.Lessons
			if admin {
				class := map[string]any{}
				for n, a := range db.Accounts {
					if !a.Admin {
						class[n] = trainingView(a)
					}
				}
				result["classroom"] = class
			}
		}
		result["name"] = s.Name
		result["uid"] = u.UID
		result["admin"] = admin
		result["display"] = u.Display
		result["canCapture"] = admin || u.Capture
		result["protocols"] = db.Protocols
		if admin {
			result["archive"] = db.Archive
			result["history"] = db.History
			if q.Action != "poll" {
				list, err := recordings()
				result["recordings"] = list
				result["storageError"] = err != nil
			}
			result["events"] = db.Events
			ids := map[string]string{}
			result["userIDs"] = ids
			grants := map[string]bool{}
			result["grants"] = grants
			disabled := map[string]bool{}
			result["disabled"] = disabled
			counts := []string{}
			for n, a := range db.Accounts {
				if !a.Admin {
					ids[n] = a.UID
					disabled[n] = a.Disabled
					grants[n] = a.Capture
					counts = append(counts, n)
				}
			}
			result["users"] = counts
		}
	}
	json.NewEncoder(w).Encode(result)
}

// Attach legacy events only within the current username's known lifetime.
// A rename in the old log does not identify the destination username.
func migrateAccounts() bool {
	changed := false
	for name, a := range db.Accounts {
		if a.UID != "" {
			continue
		}
		a.UID = rand.Text()
		changed = true
		for i := range db.Events {
			e := &db.Events[i]
			if e.Subject == name && (e.Action == "create" || e.Action == "rename" || e.Action == "deleteUser") {
				break
			}
			if e.Actor == name && e.UID == "" {
				e.UID = a.UID
			}
		}
	}
	return changed
}

func start() error {
	dir, e := os.UserConfigDir()
	if e != nil {
		return e
	}
	dir = filepath.Join(dir, "Network Studio")
	if e = os.MkdirAll(dir, 0700); e != nil {
		return e
	}
	file = filepath.Join(dir, "state.json")
	raw, e := os.ReadFile(file)
	if errors.Is(e, os.ErrNotExist) {
		db.Accounts = map[string]*Account{}
		e = json.Unmarshal(seed, &db.Protocols)
	} else if e == nil {
		e = json.Unmarshal(raw, &db)
	}
	if e != nil {
		return e
	}
	// Stable local lock prevents simultaneous writers.
	lock, e := net.Listen("tcp4", "127.0.0.1:47839")
	// An earlier window can take five seconds to finish its closing heartbeat.
	for attempt := 0; runtime.GOOS == "linux" && e != nil && attempt < 11; attempt++ {
		time.Sleep(500 * time.Millisecond)
		lock, e = net.Listen("tcp4", "127.0.0.1:47839")
	}
	if e != nil {
		return errors.New("Local port 47839 is busy. Close earlier versions with Exit app. If a window failed to open, wait 3 minutes and try again.")
	}
	defer lock.Close()
	if migrateAccounts() {
		if err := save(); err != nil {
			return err
		}
	}
	host = lock.Addr().String()
	secret = rand.Text()
	sub, _ := fs.Sub(ui, "web")
	mux := http.NewServeMux()
	mux.Handle("/", http.FileServer(http.FS(sub)))
	mux.HandleFunc("/api", api)
	srv := http.Server{ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host {
			http.Error(w, "Denied", 403)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
		mux.ServeHTTP(w, r)
	})}
	pulse.Store(time.Now().Unix())
	go func() {
		for {
			time.Sleep(time.Second)
			if time.Now().Unix()-pulse.Load() > 180 {
				srv.Close()
				return
			}
		}
	}()
	url := "http://" + host + "/#" + secret
	fmt.Println("Network Studio · open locally", url)
	if os.Getenv("NETWORK_STUDIO_TEST") == "" {
		if runtime.GOOS == "windows" {
			for _, p := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
				path := filepath.Join(os.Getenv(p), "Microsoft/Edge/Application/msedge.exe")
				if filepath.IsAbs(path) && exec.Command(path, "--app="+url).Start() == nil {
					return srv.Serve(lock)
				}
			}
			exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url).Start()
		} else {
			go func() {
				if !openDesktop(url, &uiConnected) && !uiConnected.Load() {
					showError("No browser connected to Network Studio. Check that Firefox, Chrome or Chromium opens normally, then try again. For the default browser, run network-studio --browser.")
					if !uiConnected.Load() {
						srv.Close()
					}
				}
			}()
		}
	}
	return srv.Serve(lock)
}
func openDesktop(url string, ready *atomic.Bool) bool {
	commands := [][]string{{"xdg-open", url}, {"gio", "open", url}, {"firefox", "--new-window", url}}
	if len(os.Args) < 2 || os.Args[1] != "--browser" {
		for _, name := range []string{"chromium-browser", "chromium", "google-chrome-stable", "google-chrome"} {
			commands = append([][]string{{name, "--app=" + url}}, commands...)
		}
	}
	for _, args := range commands {
		if ready.Load() {
			return true
		}
		cmd := exec.Command(args[0], args[1:]...)
		if cmd.Start() != nil {
			continue
		}
		done := make(chan error, 1)
		go func() { done <- cmd.Wait() }()
		for i := 0; i < 120 && !ready.Load(); i++ {
			select {
			case err := <-done:
				if err != nil {
					i = 120
				}
			case <-time.After(100 * time.Millisecond):
			}
		}
	}
	return ready.Load()
}
func main() {
	defer cleanup()
	if e := start(); e != nil && e != http.ErrServerClosed {
		fmt.Println(e)
		showError(e.Error())
	}
}
