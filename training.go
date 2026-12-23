package main

import (
	"crypto/rand"
	"encoding/json"
	"errors"
	"strings"
	"time"
)

type LabResult struct {
	Attempts, Score int
	Last            string
}
type Assignment struct {
	ID, Title, Instructions, Lab string
}
type lesson struct {
	ID        string
	Correct   int
	Questions []struct{ Key int }
}

var course = func() map[string]lesson {
	raw, err := ui.ReadFile("web/lessons.json")
	var list []lesson
	if err != nil || json.Unmarshal(raw, &list) != nil {
		panic("missing training catalog")
	}
	m := map[string]lesson{}
	for _, l := range list {
		m[l.ID] = l
	}
	return m
}()

// Assignments are individual instructor-authored tasks based on a guided lab.
// Progress belongs to the account record, never a reusable username.
func train(u *Account, q Request, out map[string]any) error {
	l, ok := course[q.Lab]
	switch q.Action {
	case "gradeLab":
		if !ok || q.Choice != l.Correct || len(q.Answers) != len(l.Questions) {
			return errors.New("Complete the simulation and questions first.")
		}
		points := 0
		for i, v := range q.Answers {
			if v < 0 || v > 2 {
				return errors.New("Invalid answer.")
			}
			if l.Questions[i].Key == v {
				points++
			}
		}
		if q.ID != "" && (u.Task == nil || q.ID != u.Task.ID || q.Lab != u.Task.Lab) {
			return errors.New("Assignment changed. Reopen Training Studio.")
		}
		out["points"] = points
		if !u.Admin {
			if u.Results == nil {
				u.Results = map[string]LabResult{}
			}
			v := u.Results[l.ID]
			v.Score = max(v.Score, points)
			v.Last = time.Now().UTC().Format(time.RFC3339)
			v.Attempts++
			u.Results[l.ID] = v
			if q.ID != "" && points == len(l.Questions) {
				u.Completed = true
			}
		}
	case "newLesson":
		if !u.Admin || len(db.Lessons) >= 50 {
			return errors.New("Instructor library holds 50 lessons.")
		}
		t, n := strings.TrimSpace(q.Title), strings.TrimSpace(q.Instructions)
		if !ok || len(t) == 0 || len(t) > 160 || len(n) == 0 || len(n) > 3000 {
			return errors.New("Enter a short title and lesson text.")
		}
		db.Lessons = append(db.Lessons, Assignment{rand.Text(), t, n, l.ID})
	case "removeLesson":
		if !u.Admin {
			return errors.New("Instructor access required.")
		}
		for i, v := range db.Lessons {
			if v.ID == q.ID {
				db.Lessons = append(db.Lessons[:i], db.Lessons[i+1:]...)
				return nil
			}
		}
		return errors.New("Refresh the lesson library.")
	case "assignLab", "clearLab":
		target := db.Accounts[q.ID]
		if !u.Admin || target == nil || target.Admin || q.UID != target.UID {
			return errors.New("Select an existing learner.")
		}
		if q.Action == "clearLab" {
			target.Task = nil
		} else {
			t, n := strings.TrimSpace(q.Title), strings.TrimSpace(q.Instructions)
			if !ok || len(t) == 0 || len(t) > 160 || len(n) == 0 || len(n) > 3000 {
				return errors.New("Choose a lab and add a short title and instructions.")
			}
			target.Task = &Assignment{rand.Text(), t, n, l.ID}
		}
		target.Completed = false
	}
	return nil
}
func trainingView(u *Account) map[string]any {
	return map[string]any{"Progress": u.Results, "Task": u.Task, "Completed": u.Completed}
}
