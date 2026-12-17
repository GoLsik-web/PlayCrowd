package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"

	"songrequest/internal/config"
)

func TestHandleLyricsGetAndCache(t *testing.T) {
	var hits atomic.Int32
	mock := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		hits.Add(1)
		if r.URL.Path == "/api/get" && r.URL.Query().Get("track_name") == "Midnight City" {
			_ = json.NewEncoder(w).Encode(lrclibHit{
				TrackName:    "Midnight City",
				ArtistName:   "M83",
				Duration:     243,
				SyncedLyrics: "[00:14.00] Waiting in a car\n[00:22.00] Waiting for a ride in the dark",
			})
			return
		}
		http.NotFound(w, r)
	}))
	defer mock.Close()

	cfg, err := config.Load(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	s := &Server{
		cfg:        cfg,
		lyricsBase: mock.URL,
		version:    "test",
	}

	req := httptest.NewRequest(http.MethodGet, "/lyrics?artist=M83&title=Midnight+City+(Remastered)&duration=243", nil)
	rec := httptest.NewRecorder()
	s.handleLyrics(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status=%d", rec.Code)
	}
	var got lyricsPayload
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if !got.Found || got.SyncedLyrics == "" {
		t.Fatalf("expected synced lyrics, got %+v", got)
	}

	// Второй запрос должен прийти из кэша без обращения к mock-серверу.
	rec2 := httptest.NewRecorder()
	s.handleLyrics(rec2, req)
	if hits.Load() != 1 {
		t.Fatalf("expected 1 upstream hit due to cache, got %d", hits.Load())
	}
}

func TestHandleLyricsSearchDurationScoring(t *testing.T) {
	mock := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/get" {
			http.NotFound(w, r)
			return
		}
		if r.URL.Path == "/api/search" {
			_ = json.NewEncoder(w).Encode([]lrclibHit{
				{TrackName: "Last Christmas", ArtistName: "Wham!", Duration: 400, SyncedLyrics: "[00:01.00] wrong remix"},
				{TrackName: "Last Christmas", ArtistName: "Wham!", Duration: 262, SyncedLyrics: "[00:18.00] Last Christmas, I gave you my heart"},
			})
			return
		}
		http.NotFound(w, r)
	}))
	defer mock.Close()

	cfg, err := config.Load(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	s := &Server{
		cfg:        cfg,
		lyricsBase: mock.URL,
		version:    "test",
	}
	req := httptest.NewRequest(http.MethodGet, "/lyrics?artist=Wham!&title=Last+Christmas&duration=262", nil)
	rec := httptest.NewRecorder()
	s.handleLyrics(rec, req)

	var got lyricsPayload
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if !got.Found || got.Duration != 262 {
		t.Fatalf("expected duration 262 hit, got %+v", got)
	}
}

func TestLyricsRejectDifferentRecording(t *testing.T) {
	for _, h := range []lrclibHit{
		{ArtistName: "Other", TrackName: "Test", Duration: 180},
		{ArtistName: "Example", TrackName: "Test (Remix)", Duration: 180},
		{ArtistName: "Example", TrackName: "Test", Duration: 450},
		{ArtistName: "Example", TrackName: "Another", Duration: 180},
	} {
		h.SyncedLyrics = "[00:01]sample"
		if _, ok := pickBestLrclibHit([]lrclibHit{h}, "Example", "Test", 180); ok {
			t.Errorf("accepted %+v", h)
		}
	}
}
func TestLyricsRetryAfterOutage(t *testing.T) {
	var hits atomic.Int32
	mock := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if hits.Add(1) == 1 {
			w.WriteHeader(503)
			return
		}
		writeTestJSON(w, lrclibHit{ArtistName: "Example", TrackName: "Test", Duration: 180, SyncedLyrics: "[00:00]sample"})
	}))
	defer mock.Close()
	cfg, err := config.Load(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	s := &Server{cfg: cfg, lyricsBase: mock.URL}
	for _, code := range []int{503, 200, 200} {
		w := httptest.NewRecorder()
		s.handleLyrics(w, httptest.NewRequest("GET", "/lyrics?artist=Example&title=Test&duration=180", nil))
		if w.Code != code || w.Header().Get("Cache-Control") != "no-store" {
			t.Fatalf("got %d %v", w.Code, w.Header())
		}
		if code == 200 {
			var got lyricsPayload
			if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil || !got.Found {
				t.Fatalf("lyrics: %s", w.Body)
			}
		}
	}
	if hits.Load() != 2 {
		t.Fatalf("upstream calls: %d", hits.Load())
	}
}
