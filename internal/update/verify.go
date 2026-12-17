package update

import (
	"context"
	"crypto/ed25519"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
)

// PublicKey устанавливается при сборке, никогда не загружается с выпуском.
var PublicKey string

func SigningMessage(version, name string, raw []byte) []byte {
	return []byte(fmt.Sprintf("songrequest/v1\n%s\n%s\n%x", Clean(version), name, sha256.Sum256(raw)))
}

func verifySignature(key string, rel Release, raw, sig []byte) error {
	pub, err := hex.DecodeString(key)
	if err != nil || len(pub) != ed25519.PublicKeySize || !ed25519.Verify(pub, SigningMessage(rel.Version, rel.Name, raw), sig) {
		return errors.New("invalid Ed25519 signature")
	}
	return nil
}

func verifyDownload(ctx context.Context, rel Release, raw []byte) error {
	if rel.Size > 0 && int64(len(raw)) != rel.Size {
		return errors.New("unexpected release size")
	}
	if rel.Digest != "" && !strings.EqualFold(rel.Digest, fmt.Sprintf("sha256:%x", sha256.Sum256(raw))) {
		return errors.New("release checksum mismatch")
	}
	if PublicKey == "" {
		if rel.Digest == "" {
			return errors.New("missing release digest")
		}
		return nil
	}
	if !strings.HasPrefix(rel.SignatureURL, "https://github.com/") {
		return errors.New("missing release signature")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, rel.SignatureURL, nil)
	if err != nil {
		return err
	}
	resp, err := client().Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("signature HTTP %d", resp.StatusCode)
	}
	sig, err := io.ReadAll(io.LimitReader(resp.Body, ed25519.SignatureSize+1))
	if err != nil {
		return err
	}
	return verifySignature(PublicKey, rel, raw, sig)
}
