package server

import (
	"context"
	"encoding/json"
	"io"
	"math"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
)

const (
	lyricsDefaultBase = "https://lrclib.net"
	lyricsKeep        = 64
	lyricsMaxBytes    = 1 << 20
	lyricsTimeout     = 7 * time.Second
)

type lyricsPayload struct {
	expires      time.Time
	Found        bool    `json:"found"`
	SyncedLyrics string  `json:"syncedLyrics,omitempty"`
	PlainLyrics  string  `json:"plainLyrics,omitempty"`
	TrackName    string  `json:"trackName,omitempty"`
	ArtistName   string  `json:"artistName,omitempty"`
	Duration     float64 `json:"duration,omitempty"`
}

type lyricsCache struct {
	mu    sync.Mutex
	items map[string]lyricsPayload
	order []string
}

func (c *lyricsCache) get(key string) (lyricsPayload, bool) {
	c.mu.Lock()
	defer c.mu.Unlock()
	v, ok := c.items[key]
	return v, ok && time.Now().Before(v.expires)
}

func (c *lyricsCache) put(key string, v lyricsPayload) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.items == nil {
		c.items = map[string]lyricsPayload{}
	}
	if _, exists := c.items[key]; !exists {
		c.order = append(c.order, key)
	}
	ttl := 24 * time.Hour
	if !v.Found {
		ttl = 5 * time.Minute
	}
	v.expires = time.Now().Add(ttl)
	c.items[key] = v
	for len(c.order) > lyricsKeep {
		old := c.order[0]
		c.order = c.order[1:]
		delete(c.items, old)
	}
}

var (
	reLyricsParens = regexp.MustCompile(`(?i)[\(\[](?:[^)\]]*(?:feat\.?|ft\.?|official|video|audio|lyrics?|remaster|remastered|deluxe|bonus|prod\.?|mono|stereo)[^)\]]*)[\)\]]`)
	reLyricsDash   = regexp.MustCompile(`(?i)\s+[-–—]\s+(?:remaster|remastered|single|deluxe|bonus|feat\.?|ft\.?).*$`)
	reLyricsFeat   = regexp.MustCompile(`(?i)\s+(?:feat\.?|ft\.?)\s+.*$`)
	reMultiSpace   = regexp.MustCompile(`\s+`)
)

func cleanLyricsQuery(s string) string {
	s = strings.TrimSpace(s)
	if s == "" {
		return ""
	}
	s = reLyricsParens.ReplaceAllString(s, " ")
	s = reLyricsDash.ReplaceAllString(s, "")
	s = reLyricsFeat.ReplaceAllString(s, "")
	s = reMultiSpace.ReplaceAllString(s, " ")
	return strings.TrimSpace(s)
}

func primaryLyricsArtist(s string) string {
	s = cleanLyricsQuery(s)
	for _, sep := range []string{",", " & ", " x ", " X ", ";"} {
		if idx := strings.Index(s, sep); idx > 0 {
			s = strings.TrimSpace(s[:idx])
		}
	}
	return strings.TrimSpace(s)
}

func (s *Server) lyricsBaseURL() string {
	if s.lyricsBase != "" {
		return strings.TrimRight(s.lyricsBase, "/")
	}
	return lyricsDefaultBase
}

// handleLyrics возвращает синхронизированный текст песни (.LRC) для виджета.
// Проксируется через приложение по той же причине, что и /cover: OBS Browser
// Source работает в изолированном контексте и не знает про встроенный обход
// блокировок или прокси, а кэш в памяти избавляет lrclib.net от повторных запросов.
func (s *Server) handleLyrics(w http.ResponseWriter, r *http.Request) {
	title := strings.TrimSpace(r.URL.Query().Get("title"))
	artist := strings.TrimSpace(r.URL.Query().Get("artist"))
	if title == "" {
		writeJSON(w, lyricsPayload{Found: false})
		return
	}
	durSec, _ := strconv.Atoi(strings.TrimSpace(r.URL.Query().Get("duration")))
	if durSec < 0 || durSec > 36000 {
		durSec = 0
	}

	cTitle := cleanLyricsQuery(title)
	if cTitle == "" {
		cTitle = title
	}
	cArtist := primaryLyricsArtist(artist)
	key := strings.ToLower(cArtist) + "|" + strings.ToLower(cTitle) + "|" + strconv.Itoa(durSec)

	w.Header().Set("Cache-Control", "no-store")
	if cached, ok := s.lyrics.get(key); ok {
		writeJSON(w, cached)
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), lyricsTimeout)
	defer cancel()
	payload, temporary := s.fetchLyrics(ctx, cArtist, cTitle, durSec)
	if temporary {
		http.Error(w, "lyrics temporarily unavailable", http.StatusServiceUnavailable)
		return
	}
	s.lyrics.put(key, payload)
	writeJSON(w, payload)
}

type lrclibHit struct {
	TrackName    string  `json:"trackName"`
	ArtistName   string  `json:"artistName"`
	Duration     float64 `json:"duration"`
	SyncedLyrics string  `json:"syncedLyrics"`
	PlainLyrics  string  `json:"plainLyrics"`
}

func (s *Server) lyricsHTTPGet(ctx context.Context, target string) ([]byte, int, error) {
	ctx, cancel := context.WithTimeout(ctx, lyricsTimeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
	if err != nil {
		return nil, 0, err
	}
	req.Header.Set("User-Agent", "songrequest/"+s.version+" (https://github.com/GoLsik-web/songrequest)")
	req.Header.Set("Accept", "application/json")

	client := s.coverClient()
	resp, err := client.Do(req)
	if err != nil && client.Transport != nil {
		// Если прокси Spotify не нужен или отказал для lrclib.net — пробуем напрямую.
		direct := &http.Client{Timeout: lyricsTimeout}
		resp, err = direct.Do(req)
	}
	if err != nil {
		return nil, 0, err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(io.LimitReader(resp.Body, lyricsMaxBytes))
	if err != nil {
		return nil, resp.StatusCode, err
	}
	return body, resp.StatusCode, nil
}

func (s *Server) fetchLyrics(ctx context.Context, artist, title string, durSec int) (lyricsPayload, bool) {
	base := s.lyricsBaseURL()
	q := url.Values{"track_name": {title}}
	var paths []string
	if artist != "" {
		q.Set("artist_name", artist)
		search := q.Encode()
		if durSec > 0 {
			q.Set("duration", strconv.Itoa(durSec))
		}
		paths = append(paths, "/api/get?"+q.Encode(), "/api/search?"+search)
	}
	paths = append(paths, "/api/search?q="+url.QueryEscape(strings.TrimSpace(artist+" "+title)))
	temporary := false
	for _, path := range paths {
		body, code, err := s.lyricsHTTPGet(ctx, base+path)
		if err != nil || code == http.StatusTooManyRequests || code >= 500 {
			return lyricsPayload{}, true
		}
		if code == http.StatusNotFound {
			continue
		}
		if code != http.StatusOK {
			temporary = true
			continue
		}
		var hits []lrclibHit
		if strings.HasPrefix(path, "/api/get?") {
			var hit lrclibHit
			if json.Unmarshal(body, &hit) != nil {
				temporary = true
				continue
			}
			hits = []lrclibHit{hit}
		} else if json.Unmarshal(body, &hits) != nil {
			temporary = true
			continue
		}
		if best, ok := pickBestLrclibHit(hits, artist, title, durSec); ok {
			return lyricsPayload{Found: true, SyncedLyrics: best.SyncedLyrics, PlainLyrics: best.PlainLyrics, TrackName: best.TrackName, ArtistName: best.ArtistName, Duration: best.Duration}, false
		}
	}
	return lyricsPayload{}, temporary
}

func pickBestLrclibHit(hits []lrclibHit, artist, title string, durSec int) (lrclibHit, bool) {
	wantTitle := strings.ToLower(strings.TrimSpace(title))
	wantArtist := strings.ToLower(strings.TrimSpace(artist))

	var best lrclibHit
	bestScore := -1e9
	found := false

	for _, h := range hits {
		hasSynced := strings.TrimSpace(h.SyncedLyrics) != ""
		hasPlain := strings.TrimSpace(h.PlainLyrics) != ""
		if !hasSynced && !hasPlain {
			continue
		}
		// Тайминг оцениваем только среди подходящих версий песни.
		if !strings.EqualFold(cleanLyricsQuery(h.TrackName), wantTitle) ||
			(wantArtist != "" && !strings.EqualFold(primaryLyricsArtist(h.ArtistName), wantArtist)) {
			continue
		}
		score := 0.0
		if durSec > 0 && h.Duration > 0 {
			diff := math.Abs(h.Duration - float64(durSec))
			if diff > 8 {
				continue
			}
			score = 9 - diff
		}
		if hasSynced {
			score += 10
		}
		if !found || score > bestScore {
			found = true
			bestScore = score
			best = h
		}
	}
	return best, found
}
