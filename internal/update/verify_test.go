package update

import (
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"testing"
)

func TestVerifySignedRelease(t *testing.T) {
	pub, key, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	rel := Release{Name: "songrequest.zip", Version: "0.64.0"}
	raw := []byte("sample")
	sig := ed25519.Sign(key, SigningMessage("v0.64.0", rel.Name, raw))
	check := func(raw []byte, ok bool) {
		t.Helper()
		if (verifySignature(hex.EncodeToString(pub), rel, raw, sig) == nil) != ok {
			t.Fatal("unexpected signature result")
		}
	}
	check(raw, true)
	check([]byte("edited"), false)
	rel.Version = "0.65.0"
	check(raw, false)
	rel.Version = "0.64.0"
	rel.Name = "other.exe"
	check(raw, false)
	rel.Digest = fmt.Sprintf("sha256:%x", sha256.Sum256(raw))
	if verifyDownload(context.Background(), rel, []byte("changed")) == nil {
		t.Fatal("bad digest accepted")
	}
}
