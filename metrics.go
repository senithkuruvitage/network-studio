package main

import (
	"runtime"
	"time"
)

func resourceSample() map[string]any {
	var mem runtime.MemStats
	runtime.ReadMemStats(&mem)
	return map[string]any{"CPU": cpuSeconds(), "Time": float64(time.Now().UnixMilli()) / 1000, "Heap": mem.HeapAlloc}
}
