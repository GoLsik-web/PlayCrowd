//go:build windows

// Package smtc читает и переключает музыку через системную панель Windows.
//
// ЗАЧЕМ ЭТО ВООБЩЕ. Главное ограничение всего приложения — норма запросов к
// Spotify. Client ID стример заводит на своём аккаунте, режим у такого ключа
// всегда «разработка», а норма там тесная: 29.08 Spotify закрыл приложению
// доступ на четыре с половиной часа, 10.09 — на двадцать один. Расширенную
// норму с мая 2025 дают только организациям от четверти миллиона
// пользователей, а несколько ключей с июля 2026 делят один общий запас. То
// есть выпросить больше нельзя ни за какие деньги.
//
// Значит надо перестать спрашивать. И оказывается, почти всё, что приложение
// спрашивало у Spotify по сети, Windows знает и так.
//
// ЧТО ТАКОЕ SMTC. Системная панель управления медиа — та самая, что всплывает
// при нажатии кнопок громкости. Любой проигрыватель, который в ней виден,
// отдаёт название, артиста, альбом, обложку, точное положение внутри трека,
// длительность и состояние (играет, на паузе, остановлен). Всё это лежит
// внутри Windows, стоит долю миллисекунды и не считается никакой нормой.
// Через неё же можно управлять: пауза, дальше, назад, перемотка.
//
// Проверено на этой машине: Spotify отдаёт название, артиста, альбом,
// положение с точностью до миллисекунд, длительность и паузу. Последнее
// особенно важно — паузу своей музыки приложение раньше не видело в принципе:
// в заголовке окна Spotify её нет, а по сети за ней ходить слишком дорого.
//
// ПОЧЕМУ ЗДЕСЬ СТОЛЬКО ВОЗНИ. Это WinRT, то есть COM: готовой библиотеки для
// Go нет, и разговаривать приходится через таблицы методов вручную. Взамен —
// ни одной чужой зависимости и по-прежнему один .exe без CGO.
//
// ДВА ПРАВИЛА, БЕЗ КОТОРЫХ ЭТО НЕ РАБОТАЕТ:
//
//  1. COM живёт по потокам операционной системы, а горутины между ними
//     переезжают. Поэтому вся работа идёт в одной горутине, прибитой к своему
//     потоку (runtime.LockOSThread), а остальные общаются с ней через канал.
//     Без этого вызов однажды попадёт на поток, где COM не заведён, и вернёт
//     невнятный отказ.
//
//  2. Ожидание асинхронных вызовов сделано опросом состояния, а не
//     обработчиком события. Обработчик — это объект COM, написанный на Go, со
//     своей таблицей методов и счётчиком ссылок; ошибка в нём роняет
//     приложение целиком. Опрос уродлив, но эти вызовы отвечают за
//     миллисекунды, и цена ему — несколько холостых проверок.
package smtc

import (
	"errors"
	"fmt"
	"runtime"
	"strings"
	"sync"
	"syscall"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

// Status — что делает проигрыватель. Числа заданы самой Windows.
type Status int32

const (
	StatusClosed   Status = 0
	StatusOpened   Status = 1
	StatusChanging Status = 2
	StatusStopped  Status = 3
	StatusPlaying  Status = 4
	StatusPaused   Status = 5
)

// Now — что играет прямо сейчас.
type Now struct {
	// App — чем играет, как это называет Windows. У Spotify из магазина это
	// «SpotifyAB.SpotifyMusic_...!Spotify», у обычного — «Spotify.exe».
	App    string
	Title  string
	Artist string
	Album  string
	Status Status
	// PositionMs и DurationMs — точные, из самой Windows. Ноль у
	// проигрывателей, которые не сообщают времени.
	PositionMs int
	DurationMs int
}

// Playing сообщает, звучит ли музыка прямо сейчас.
func (n Now) Playing() bool { return n.Status == StatusPlaying }

// Paused сообщает, стоит ли она на паузе.
func (n Now) Paused() bool { return n.Status == StatusPaused }

// Cmd — команда проигрывателю.
type Cmd int

const (
	CmdPlay Cmd = iota
	CmdPause
	CmdNext
	CmdPrevious
)

// ErrNoSession означает, что подходящего проигрывателя в системе нет.
var ErrNoSession = errors.New("подходящего проигрывателя в системе нет")

// SpotifyApp — подходит ли этот источник под Spotify.
//
// Проверяем по вхождению, а не по точному имени: у Spotify из Microsoft Store
// имя выглядит как «SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify», у обычной
// установки — «Spotify.exe». Сравнение по точной строке сломалось бы на
// первой же чужой машине.
func SpotifyApp(app string) bool {
	return strings.Contains(strings.ToLower(app), "spotify")
}

// ── разговор с Windows ───────────────────────────────────────────────

var (
	combase = syscall.NewLazyDLL("combase.dll")

	procRoInitialize            = combase.NewProc("RoInitialize")
	procRoGetActivationFactory  = combase.NewProc("RoGetActivationFactory")
	procWindowsCreateString     = combase.NewProc("WindowsCreateString")
	procWindowsDeleteString     = combase.NewProc("WindowsDeleteString")
	copyWinRTBuffer             = windows.NewLazySystemDLL("kernel32.dll").NewProc("RtlMoveMemory")
	procWindowsGetStringRawBuff = combase.NewProc("WindowsGetStringRawBuffer")
)

// guid — опознавательный номер интерфейса COM.
type guid struct {
	Data1 uint32
	Data2 uint16
	Data3 uint16
	Data4 [8]byte
}

// Номера взяты из описания самих интерфейсов Windows. Ошибка в любой цифре
// означает «такого интерфейса нет», поэтому менять их наугад бесполезно.
var (
	iidSessionManagerStatics = guid{0x2050C4EE, 0x11A0, 0x57DE, [8]byte{0xAE, 0xD7, 0xC9, 0x7C, 0x70, 0x33, 0x82, 0x45}}
	iidAsyncInfo             = guid{0x00000036, 0x0000, 0x0000, [8]byte{0xC0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x46}}
)

const classSessionManager = "Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager"

// Порядковые номера методов в таблице.
//
// Первые шесть заняты всегда: три от IUnknown (QueryInterface, AddRef,
// Release) и три от IInspectable. Свои методы интерфейса идут с шестого.
const firstMethod = 6

const (
	// IAsyncOperation<T>: put_Completed, get_Completed, GetResults.
	mAsyncGetResults = firstMethod + 2
	// IAsyncInfo: get_Id, get_Status, get_ErrorCode, Cancel, Close.
	mAsyncInfoStatus = firstMethod + 1

	// IGlobalSystemMediaTransportControlsSessionManagerStatics: RequestAsync.
	mStaticsRequestAsync = firstMethod

	// IGlobalSystemMediaTransportControlsSessionManager: GetCurrentSession,
	// GetSessions, дальше подписки на события — они нам не нужны.
	mManagerGetSessions = firstMethod + 1

	// IVectorView<T>: GetAt, get_Size, IndexOf, GetMany.
	mVectorGetAt = firstMethod
	mVectorSize  = firstMethod + 1

	// IGlobalSystemMediaTransportControlsSession, по порядку описания.
	mSessionSourceAppID     = firstMethod
	mSessionMediaProperties = firstMethod + 1
	mSessionTimeline        = firstMethod + 2
	mSessionPlaybackInfo    = firstMethod + 3
	mSessionPlay            = firstMethod + 4
	mSessionPause           = firstMethod + 5
	// Порядок по описанию: TryStop, TryRecord, TryFastForward, TryRewind,
	// TrySkipNext, TrySkipPrevious. 11.10 владелец поймал сдвиг на единицу:
	// здесь стояли 11 и 12, и «далее» включало предыдущий трек, а «назад»
	// звало смену канала, которую Spotify молча пропускает.
	mSessionNext     = firstMethod + 10
	mSessionPrevious = firstMethod + 11

	// IGlobalSystemMediaTransportControlsSessionMediaProperties.
	mPropsTitle      = firstMethod
	mPropsArtist     = firstMethod + 3
	mPropsAlbumTitle = firstMethod + 4

	// IGlobalSystemMediaTransportControlsSessionTimelineProperties:
	// StartTime, EndTime, MinSeekTime, MaxSeekTime, Position, LastUpdatedTime.
	mTimelineEndTime     = firstMethod + 1
	mTimelinePosition    = firstMethod + 4
	mTimelineLastUpdated = firstMethod + 5

	// IGlobalSystemMediaTransportControlsSessionPlaybackInfo:
	// Controls, PlaybackStatus, ...
	mPlaybackStatus = firstMethod + 1
)

// WinRT возвращает адрес интерфейса. Храним его типизированным до Release.
type comObject struct{ vtable *[128]uintptr }

// call передаёт адреса выходных параметров через SyscallN. Они должны
// оставаться действительными при росте стека внутри обёртки.
//
//go:uintptrescapes
func call(this *comObject, index int, args ...uintptr) uintptr {
	if this == nil || this.vtable == nil {
		return 0x80004003
	} // E_POINTER
	all := append([]uintptr{uintptr(unsafe.Pointer(this))}, args...)
	ret, _, _ := syscall.SyscallN(this.vtable[index], all...)
	runtime.KeepAlive(this)
	return ret
}

func release(this *comObject) {
	if this != nil {
		call(this, 2)
	}
}

func failed(hr uintptr) bool { return int32(hr) < 0 }

func hrError(what string, hr uintptr) error {
	return fmt.Errorf("%s: 0x%08X", what, uint32(hr))
}

// ── строки ───────────────────────────────────────────────────────────

// hstring — строка в том виде, в каком её понимает WinRT. Создавать и
// удалять её обязано одно и то же место, иначе течёт память.
type hstring uintptr

func newHString(s string) (hstring, error) {
	u16, err := syscall.UTF16FromString(s)
	if err != nil {
		return 0, err
	}
	var h hstring
	hr, _, _ := procWindowsCreateString.Call(
		uintptr(unsafe.Pointer(&u16[0])), uintptr(len(u16)-1), uintptr(unsafe.Pointer(&h)))
	if failed(hr) {
		return 0, hrError("не создал строку", hr)
	}
	return h, nil
}

func (h hstring) free() {
	if h != 0 {
		procWindowsDeleteString.Call(uintptr(h))
	}
}

// text превращает строку WinRT в обычную.
func (h hstring) text() string {
	if h == 0 {
		return ""
	}
	var n uint32
	ptr, _, _ := procWindowsGetStringRawBuff.Call(uintptr(h), uintptr(unsafe.Pointer(&n)))
	if ptr == 0 || n == 0 {
		return ""
	}
	buf := make([]uint16, n)
	copyWinRTBuffer.Call(uintptr(unsafe.Pointer(&buf[0])), ptr, uintptr(n)*2)
	return syscall.UTF16ToString(buf)
}

// getString читает строковое свойство и сразу убирает за собой.
func getString(this *comObject, method int) string {
	var h hstring
	if hr := call(this, method, uintptr(unsafe.Pointer(&h))); failed(hr) {
		return ""
	}
	defer h.free()
	return h.text()
}

// ── ожидание асинхронного вызова ─────────────────────────────────────

// await дожидается конца асинхронного вызова и отдаёт его итог.
//
// Опросом, а не обработчиком события: обработчик пришлось бы собирать как
// объект COM с рукописной таблицей методов, а это тот род кода, в котором
// ошибка роняет приложение целиком. Здешние вызовы отвечают за миллисекунды.
func await[T *comObject | uint8](op *comObject) (T, error) {
	var result T
	if op == nil {
		return result, errors.New("асинхронный вызов ничего не вернул")
	}
	defer release(op)

	var info *comObject
	if hr := call(op, 0, uintptr(unsafe.Pointer(&iidAsyncInfo)), uintptr(unsafe.Pointer(&info))); failed(hr) {
		return result, hrError("не спросил состояние вызова", hr)
	}
	defer release(info)

	const (
		started   = 0
		completed = 1
	)
	// Здоровый WinRT SMTC отвечает за 1–15 мс. При быстром пролистывании треков
	// Spotify иногда подвисает на 5 секунд — ждать столько на единственном потоке
	// COM нельзя, иначе все следующие Read/Control встают в пробку.
	deadline := time.Now().Add(600 * time.Millisecond)
	for {
		var status int32
		if hr := call(info, mAsyncInfoStatus, uintptr(unsafe.Pointer(&status))); failed(hr) {
			return result, hrError("не прочитал состояние вызова", hr)
		}
		if status != started {
			if status != completed {
				return result, fmt.Errorf("Windows не выполнила вызов (состояние %d)", status)
			}
			break
		}
		if time.Now().After(deadline) {
			return result, errors.New("Windows не ответила вовремя")
		}
		// Пауза короткая: обычно хватает первой же проверки.
		time.Sleep(time.Millisecond)
	}

	if hr := call(op, mAsyncGetResults, uintptr(unsafe.Pointer(&result))); failed(hr) {
		return result, hrError("не забрал итог вызова", hr)
	}
	return result, nil
}

// ── работник ─────────────────────────────────────────────────────────

// Вся работа с COM идёт в одной горутине, прибитой к своему потоку.
// См. правило 1 в описании пакета.

type job struct {
	do   func() (Now, error)
	done chan result
}

type result struct {
	now Now
	err error
}

var (
	once  sync.Once
	queue chan job
	// startErr — чем кончился запуск. Если COM не завёлся, все вызовы
	// отвечают этой ошибкой, а не пытаются работать дальше.
	startErr error
)

func start() {
	queue = make(chan job)
	ready := make(chan error, 1)

	go func() {
		runtime.LockOSThread()
		defer runtime.UnlockOSThread()

		// RO_INIT_MULTITHREADED. Приложение зовёт нас из своих горутин, и
		// однопоточная квартира потребовала бы качать очередь сообщений.
		const roInitMultithreaded = 1
		hr, _, _ := procRoInitialize.Call(roInitMultithreaded)
		// S_FALSE (0x1) означает «уже заведено» — это не беда.
		if failed(hr) {
			ready <- hrError("не завёл COM", hr)
			return
		}
		ready <- nil

		defer resetManager()
		for j := range queue {
			now, err := j.do()
			j.done <- result{now, err}
		}
	}()

	startErr = <-ready
}

// run выполняет работу в потоке, где заведён COM.
func run(do func() (Now, error)) (Now, error) {
	once.Do(start)
	if startErr != nil {
		return Now{}, startErr
	}
	done := make(chan result, 1)
	queue <- job{do: do, done: done}
	r := <-done
	return r.now, r.err
}

// ── сама работа ──────────────────────────────────────────────────────

// Только поток очереди run владеет ссылкой на менеджер Windows.
// Сеанс выбирается заново даже при смене проигрывателя без перезапуска.
var sharedManager *comObject
var managerSince time.Time

func resetManager() {
	if sharedManager != nil {
		release(sharedManager)
		sharedManager = nil
	}
}

func currentSession(want func(string) bool) (*comObject, string, error) {
	if time.Since(managerSince) >= 15*time.Minute {
		resetManager()
	}
	for attempt := 0; ; attempt++ {
		if sharedManager == nil {
			m, err := manager()
			if err != nil {
				return nil, "", err
			}
			if m == nil {
				return nil, "", ErrNoSession
			}
			sharedManager = m
			managerSince = time.Now()
		}
		session, app, err := pick(sharedManager, want)
		if err == nil || errors.Is(err, ErrNoSession) {
			return session, app, err
		}
		resetManager()
		// Повторяем только чтение списка, никогда саму команду.
		if attempt > 0 {
			return nil, "", err
		}
	}
}

func manager() (*comObject, error) {
	name, err := newHString(classSessionManager)
	if err != nil {
		return nil, err
	}
	defer name.free()

	var statics *comObject
	hr, _, _ := procRoGetActivationFactory.Call(uintptr(name),
		uintptr(unsafe.Pointer(&iidSessionManagerStatics)), uintptr(unsafe.Pointer(&statics)))
	if failed(hr) {
		return nil, hrError("Windows не дала доступ к панели управления медиа", hr)
	}
	defer release(statics)

	var op *comObject
	if hr := call(statics, mStaticsRequestAsync, uintptr(unsafe.Pointer(&op))); failed(hr) {
		return nil, hrError("не запросил список проигрывателей", hr)
	}
	return await[*comObject](op)
}

// pick находит сеанс подходящего проигрывателя.
//
// Возвращает и сам сеанс, и его имя: имя потом попадает в лог, а по логу
// разбираются чужие машины, где Spotify может называться иначе.
func pick(mgr *comObject, want func(string) bool) (*comObject, string, error) {
	var list *comObject
	if hr := call(mgr, mManagerGetSessions, uintptr(unsafe.Pointer(&list))); failed(hr) {
		return nil, "", hrError("не прочитал список проигрывателей", hr)
	}
	if list == nil {
		return nil, "", ErrNoSession
	}
	defer release(list)

	var size uint32
	if hr := call(list, mVectorSize, uintptr(unsafe.Pointer(&size))); failed(hr) {
		return nil, "", hrError("не посчитал проигрыватели", hr)
	}

	for i := uint32(0); i < size; i++ {
		var session *comObject
		if hr := call(list, mVectorGetAt, uintptr(i), uintptr(unsafe.Pointer(&session))); failed(hr) || session == nil {
			continue
		}
		app := getString(session, mSessionSourceAppID)
		if want == nil || want(app) {
			return session, app, nil
		}
		release(session)
	}
	return nil, "", ErrNoSession
}

// Read спрашивает Windows, что играет.
//
// want отбирает проигрыватель по его имени; nil означает «первый попавшийся».
// Второе значение — нашёлся ли подходящий.
func Read(want func(app string) bool) (Now, bool, error) {
	now, err := run(func() (Now, error) {
		session, app, err := currentSession(want)
		if err != nil {
			return Now{}, err
		}
		defer release(session)

		out := Now{App: app}

		// Название и артист — асинхронный вызов, всё остальное обычный.
		var op *comObject
		if hr := call(session, mSessionMediaProperties, uintptr(unsafe.Pointer(&op))); !failed(hr) {
			if props, err := await[*comObject](op); err == nil && props != nil {
				out.Title = getString(props, mPropsTitle)
				out.Artist = getString(props, mPropsArtist)
				out.Album = getString(props, mPropsAlbumTitle)
				release(props)
			}
		}

		var status int32
		var info *comObject
		if hr := call(session, mSessionPlaybackInfo, uintptr(unsafe.Pointer(&info))); !failed(hr) && info != nil {
			call(info, mPlaybackStatus, uintptr(unsafe.Pointer(&status)))
			release(info)
		}
		out.Status = Status(status)

		var timeline *comObject
		if hr := call(session, mSessionTimeline, uintptr(unsafe.Pointer(&timeline))); !failed(hr) && timeline != nil {
			posMs := ticksToMs(readTicks(timeline, mTimelinePosition))
			durMs := ticksToMs(readTicks(timeline, mTimelineEndTime))
			// Windows SMTC обновляет Position редко (при старте/перемотке/паузе),
			// запоминая момент обновления в LastUpdatedTime (100-нс тики от 1601-01-01 UTC).
			// Пока трек играет, досчитываем прошедшее с этого момента время.
			if out.Status == StatusPlaying {
				if updatedTicks := readTicks(timeline, mTimelineLastUpdated); updatedTicks > 116444736000000000 {
					unixNs := (updatedTicks - 116444736000000000) * 100
					updatedAt := time.Unix(0, unixNs)
					if elapsed := time.Since(updatedAt); elapsed > 0 && elapsed < 10*time.Minute {
						posMs += int(elapsed.Milliseconds())
					}
				}
			}
			if durMs > 0 && posMs > durMs {
				posMs = durMs
			}
			out.PositionMs = posMs
			out.DurationMs = durMs
			release(timeline)
		}
		return out, nil
	})
	if errors.Is(err, ErrNoSession) {
		return Now{}, false, nil
	}
	if err != nil {
		return Now{}, false, err
	}
	return now, true, nil
}

// Control отдаёт команду проигрывателю.
func Control(want func(app string) bool, cmd Cmd) error {
	method, ok := map[Cmd]int{
		CmdPlay:     mSessionPlay,
		CmdPause:    mSessionPause,
		CmdNext:     mSessionNext,
		CmdPrevious: mSessionPrevious,
	}[cmd]
	if !ok {
		return errors.New("непонятная команда проигрывателю")
	}

	_, err := run(func() (Now, error) {
		session, _, err := currentSession(want)
		if err != nil {
			return Now{}, err
		}
		defer release(session)

		var op *comObject
		if hr := call(session, method, uintptr(unsafe.Pointer(&op))); failed(hr) {
			return Now{}, hrError("проигрыватель не принял команду", hr)
		}
		// Итог — «получилось или нет». Сам ответ нам не нужен: если
		// проигрыватель откажется, это будет видно по тому, что ничего не
		// изменилось, а гадать за него мы всё равно не станем.
		_, err = await[uint8](op)
		if err != nil {
			return Now{}, err
		}

		return Now{}, nil
	})
	return err
}

// readTicks читает время из свойства. Windows меряет его сотнями наносекунд.
func readTicks(this *comObject, method int) int64 {
	var ticks int64
	if hr := call(this, method, uintptr(unsafe.Pointer(&ticks))); failed(hr) {
		return 0
	}
	return ticks
}

func ticksToMs(ticks int64) int {
	if ticks <= 0 {
		return 0
	}
	return int(ticks / 10_000)
}
