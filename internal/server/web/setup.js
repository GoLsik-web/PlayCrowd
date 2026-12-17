// Знакомство: своя полоса заголовка, заставка при запуске и мастер первой
// настройки.
//
// Зачем это отдельный файл. app.js — панель, которую стример видит каждый
// день; здесь — первые полторы минуты знакомства с программой. Эти две вещи
// живут по разным правилам и меняются в разное время, поэтому и лежат
// врозь. Общее у них ровно одно: снимок состояния. Панель отдаёт его сюда
// вызовом window.srSetupState.
//
// Ни одной новой ручки у приложения мастер не просит: он нажимает те же самые
// кнопки, что и панель, — «включить обход», «подключить Spotify», «сохранить
// настройки». Поэтому пройденный мастер и настроенная руками панель дают
// ровно одно и то же состояние.
(() => {
  const $ = (id) => document.getElementById(id);

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));

  // Перевод (см. i18n.js). В русском режиме t() возвращает ключ как есть.
  const t = (ru, vars) => (window.I18N ? window.I18N.t(ru, vars) : ru);
  const en = () => !!(window.I18N && window.I18N.lang() === "en");
  // tt — для многострочных кусков разметки: ключ словаря — тот же текст со
  // схлопнутыми пробелами. По-русски отдаёт исходник байт в байт.
  const tt = (s) => (en() ? t(s.replace(/\s+/g, " ").trim()) : s);

  // ── своя полоса заголовка ──────────────────────────────────────────
  //
  // Показывается только в окне программы. Проверяем не по названию браузера,
  // а по тому, есть ли у страницы связь с окном: имена srWindow* вставляет
  // само приложение. В браузере их нет — и полосы там нет, потому что двигать
  // и закрывать нечего.

  function setupTitlebar() {
    const bar = $("titlebar");
    if (!bar || typeof window.srWindowDrag !== "function") return;

    document.body.classList.add("has-titlebar");

    // Тянем окно за всю полосу, кроме кнопок.
    const grip = bar.querySelector(".tb-grip");
    grip.addEventListener("mousedown", (e) => {
      // Только левая кнопка: правой Windows показывает своё меню окна.
      if (e.button !== 0) return;
      window.srWindowDrag();
    });
    // Двойной щелчок по полосе разворачивает окно и возвращает обратно —
    // так делает любое окно Windows, и отучать от этого никого нельзя.
    grip.addEventListener("dblclick", () => window.srWindowMaxToggle());

    bar.querySelector(".win-min").onclick = () => window.srWindowMinimize();
    bar.querySelector(".win-max").onclick = () => window.srWindowMaxToggle();
    bar.querySelector(".win-close").onclick = () => window.srWindowHide();

    // Приложение сообщает сюда, развёрнуто ли окно: значок на кнопке разный,
    // а сама страница про это не знает — для неё разворот ничем не отличается
    // от того, что окно растянули мышью.
    window.srMaximized = (on) => {
      const btn = bar.querySelector(".win-max");
      btn.dataset.on = on ? "1" : "";
      const label = tt(on ? "Свернуть в окно" : "Развернуть");
      btn.title = label;
      btn.setAttribute("aria-label", label);
    };
    if (typeof window.srWindowIsMaximized === "function") {
      window.srWindowIsMaximized().then(window.srMaximized, () => {});
    }
  }

  // ── заставка ───────────────────────────────────────────────────────
  //
  // Саму заставку — пластинку на прозрачном фоне — показывает программа,
  // ещё до этой страницы (internal/desktop/splash_windows.go). Странице
  // остаётся две вещи: сказать, что она загрузилась (srPageReady), и мягко
  // проявиться, пока круглое окно раскрывается в прямоугольник (srReveal).
  window.srReveal = (ms) => {
    const root = document.documentElement;
    root.style.setProperty("--reveal-ms", (ms || 750) + "ms");
    root.classList.add("reveal");
    setTimeout(() => root.classList.remove("reveal"), (ms || 750) + 900);
  };

  // ── рисованные схемы ───────────────────────────────────────────────
  //
  // Вместо снимков чужих сайтов. Снимок понятнее ровно до того дня, когда
  // Spotify или Twitch поменяют свою страницу: тогда он начинает врать, а
  // человек ищет кнопку, которой больше нет. Схема показывает устройство
  // страницы — где адрес, где поле, где кнопка, — и стареет медленнее. Плюс
  // она весит килобайты, а не мегабайты внутри .exe.

  const C = {
    bg: "#0b0d0e", raise: "#14171a", line: "#282c30",
    ink: "#e8ebed", dim: "#8b9298", lime: "#c8f751",
  };

  // window рисует окно браузера с адресной строкой и содержимым.
  function browserArt(url, inner, h = 210) {
    return `<svg viewBox="0 0 640 ${h}" role="img" aria-label="${esc(t("Схема страницы: {url}", { url }))}">
      <rect x="1" y="1" width="638" height="${h - 2}" rx="12" fill="${C.bg}" stroke="${C.line}"/>
      <rect x="1" y="1" width="638" height="34" rx="12" fill="${C.raise}"/>
      <rect x="1" y="24" width="638" height="12" fill="${C.raise}"/>
      <circle cx="22" cy="18" r="4" fill="${C.line}"/>
      <circle cx="38" cy="18" r="4" fill="${C.line}"/>
      <circle cx="54" cy="18" r="4" fill="${C.line}"/>
      <rect x="72" y="8" width="548" height="20" rx="10" fill="${C.bg}" stroke="${C.line}"/>
      <text x="86" y="22" font-family="Manrope, sans-serif" font-size="11" fill="${C.dim}">${esc(url)}</text>
      ${inner}
    </svg>`;
  }

  // field рисует строку «подпись — поле», при hot=true поле подсвечено лаймом.
  function fieldArt(x, y, w, label, value, hot) {
    const stroke = hot ? C.lime : C.line;
    const ink = hot ? C.lime : C.dim;
    return `
      <text x="${x}" y="${y}" font-family="Manrope, sans-serif" font-size="10"
            fill="${C.dim}" letter-spacing="1">${esc(t(label))}</text>
      <rect x="${x}" y="${y + 8}" width="${w}" height="26" rx="7"
            fill="${C.bg}" stroke="${stroke}" ${hot ? 'stroke-width="1.5"' : ""}/>
      <text x="${x + 10}" y="${y + 25}" font-family="ui-monospace, Consolas, monospace"
            font-size="11" fill="${ink}">${esc(t(value))}</text>`;
  }

  function buttonArt(x, y, w, text, hot) {
    return `
      <rect x="${x}" y="${y}" width="${w}" height="26" rx="13"
            fill="${hot ? C.lime : "none"}" stroke="${hot ? C.lime : C.line}"/>
      <text x="${x + w / 2}" y="${y + 17}" text-anchor="middle"
            font-family="Manrope, sans-serif" font-size="11" font-weight="600"
            fill="${hot ? "#0d1204" : C.dim}">${esc(t(text))}</text>`;
  }

  // ── шаги ───────────────────────────────────────────────────────────
  //
  const host = location.host;
  // Адреса возврата берутся с сервера (/api/setup): он знает, на каком адресе
  // реально слушает. Здесь — только запасной вариант до ответа.
  let redirectURI = `http://127.0.0.1:${location.port || 8977}/callback`;
  let donationsURI = `http://127.0.0.1:${location.port || 8977}/donations/callback`;

  // tunnelNeeded — Spotify недавно отказал напрямую «не работает из этой
  // страны». Только тогда шаг обхода важный: у кого Spotify открывается и так,
  // тому обход не нужен вовсе.
  const tunnelNeeded = () => {
    const at = config && config.tunnel_needed_at ? Date.parse(config.tunnel_needed_at) : 0;
    return at > 0 && Date.now() - at < 7 * 24 * 3600 * 1000;
  };
  const tunnelReady = () => {
    const tn = (state && state.tunnel) || {};
    return !!(tn.on || tn.standby);
  };
  const widgetURL = `http://${host}/widget`;

  const accounts = [
    {
      id: "spotify", name: "Spotify", title: "Подключить Spotify",
      why: "Для управления музыкой нужен Premium. Вставь Client ID своего приложения Spotify. Секретный ключ не нужен.",
      art: () => browserArt("developer.spotify.com/dashboard → Create app", `
        ${fieldArt(30, 60, 260, "APP NAME", "Заказ музыки", false)}
        ${fieldArt(30, 118, 260, "APP DESCRIPTION", "музыка по заказам зрителей", false)}
        ${fieldArt(320, 60, 290, "REDIRECT URI  ← самое важное", redirectURI, true)}
        ${buttonArt(320, 118, 70, "Add", true)}
        <text x="400" y="136" font-family="Manrope" font-size="10" fill="${C.dim}">не нажмёшь Add — адрес не сохранится</text>
        ${buttonArt(540, 170, 70, "Save", false)}
        <text x="30" y="180" font-family="Manrope" font-size="10" fill="${C.dim}">☑ Web API</text>
      `),
      guide: () => `
        <ol class="steps-list">
          <li>${tt(`Открой <b>developer.spotify.com/dashboard</b> и войди
              <b>тем же аккаунтом Spotify</b>, на котором у тебя Premium`)}</li>
          <li>${tt(`Нажми <b>Create app</b>. Название и описание — любые`)}</li>
          <li>${tt(`В поле <b>Redirect URI</b> вставь адрес выше и обязательно нажми
              <b>Add</b> справа от поля`)}</li>
          <li>${tt(`Поставь галочку <b>Web API</b>, согласись с условиями и нажми <b>Save</b>`)}</li>
          <li>${tt(`Зайди в <b>Settings</b> приложения и скопируй <b>Client ID</b>.
              <span class="quiet">Client secret не нужен — не показывай его никому.</span>`)}</li>
        </ol>
      `,
    },
    {
      id: "twitch", name: "Twitch", title: "Подключить Twitch",
      why: "Вставь Client ID приложения Twitch. После подключения появится код для входа на сайт.",
      art: () => browserArt("dev.twitch.tv/console/apps → Register Your Application", `
        ${fieldArt(30, 60, 260, "NAME", "Заказ музыки", false)}
        ${fieldArt(30, 118, 260, "CATEGORY", "Broadcasting Suite", false)}
        ${fieldArt(320, 60, 290, "OAUTH REDIRECT URLS", "http://localhost", true)}
        ${buttonArt(320, 118, 70, "Add", true)}
        ${buttonArt(540, 170, 70, "Create", false)}
        <text x="30" y="180" font-family="Manrope" font-size="10" fill="${C.dim}">Client Type: Public (если такого поля нет — ничего не делай)</text>
      `),
      guide: () => `
        <ol class="steps-list">
          <li>${tt(`Включи на аккаунте Twitch <b>двухфакторную защиту</b> — без неё Twitch не даст
              зарегистрировать приложение. <span class="quiet">Настройки → Безопасность и приватность.</span>`)}</li>
          <li>${tt(`Открой <b>dev.twitch.tv/console/apps</b> и нажми <b>Register Your Application</b>`)}</li>
          <li>${tt(`Имя — любое, но уникальное на весь Twitch. Ругнётся «занято» — допиши свой ник`)}</li>
          <li>${tt(`В <b>OAuth Redirect URLs</b> вставь адрес выше и нажми <b>Add</b>.
              <span class="quiet">Приложению этот адрес не нужен, но поле обязательное.</span>`)}</li>
          <li>${tt(`Category — <b>Broadcasting Suite</b>, Client Type — <b>Public</b>, капча,
              <b>Create</b>`)}</li>
          <li>${tt(`Нажми <b>Manage</b> у созданного приложения и скопируй <b>Client ID</b>.
              <span class="quiet">Кнопку New Secret не трогай.</span>`)}</li>
        </ol>
      `,
    },
  ];

  const extras = [
    {
      id: "tunnel",
      name: "Обход блокировок",
      // Англоязычным обход не нужен: Spotify у них работает напрямую.
      title: "Обход блокировок",
      why: "Если Spotify недоступен из твоей сети, настрой подключение для приложения. Вставь сюда ключ от своего VPN или ссылку на подписку — приложение само скачает всё нужное, переберёт серверы и оставит тот, через который Spotify работает. Отдельных программ запускать не надо.",
      art: () => `<svg viewBox="0 0 640 150" role="img" aria-label="Схема: приложение ходит к Spotify через сервер обхода">
        <rect x="14" y="46" width="150" height="58" rx="12" fill="${C.raise}" stroke="${C.line}"/>
        <text x="89" y="72" text-anchor="middle" font-family="Manrope" font-size="12" fill="${C.ink}">Это приложение</text>
        <text x="89" y="90" text-anchor="middle" font-family="Manrope" font-size="10" fill="${C.dim}">твой компьютер</text>

        <path d="M170 75 h70" stroke="${C.lime}" stroke-width="1.5" stroke-dasharray="4 4"/>
        <path d="M236 70 l8 5 -8 5 z" fill="${C.lime}"/>

        <rect x="246" y="40" width="150" height="70" rx="12" fill="${C.raise}" stroke="${C.lime}"/>
        <text x="321" y="66" text-anchor="middle" font-family="Manrope" font-size="12" fill="${C.lime}">Сервер обхода</text>
        <text x="321" y="84" text-anchor="middle" font-family="Manrope" font-size="10" fill="${C.dim}">по твоему ключу</text>
        <text x="321" y="100" text-anchor="middle" font-family="Manrope" font-size="10" fill="${C.dim}">выбирается сам</text>

        <path d="M402 75 h70" stroke="${C.lime}" stroke-width="1.5" stroke-dasharray="4 4"/>
        <path d="M468 70 l8 5 -8 5 z" fill="${C.lime}"/>

        <rect x="478" y="46" width="148" height="58" rx="12" fill="${C.raise}" stroke="${C.line}"/>
        <text x="552" y="72" text-anchor="middle" font-family="Manrope" font-size="12" fill="${C.ink}">Spotify</text>
        <text x="552" y="90" text-anchor="middle" font-family="Manrope" font-size="10" fill="${C.dim}">заказы и плеер</text>

        <text x="14" y="26" font-family="Manrope" font-size="10" fill="${C.dim}" letter-spacing="1">ЧЕРЕЗ ОБХОД ИДУТ ТОЛЬКО ЗАПРОСЫ К SPOTIFY — ИГРА, ЧАТ И СТРИМ ОСТАЮТСЯ НА ПРЯМОМ КАНАЛЕ</text>
      </svg>`,
      body: () => `
        <ol class="steps-list">
          <li>${tt(`Открой личный кабинет своего VPN и найди там <b>ссылку на подписку</b>
              («Subscription», «Импорт в v2rayN») или отдельный ключ вида
              <span class="quiet">vless://…</span>, <span class="quiet">trojan://…</span>,
              <span class="quiet">ss://…</span>`)}</li>
          <li>${tt(`Скопируй её целиком и вставь в поле ниже`)}</li>
          <li>${tt(`Нажми <b>Включить обход</b> и подожди. В первый раз приложение качает
              программу обхода и перебирает серверы — до пары минут`)}</li>
        </ol>
        <label class="setup-field">
          <span>Ключ от VPN или ссылка на подписку</span>
          <input type="password" id="su-tunnel" spellcheck="false" autocomplete="off"
                 placeholder="vless://… или https://…">
        </label>
        <div class="setup-acts">
          <button class="s-btn key" data-act="tunnel-on">Включить обход</button>
        </div>
        <div class="check" id="su-check"></div>
        <p class="why">${tt(`Ключ никому не виден: он ложится в хранилище паролей Windows.
          В настройках приложения и в архиве диагностики его нет.
          <br>Если Spotify у тебя открывается без всякого VPN — этот шаг можно пропустить.`)}</p>`,
      check: (s) => {
        const tn = (s && s.tunnel) || {};
        if (tn.on) return { ok: true, text: t("Обход работает: {server}", { server: tn.server || t("сервер выбран") }) };
        // Ключ вставлен, а обход не поднят, потому что Spotify отвечает и без
        // него: шаг сдан, чинить нечего.
        if (tn.standby) {
          return { ok: true, text: tn.note || t("Ключ сохранён. Обход наготове — сейчас Spotify отвечает и без него.") };
        }
        if (tn.note) return { ok: false, text: tn.note };
        return { ok: false, text: t("Обход пока не включён.") };
      },
    },
    {
      id: "reward",
      name: "Награда за баллы",
      // Канал без баллов награду не получит никогда — требовать её нечестно.
      title: "Награда за баллы канала",
      why: "Приложение само создаст на твоём канале награду: зритель тратит баллы, пишет название трека — заказ прилетает сюда. Руками награду создавать нельзя: за чужую награду Twitch не даёт вернуть баллы, если трек не подошёл.",
      art: () => `<svg viewBox="0 0 640 150" role="img" aria-label="Схема: награда на канале">
        <rect x="1" y="1" width="638" height="148" rx="12" fill="${C.bg}" stroke="${C.line}"/>
        <rect x="30" y="34" width="250" height="82" rx="10" fill="${C.raise}" stroke="${C.line}"/>
        <rect x="46" y="52" width="46" height="46" rx="8" fill="${C.lime}" opacity=".18"/>
        <text x="69" y="81" text-anchor="middle" font-family="Manrope" font-size="14" fill="${C.lime}">♪</text>
        <text x="108" y="70" font-family="Manrope" font-size="13" fill="${C.ink}">Заказ трека</text>
        <text x="108" y="90" font-family="Manrope" font-size="11" fill="${C.dim}">1000 баллов</text>
        <path d="M292 75 h60" stroke="${C.line}" stroke-width="1.5"/>
        <path d="M348 70 l8 5 -8 5 z" fill="${C.dim}"/>
        <rect x="360" y="34" width="250" height="82" rx="10" fill="${C.raise}" stroke="${C.line}"/>
        <text x="380" y="64" font-family="Manrope" font-size="11" fill="${C.dim}">зритель пишет</text>
        <text x="380" y="86" font-family="Manrope" font-size="13" fill="${C.ink}">queen bohemian rhapsody</text>
        <text x="380" y="104" font-family="Manrope" font-size="10" fill="${C.dim}">не нашлось — баллы вернутся сами</text>
      </svg>`,
      body: () => `
        <label class="setup-field">
          <span>Название награды</span>
          <input type="text" id="su-reward-title" spellcheck="false" placeholder="Заказ трека">
        </label>
        <label class="setup-field">
          <span>Сколько баллов стоит заказ</span>
          <input type="number" id="su-reward-cost" min="1" max="1000000" placeholder="1000">
        </label>
        <div class="setup-acts">
          <button class="s-btn key" data-act="save-reward">Сохранить</button>
        </div>
        <div class="check" id="su-check"></div>
        <p class="why">${tt(`Баллы канала есть только у аффилиатов и партнёров Twitch.
          Если у тебя обычный канал, награду создать невозможно — это ограничение Twitch.
          Заказы за донат при этом работают.`)}</p>`,
      fill: (cfg) => {
        $("su-reward-title").value = (cfg && cfg.reward_title) || t("Заказ трека");
        $("su-reward-cost").value = (cfg && cfg.reward_cost) || 1000;
      },
      check: (s) => {
        if (s && s.twitch && s.twitch.reward_ready) return { ok: true, text: t("Награда на канале создана.") };
        if (noPoints()) return { ok: true, text: t("На канале нет баллов, шаг пропущен. Заказы за донат работают.") };
        return { ok: false, text: s && s.twitch && s.twitch.connected
          ? t("Награды пока нет. Нажми «Сохранить» — приложение создаст её само.")
          : t("Награды пока нет. Она появится сразу после подключения Twitch.") };
      },
    },
    {
      id: "playlist",
      name: "Запасной плейлист",
      title: "Запасной плейлист",
      why: "Когда очередь заказов кончилась, приложение возвращает твою музыку туда, где ты её остановил. Если вернуть не вышло — включит вот этот плейлист, чтобы в эфире не повисла тишина.",
      art: null,
      body: () => `
        <label class="setup-field">
          <span>Плейлист</span>
          <select id="su-playlist"><option value="">— загружаю… —</option></select>
        </label>
        <div class="setup-acts">
          <button class="s-btn key" data-act="save-playlist">Сохранить</button>
        </div>
        <div class="check" id="su-check"></div>
        <p class="why">${tt(`Список берётся из твоего Spotify — значит шаг работает только после
          входа. Пропустил вход — пропусти и этот шаг, потом настроишь в панели.`)}</p>`,
      fill: (cfg) => loadPlaylists(cfg),
      check: (s, cfg) => cfg && cfg.fallback_playlist_id
        ? { ok: true, text: (cfg.fallback_playlist_name ? t("Выбран: {name}", { name: cfg.fallback_playlist_name }) : t("Выбран плейлист")) }
        : { ok: false, text: t("Плейлист не выбран — можно и потом.") },
    },
    {
      id: "donations",
      name: "Донаты",
      title: "Заказы за донат",
      why: "Кроме баллов канала, заказ можно принимать за донат. Работает с DonationAlerts, DonatePay и DonateX — настраивай те, которыми пользуешься, остальные оставь пустыми.",
      art: null,
      body: () => `
        <label class="setup-field">
          <span>Client ID DonationAlerts</span>
          <input type="text" id="su-da" spellcheck="false" autocomplete="off" placeholder="если пользуешься">
        </label>
        <label class="setup-field">
          <span>Ключ DonatePay</span>
          <input type="text" id="su-dp" spellcheck="false" autocomplete="off" placeholder="если пользуешься">
        </label>
        <label class="setup-field">
          <span>Ключ DonateX</span>
          <input type="text" id="su-dx" spellcheck="false" autocomplete="off" placeholder="если пользуешься">
        </label>
        <label class="setup-field">
          <span>Донат от какой суммы считается заказом (в валюте твоего счёта в сервисе)</span>
          <input type="number" id="su-donation-min" min="1" placeholder="100">
        </label>
        <p class="why">${t("Адрес возврата для приложения DonationAlerts (поле Redirect URL):")}</p>
        <div class="copyline">
          <code>${esc(donationsURI)}</code>
          <button class="s-btn" data-act="copy" data-text="${esc(donationsURI)}">${t("Скопировать")}</button>
        </div>
        <div class="setup-acts">
          <button class="s-btn key" data-act="save-donations">Сохранить</button>
          <button class="s-btn" data-act="da-login">Подключить DonationAlerts</button>
        </div>
        <div class="check" id="su-check"></div>
        <p class="why">${tt(`Ключи лежат в личных кабинетах самих сервисов, в разделе
          для разработчиков. Это единственный шаг, который спокойно делается потом,
          посреди недели.`)}</p>`,
      fill: (cfg) => {
        $("su-da").value = (cfg && cfg.donationalerts_client_id) || "";
        $("su-dp").value = (cfg && cfg.donatepay_key) || "";
        $("su-dx").value = (cfg && cfg.donatex_key) || "";
        $("su-donation-min").value = (cfg && cfg.donation_min) || 100;
      },
      check: (s, cfg) => {
        const any = cfg && (cfg.donationalerts_client_id || cfg.donatepay_key || cfg.donatex_key);
        return any
          ? { ok: true, text: t("Донаты настроены.") }
          : { ok: false, text: t("Ничего не настроено — заказы будут только за баллы канала.") };
      },
    },
    {
      id: "widget",
      name: "Виджет в OBS",
      // Проверить отсюда, что адрес правда вставлен в OBS, нельзя — поэтому
      // шаг не требуем, а засчитываем по нажатию «Скопировать».
      title: "Виджет: что играет — на экране",
      why: "Маленькая плашка в углу кадра: обложка, название, артист и кто заказал. Это не отдельная программа, а страница, которую отдаёт само приложение.",
      art: () => `<svg viewBox="0 0 640 210" role="img" aria-label="Схема: источник «Браузер» в OBS">
        <rect x="1" y="1" width="638" height="208" rx="12" fill="${C.bg}" stroke="${C.line}"/>
        <text x="24" y="30" font-family="Manrope" font-size="11" fill="${C.dim}" letter-spacing="1">OBS · ИСТОЧНИКИ</text>
        <rect x="24" y="42" width="230" height="146" rx="10" fill="${C.raise}" stroke="${C.line}"/>
        <text x="40" y="68" font-family="Manrope" font-size="12" fill="${C.dim}">Игра</text>
        <text x="40" y="92" font-family="Manrope" font-size="12" fill="${C.dim}">Камера</text>
        <text x="40" y="116" font-family="Manrope" font-size="12" fill="${C.lime}">Заказ музыки  ← Браузер</text>
        <circle cx="230" cy="170" r="12" fill="none" stroke="${C.lime}"/>
        <text x="230" y="175" text-anchor="middle" font-family="Manrope" font-size="14" fill="${C.lime}">+</text>

        <rect x="280" y="42" width="336" height="146" rx="10" fill="${C.raise}" stroke="${C.line}"/>
        ${fieldArt(298, 60, 300, "URL", widgetURL, true)}
        ${fieldArt(298, 118, 140, "ШИРИНА", "1920", false)}
        ${fieldArt(458, 118, 140, "ВЫСОТА", "1080", false)}
      </svg>`,
      body: () => `
        <ol class="steps-list">
          <li>${tt(`Скопируй адрес виджета`)}</li>
          <li>${tt(`В OBS в списке <b>Источники</b> нажми <b>+</b> и выбери <b>Браузер</b>`)}</li>
          <li>${tt(`В поле <b>URL</b> вставь адрес, сотри то, что было по умолчанию`)}</li>
          <li>${tt(`Поставь ширину <b>1920</b>, высоту <b>1080</b>, нажми ОК и растяни источник на весь кадр`)}</li>
        </ol>
        <div class="copyline">
          <code>${esc(widgetURL)}</code>
          <button class="s-btn key" data-act="copy-widget" data-text="${esc(widgetURL)}">Скопировать адрес</button>
        </div>
        <div class="check" id="su-check"></div>
        <p class="why">${tt(`Адрес один и навсегда: оформление живёт в настройках приложения, а не в
          адресе. Поменял вид — в OBS он поменяется сам, переклеивать ничего не надо.
          <br>Плашка появится, когда заиграет музыка. Чтобы выставить её заранее, допиши
          в конец адреса <b>?demo=1</b> — виджет покажет выдуманный трек. Потом убери.`)}</p>`,
      check: () => copiedWidget
        ? { ok: true, text: t("Адрес скопирован — вставь его в OBS.") }
        : { ok: false, text: t("Скопируй адрес и добавь источник в OBS.") },
    },
    {
      id: "look",
      name: "Оформление виджета",
      title: "Оформление виджета",
      why: "Стиль задаёт устройство плашки, окраска — только цвета. Меняется на лету: в OBS видно сразу, ничего перезапускать не надо.",
      art: null,
      body: () => `
        <div class="preset-stage" id="su-stage">
          <div class="card show" id="su-card" style="left:24px; bottom:24px">
            <div class="aura"><i></i></div>
            <div class="fx"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
            <div class="art" id="su-art"></div>
            <div class="text">
              <div class="title">Bohemian Rhapsody</div>
              <div class="artist">Queen</div>
              <div class="by">заказал zritel</div>
              <div class="bar"><i style="width:46%"></i></div>
              <div class="meta"><span class="eq"><i></i><i></i><i></i><i></i><i></i></span></div>
            </div>
          </div>
        </div>
        <div class="preset-pick" id="su-families"></div>
        <div class="preset-pick" id="su-variants"></div>
        <div class="check" id="su-check"></div>
        <p class="why">${tt(`Здесь только семейства и краски. Тонкая настройка — размер, угол кадра,
          свои цвета — живёт в панели, во вкладке <b>виджет</b>.`)}</p>`,
      fill: (cfg) => setupPresets(cfg),
      check: (s, cfg) => ({
        ok: true,
        text: t("Выбрано: {name}", { name: presetName((cfg && cfg.widget && cfg.widget.preset) || "efir/lime") }),
      }),
    },
  ];

  const noPoints = () => {
    const tw = (state && state.twitch) || {};
    return !!(tw.connected && !tw.has_points);
  };

  // ── состояние мастера ──────────────────────────────────────────────

  let state = null;      // снимок от панели
  let config = null;     // настройки
  let at = 0;            // на каком шаге стоим
  let copiedWidget = false;
  let open = false;

  // Панель отдаёт сюда каждый снимок состояния. Пока мастер закрыт, просто
  // запоминаем: он может открыться в любую секунду.
  window.srSetupState = (s) => {
    state = s;
    if (open) refresh();
  };

  async function loadConfig() {
    try {
      config = await (await fetch("/api/config")).json();
    } catch { config = config || {}; }
    return config;
  }

  async function saveConfig(patch) {
    try {
      const read = await fetch("/api/config");
      if (!read.ok) throw new Error();
      const current = await read.json();
      Object.assign(current, typeof patch === "function" ? patch(current) : patch);
      const r = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(current),
      });
      if (!r.ok) throw new Error();
      config = await r.json();
      return true;
    } catch {
      return false;
    }
  }

  // post зовёт ручку приложения и разбирает ответ так же, как панель: у
  // отказа есть код (SP-19, OB-02) и человеческий текст.
  async function post(path, body) {
    const r = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
    });
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : {}; } catch { data = { error: text }; }
    if (!r.ok) throw new Error((data && (data.error || data.text)) || t("не получилось"));
    return data;
  }

  // ── рисование ──────────────────────────────────────────────────────

  const current = () => extra ? extras.find(st => st.id === extra) : accounts[at];
  const connected = st => !!state?.[st.id]?.connected;
  const drafts = {};
  let extra = "", waiting = "", switching = false;
  function rememberID() {
    for (const st of accounts) {
      const field = $("su-" + st.id + "-id");
      if (field) drafts[st.id] = field.value;
    }
  }

  function accountHTML(st) {
    const spotify = st.id === "spotify";
    const site = spotify ? "https://developer.spotify.com/dashboard" : "https://dev.twitch.tv/console/apps";
    const uri = spotify ? redirectURI : "http://localhost";
    return `
      <div class="su-path">
        ${accounts.map((service,i) => `<button data-go="${i}" aria-current="${at===i ? "step" : "false"}">
          <span>${connected(service) ? "✓" : i+1}</span> ${service.name}</button>`).join('<i></i>')}
      </div>
      <h1>${esc(connected(st) ? st.name : t(st.title))}</h1>
      ${spotify && !en() ? `<div id="su-region"><div><strong></strong><div></div></div><button type="button" class="s-btn" data-extra="tunnel">Настроить обход</button></div>` : ""}
      <div id="su-entry">
        <p class="why">${t(st.why)}</p>
        <div class="su-label">
          <label for="su-${st.id}-id">Client ID</label>
          <a target="_blank" rel="noopener" href="${site}">${t("Получить Client ID")} ↗</a>
        </div>
        <div class="su-connect">
          <input id="su-${st.id}-id" placeholder="${t("Вставь Client ID")}" autocomplete="off" spellcheck="false">
          <button class="s-btn key" data-act="connect" id="su-connect">${t(st.title)}</button>
        </div>
        <details class="su-help">
          <summary>${t("Где взять Client ID?")}</summary>
          <div class="su-uri">
            <span>${spotify ? "Redirect URI" : "OAuth Redirect URLs"}</span>
            <div class="copyline"><code>${esc(uri)}</code>
              <button class="s-btn" data-act="copy" data-text="${esc(uri)}">${t("Скопировать")}</button></div>
          </div>
          ${st.guide()}
          <div class="scheme">${st.art()}</div>
          <a href="${site}" target="_blank" rel="noopener">${t("Открыть кабинет разработчика")} ↗</a>
        </details>
      </div>
      <div class="check" id="su-check" role="status" hidden></div>
      <div id="su-reward-info" hidden></div>
      <div class="su-options">

        <details><summary>${t("Дополнительно")}</summary>
          <div class="su-extras">${extras.filter(x=>x.id!=="tunnel" && x.id!=="reward").map(x=>`<button data-extra="${x.id}">${esc(t(x.name))}</button>`).join("")}</div>
        </details>
      </div>
      <div class="setup-foot">
        <button class="ghost" data-stream-demo>${t("Проверить на примере")}</button>
        <span class="spacer"></span>
        <button class="ghost" data-act="skip" id="su-skip">${spotify ? t("Пропустить") : t("Настроить позже")}</button>
        <button class="s-btn key" data-act="next" id="su-next" hidden>${spotify ? t("Дальше") + " → Twitch" : t("Открыть панель")}</button>
      </div>`;
  }

  function paint() {
    const st = current();
    const card = $("setup-card");
    card.dataset.screen = st.id;
    card.innerHTML = extra ? `
      <button class="su-back" data-act="back">← ${accounts[at].name}</button>
      <h1>${esc(t(st.title))}</h1>
      <p class="why">${t(st.why)}</p>
      ${st.body()}
      ${st.art ? `<details class="su-help"><summary>${t("Показать пример")}</summary><div class="scheme">${st.art()}</div></details>` : ""}
      <div class="setup-foot"><button class="s-btn" data-act="back">${t("Вернуться к настройке")}</button></div>` : accountHTML(st);
    if (extra) st.fill?.(config);
    else {
      const field = $("su-" + st.id + "-id");
      field.value = drafts[st.id] ?? config?.[st.id + "_client_id"] ?? "";
      field.oninput = () => {
        drafts[st.id] = field.value;
        waiting = "";
        $("su-check").dataset.bad = "";
        refresh();
      };
    }
    $("setup").querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===I18N.lang())));
    $("setup").querySelector(".setup-body").scrollTop = 0;
    refresh();
  }

  function refresh() {
    const st = current();
    const line = $("su-check");
    if (!line) return;
    if (extra) {
      const result = st.check?.(state,config);
      if (result && !line.dataset.bad && !line.dataset.message) {
        line.textContent = result.text || "";
        line.className = "check" + (result.ok ? " ok" : "");
      }
      return;
    }
    const ok = connected(st);
    const tw = state?.twitch || {};
    const pending = st.id==="twitch" && !ok && tw.pending_code;
    const field = $("su-" + st.id + "-id");
    const btn = $("su-connect");
    $("su-entry").hidden = ok;
    const heading = $("setup-card").querySelector("h1");
    const title = ok || pending ? st.name : t(st.title);
    if (heading.textContent !== title) heading.textContent = title;
    const tunnel = $("setup-card").querySelector('[data-extra="tunnel"]');
    if (tunnel) {
      const region = $("su-region");
      const ready = tunnelReady();
      const blocked = tunnelNeeded() && !ready;
      region.hidden = ok && !blocked;
      region.classList.toggle("blocked", blocked);
      region.querySelector("strong").textContent = ready ? (state.tunnel.on ? "Обход включён" : "Обход наготове") :
        blocked ? "Прямое подключение не удалось" : "Подключаешься из России?";
      region.querySelector("strong + div").textContent = ready ? "Можно продолжить вход в Spotify." :
        "Если Spotify недоступен, сначала настрой обход с ключом VPN. Если сайт открывается, продолжай ниже.";
      tunnel.textContent = ready ? "Изменить обход" : "Настроить обход";
    }
    $("su-entry").classList.toggle("awaiting-code", Boolean(pending));
    $("su-skip").hidden = ok || at === 1;
    $("su-next").hidden = !ok;
    btn.disabled = btn.classList.contains("busy") || !field.value.trim();
    btn.textContent = pending ? t("Новый код") : t(st.title);
    accounts.forEach((service,i)=>{
      const mark = $("setup-card").querySelector('[data-go="'+i+'"] span');
      const value = connected(service) ? "✓" : String(i+1);
      if (mark && mark.textContent!==value) mark.textContent=value;
    });
    if (ok || pending) {
      line.dataset.bad = "";
      if (waiting===st.id) waiting = "";
    }
    if (ok) {
      line.dataset.code = "";
      line.className = "check ok";
      const name = st.id==="spotify" ? state.spotify.account : tw.channel;
      line.textContent = "✓ " + (st.id==="spotify" ? t("Spotify подключён") : t("Twitch подключён")) + (name ? " · " + name : "");
    } else if (pending) {
      const url = tw.pending_url || "https://www.twitch.tv/activate";
      const code = `<b class="code-big">${esc(tw.pending_code)}</b><a href="${esc(url)}" target="_blank" rel="noopener">${t("Ввести код на Twitch")} ↗</a>`;
      if (line.dataset.code!==tw.pending_code) {
        line.innerHTML=code;
        line.dataset.code=tw.pending_code;
      }
      line.className = "check su-code";
    } else {
      line.dataset.code="";
      const message = line.dataset.bad || (waiting===st.id ? t("Подтверди вход и вернись сюда.") : "") || state?.[st.id]?.note || "";
      line.className = "check" + (line.dataset.bad ? " bad" : "");
      line.textContent=message;
    }
    line.hidden=!line.textContent;
    const info=$("su-reward-info");
    info.hidden=!ok;
    if (ok) {
      let content="";
      if (st.id==="spotify") {
        if (state.spotify.plan==="free") content=esc(t("Для управления музыкой нужен Spotify Premium."));
      } else if (tw.channel && !tw.has_points) {
        content=`${t("На канале нет баллов.")} <button data-extra="donations">${t("Настроить донаты")}</button>`;
      } else if (tw.has_points) {
        content=`${tw.reward_ready ? esc(tw.reward_title)+" · "+esc(t("{n} баллов",{n:tw.reward_cost})) : esc(tw.note||t("Проверяем награду Twitch…"))} <button data-extra="reward">${t("Настроить награду")}</button>`;
      }
      if (!content) info.hidden=true;
      if (info.innerHTML!==content) info.innerHTML=content;
    }
  }

  function say(text,bad) {
    const line=$("su-check");
    if (!line) return;
    line.hidden=false;
    line.dataset.bad=bad ? text : "";
    line.dataset.message=bad ? "" : text;
    line.className="check "+(bad ? "bad" : "ok");
    line.textContent=text;
  }

  function go(i, section="") {
    if (switching) return;
    rememberID();
    at=i;
    extra=section;
    paint();
  }

  async function complete() {
    if (switching) return;
    switching=true;
    try {
      await post("/api/setup/done",{done:true});
      close();
    } catch (e) { say(e.message,true); }
    finally { switching=false; }
  }

  function close() {
    for (const service of accounts) delete drafts[service.id];
    open=false;
    window.dispatchEvent(new Event("sr-setup-closed"));
    const box=$("setup");
    box.classList.remove("on");
    box.hidden=true;
  }

  async function busy(btn, run) {
    if (switching) return;
    switching = true;
    btn.classList.add("busy");
    btn.disabled = true;
    try {
      await run();
    } catch (e) {
      if (open && btn.isConnected) say(String((e && e.message) || e), true);
    } finally {
      switching = false;
      btn.classList.remove("busy");
      btn.disabled = false;
    }
  }

  const acts = {
    back: () => go(at),
    skip: () => at === 0 ? go(1) : complete(),
    next: () => at === 0 ? go(1) : complete(),
    close,

    copy: (btn) => copy(btn.dataset.text),
    "copy-widget": (btn) => {
      copy(btn.dataset.text);
      copiedWidget = true;
      refresh();
    },

    "tunnel-on": (btn) => busy(btn, async () => {
      const key = $("su-tunnel").value.trim();
      if (!key && !state?.tunnel?.standby && !state?.tunnel?.on && !state?.tunnel?.has_key) { $("su-tunnel").focus(); throw new Error("Вставь ключ VPN или ссылку на подписку."); }
      say(t("Включаю обход… в первый раз это до пары минут."));
      const d = await post("/api/tunnel/on", key ? { key } : {});
      $("su-tunnel").value = "";
      say(d.standby
        ? t("Ключ сохранён. Сейчас Spotify отвечает и без обхода — подниму его, когда понадобится.")
        : t("Обход работает: {server}", { server: d.server || "" }));
      refresh();
    }),

    connect: btn => busy(btn, async () => {
      const service = accounts[at].id;
      const field = $("su-"+service+"-id");
      const id = field.value.trim();
      const spotify = service === "spotify";
      if (!(spotify ? /^[0-9a-f]{32}$/i : /^[a-z0-9]{20,40}$/i).test(id)) {
        field.focus();
        throw new Error(spotify
          ? t("Не похоже на Client ID: он из 32 знаков — цифры и латинские буквы a–f. Скопируй его заново из Settings.")
          : t("Не похоже на Client ID Twitch: это около 30 латинских букв и цифр. Скопируй его заново в Manage."));
      }
      field.readOnly = true;
      $("su-check").dataset.bad = "";
      try {
        const key = service + "_client_id";
        if (config[key] !== id && !await saveConfig({ [key]:id })) throw new Error(t("Не смог сохранить."));
        if (!open || !btn.isConnected) return;
        const login = await post("/api/"+service+"/login", {});
        if (spotify && !login.in_app && login.url) window.open(login.url, "_blank", "noopener");
        if (!connected(accounts[at])) waiting = service;
        if (open && btn.isConnected) refresh();
      } finally { field.readOnly = false; }
    }),

    "save-reward": (btn) => busy(btn, async () => {
      const cost = parseInt($("su-reward-cost").value, 10);
      const ok = await saveConfig({
        reward_title: $("su-reward-title").value.trim() || t("Заказ трека"),
        reward_cost: Number.isFinite(cost) && cost > 0 ? cost : 1000,
      });
      const tw = (state && state.twitch) || {};
      say(!ok ? t("Не смог сохранить.")
        : tw.connected ? t("Сохранено. Награда появится на канале через пару секунд.")
          : t("Сохранено. Награду приложение создаст, когда подключишь Twitch."), !ok);
      refresh();
    }),

    "save-playlist": (btn) => busy(btn, async () => {
      const sel = $("su-playlist");
      const ok = await saveConfig({
        fallback_playlist_id: sel.value,
        fallback_playlist_name: sel.value ? sel.options[sel.selectedIndex].text : "",
      });
      say(ok ? t("Плейлист сохранён.") : t("Не смог сохранить."), !ok);
      refresh();
    }),

    "save-donations": (btn) => busy(btn, async () => {
      const min = parseInt($("su-donation-min").value, 10);
      const ok = await saveConfig({
        donationalerts_client_id: $("su-da").value.trim(),
        donatepay_key: $("su-dp").value.trim(),
        donatex_key: $("su-dx").value.trim(),
        donation_min: Number.isFinite(min) && min > 0 ? min : 100,
      });
      say(ok ? t("Сохранено.") : t("Не смог сохранить."), !ok);
      refresh();
    }),

    // Язык: сохраняем в настройки и сразу перерисовываем мастер. Названия
    // наград, оставленные по умолчанию, переводим вместе с языком.
    lang: (btn) => busy(btn, async () => {
      rememberID();
      const l = btn.dataset.lang === "en" ? "en" : "ru";
      const names = [["reward_title", "Заказ трека", "Song Request"],
        ["playlist_reward_title", "Заказ плейлиста", "Playlist Request"]];
      const saved = await saveConfig((cur) => {
        const patch = { language: l };
        for (const [k, ru, enName] of names) {
          if (l === "en" && cur[k] === ru) patch[k] = enName;
          if (l === "ru" && cur[k] === enName) patch[k] = ru;
        }
        return patch;
      });
      if (!saved) throw new Error(t("Не смог сохранить."));
      if (window.I18N && !window.I18N.setLang(l) && open) paint();
    }),

    "da-login": (btn) => busy(btn, async () => {
      // Сначала сохраняем поля: иначе вставленный Client ID не дойдёт до
      // приложения, и вход откажет «Client ID не вставлен».
      const min = parseInt($("su-donation-min").value, 10);
      const saved = await saveConfig({
        donationalerts_client_id: $("su-da").value.trim(),
        donatepay_key: $("su-dp").value.trim(),
        donatex_key: $("su-dx").value.trim(),
        donation_min: Number.isFinite(min) && min > 0 ? min : 100,
      });
      if (!saved) throw new Error(t("Не смог сохранить."));
      const d = await post("/api/donations/login", {});
      if (d && d.url && !d.in_app) window.open(d.url, "_blank", "noopener");
      say(t("Открыл страницу DonationAlerts."));
    }),
  };

  function copy(text) {
    // Буфер обмена в старых движках и без защищённого соединения бывает
    // недоступен, поэтому запасной путь через невидимое поле — тот же приём,
    // что в панели.
    const fallback = () => {
      const box = document.createElement("textarea");
      box.value = text;
      document.body.appendChild(box);
      box.select();
      try { document.execCommand("copy"); } catch { /* ничего не поделать */ }
      box.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(fallback);
    } else {
      fallback();
    }
    if (extra) say(t("Скопировано: {text}", { text }));
    else {
      const button = $("setup-card").querySelector("[data-act=copy]");
      if (button) {
        button.textContent = t("Скопировано");
        setTimeout(() => {button.textContent=t("Скопировать");},1800);
      }
    }
  }

  // ── плейлисты и оформление ─────────────────────────────────────────

  async function loadPlaylists(cfg) {
    const sel = $("su-playlist");
    if (!sel) return;
    try {
      const r = await fetch("/api/spotify/playlists");
      if (!r.ok) throw new Error();
      const list = await r.json();
      const items = Array.isArray(list) ? list : (list.items || []);
      sel.innerHTML = `<option value="">${t("— не выбран —")}</option>` +
        items.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("");
      sel.value = (cfg && cfg.fallback_playlist_id) || "";
    } catch {
      sel.innerHTML = `<option value="">${t("— список не загрузился —")}</option>`;
    }
  }

  function presetName(preset) {
    const p = window.widgetPreset ? window.widgetPreset(preset) : null;
    // Неизвестный ключ (оформление из старой версии) не показываем как есть.
    return p ? `${t(p.family.name)} · ${t(p.variant.name)}` : t("своё оформление");
  }

  function setupPresets(cfg) {
    const card = $("su-card");
    if (!card || !window.WIDGET_FAMILIES) return;

    let preset = (cfg && cfg.widget && cfg.widget.preset) || "efir/lime";

    // Вместо обложки — значок ноты: настоящей картинки в образце нет, а пустой
    // серый квадрат читается как «оформление сломалось».
    const art = $("su-art");
    if (art) {
      art.innerHTML = `<svg class="no" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/>
        <circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
    }

    const dress = () => {
      const { family, variant } = window.widgetPreset(preset);
      card.dataset.family = family.id;
      card.dataset.variant = variant.id;
      card.dataset.art = "on";
      card.dataset.bar = "on";
      card.dataset.motion = "off";
      card.style.zoom = .9;

      $("su-families").innerHTML = window.WIDGET_FAMILIES.map((f) =>
        `<button data-family="${f.id}" class="${f.id === family.id ? "on" : ""}">${esc(f.name)}</button>`).join("");
      $("su-variants").innerHTML = family.variants.map((v) =>
        `<button data-variant="${v.id}" class="${v.id === variant.id ? "on" : ""}">${esc(v.name)}</button>`).join("");
    };

    const pick = async (next) => {
      preset = next;
      dress();
      const widget = Object.assign({}, (config && config.widget) || {}, { preset });
      await saveConfig({ widget });
      refresh();
    };

    $("su-families").onclick = (e) => {
      const b = e.target.closest("button[data-family]");
      if (!b) return;
      const fam = window.WIDGET_FAMILIES.find((f) => f.id === b.dataset.family);
      pick(`${fam.id}/${fam.variants[0].id}`);
    };
    $("su-variants").onclick = (e) => {
      const b = e.target.closest("button[data-variant]");
      if (!b) return;
      pick(`${preset.split("/")[0]}/${b.dataset.variant}`);
    };

    dress();
  }

  // ── запуск ─────────────────────────────────────────────────────────

  function openWizard() {
    const box = $("setup");
    open = true;
    extra = "";
    at = connected(accounts[0]) && !connected(accounts[1]) ? 1 : 0;
    box.hidden = false;
    requestAnimationFrame(() => { if(open) box.classList.add("on"); });
    paint();
  }

  window.srSetupOpen = async () => {
    await loadConfig();
    copiedWidget = false;
    openWizard();
  };

  document.addEventListener("keydown", e => {
    if (!open || e.isComposing || document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (extra) go(at);
      else close();
    } else if (e.key === "Enter" && e.target.matches("#su-spotify-id, #su-twitch-id")) {
      e.preventDefault();
      $("su-connect").click();
    }
  });

  if (window.I18N) window.I18N.onChange(() => { if (open) {rememberID();paint();} });
  $("setup").addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.go !== undefined) return go(Number(btn.dataset.go));
    if (btn.dataset.extra) return go(at,btn.dataset.extra);
    const run = acts[btn.dataset.act];
    if (run) run(btn);
  });

  async function boot() {
    setupTitlebar();

    let info = { intro: false, done: true };
    try { info = await (await fetch("/api/setup")).json(); } catch { /* мастер не покажем */ }
    if (info.spotify_redirect) redirectURI = info.spotify_redirect;
    if (info.donations_redirect) donationsURI = info.donations_redirect;

    await loadConfig();
    // Первый снимок состояния берём сами: панель пришлёт свой по сокету, но
    // это может занять секунду, а проверки шага должны работать сразу.
    if (!state) {
      try { state = await (await fetch("/api/state")).json(); } catch { /* переживём */ }
    }

    if (typeof window.srPageReady === "function") window.srPageReady();
    if (!info.done) openWizard();
  }

  boot();
})();
