// Command release-sign stores the signing seed in the local OS keyring.
// It prints only the public key. A missing key requires explicit initialization.
package main

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"flag"
	"fmt"
	"log"
	"os"
	"path/filepath"

	"github.com/zalando/go-keyring"
	"songrequest/internal/update"
)

func main() {
	initKey := flag.Bool("init", false, "initialize a new signer if absent")
	profile := flag.String("profile", "release", "keyring entry")
	version := flag.String("version", "", "version to sign")
	flag.Parse()
	const service = "songrequest-release-signing"
	seedHex, err := keyring.Get(service, *profile)
	if errors.Is(err, keyring.ErrNotFound) && *initKey {
		_, priv, e := ed25519.GenerateKey(rand.Reader)
		if e != nil {
			log.Fatal(e)
		}
		seedHex = hex.EncodeToString(priv.Seed())
		err = keyring.Set(service, *profile, seedHex)
	}
	if err != nil {
		log.Fatal(err)
	}
	seed, err := hex.DecodeString(seedHex)
	if err != nil || len(seed) != ed25519.SeedSize {
		log.Fatal("invalid signing key")
	}
	key := ed25519.NewKeyFromSeed(seed)
	for _, file := range flag.Args() {
		if *version == "" {
			log.Fatal("version is required")
		}
		raw, err := os.ReadFile(file)
		if err != nil {
			log.Fatal(err)
		}
		msg := update.SigningMessage(*version, filepath.Base(file), raw)
		if err := os.WriteFile(file+".sig", ed25519.Sign(key, msg), 0644); err != nil {
			log.Fatal(err)
		}
	}
	fmt.Printf("%x\n", key.Public().(ed25519.PublicKey))
}
