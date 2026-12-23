package main

import "syscall"
import "unsafe"

func showError(s string) {
	p, _ := syscall.UTF16PtrFromString(s)
	syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(p)), 0, 16)
}
