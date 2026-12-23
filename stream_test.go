package main

import (
	"bytes"
	"context"
	"testing"
)

func TestBoundedStream(t *testing.T) {
	defer cleanup()
	h := make([]byte, 24)
	copy(h, []byte{0xd4, 0xc3, 0xb2, 0xa1})
	h[20] = 1
	f := make([]byte, 20)
	f[8] = 4
	f[12] = 10
	input := append(h, bytes.Repeat(f, 5001)...)
	readFrames(context.Background(), bytes.NewReader(input))
	if live.Frames != 5000 || live.Bytes != 50000 || len(live.Data) != 100024 {
		t.Fatal("invalid bound")
	}
}
func TestNanoLoopback(t *testing.T) {
	defer cleanup()
	for _, link := range []uint32{0, 1, 12, 101, 108, 113, 228, 229, 276} {
		live = stream{}
		b := make([]byte, 44)
		copy(b, []byte{0x4d, 0x3c, 0xb2, 0xa1})
		b[20] = byte(link)
		b[21] = byte(link >> 8)
		b[32] = 4
		b[36] = 4
		readFrames(context.Background(), bytes.NewReader(b))
		if live.Frames != 1 {
			t.Fatal(link)
		}
	}
}
