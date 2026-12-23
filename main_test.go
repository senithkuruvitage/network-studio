package main

import (
	"encoding/json"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestRules(t *testing.T) {
	var rules []Protocol
	if json.Unmarshal(seed, &rules) != nil || len(rules) != 14 {
		t.Fatal("invalid defaults")
	}
	for j, r := range rules {
		if !valid(r) {
			t.Fatal(r)
		}
		for _, v := range rules[:j] {
			if overlap(r, v) {
				t.Fatal("overlap")
			}
		}
	}
	if valid(Protocol{Name: "BAD", Kind: "IP", Number: 256}) {
		t.Fatal("accepted invalid IP number")
	}
}
func TestRoles(t *testing.T) {
	file = filepath.Join(t.TempDir(), "data.json")
	secret = "temporary"
	host = "localhost"
	db = State{Accounts: map[string]*Account{"admin": {Admin: true}, "user": {}}}
	for n := range db.Accounts {
		sessions[n] = Session{n, time.Now().Add(time.Hour)}
	}
	call := func(n, q string) string {
		r := httptest.NewRequest("POST", "http://localhost/api", strings.NewReader(q))
		r.Header.Set("Origin", "http://localhost")
		r.Header.Set("X-Local", secret)
		r.Header.Set("X-Session", n)
		w := httptest.NewRecorder()
		api(w, r)
		return w.Body.String()
	}
	for _, op := range []string{"keepCapture", "readCapture", "deleteCapture", "restoreWorkspace", "deleteUser", "newLesson", "removeLesson", "assignLab", "clearLab"} {
		if !strings.Contains(call("user", `{"Action":"`+op+`"}`), "Administrator access required") {
			t.Fatal(op)
		}
	}
	db.Events = []Event{{Actor: "user", Action: "login"}, {Subject: "user", Action: "create"}, {Actor: "user", Action: "login failed"}}
	if !migrateAccounts() || migrateAccounts() || db.Events[0].UID != db.Accounts["user"].UID || db.Events[2].UID != "" {
		t.Fatal("legacy attribution")
	}
	uid := db.Accounts["user"].UID
	call("admin", `{"Action":"deleteUser","Name":"admin","ID":"admin","UID":"`+db.Accounts["admin"].UID+`"}`)
	if db.Accounts["admin"] == nil {
		t.Fatal("removed administrator")
	}
	call("admin", `{"Action":"deleteUser","Name":"wrong","ID":"user","UID":"`+uid+`"}`)
	if db.Accounts["user"] == nil {
		t.Fatal("missing confirmation")
	}
	remove := `{"Action":"deleteUser","ID":"user","Name":"user","UID":"` + uid + `"}`
	call("admin", remove)
	if _, ok := sessions["user"]; ok || db.Accounts["user"] != nil || db.Events[0].Action != "deleteUser" || db.Events[1].UID != uid {
		t.Fatal("account removal")
	}
	db.Accounts["user"] = &Account{UID: "different"}
	sessions["user"] = Session{"user", time.Now().Add(time.Hour)}
	call("admin", remove)
	if db.Accounts["user"] == nil {
		t.Fatal("stale removal")
	}
	add := `{"Action":"add","Item":{"Name":"TEST","Kind":"UDP","Number":11000}}`
	if !strings.Contains(call("user", add), "Administrator access required") {
		t.Fatal("role check")
	}
	if !strings.Contains(call("admin", add), "TEST") {
		t.Fatal("admin add")
	}
	if !strings.Contains(call("admin", add), "already exists") {
		t.Fatal("duplicate")
	}
	if !strings.Contains(call("admin", `{"Action":"restoreWorkspace","Rules":[{"Name":"bad","Kind":"IP","Number":900}],"Archived":[]}`), "Invalid rule") || db.Protocols[0].Name != "TEST" {
		t.Fatal("invalid restore modified rules")
	}
	id := db.Protocols[0].ID
	call("admin", `{"Action":"remove","ID":"`+id+`"}`)
	if len(db.Protocols) != 0 || len(db.Archive) != 1 {
		t.Fatal("remove")
	}
	call("admin", `{"Action":"restore","ID":"`+id+`"}`)
	if len(db.Protocols) != 1 {
		t.Fatal("restore")
	}
}
