package main

import (
	"encoding/json"
	"testing"
)

func TestTraining(t *testing.T) {
	before := db
	defer func() { db = before }()
	learner := &Account{UID: "student"}
	teacher := &Account{UID: "teacher", Admin: true}
	db = State{Accounts: map[string]*Account{"student": learner}}
	out := map[string]any{}
	assign := Request{Action: "assignLab", ID: "student", UID: "student", Lab: "OSPF", Title: "Area", Instructions: "Observe the Hello."}
	if train(learner, assign, out) == nil {
		t.Fatal("learner assigned a task")
	}
	if train(teacher, assign, out) != nil {
		t.Fatal("assignment")
	}
	if len(course) != 8 {
		t.Fatal("catalog")
	}
	for _, l := range course {
		q := Request{Action: "gradeLab", Lab: l.ID, Choice: l.Correct}
		for _, question := range l.Questions {
			q.Answers = append(q.Answers, question.Key)
		}
		if l.ID == "OSPF" {
			q.ID = "previous"
			if train(learner, q, out) == nil {
				t.Fatal("accepted old assignment")
			}
			q.ID = learner.Task.ID
		}
		preview := q
		preview.ID = ""
		if train(teacher, preview, out) != nil || teacher.Results != nil {
			t.Fatal("instructor preview")
		}
		if train(learner, q, out) != nil || out["points"] != 2 {
			t.Fatal("grade", l.ID)
		}
		q.Answers[0] = (q.Answers[0] + 1) % 3
		if train(learner, q, out) != nil || out["points"] != 1 {
			t.Fatal("retry")
		}
	}
	b, _ := json.Marshal(db)
	var saved State
	if json.Unmarshal(b, &saved) != nil {
		t.Fatal("persist")
	}
	a := saved.Accounts["student"]
	if !a.Completed || a.Results["OSPF"].Score != 2 || a.Results["OSPF"].Attempts != 2 {
		t.Fatal("progress")
	}
}
