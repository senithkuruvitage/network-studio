package main

import "os/exec"

func showError(s string) {
	for _, args := range [][]string{
		{"zenity", "--error", "--title=Network Studio", "--no-markup", "--text=" + s},
		{"notify-send", "--app-name=Network Studio", "Network Studio", s},
		{"xmessage", "-center", "-title", "Network Studio", s},
	} {
		if exec.Command(args[0], args[1:]...).Run() == nil {
			return
		}
	}
}
