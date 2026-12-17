package youtube

import (
	"context"
	"songrequest/internal/errs"
	"testing"
)

// Разбор ответа yt-dlp: он отдаёт то одиночный ролик, то список результатов
// поиска, и поля называются по-разному в зависимости от источника.
func TestParseSingleVideo(t *testing.T) {
	raw := `{
		"id": "fJ9rUzIMcZQ",
		"title": "Queen - Bohemian Rhapsody (Official Video Remastered)",
		"uploader": "Queen Official",
		"artist": "Queen",
		"track": "Bohemian Rhapsody",
		"duration": 355.0,
		"is_live": false,
		"thumbnail": "https://i.ytimg.com/vi/fJ9rUzIMcZQ/hq.jpg",
		"webpage_url": "https://www.youtube.com/watch?v=fJ9rUzIMcZQ"
	}`

	tr := mustParse(t, raw)
	// Название трека точнее заголовка ролика: в заголовке обычно мусор.
	if tr.Title != "Bohemian Rhapsody" {
		t.Fatalf("взяли заголовок ролика вместо названия трека: %q", tr.Title)
	}
	if tr.Artist != "Queen" {
		t.Fatalf("артист: %q", tr.Artist)
	}
	if tr.DurationMs != 355000 {
		t.Fatalf("длительность: %d", tr.DurationMs)
	}
}

// Результат поиска приезжает списком — берём первый.
func TestParseSearchResult(t *testing.T) {
	raw := `{
		"entries": [{
			"id": "abc123",
			"title": "Молчат Дома - Судно",
			"uploader": "Sacred Bones",
			"duration": 221.0,
			"webpage_url": "https://www.youtube.com/watch?v=abc123"
		}]
	}`

	tr := mustParse(t, raw)
	if tr.ID != "abc123" {
		t.Fatalf("id: %q", tr.ID)
	}
	// Отдельного названия трека нет — берём заголовок ролика.
	if tr.Title != "Молчат Дома - Судно" {
		t.Fatalf("название: %q", tr.Title)
	}
	// Артиста тоже нет — подставляем канал.
	if tr.Artist != "Sacred Bones" {
		t.Fatalf("артист: %q", tr.Artist)
	}
}

// Стрим играть нельзя: он не кончится, и очередь встанет навсегда.
func TestLiveStreamIsMarked(t *testing.T) {
	raw := `{"id":"live1","title":"24/7 lofi radio","duration":0,"is_live":true}`
	if tr := mustParse(t, raw); !tr.IsLive {
		t.Fatal("стрим не помечен")
	}
}

func TestLinkDetection(t *testing.T) {
	yes := []string{
		"https://www.youtube.com/watch?v=dQw4w9WgXcQ",
		"https://youtu.be/dQw4w9WgXcQ",
		"смотри https://YouTube.com/watch?v=dQw4w9WgXcQ",
	}
	no := []string{
		"Queen - Bohemian Rhapsody", "https://open.spotify.com/track/x", "",
		// Так зритель за баллы подсовывал yt-dlp свои ключи: текст содержит
		// «youtube.com/», но идентификатора ролика в нём нет.
		`--config-location=\чужой-сервер\yt.conf youtube.com/`,
		"youtube.com/",
	}

	for _, s := range yes {
		if !IsLink(s) {
			t.Errorf("%q не распознано как ссылка", s)
		}
	}
	for _, s := range no {
		if IsLink(s) {
			t.Errorf("%q ошибочно принято за ссылку", s)
		}
	}
}

// mustParse повторяет разбор из metadata — вынесен, чтобы проверять его
// без запуска yt-dlp.
func mustParse(t *testing.T, s string) *Track {
	t.Helper()
	tr, err := parseInfo([]byte(s))
	if err != nil {
		t.Fatalf("не разобралось: %v", err)
	}
	return tr
}

// Пустой поиск — список без роликов, а не ролик с id-запросом.
func TestParseInfoEmptySearch(t *testing.T) {
	_, err := parseInfo([]byte(`{"_type":"playlist","id":"апролдж","title":"апролдж","entries":[]}`))
	if err == nil {
		t.Fatal("пустой поиск принят за ролик")
	}
}

func TestNetworkFailureRetry(t *testing.T) {
	for _, s := range []string{"ProxyError: Tunnel connection failed: 502 Bad Gateway", "Connection reset", "read timed out"} {
		if !transportFailure(s) {
			t.Error(s)
		}
	}
	for _, s := range []string{"video unavailable", "Sign in to confirm you are not a bot", "no results"} {
		if transportFailure(s) {
			t.Error(s)
		}
	}
	p := &Player{}
	bad := 0
	p.SetRoute(func(ctx context.Context, raise bool) (string, string) {
		if !raise || bad == 0 {
			t.Fatal("route not renewed")
		}
		return "new", ""
	}, func() { bad++ })
	if p.retryRoute(context.Background(), "old") != "new" || bad != 1 {
		t.Fatal("wrong route")
	}
}

func TestLocalHTTPSProxy(t *testing.T) {
	for setting, want := range map[string]string{
		"127.0.0.1:10809":                       "http://127.0.0.1:10809",
		"http=127.0.0.1:1;https=localhost:8080": "http://localhost:8080",
		"[::1]:3128":                            "http://[::1]:3128",
		"http=localhost:1234":                   "", "10.0.0.1:8080": "", "localhost:99999": "", "user:pass@localhost:80": "", "localhost:0": "", "": ""} {
		if got := localHTTPSProxy(setting); got != want {
			t.Errorf("%q => %q", setting, got)
		}
	}
}
func TestFlatSearchMetadata(t *testing.T) {
	tr := mustParse(t, `{"_type":"playlist","webpage_url":"ytsearch1:example","entries":[{"id":"abcdefghijk","title":"Test","duration":12.5,"live_status":"is_live","thumbnails":[{"url":"thumb"}]}]}`)
	if !tr.IsLive || tr.DurationMs != 12500 || tr.CoverURL != "thumb" || tr.URL != "https://www.youtube.com/watch?v=abcdefghijk" {
		t.Fatal(tr)
	}
	if _, err := parseInfo([]byte(`{"_type":"playlist","id":"query","entries":[null]}`)); err == nil {
		t.Fatal("empty entry")
	}
}

func TestGuestRestriction(t *testing.T) {
	if !needsCookies("Sign in to confirm you're not a bot") || needsCookies("video unavailable") {
		t.Fatal("unexpected access status")
	}
}

func TestAudioRouteRetry(t *testing.T) {
	for _, tc := range []struct {
		next string
		code errs.Code
		want int
	}{
		{"alternate", errs.YouTubeCookies, 2}, {"alternate", errs.YouTubeNetwork, 2},
		{"alternate", errs.YouTubeNotFound, 1}, {"", errs.YouTubeCookies, 1}, {"original", errs.YouTubeCookies, 1},
	} {
		p := &Player{}
		p.SetRoute(func(context.Context, bool) (string, string) { return tc.next, "" }, nil)
		calls := 0
		file, err := p.audioWithRetry(context.Background(), "original", func(px string) (string, error) {
			calls++
			if px == "alternate" {
				return "ok", nil
			}
			return "", errs.New(tc.code, "denied")
		})
		if calls != tc.want || (calls == 2 && (file != "ok" || err != nil)) || (calls == 1 && errs.CodeOf(err) != tc.code) {
			t.Errorf("%+v: %d %q %v", tc, calls, file, err)
		}
	}
	if !needsCookies("HTTP Error 429: Too Many Requests") {
		t.Fatal("429")
	}
}
