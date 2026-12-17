package smtc

import (
	"runtime"
	"testing"
)

func TestHStringRoundTrip(t *testing.T) {
	for _, sample := range []string{"", "Demo", "Проверка — 音楽 🎵"} {
		h, err := newHString(sample)
		if err != nil {
			t.Fatal(err)
		}
		runtime.GC()
		got := h.text()
		h.free()
		if got != sample {
			t.Fatalf("round trip: %q", got)
		}
	}
}
func TestNoMatchingSession(t *testing.T) {
	_, matched, err := Read(func(string) bool { return false })
	if matched {
		t.Fatal("unexpected session")
	}
	if err != nil {
		t.Skipf("WinRT unavailable: %v", err)
	}
}
