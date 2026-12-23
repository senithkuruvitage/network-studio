package main

import "syscall"

func cpuSeconds() float64 {
	h, err := syscall.GetCurrentProcess()
	if err != nil {
		return -1
	}
	var c, e, k, u syscall.Filetime
	if syscall.GetProcessTimes(h, &c, &e, &k, &u) != nil {
		return -1
	}
	return (float64(k.HighDateTime)*4294967296 + float64(k.LowDateTime) + float64(u.HighDateTime)*4294967296 + float64(u.LowDateTime)) / 1e7
}
