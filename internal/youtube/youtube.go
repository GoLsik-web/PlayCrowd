package youtube

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"songrequest/internal/app"
	"songrequest/internal/errs"
	"songrequest/internal/i18n"
	"songrequest/internal/logx"
	"songrequest/internal/procjob"
)

// Track — то, что нашлось на YouTube.
type Track struct {
	ID         string
	Title      string
	Artist     string
	URL        string
	DurationMs int
	CoverURL   string
	// IsLive и Category нужны фильтру: стрим или подкаст музыкой не считается.
	IsLive   bool
	Category string
}

// Player играет звук с YouTube через mpv.
type Player struct {
	log   *logx.Logger
	tools *Tools

	// Device — имя аудиоустройства для mpv. Пустое значение означает
	// системное по умолчанию.
	Device string

	mu      sync.Mutex
	cmd     *exec.Cmd
	playing string
	// gen — номер запуска. По нему завершившийся процесс понимает, что его
	// уже сменил следующий, и не стирает чужую ссылку.
	gen uint64
	// baseVolume — громкость Spotify на момент снимка, volumePercent —
	// ползунок в панели. Итог считает finalVolume, см. volume.go.
	baseVolume    int
	volumePercent int
	// ipc — канал управления запущенным mpv. Через него меняется громкость
	// на ходу: другого способа mpv не даёт.
	ipc string
	// tmpFile — скачанный звук заказа (см. Play); удаляется в Stop.
	tmpFile string
	// preURL, preFile — звук, скачанный заранее (см. Prefetch), и для какого
	// он ролика. Play берёт его вместо повторного скачивания.
	preURL  string
	preFile string

	// route — через какой посредник ходить к YouTube (см. SetRoute).
	route    func(ctx context.Context, raise bool) (socks, http string)
	routeBad func()
}

// SetRoute подключает обход блокировок для YouTube.
//
// Зачем. 12.10 у владельца с VPN на весь компьютер (Happ) YouTube отвечал «войди,
// чтобы подтвердить, что ты не бот» — и yt-dlp, и даже встроенному плееру
// YouTube в обычном Chrome: YouTube помечает адреса VPN-серверов целиком. Тот
// же ролик через сервер из обхода приложения (другой адрес) открылся сразу и
// без всякого входа. А у стримера без VPN в России YouTube тормозит, и путь
// через обход для него тоже лучше прямого. Так устроены и сервисы вроде Trula:
// звук берётся не с адреса стримера.
//
// route(ctx, false) — посредник, если он уже есть; route(ctx, true) — поднять
// его, если нет. bad — нынешний сервер YouTube тоже не пускает, нужен другой.
func (p *Player) SetRoute(route func(ctx context.Context, raise bool) (socks, http string), bad func()) {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.route, p.routeBad = route, bad
}

// via — нынешний посредник для YouTube. raise — поднять, если его нет.
func (p *Player) via(ctx context.Context, raise bool) (socks, http string) {
	p.mu.Lock()
	route := p.route
	p.mu.Unlock()
	if route != nil {
		if socks, http = route(ctx, raise); socks != "" || raise {
			return socks, http
		}
	}
	if !raise {
		px := desktopProxy()
		return px, px
	}
	return "", ""
}

// NewPlayer создаёт плеер.
func NewPlayer(log *logx.Logger, tools *Tools) *Player {
	return &Player{log: log, tools: tools}
}

// Search ищет трек на YouTube по тексту заказа.
//
// Берём первый разумный результат: yt-dlp умеет искать сам, и отдельный
// ключ к YouTube API приложению не нужен — это ещё одна вещь, которую
// стримеру пришлось бы настраивать.
func (p *Player) Search(ctx context.Context, query string) (*Track, error) {
	ytdlp, _ := p.tools.Paths()
	if ytdlp == "" {
		return nil, errs.New(errs.YouTubeNoTool, "yt-dlp не найден.")
	}
	return p.metadata(ctx, "ytsearch1:"+CleanQuery(query))
}

// CleanQuery убирает из запроса то, что поиск YouTube понимает как команды.
//
// 11.10: зритель написал «я в деле -slawa merlow». Минус перед словом для
// YouTube значит «исключить это слово», и искалось «я в деле, но без slawa»
// — нашёлся ролик про PvP-игрока, к музыке отношения не имеющий. Минус
// между словами здесь всегда просто тире: заказ — не поисковый запрос.
func CleanQuery(q string) string {
	r := strings.NewReplacer("\"", " ", "|", " ", "*", " ", "#", " ")
	words := strings.Fields(r.Replace(q))
	out := words[:0]
	for _, w := range words {
		w = strings.TrimLeft(w, "-+~")
		if w != "" {
			out = append(out, w)
		}
	}
	return strings.Join(out, " ")
}

// Lookup достаёт метаданные по прямой ссылке.
func (p *Player) Lookup(ctx context.Context, url string) (*Track, error) {
	return p.metadata(ctx, url)
}

func (p *Player) metadata(ctx context.Context, target string) (*Track, error) {
	ytdlp, _ := p.tools.Paths()
	if ytdlp == "" {
		return nil, errs.New(errs.YouTubeNoTool, "yt-dlp не найден.")
	}

	ctx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()

	proxy, _ := p.via(ctx, false)
	out, stderr, err := p.runYtdlp(ctx, ytdlp, proxy, target)
	if err != nil && (transportFailure(stderr) || needsCookies(stderr)) && ctx.Err() == nil {
		if next := p.retryRoute(ctx, proxy); next != "" && next != proxy && ctx.Err() == nil {
			proxy = next
			out, stderr, err = p.runYtdlp(ctx, ytdlp, proxy, target)
		}
	}
	if err != nil && (transportFailure(stderr) || ctx.Err() != nil) {
		if errors.Is(ctx.Err(), context.Canceled) {
			return nil, ctx.Err()
		}
		return nil, errs.Wrap(errs.YouTubeNetwork, "Нет связи с YouTube. Проверь интернет и настройки обхода, затем повтори поиск.", err)
	}
	if err == nil {
		return parseInfo(out)
	}
	if needsCookies(stderr) {
		return nil, errs.Wrap(errs.YouTubeCookies, cookiesText, err)
	}
	return nil, errs.Wrap(errs.YouTubeNotFound, "На YouTube ничего не нашлось.", err)
}

func (p *Player) runYtdlp(ctx context.Context, ytdlp, proxy, target string) (out []byte, stderr string, err error) {
	args := []string{"--ignore-config", "--socket-timeout", "10", "--extractor-retries", "1", "--dump-single-json", "--no-warnings", "--no-playlist", "--skip-download"}
	if strings.HasPrefix(target, "ytsearch1:") {
		args = append(args, "--flat-playlist")
	}
	if proxy != "" {
		args = append(args, "--proxy", proxy)
	}
	args = runtimeArgs(args)
	// «--» отделяет ключи от адреса: что бы ни пришло в target, дальше это
	// уже не может быть прочитано как ключ yt-dlp.
	args = append(args, "--", target)

	cmd := exec.CommandContext(ctx, ytdlp, args...)
	hideWindow(cmd)

	var errBuf bytes.Buffer
	cmd.Stderr = &errBuf

	out, err = cmd.Output()
	stderr = errBuf.String()
	if err == nil && len(bytes.TrimSpace(out)) == 0 {
		err = errors.New("yt-dlp вернул пустой ответ")
	}
	return out, stderr, err
}

func transportFailure(stderr string) bool {
	low := strings.ToLower(stderr)
	for _, part := range []string{"proxyerror", "unable to connect to proxy", "tunnel connection failed", "502 bad gateway", "503 service unavailable", "504 gateway", "connection timed out", "read timed out", "connection reset", "failed to resolve", "temporary failure in name resolution", "network is unreachable", "connection refused"} {
		if strings.Contains(low, part) {
			return true
		}
	}
	return false
}

// Не переключаемся с настроенного прокси на прямой запрос.
func (p *Player) retryRoute(ctx context.Context, proxy string) string {
	p.mu.Lock()
	bad := p.routeBad
	p.mu.Unlock()
	if proxy != "" && bad != nil {
		bad()
	}
	next, _ := p.via(ctx, true)
	return next
}

// needsCookies распознаёт требование YouTube подтвердить, что мы не бот.
func needsCookies(stderr string) bool {
	low := strings.ToLower(stderr)
	return strings.Contains(low, "confirm you") && strings.Contains(low, "bot") ||
		strings.Contains(low, "http error 429") ||
		strings.Contains(low, "sign in to confirm")
}

const cookiesText = "YouTube ограничил воспроизведение. Проверь ключ обхода в PlayCrowd и повтори проверку YouTube без звука."

// parseInfo разбирает ответ yt-dlp. Отдельной функцией, чтобы разбор можно
// было проверить тестами, не запуская сам yt-dlp.
func parseInfo(out []byte) (*Track, error) {
	var raw struct {
		ID         string  `json:"id"`
		Title      string  `json:"title"`
		Uploader   string  `json:"uploader"`
		Artist     string  `json:"artist"`
		Track      string  `json:"track"`
		Duration   float64 `json:"duration"`
		IsLive     bool    `json:"is_live"`
		LiveStatus string  `json:"live_status"`
		Thumbnails []struct {
			URL string `json:"url"`
		} `json:"thumbnails"`
		Category string `json:"categories_str"`
		Thumb    string `json:"thumbnail"`
		WebURL   string `json:"webpage_url"`
		// Поиск возвращает список — берём первый.
		Entries []json.RawMessage `json:"entries"`
		Type    string            `json:"_type"`
	}
	if err := json.Unmarshal(out, &raw); err != nil {
		return nil, errs.Wrap(errs.YouTubeBadResponse, "yt-dlp ответил непонятным образом.", err)
	}

	// Пустой поиск yt-dlp отдаёт списком без единого ролика, у которого id и
	// название — сам запрос. 12.10 бессмыслица «апролджыфвапролд» так
	// «нашлась» на YouTube и ушла стримеру на одобрение.
	if raw.Type == "playlist" && len(raw.Entries) == 0 {
		return nil, errs.New(errs.YouTubeNotFound, "На YouTube ничего не нашлось.")
	}
	if len(raw.Entries) > 0 {
		entry := raw.Entries[0]
		if bytes.Equal(bytes.TrimSpace(entry), []byte("null")) {
			return nil, errs.New(errs.YouTubeNotFound, "На YouTube ничего не нашлось.")
		}
		raw.ID, raw.WebURL, raw.Title, raw.Thumb = "", "", "", ""
		raw.Thumbnails = nil
		if err := json.Unmarshal(entry, &raw); err != nil {
			return nil, errs.Wrap(errs.YouTubeBadResponse, "yt-dlp ответил непонятным образом.", err)
		}
	}
	if raw.ID == "" {
		return nil, errs.New(errs.YouTubeNotFound, "На YouTube ничего не нашлось.")
	}

	t := &Track{
		ID:         raw.ID,
		Title:      strings.TrimSpace(raw.Title),
		Artist:     firstNonEmpty(raw.Artist, raw.Uploader),
		URL:        firstNonEmpty(raw.WebURL, "https://www.youtube.com/watch?v="+raw.ID),
		DurationMs: int(raw.Duration * 1000),
		CoverURL:   raw.Thumb,
		IsLive:     raw.IsLive || raw.LiveStatus == "is_live" || raw.LiveStatus == "is_upcoming",
		Category:   raw.Category,
	}
	// yt-dlp иногда знает отдельно название трека — оно точнее заголовка
	// ролика, в котором обычно мусор.
	if t.CoverURL == "" && len(raw.Thumbnails) > 0 {
		t.CoverURL = raw.Thumbnails[len(raw.Thumbnails)-1].URL
	}
	if raw.Track != "" {
		t.Title = raw.Track
	}
	return t, nil
}

// IsLink распознаёт ссылку на ролик: по ней искать бессмысленно, зритель уже
// сказал, что именно хочет.
//
// Проверка строгая — по идентификатору ролика, а не по «в тексте где-то есть
// youtube.com». Нестрогая пропускала заказ вида «--ключ-yt-dlp youtube.com/»,
// который уезжал в командную строку целиком. Кто решает по этой проверке, что
// делать с текстом, обязан ещё и собрать адрес заново: см. links.Find.
func IsLink(s string) bool {
	return videoID.MatchString(s)
}

// videoID — тот же разбор, что и в internal/links: одиннадцать знаков
// идентификатора и ничего больше.
var videoID = regexp.MustCompile(`(?i)(?:youtube\.com/(?:watch\?(?:.*&)?v=|shorts/|embed/|live/)|youtu\.be/|music\.youtube\.com/watch\?(?:.*&)?v=)([a-zA-Z0-9_\-]{11})`)

// Play включает звук ролика через mpv.
//
// Без видео и на отдельное устройство: смысл в том, чтобы в OBS это был
// отдельный источник звука — его можно приглушить в записи ради VOD и дать
// зрителям громкость отдельно от фоновой музыки.
func (p *Player) Play(ctx context.Context, url string) error {
	_, mpv := p.tools.Paths()
	if mpv == "" {
		return errs.New(errs.YouTubeNoMpv, "mpv не найден — играть звук нечем.")
	}
	// Заранее скачанное забираем до Stop: Stop удаляет брошенное.
	p.mu.Lock()
	pre := ""
	if p.preURL == url {
		pre = p.preFile
		p.preURL, p.preFile = "", ""
	}
	p.mu.Unlock()
	p.Stop()

	p.mu.Lock()
	volume := finalVolume(p.baseVolume, p.volumePercent)
	p.mu.Unlock()

	ipc := newIPCPath()

	args := []string{
		"--no-video",
		"--no-terminal",
		"--really-quiet",
		// Свой заголовок окна: если mpv всё же покажется, будет понятно, что это.
		"--title=" + i18n.T("Заказ музыки"), // заголовок окна mpv — по языку стримера
		"--force-window=no",
		// Без этого ключа mpv играет на сто процентов, и заказ с YouTube
		// врывается в эфир вдвое громче музыки стримера.
		"--volume=" + strconv.Itoa(volume),
		// Канал управления: по нему ползунок в панели меняет громкость,
		// пока трек играет.
		"--input-ipc-server=" + ipc,
	}
	if p.Device != "" {
		args = append(args, "--audio-device="+p.Device)
	}
	// Через обход звук сначала скачивается целиком, а играется с диска.
	//
	// 12.10: mpv, тянущий YouTube сам через посредника, то и дело падал
	// («Timeout was reached», «Could not resolve proxy name») — особенно после
	// перемотки, когда дозагружает куски. Звук трека — несколько мегабайт, через
	// обход это секунды, зато дальше ни перемотка, ни пауза от сети не зависят.
	target := url
	if pre == "" {
		file, _, err := p.download(ctx, url)
		if err != nil {
			return err
		}
		pre = file
	}
	viaTunnel := pre != ""
	if viaTunnel {
		file := pre
		target = file
		p.mu.Lock()
		p.tmpFile = file
		p.mu.Unlock()
	}
	// Тот же разделитель, что и у yt-dlp: адрес не должен превратиться в ключ.
	args = append(args, "--", target)

	cmd := exec.Command(mpv, mpvArgs(args...)...)
	hideWindow(cmd)

	if err := cmd.Start(); err != nil {
		return errs.Wrap(errs.YouTubePlay, "Не получилось запустить mpv.", err)
	}
	procjob.Bind(cmd)

	p.mu.Lock()
	p.cmd = cmd
	p.gen++
	p.playing = url
	p.ipc = ipc
	p.mu.Unlock()

	p.log.Info("играю с YouTube", "адрес", url, "устройство", p.Device, "через_обход", viaTunnel,
		"громкость_mpv", volume, "громкость_spotify", p.baseVolume)
	return nil
}

// download скачивает звук, если YouTube доступен только через обход. Пусто и
// tunnel=false — обход не нужен, mpv возьмёт ролик сам.
func (p *Player) download(ctx context.Context, url string) (file string, tunnel bool, err error) {
	socks, _ := p.via(ctx, false)
	if socks == "" && !IsLink(url) {
		return "", false, nil
	}
	file, err = p.audioWithRetry(ctx, socks, func(proxy string) (string, error) {
		return p.fetchAudio(ctx, proxy, url)
	})
	if err != nil {
		return "", true, err
	}
	return file, true, nil
}

// Use only the configured fallback. Never drop a proxy or retry the same endpoint.
func (p *Player) audioWithRetry(ctx context.Context, proxy string, fetch func(string) (string, error)) (string, error) {
	file, err := fetch(proxy)
	if err == nil || ctx.Err() != nil {
		return file, err
	}
	switch errs.CodeOf(err) {
	case errs.YouTubeCookies, errs.YouTubeNetwork, errs.YouTubePlay:
	default:
		return file, err
	}
	if next := p.retryRoute(ctx, proxy); next != "" && next != proxy && ctx.Err() == nil {
		return fetch(next)
	}
	return file, err
}

// Prefetch скачивает звук заранее, пока в эфире ещё играет Spotify.
//
// Через обход скачивание идёт до пары минут. Раньше оно шло уже после паузы
// Spotify — и всё это время в эфире стояла тишина, а панель показывала
// пустоту. Без обхода скачивать нечего: mpv тянет ролик сам за секунды.
func (p *Player) Prefetch(ctx context.Context, url string) error {
	file, tunnel, err := p.download(ctx, url)
	if err != nil || !tunnel {
		return err
	}
	p.mu.Lock()
	old := p.preFile
	p.preURL, p.preFile = url, file
	p.mu.Unlock()
	if old != "" && old != file {
		_ = os.Remove(old)
	}
	return nil
}

// Wait ждёт, пока ролик доиграет. Возвращает false, если его оборвали.
//
// Ждёт ровно тот процесс, который сам и запускал. Раньше сюда приезжал общий
// p.cmd, и после скипа получалось сразу два cmd.Wait() на один процесс —
// гонка в стандартной библиотеке, — а завершившийся mpv стирал ссылку уже на
// следующий. Тот следующий потом никто не убивал: он оставался висеть и
// держать звуковое устройство, а причину искали долго.
func (p *Player) Wait(ctx context.Context) bool {
	p.mu.Lock()
	cmd := p.cmd
	mine := p.gen
	p.mu.Unlock()

	if cmd == nil {
		return true
	}

	// Ошибку выхода запоминаем: mpv может упасть через полсекунды после
	// старта (нет сети, битая ссылка, занято звуковое устройство), и раньше
	// это засчитывалось как «трек доиграл». Баллы списаны, зритель не
	// услышал ничего, а по истории всё благополучно.
	var exitErr error
	done := make(chan struct{})
	go func() {
		exitErr = cmd.Wait()
		close(done)
	}()

	select {
	case <-done:
		p.clearIfMine(mine)
		if exitErr != nil {
			p.log.Warn("mpv завершился с ошибкой — считаю, что заказ не сыграл",
				"ошибка", exitErr)
			return false
		}
		return true
	case <-ctx.Done():
		p.Stop()
		return false
	}
}

// clearIfMine убирает ссылку на процесс, только если это всё ещё он.
func (p *Player) clearIfMine(gen uint64) {
	p.mu.Lock()
	defer p.mu.Unlock()
	if p.gen != gen {
		return // уже играет следующий заказ, его трогать нельзя
	}
	p.cmd = nil
	p.playing = ""
	p.ipc = ""
}

// Stop убивает mpv.
//
// Процесс не должен пережить трек: висящий mpv занимает звуковое устройство,
// и следующий заказ окажется без звука, а причину искать будут долго.
func (p *Player) Stop() {
	p.mu.Lock()
	cmd := p.cmd
	p.cmd = nil
	p.playing = ""
	p.ipc = ""
	p.gen++
	tmp := p.tmpFile
	p.tmpFile = ""
	// Скачанное заранее, но так и не сыгранное (запуск скипнули) — туда же.
	pre := p.preFile
	p.preURL, p.preFile = "", ""
	p.mu.Unlock()
	if pre != "" && pre != tmp {
		_ = os.Remove(pre)
	}

	if tmp != "" {
		// Windows не даст удалить файл, пока mpv его держит, — удаляем чуть
		// позже, когда процесс уже убит.
		defer func() {
			go func() {
				for i := 0; i < 10; i++ {
					if err := os.Remove(tmp); err == nil || os.IsNotExist(err) {
						return
					}
					time.Sleep(500 * time.Millisecond)
				}
			}()
		}()
	}
	if cmd == nil || cmd.Process == nil {
		return
	}
	if err := cmd.Process.Kill(); err != nil {
		p.log.Debug("mpv уже завершился")
	}
	// Wait здесь не зовём: его уже ждёт горутина из Wait(), а второй вызов на
	// том же процессе — гонка. Убитый процесс она подберёт сама.
}

// Playing сообщает, играет ли что-нибудь сейчас.
func (p *Player) Playing() bool {
	p.mu.Lock()
	defer p.mu.Unlock()
	return p.playing != ""
}

// TestSound играет короткий сигнал на выбранное устройство.
//
// Появилось 11.10, по жалобе «играло непонятно где»: стример выбирает
// устройство из списка, а услышать, куда оно ведёт, было нечем — только
// дождаться заказа с YouTube на живом стриме. Сигнал mpv собирает сам, без
// сети и без файлов: звуковой генератор у него встроен. Громкость — та же,
// что у заказа, чтобы проверка заодно показала и её.
func (p *Player) TestSound(ctx context.Context, device string) error {
	_, mpv := p.tools.Paths()
	if mpv == "" {
		return errs.New(errs.YouTubeNoMpv, "mpv не найден — играть звук нечем.")
	}
	p.mu.Lock()
	volume := finalVolume(p.baseVolume, p.volumePercent)
	p.mu.Unlock()

	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	args := []string{"--no-video", "--no-terminal", "--really-quiet", "--force-window=no",
		"--volume=" + strconv.Itoa(volume)}
	if device != "" {
		args = append(args, "--audio-device="+device)
	}
	args = append(args, "--", "av://lavfi:sine=frequency=660:duration=1.2")

	cmd := exec.CommandContext(ctx, mpv, mpvArgs(args...)...)
	hideWindow(cmd)
	if err := cmd.Run(); err != nil {
		return errs.Wrap(errs.YouTubePlay, "Сигнал не прозвучал: mpv не смог открыть это устройство.", err)
	}
	return nil
}

// Devices перечисляет доступные аудиоустройства mpv — чтобы стример выбрал
// виртуальный кабель из списка, а не вписывал его имя руками.
func (p *Player) Devices(ctx context.Context) ([]app.AudioDevice, error) {
	_, mpv := p.tools.Paths()
	if mpv == "" {
		return nil, errs.New(errs.YouTubeNoMpv, "mpv не найден.")
	}

	ctx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()

	cmd := exec.CommandContext(ctx, mpv, mpvArgs("--audio-device=help")...)
	hideWindow(cmd)

	out, err := cmd.Output()
	if err != nil {
		return nil, errs.Wrap(errs.YouTubePlay, "Не получилось спросить у mpv список устройств.", err)
	}

	return parseDevices(string(out)), nil
}

// parseDevices разбирает ответ mpv на --audio-device=help.
//
// Строки вида «  'wasapi/{1a7e…}' (Динамики (Realtek))»: в кавычках — код для
// mpv, в скобках — имя из Windows. Раньше в списке стояли одни коды, и
// стример гадал, какой из четырёх wasapi/{…} его кабель. «auto» и «openal»
// выкидываем: первое — то же, что «системное устройство», второе — тот же
// выход по умолчанию через другую библиотеку.
func parseDevices(out string) []app.AudioDevice {
	var devices []app.AudioDevice
	for _, line := range strings.Split(out, "\n") {
		line = strings.TrimSpace(line)
		if !strings.HasPrefix(line, "'") {
			continue
		}
		id, rest, ok := strings.Cut(strings.TrimPrefix(line, "'"), "'")
		if !ok || id == "" || id == "auto" || id == "openal" {
			continue
		}
		name := strings.TrimSpace(rest)
		if strings.HasPrefix(name, "(") && strings.HasSuffix(name, ")") {
			name = strings.TrimSpace(name[1 : len(name)-1])
		}
		if name == "" {
			name = id
		}
		devices = append(devices, app.AudioDevice{ID: id, Name: name})
	}
	return devices
}

func firstNonEmpty(values ...string) string {
	for _, v := range values {
		if strings.TrimSpace(v) != "" {
			return v
		}
	}
	return ""
}

// SetOptions меняет устройство звука и громкость на ходу.
//
// Поля читает горутина проигрывания, поэтому только под блокировкой: голое
// присваивание снаружи — гонка.
func (p *Player) SetOptions(device string, volumePercent int) {
	p.mu.Lock()
	p.Device = device
	changed := p.volumePercent != volumePercent
	p.mu.Unlock()

	// Громкость идёт отдельным путём: её надо не только запомнить, но и
	// передать уже играющему mpv. Иначе ползунок подействует только на
	// следующий заказ — а убавить просят именно тот, что оглушает сейчас.
	if changed {
		p.SetVolumePercent(volumePercent)
	}
}

// fetchAudio скачивает звук ролика через обход во временную папку.
func (p *Player) fetchAudio(ctx context.Context, proxy, url string) (string, error) {
	ytdlp, _ := p.tools.Paths()
	if ytdlp == "" {
		return "", errs.New(errs.YouTubeNoTool, "yt-dlp не найден.")
	}
	dir := filepath.Join(os.TempDir(), "songrequest-youtube")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", errs.Wrap(errs.YouTubePlay, "Не смог подготовить папку для звука.", err)
	}
	// Хвосты прошлых запусков (приложение убили посреди трека).
	if old, _ := os.ReadDir(dir); len(old) > 0 {
		for _, f := range old {
			if info, err := f.Info(); err == nil && time.Since(info.ModTime()) > time.Hour {
				os.Remove(filepath.Join(dir, f.Name()))
			}
		}
	}

	ctx, cancel := context.WithTimeout(ctx, 2*time.Minute)
	defer cancel()
	started := time.Now()
	return p.audioTo(ctx, ytdlp, proxy, url, dir, started)
}
func (p *Player) audioTo(ctx context.Context, ytdlp, proxy, url, dir string, started time.Time) (string, error) {
	args := []string{"--ignore-config", "--match-filter", "!is_live", "-f", "bestaudio/best", "--no-playlist", "--no-part", "--no-warnings", "--force-overwrites", "--socket-timeout", "15", "--retries", "2", "--extractor-retries", "1", "-o", filepath.Join(dir, "%(id)s.%(ext)s"), "--print", "after_move:filepath"}
	if proxy != "" {
		args = append(args, "--proxy", proxy)
	}
	args = runtimeArgs(args)
	var errBuf bytes.Buffer
	cmd := exec.CommandContext(ctx, ytdlp, append(args, "--", url)...)
	hideWindow(cmd)
	cmd.Stderr = &errBuf
	out, err := cmd.Output()
	if err != nil {
		if transportFailure(errBuf.String()) {
			return "", errs.Wrap(errs.YouTubeNetwork, "Нет связи с YouTube. Проверь интернет и настройки обхода, затем повтори поиск.", err)
		}
		if needsCookies(errBuf.String()) {
			return "", errs.Wrap(errs.YouTubeCookies, cookiesText, err)
		}
		p.log.Warn("не скачал звук с YouTube через обход", "ошибка", err)
		return "", errs.Wrap(errs.YouTubePlay, "Не получилось скачать звук с YouTube.", err)
	}
	if len(bytes.TrimSpace(out)) == 0 {
		return "", errs.New(errs.YouTubeNotFound, "На YouTube ничего не нашлось.")
	}
	lines := strings.Split(strings.TrimSpace(string(out)), "\n")
	file := strings.TrimSpace(lines[len(lines)-1])
	if _, err := os.Stat(file); err != nil {
		return "", errs.Wrap(errs.YouTubePlay, "yt-dlp не сказал, куда сохранил звук.", err)
	}
	p.log.Info("звук с YouTube скачан через обход", "мс", time.Since(started).Milliseconds())
	return file, nil
}

func runtimeArgs(args []string) []string {
	if path, err := exec.LookPath("node"); err == nil && filepath.IsAbs(path) {
		args = append(args, "--js-runtimes", "node:"+path)
	}
	return args
}

// CheckPlayback не трогает очередь, mpv эфира и его временные файлы.
func (p *Player) CheckPlayback(ctx context.Context) error {
	ctx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()
	ytdlp, mpv := p.tools.Paths()
	dir, err := os.MkdirTemp("", "playcrowd-check-")
	if err != nil {
		return errs.Wrap(errs.YouTubePlay, "Не смог подготовить папку для звука.", err)
	}
	defer os.RemoveAll(dir)
	proxy, _ := p.via(ctx, false)
	file, err := p.audioWithRetry(ctx, proxy, func(px string) (string, error) {
		return p.audioTo(ctx, ytdlp, px, "https://www.youtube.com/watch?v=jNQXAC9IVRw", dir, time.Now())
	})
	if err != nil {
		return err
	}
	cmd := exec.CommandContext(ctx, mpv, mpvArgs("--no-config", "--ao=null", "--no-video", "--length=2", "--", file)...)
	hideWindow(cmd)
	if err := cmd.Run(); err != nil {
		return errs.Wrap(errs.YouTubePlay, "Не удалось воспроизвести тестовый звук через mpv.", err)
	}
	return nil
}

// Windows может включить pseudo-gui и удерживать процесс после конца трека.
func mpvArgs(args ...string) []string {
	return append([]string{"--player-operation-mode=cplayer", "--force-window=no", "--idle=no", "--keep-open=no", "--no-terminal"}, args...)
}
