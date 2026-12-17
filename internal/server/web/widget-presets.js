// Каталог оформлений виджета.
//
// Один список на двоих: по нему панель рисует выбор, а виджет проверяет, что
// сохранённый набор вообще существует. Держать два списка в разных местах —
// значит однажды показать в панели то, чего виджет не умеет.
//
// Семейство — устройство плашки, вариант — краска. Само оформление живёт в
// widget.css; здесь только названия и подсказки, по которым выбирают.

window.WIDGET_FAMILIES = [
  {
    id: "efir",
    name: "Эфир",
    note: "Родное оформление: плотная плашка с цветной гранью слева.",
    variants: [
      { id: "lime",  name: "Лайм" },
      { id: "berry", name: "Малина" },
      { id: "ice",   name: "Лёд" },
      { id: "sand",  name: "Песок" },
    ],
  },
  {
    id: "aura",
    name: "Аура",
    note: "Подложка — размытая обложка: плашка каждый трек перекрашивается под музыку сама.",
    fresh: true,
    variants: [
      { id: "dusk",  name: "Сумерки" },
      { id: "bloom", name: "Цветение" },
      { id: "mono",  name: "Монохром" },
      { id: "frost", name: "Иней" },
    ],
  },
  {
    id: "capsule",
    name: "Капсула",
    note: "Таблетка в одну строку: крутящаяся обложка, пляшущие столбики, время тонкой нитью снизу.",
    fresh: true,
    variants: [
      { id: "night",  name: "Ночь" },
      { id: "white",  name: "Белая" },
      { id: "sunset", name: "Закат" },
      { id: "ocean",  name: "Океан" },
    ],
  },
  {
    id: "ink",
    name: "Тушь",
    note: "Страница манги: панель тушью, растр, титр с ником. Контур дрожит, будто его только что провели пером; появляется ударом со спидлайнами.",
    fresh: true,
    variants: [
      { id: "paper", name: "Бумага" },
      { id: "night", name: "Ночь" },
      { id: "blood", name: "Красная тушь" },
      { id: "sepia", name: "Сепия" },
    ],
  },
  {
    id: "pixel",
    name: "Пиксель",
    note: "8-битная ночь: пиксельная обложка, шрифт из приставки, снег за текстом и глаза, моргающие из темноты.",
    fresh: true,
    variants: [
      { id: "snow",      name: "Снег" },
      { id: "fog",       name: "Туман" },
      { id: "rain",      name: "Дождь" },
      { id: "fireflies", name: "Светлячки" },
    ],
  },
  {
    id: "glow",
    name: "Отблеск",
    note: "Чёрно-белое кино: по обложке проходит свет, снизу она отражается, как в чёрной воде, сзади поднимаются пылинки света.",
    fresh: true,
    variants: [
      { id: "moon",  name: "Луна" },
      { id: "petal", name: "Лепестки" },
      { id: "ember", name: "Угли" },
      { id: "abyss", name: "Бездна" },
    ],
  },
  {
    id: "sketch",
    name: "Скетч",
    note: "Нарисовано от руки в тетради: дрожащая линия, рукописная подпись, нотки вылетают из-за обложки.",
    fresh: true,
    variants: [
      { id: "paper",     name: "Тетрадь" },
      { id: "chalk",     name: "Мел" },
      { id: "blueprint", name: "Чертёж" },
      { id: "marker",    name: "Маркер" },
    ],
  },
  {
    id: "bare",
    name: "Открытый текст",
    note: "Без подложки — не закрывает ни пикселя картинки. Держится на тени.",
    variants: [
      { id: "white",   name: "Белый" },
      { id: "lime",    name: "Лаймовый ник" },
      { id: "amber",   name: "Тёплый" },
      { id: "outline", name: "Контурный" },
    ],
  },
  {
    id: "ticker",
    name: "Тикер",
    note: "Строка во всю ширину кадра, как бегущая строка новостей. Угол не выбирается — только сверху или снизу.",
    variants: [
      { id: "dark",  name: "Тёмный" },
      { id: "light", name: "Светлый" },
      { id: "acid",  name: "Кислотный" },
      { id: "clear", name: "Прозрачный" },
    ],
  },
  {
    id: "vinyl",
    name: "Винил",
    note: "Настоящая пластинка: обложка становится этикеткой, вокруг дорожки и блик, сбоку заходит тонарм.",
    variants: [
      { id: "shellac", name: "Шеллак" },
      { id: "sepia",   name: "Сепия" },
      { id: "mint",    name: "Мята" },
      { id: "label",   name: "Красный лейбл" },
    ],
  },
  {
    id: "tape",
    name: "Кассета",
    note: "Моноширинный шрифт и две катушки вместо обложки, крутятся с разной скоростью. Отсылка к микстейпу.",
    variants: [
      { id: "chrome", name: "Хром" },
      { id: "type2",  name: "Оранжевая" },
      { id: "clear",  name: "Прозрачный корпус" },
      { id: "black",  name: "Чёрная" },
    ],
  },
  {
    id: "terminal",
    name: "Терминал",
    note: "Приглашение и мигающая каретка. Для каналов про код и ретро.",
    variants: [
      { id: "phosphor", name: "Фосфор" },
      { id: "amber",    name: "Янтарь" },
      { id: "paper",    name: "Бумага" },
      { id: "slate",    name: "Графит" },
    ],
  },
  {
    id: "neon",
    name: "Неон",
    note: "Крупная светящаяся надпись без подложки. Самое громкое оформление.",
    variants: [
      { id: "pink",   name: "Розовый" },
      { id: "cyan",   name: "Циан" },
      { id: "lime",   name: "Лайм" },
      { id: "violet", name: "Фиолет" },
    ],
  },
  {
    id: "glass",
    name: "Стекло",
    note: "Сильное размытие вместо заливки: плашка берёт цвет у сцены под ней.",
    variants: [
      { id: "milk",  name: "Молочное" },
      { id: "smoke", name: "Дымчатое" },
      { id: "warm",  name: "Тёплое" },
      { id: "deep",  name: "Глубокое" },
    ],
  },
  {
    id: "stripe",
    name: "Полоса",
    note: "Черта и две строки мелким кеглем. Самое тихое: ничего не перекрывает.",
    variants: [
      { id: "light",  name: "Светлая" },
      { id: "dark",   name: "Тёмная" },
      { id: "accent", name: "Акцентная" },
      { id: "double", name: "Двойная" },
    ],
  },
  {
    id: "card",
    name: "Карточка",
    note: "Вертикальная: крупная обложка сверху, подпись снизу. Обложка здесь главная.",
    variants: [
      { id: "white", name: "Белая" },
      { id: "cream", name: "Кремовая" },
      { id: "black", name: "Чёрная" },
      { id: "kraft", name: "Крафт" },
    ],
  },
  {
    id: "cyber",
    name: "Имплант",
    note: "Аниме-киберпанк: мята с розовым, жёсткий контур, расхождение цвета и скан-линии. Кто смотрел — узнает; кто нет — увидит просто хороший киберпанк.",
    variants: [
      { id: "mint",   name: "Мята" },
      { id: "sakura", name: "Сакура" },
      { id: "chrome", name: "Хром" },
      { id: "moon",   name: "Луна" },
      { id: "alert",  name: "Тревога" },
    ],
  },
  {
    id: "ios_glass",
    name: "Яблочко",
    note: "Стеклянный мини-плеер в стиле карманного экрана: размытый плейлист сзади, скраббер-сонар и блик по стеклу.",
    fresh: true,
    variants: [
      { id: "obsidian_blur",  name: "Ночной Blur" },
      { id: "concrete_505",   name: "Бетон 505" },
      { id: "depresion_mono", name: "Ч/Б История" },
      { id: "frosted_indigo", name: "Индиго Стекло" },
    ],
  },
  {
    id: "wmp_classic",
    name: "Плеер 98",
    note: "Классическое окно медиаплеера из 2000-х с 9-полосным спектроанализатором, ЭЛТ-лучом и кнопкой Play.",
    fresh: true,
    variants: [
      { id: "wmp64",       name: "Классик 98" },
      { id: "luna_silver", name: "Серебро 02" },
      { id: "dark_2003",   name: "Тёмный 2003" },
      { id: "crt_mono",    name: "Фосфор 95" },
    ],
  },
  {
    id: "mc_hud",
    name: "Кубики",
    note: "Воксельный хотбар: крутящаяся пиксельная пластинка с обложкой, ноты, частицы и полоса опыта.",
    fresh: true,
    variants: [
      { id: "overworld", name: "Выживание" },
      { id: "nether",    name: "Пещера лавы" },
      { id: "end_void",  name: "Бездна края" },
      { id: "hardcore",  name: "Хардкор TNT" },
    ],
  },
  {
    id: "filmstrip",
    name: "Диафильм 35mm",
    note: "Диагональная перфорированная плёнка с тёплой подсветкой проектора, бликом эмульсии и жёлтым титром.",
    fresh: true,
    variants: [
      { id: "kodak400",    name: "Киноплёнка 400" },
      { id: "silver_noir", name: "Серебро и Алый" },
      { id: "fuji_green",  name: "Изумруд 400" },
      { id: "technicolor", name: "Цветное кино" },
    ],
  },
  {
    id: "astrolabe",
    name: "Астролябия",
    note: "Встречно вращающиеся чертёжные шкалы, лунная линза с обложкой, спутник прогресса и парящие строки.",
    fresh: true,
    variants: [
      { id: "celestial",  name: "Звёздный атлас" },
      { id: "eclipse",    name: "Затмение" },
      { id: "moon_atlas", name: "Розовый атлас" },
      { id: "sputnik",    name: "Орбита" },
    ],
  },
  {
    id: "glitch_ny",
    name: "Сигнал 31.12",
    note: "Тёплое зарево и глитч: разряженный SIGNAL, пиксели 31:12, бегущие искры и штамп эфира.",
    fresh: true,
    variants: [
      { id: "ember_404",     name: "Янтарь 404" },
      { id: "frost_signal",  name: "Ледяной сигнал" },
      { id: "midnight_tape", name: "Полночный глитч" },
      { id: "mono_glow",     name: "Моно свет" },
    ],
  },
  {
    id: "snow_iphone",
    name: "Зимнее яблочко",
    note: "Наклонный зимний экран с живым боке сзади, часами 23:59 и двухслойной метелью за текстом.",
    fresh: true,
    variants: [
      { id: "midnight_bokeh", name: "Боке Полночь" },
      { id: "frost_ivory",    name: "Светлый иней" },
      { id: "ruby_lounge",    name: "Рубиновый вечер" },
      { id: "ice_chrome",     name: "Ледяное стекло" },
    ],
  },
  {
    id: "crt_holiday",
    name: "Ретро-ТВ 31.12",
    note: "Мини-телевизор 90-х с мигающими антеннами, бегущей развёрткой, титром ▶ PLAY и тумблером каналов.",
    fresh: true,
    variants: [
      { id: "crt_dark",         name: "Монитор 98" },
      { id: "trinitron_silver", name: "Серебро 2002" },
      { id: "woodgrain_88",     name: "Орех 1988" },
      { id: "camcorder_99",     name: "VHS Камера" },
    ],
  },
];

// Ручная настройка. Список закрытый и совпадает с тем, что принимает
// приложение: показать в панели то, что оно молча выбросит при сохранении, —
// худший из возможных вариантов.
window.WIDGET_TWEAKS = [
  { key: "--w-accent",     name: "Акцент",            kind: "color", hint: "Ник заказчика и полоса времени." },
  { key: "--w-bg",         name: "Подложка",          kind: "color", hint: "Цвет плашки. Прозрачность у наборов своя и не меняется." },
  { key: "--w-ink",        name: "Название",          kind: "color" },
  { key: "--w-sub",        name: "Артист",            kind: "color" },
  { key: "--w-radius",     name: "Скругление",        kind: "px", min: 0,  max: 40 },
  { key: "--w-title-size", name: "Кегль названия",    kind: "px", min: 10, max: 34 },
  { key: "--w-art",        name: "Обложка",           kind: "px", min: 0,  max: 200 },
  { key: "--w-blur",       name: "Размытие под ней",  kind: "px", min: 0,  max: 30 },
];

// Что из настроек «поверх набора» имеет смысл для семейства. Без подложки
// (открытый текст, неон, полоса) размытой обложке негде лечь, у винила и
// кассеты обложка — часть предмета, и менять ей форму значит ломать вещь.
// Панель прячет то, что не сработает: показывать выключатель, который
// ничего не делает, — худшее, что можно сделать с настройкой.
window.WIDGET_LIMITS = {
  bare:     { coverbg: false },
  neon:     { coverbg: false },
  stripe:   { coverbg: false, shape: false },
  vinyl:    { shape: false },
  tape:     { shape: false, glow: false },
  aura:     { coverbg: false },
  capsule:  { shape: false },
  // У «живых» семейств своя подложка и свой свет: размытая обложка и
  // ореол поверх них спорили бы с задумкой, а у «Пикселя» обложка —
  // нарочно крупные пиксели, и форма ей не к лицу.
  ink:      { coverbg: false, glow: false },
  pixel:    { coverbg: false, glow: false, shape: false },
  glow:        { coverbg: false },
  sketch:      { coverbg: false, glow: false, shape: false },
  ios_glass:   { coverbg: false },
  wmp_classic: { coverbg: false },
  mc_hud:      { coverbg: false, shape: false },
  filmstrip:   { coverbg: false, shape: false },
  astrolabe:   { coverbg: false, shape: false },
  glitch_ny:   { coverbg: false },
  snow_iphone: { coverbg: false },
  crt_holiday: { coverbg: false },
};
window.widgetCan = function (family, what) {
  const lim = window.WIDGET_LIMITS[family] || {};
  return lim[what] !== false;
};

// Формы обложки, появления и шрифты. Пустой id — «как задумано в наборе».
window.WIDGET_SHAPES = [
  { id: "",        name: "Как в стиле" },
  { id: "square",  name: "Квадрат" },
  { id: "rounded", name: "Скруглённая" },
  { id: "circle",  name: "Круг" },
  { id: "disc",    name: "Пластинка" },
];

// У каждого движения два имени: для появления и для ухода. «Слева» для
// ухода читалось бы как «уходит, появившись слева» — а уходит она влево.
window.WIDGET_ANIMS = [
  { id: "",       name: "Фирменное",   out: "Фирменное", hint: "Движение, придуманное для этого стиля" },
  { id: "fade",   name: "Проявление",  out: "Растворение" },
  { id: "left",   name: "Слева",       out: "Влево" },
  { id: "right",  name: "Справа",      out: "Вправо" },
  { id: "up",     name: "Снизу",       out: "Вверх" },
  { id: "down",   name: "Сверху",      out: "Вниз" },
  { id: "grow",   name: "Вырастает",   out: "Наплывает" },
  { id: "shrink", name: "Опускается",  out: "Сжимается" },
  { id: "swing",  name: "Откидной",    out: "Откидной" },
  { id: "tilt",   name: "Наклон",      out: "Наклон" },
  { id: "blur",   name: "Из фокуса",   out: "В расфокус" },
];

window.WIDGET_FONTS = [
  { id: "",          name: "Как в стиле", css: "" },
  { id: "unbounded", name: "Unbounded",   css: "Unbounded, sans-serif" },
  { id: "manrope",   name: "Manrope",     css: "Manrope, sans-serif" },
  { id: "oswald",    name: "Oswald",      css: "Oswald, sans-serif" },
  { id: "playfair",  name: "Playfair",    css: "'Playfair Display', serif" },
  { id: "mono",      name: "Mono",        css: "'JetBrains Mono', monospace" },
];

// find возвращает семейство и вариант по строке «семейство/вариант».
// Неизвестное молча превращается в родное оформление: виджет висит на
// стриме и обязан показать хоть что-то.
window.widgetPreset = function (preset) {
  const [wantFamily, wantVariant] = String(preset || "").split("/");
  const family = window.WIDGET_FAMILIES.find((f) => f.id === wantFamily)
    || window.WIDGET_FAMILIES[0];
  const variant = family.variants.find((v) => v.id === wantVariant)
    || family.variants[0];
  return { family, variant, id: family.id + "/" + variant.id };
};

// Семейства с собственной сложной вёрсткой (диорамы/предметы): рисуются
// общим конструктором и в настоящем виджете, и на плитках галереи в панели.
window.WIDGET_SKIN_FAMILIES = {
  ios_glass: true,
  wmp_classic: true,
  mc_hud: true,
  filmstrip: true,
  astrolabe: true,
  glitch_ny: true,
  snow_iphone: true,
  crt_holiday: true,
};

// Куда можно положить «Свой фон» внутри многослойных стилей.
window.WIDGET_BG_TARGETS = {
  filmstrip: [{id:"title", name:"Лента названия"}, {id:"subtitle",name:"Лента исполнителя"}],
  astrolabe: [{id:"title", name:"Название трека"}, {id:"subtitle",name:"Исполнитель"}],
  glitch_ny: [{id:"sign", name:"Вывеска"}, {id:"band",name:"Панель трека"}],
  ios_glass:   [{ id: "back", name: "Задняя панель" }, { id: "front", name: "Передняя карточка" }, { id: "both", name: "Обе панели" }],
  snow_iphone: [{ id: "back", name: "Задний экран 23:59" }, { id: "front", name: "Передняя карточка" }, { id: "both", name: "Обе панели" }],
  wmp_classic: [{ id: "screen", name: "Экран плеера" }, { id: "frame", name: "Корпус окна" }],
  crt_holiday: [{ id: "screen", name: "Экран телевизора" }, { id: "frame", name: "Корпус ТВ" }],
  mc_hud:      [{ id: "toast", name: "Карточка достижения" }, { id: "hotbar", name: "Нижний хотбар" }],
};

// Индивидуальные элементы и подписи для каждого стиля-диорамы.
// Панель рисует ровно те переключатели и поля, которые есть у выбранного стиля.
window.WIDGET_STYLE_PARTS = {
  ios_glass: [
    { key: "bg_panel", kind: "seg", name: "Задняя панель", options: [{ id: "on", name: "Плейлист" }, { id: "text", name: "Свой текст" }, { id: "off", name: "Скрыть" }], hint: "Оставь размытый плейлист, напиши туда свой текст или убери заднюю панель совсем." },
    { key: "back_text", kind: "text", showWhen: { key: "bg_panel", val: "text" }, name: "Текст на задней панели", placeholder: "Заказывай треки в чате!", hint: "Выводится прямо на заднюю карточку." },
    { key: "goto_bg", kind: "action", target: "back", name: "Поставить картинку / гифку на заднюю панель →" },
    { key: "show_controls", kind: "toggle", name: "Кнопки плеера снизу", hint: "Громкость и транспортные кнопки под скраббером." },
    { key: "custom_label", kind: "text", name: "Подпись в шапке", placeholder: "Music", hint: "Свой текст вместо «Music» в верхнем углу." },
  ],
  snow_iphone: [
    { key: "bg_panel", kind: "seg", name: "Задний экран 23:59", options: [{ id: "on", name: "Часы 23:59" }, { id: "text", name: "Свой текст" }, { id: "off", name: "Скрыть" }], hint: "Можно оставить часы, вывести свой текст или убрать заднюю карточку." },
    { key: "back_text", kind: "text", showWhen: { key: "bg_panel", val: "text" }, name: "Текст на заднем экране", placeholder: "С Новым годом!", hint: "Выводится вместо часов на задней карточке." },
    { key: "goto_bg", kind: "action", target: "back", name: "Поставить картинку / гифку на задний экран →" },
    { key: "show_fx", kind: "toggle", name: "Снегопад", hint: "Летящие снежинки вокруг и за текстом." },
    { key: "show_controls", kind: "toggle", name: "Кнопки плеера снизу", hint: "Громкость и кнопки переключения снизу." },
    { key: "custom_label", kind: "text", name: "Подпись в шапке", placeholder: "❄ Winter Mix", hint: "Свой текст вместо «❄ Winter Mix»." },
  ],
  mc_hud: [
    { key: "show_hotbar", kind: "toggle", name: "Хотбар и полоса опыта", hint: "Нижняя панель инвентаря, сердца и уровень XP." },
    { key: "show_nametag", kind: "toggle", name: "Табличка ника сверху", hint: "Неймтег с иконкой игрока над плашкой." },
    { key: "custom_label", kind: "text", name: "Заголовок достижения", placeholder: "Achievement Get!", hint: "Свой текст в верхней строке тоста." },
    { key: "goto_bg", kind: "action", target: "toast", name: "Поставить свой фон на карточку / хотбар →" },
  ],
  wmp_classic: [
    { key: "show_viz", kind: "toggle", name: "Спектроанализатор", hint: "9-полосный эквалайзер в правом углу экрана." },
    { key: "show_menubar", kind: "toggle", name: "Строка меню (File / View / Play)", hint: "Классическое меню под заголовком окна." },
    { key: "custom_label", kind: "text", name: "Заголовок окна", placeholder: "Media Player 98", hint: "Своё название в синей шапке окна." },
    { key: "goto_bg", kind: "action", target: "screen", name: "Поставить свой фон на экран / корпус →" },
  ],
  filmstrip: [
    { key: "show_fx", kind: "toggle", name: "Луч проектора и пылинки", hint: "Тёплый свет проектора и блик эмульсии." },
    { key: "custom_label", kind: "text", name: "Штамп на плёнке", placeholder: "FILM 35MM // 400TX", hint: "Надпись в верхней перфорации кадра." },
  ],
  astrolabe: [
    { key: "show_rings", kind: "toggle", name: "Внешние кольца шкал", hint: "Вращающиеся чертёжные круги вокруг обложки." },
  ],
  glitch_ny: [
    { key: "bg_panel", kind: "toggle", name: "Крупные часы 31:12 и ореол", hint: "Светящаяся вывеска и тёплое зарево за треком." },
    { key: "show_stamp", kind: "toggle", name: "Штамп эфира (TRACK LIVE)", hint: "Квадратный штамп справа снизу." },
    { key: "custom_label", kind: "text", name: "Текст вместо 31:12", placeholder: "31:12", hint: "Короткий текст или год на вывеске." },
  ],
  crt_holiday: [
    { key: "show_antennas", kind: "toggle", name: "Антенны сверху", hint: "Усики-антенны с мигающими огоньками." },
    { key: "show_sidepanel", kind: "toggle", name: "Боковая панель с тумблером", hint: "Ручка каналов и решётка динамика справа." },
    { key: "custom_label", kind: "text", name: "Надпись OSD в углу", placeholder: "DEC 31 · 23:59", hint: "Дата или свой тег в верхнем углу экрана." },
    { key: "goto_bg", kind: "action", target: "screen", name: "Поставить свой фон на экран / корпус →" },
  ],
};

window.widgetSkinHtml = function (famId, opts) {
  const o = opts || {};
  const esc = function (s) {
    return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  const uid = esc(o.uid || ("s" + Math.floor(Math.random() * 1e6)));
  const title = esc(o.title || "");
  const artist = esc(o.artist || "");
  const by = esc(o.by || "");
  const art = esc(o.art || "");
  const pct = Math.max(0, Math.min(100, Number(o.pct) || 0));
  const seekPct = Math.max(2, Math.min(95, pct));
  const curTime = esc(o.curTime || "0:00");
  const lenTime = esc(o.lenTime || "0:00");
  const remTime = esc(o.remTime || "-0:00");
  const paused = !!o.paused;
  const own = !!o.own;

  const mkLyr = function (cls, badge, hasBar) {
    return '<div class="lyr-box ' + cls + '">' +
      '<div class="lyr-row">' +
        '<span class="lyr-beat"></span>' +
        (badge ? '<span class="lyr-ts">' + esc(badge) + '</span>' : '') +
        '<span class="lyr-cur"><span class="lyr-track"><span class="lyr-line"></span></span></span>' +
      '</div>' +
      '<div class="lyr-next"></div>' +
      (hasBar ? '<div class="lyr-bar"><i class="lyr-bar-fill" style="width:0%"></i></div>' : '') +
    '</div>';
  };

  const metaHtml =
    '<div class="meta">' +
      '<span class="eq"><i></i><i></i><i></i><i></i><i></i></span>' +
      '<span class="time"><b class="skin-tcur">' + curTime + '</b> / <b class="skin-tlen">' + lenTime + '</b></span>' +
    '</div>';

  if (famId === "ios_glass") {
    return '' +
      '<div class="ig-blur-stack"><div class="skin-bg-slot" data-bg-slot="back"></div><div class="skin-back-text"></div><div class="ig-blur-rows">' +
        '<div class="ig-brow"><i></i><b style="width:94px"></b></div>' +
        '<div class="ig-brow"><i></i><b style="width:76px"></b></div>' +
        '<div class="ig-brow"><i></i><b style="width:108px"></b></div>' +
        '<div class="ig-brow"><i></i><b style="width:82px"></b></div>' +
        '<div class="ig-brow"><i></i><b style="width:96px"></b></div>' +
      '</div></div>' +
      '<div class="ig-phone-card"><div class="skin-bg-slot" data-bg-slot="front"></div>' +
        '<div class="ig-top-row">' +
          '<div class="ig-cover-box art-wrap">' +
            '<img class="skin-cover" src="' + art + '" alt="">' +
            '<div class="ig-story-eq"><span class="eq"><i></i><i></i><i></i><i></i></span></div>' +
          '</div>' +
          '<div class="ig-info text" style="flex:1">' +
            '<div class="ig-head-meta">' +
              '<span class="skin-custom-label" data-default="Music">Music</span>' +
              '<svg class="ig-airplay" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"/><polygon points="12 15 17 21 7 21 12 15" fill="currentColor" stroke="none"/></svg>' +
            '</div>' +
            '<div class="title skin-title"><span class="run">' + title + '</span></div>' +
            '<div class="artist skin-artist">' + artist + '</div>' +
            '<div class="by skin-by">◉ ' + by + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ig-scrub-wrap">' +
          '<div class="ig-scrub-track"><div class="prog-fill ig-scrub-fill" style="width:' + pct + '%"></div><div class="prog-dot ig-scrub-dot" style="left:' + pct + '%"></div></div>' +
          '<div class="ig-times"><span class="skin-tcur">' + curTime + '</span><span class="skin-trem">' + remTime + '</span></div>' +
        '</div>' +
        '<div class="ig-controls">' +
          '<div class="ig-vol">' +
            '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M16 8.5a4.5 4.5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
            '<span class="ig-vol-bar"><i></i></span>' +
          '</div>' +
          '<div class="ig-tr-btns">' +
            '<svg width="14" height="12" viewBox="0 0 24 20" fill="currentColor"><polygon points="12,10 22,3 22,17"/><polygon points="2,10 12,3 12,17"/></svg>' +
            '<svg class="icon-pause" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="4.5" height="16" rx="1"/><rect x="14.5" y="4" width="4.5" height="16" rx="1"/></svg>' +
            '<svg class="icon-play" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>' +
            '<svg class="ig-next-btn" width="14" height="12" viewBox="0 0 24 20" fill="currentColor"><polygon points="12,10 2,3 2,17"/><polygon points="22,10 12,3 12,17"/></svg>' +
          '</div>' +
          '<div style="width:66px;text-align:right;font:600 8px/1 monospace;opacity:.55">HI-FI</div>' +
        '</div>' +
      '</div>' +
      mkLyr("ig-lyrics", "♪", false);
  }

  if (famId === "wmp_classic") {
    return '' +
      '<div class="wmp-win"><div class="skin-bg-slot" data-bg-slot="frame"></div>' +
        '<div class="wmp-titlebar">' +
          '<div class="wmp-tb-left">' +
            '<svg width="11" height="11" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#38bdf8" stroke="#fff" stroke-width="1"/><polygon points="6,5 12,8 6,11" fill="#fff"/></svg>' +
            '<span class="skin-custom-label" data-default="Media Player 98">Media Player 98</span>' +
          '</div>' +
          '<div class="wmp-btns"><span class="wmp-btn-min">_</span><span>□</span><span>×</span></div>' +
        '</div>' +
        '<div class="wmp-menubar"><span>File</span><span>View</span><span>Play</span><span>Tools</span><span>Help</span></div>' +
        '<div class="wmp-crt"><div class="skin-bg-slot" data-bg-slot="screen"></div>' +
          '<div class="wmp-beam"></div>' +
          '<div class="wmp-art art-wrap"><img class="skin-cover" src="' + art + '" alt=""></div>' +
          '<div class="wmp-info text">' +
            '<div class="title skin-title"><span class="run">' + title + '</span></div>' +
            '<div class="artist skin-artist">' + artist + '</div>' +
            '<div class="by skin-by">' + by + '</div>' +
          '</div>' +
          '<div class="wmp-viz"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
        '</div>' +
        mkLyr("wmp-lyrics", "[CC]", true) +
        '<div class="wmp-status">' +
          '<span class="wmp-st-txt"><span class="wmp-led"></span><b class="skin-status" style="font-weight:inherit">' + (paused ? "Paused" : "Playing") + '</b></span>' +
          metaHtml +
        '</div>' +
        '<div class="wmp-deck">' +
          '<div class="wmp-play-orb">' +
            '<svg class="icon-pause" width="10" height="10" viewBox="0 0 16 16" fill="currentColor"><rect x="3" y="3" width="3.5" height="10"/><rect x="9.5" y="3" width="3.5" height="10"/></svg>' +
            '<svg class="icon-play" width="10" height="10" viewBox="0 0 16 16" fill="currentColor"><polygon points="4,3 13,8 4,13"/></svg>' +
          '</div>' +
          '<div class="wmp-track"><div class="prog-fill wmp-track-fill" style="width:' + pct + '%"></div><div class="prog-dot wmp-thumb" style="left:' + seekPct + '%"></div></div>' +
          '<div class="wmp-mini-btns"><span>■</span><span>◄◄</span><span class="wmp-btn-next">►►</span></div>' +
          '<svg width="26" height="12" viewBox="0 0 28 12"><polygon points="0,11 26,2 26,11" fill="var(--wmp-sh)"/><polygon points="0,11 19,4.5 19,11" fill="var(--wmp-cap1)"/></svg>' +
        '</div>' +
      '</div>';
  }

  if (famId === "mc_hud") {
    const activeSlot = Math.min(8, Math.floor((pct / 100) * 9));
    let heartsHtml = "";
    for (let h = 0; h < 7; h++) {
      heartsHtml += '<svg width="11" height="11" viewBox="0 0 9 9"><path d="M1,2 H3 V1 H4 V2 H5 V1 H6 V2 H8 V4 H7 V5 H6 V6 H5 V7 H4 V6 H3 V5 H2 V4 H1 Z" fill="' + (h < 6 ? "var(--mc-heart)" : "#262626") + '" stroke="#000" stroke-width=".6"/></svg>';
    }
    const itemsSvg = [
      '<rect x="11" y="1" width="3" height="3" fill="#22d3ee"/><rect x="12" y="2" width="1" height="1" fill="#cffafe"/><rect x="9" y="3" width="3" height="3" fill="#06b6d4"/><rect x="7" y="5" width="3" height="3" fill="#22d3ee"/><rect x="5" y="7" width="3" height="3" fill="#06b6d4"/><rect x="3" y="8" width="2" height="1" fill="#0e7490"/><rect x="7" y="10" width="2" height="2" fill="#0e7490"/><rect x="4" y="10" width="2" height="2" fill="#92400e"/><rect x="2" y="12" width="2" height="2" fill="#67e8f9"/>',
      '<rect x="5" y="1" width="5" height="1" fill="#0e7490"/><rect x="6" y="2" width="5" height="2" fill="#22d3ee"/><rect x="7" y="2" width="3" height="1" fill="#cffafe"/><rect x="11" y="2" width="3" height="3" fill="#22d3ee"/><rect x="12" y="4" width="2" height="5" fill="#22d3ee"/><rect x="14" y="4" width="1" height="5" fill="#0e7490"/><rect x="13" y="5" width="1" height="3" fill="#a5f3fc"/><rect x="9" y="5" width="2" height="2" fill="#92400e"/><rect x="7" y="7" width="2" height="2" fill="#b45309"/><rect x="5" y="9" width="2" height="2" fill="#92400e"/><rect x="3" y="11" width="2" height="2" fill="#b45309"/><rect x="2" y="12" width="2" height="2" fill="#78350f"/>',
      '<rect x="2" y="2" width="12" height="12" fill="#451a03"/><rect x="3" y="3" width="10" height="10" fill="#92400e"/><rect x="3" y="3" width="10" height="3" fill="#b45309"/><rect x="5" y="4" width="6" height="1" fill="#09090b"/><rect x="3" y="7" width="10" height="1" fill="#78350f"/><rect x="3" y="10" width="10" height="1" fill="#78350f"/>',
      '<rect x="4" y="2" width="8" height="12" fill="#18181b"/><rect x="2" y="4" width="12" height="8" fill="#18181b"/><rect x="5" y="3" width="6" height="1" fill="#3f3f46"/><rect x="3" y="5" width="1" height="6" fill="#52525b"/><rect x="6" y="6" width="4" height="4" fill="#4ade80"/><rect x="7" y="7" width="2" height="2" fill="#18181b"/>',
      '<rect x="7" y="1" width="2" height="2" fill="#713f12"/><rect x="9" y="2" width="2" height="1" fill="#65a30d"/><rect x="4" y="3" width="8" height="10" fill="#a16207"/><rect x="3" y="4" width="10" height="8" fill="#eab308"/><rect x="5" y="4" width="6" height="8" fill="#facc15"/><rect x="5" y="5" width="2" height="3" fill="#fef9c3"/>',
      '<rect x="5" y="2" width="6" height="12" fill="#0e7490"/><rect x="3" y="4" width="10" height="8" fill="#0e7490"/><rect x="2" y="6" width="12" height="4" fill="#0e7490"/><rect x="5" y="3" width="6" height="10" fill="#22d3ee"/><rect x="3" y="5" width="10" height="6" fill="#22d3ee"/><rect x="5" y="5" width="3" height="3" fill="#ecfeff"/><rect x="8" y="8" width="3" height="3" fill="#06b6d4"/>',
      '<rect x="7" y="7" width="2" height="7" fill="#78350f"/><rect x="7" y="8" width="1" height="5" fill="#b45309"/><rect x="6" y="3" width="4" height="4" fill="#b91c1c"/><rect x="6" y="3" width="3" height="3" fill="#ef4444"/><rect x="7" y="4" width="2" height="1" fill="#fef08a"/>',
      '<rect x="5" y="2" width="6" height="12" fill="#064e3b"/><rect x="3" y="4" width="10" height="8" fill="#064e3b"/><rect x="2" y="6" width="12" height="4" fill="#064e3b"/><rect x="4" y="4" width="8" height="8" fill="#059669"/><rect x="5" y="5" width="6" height="6" fill="#10b981"/><rect x="5" y="5" width="2" height="2" fill="#a7f3d0"/><rect x="7" y="7" width="3" height="3" fill="#34d399"/>',
      '<rect x="5" y="2" width="6" height="12" fill="#14532d"/><rect x="4" y="3" width="8" height="10" fill="#16a34a"/><rect x="5" y="4" width="6" height="8" fill="#4ade80"/><rect x="6" y="5" width="2" height="4" fill="#dcfce7"/>',
    ];
    const counts = ["", "", "", "", "3", "", "16", "4", "12"];
    let slotsHtml = "";
    for (let i = 0; i < 9; i++) {
      const cnt = counts[i] ? ('<span class="mc-cnt">' + counts[i] + '</span>') : "";
      slotsHtml += '<div class="mc-slot' + (i === activeSlot ? " is-active" : "") + '" data-slot="' + i + '"><svg viewBox="0 0 16 16" shape-rendering="crispEdges">' + itemsSvg[i] + '</svg>' + cnt + '</div>';
    }
    const noteSvg = function (fill) {
      return '<svg width="11" height="12" viewBox="0 0 8 9" shape-rendering="crispEdges"><rect x="4" y="0" width="2" height="6" fill="' + fill + '"/><rect x="6" y="1" width="2" height="2" fill="' + fill + '"/><rect x="1" y="5" width="4" height="3" fill="' + fill + '"/><rect x="2" y="6" width="1" height="1" fill="#fff"/></svg>';
    };
    const orbSvg = '<svg class="mc-xp-orb" width="9" height="9" viewBox="0 0 6 6" shape-rendering="crispEdges"><rect x="1" y="0" width="4" height="6" fill="#15803d"/><rect x="0" y="1" width="6" height="4" fill="#15803d"/><rect x="1" y="1" width="4" height="4" fill="#bef264"/><rect x="2" y="2" width="2" height="2" fill="#fef08a"/></svg>';
    const critSvg = function (c, cx, cx2, top, left) {
      return '<svg class="mc-crit-p" style="top:' + top + 'px;left:' + left + 'px;--cx:' + cx + 'px;--cx2:' + cx2 + 'px" width="10" height="10" viewBox="0 0 5 5" shape-rendering="crispEdges"><rect x="2" y="0" width="1" height="5" fill="' + c + '"/><rect x="0" y="2" width="5" height="1" fill="' + c + '"/><rect x="2" y="2" width="1" height="1" fill="#fff"/></svg>';
    };
    const avatarSvg = '<svg width="10" height="10" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="#d9a07c"/><rect width="8" height="2" fill="#452715"/><rect x="1" y="4" width="2" height="1" fill="#fff"/><rect x="2" y="4" width="1" height="1" fill="#4f46e5"/><rect x="5" y="4" width="2" height="1" fill="#fff"/><rect x="5" y="4" width="1" height="1" fill="#4f46e5"/><rect x="3" y="5" width="2" height="1" fill="#b47552"/><rect x="2" y="6" width="4" height="2" fill="#5c3522"/></svg>';
    return '' +
      '<div class="mc-nametag">' + avatarSvg + '<span class="by skin-by">&lt;' + by + '&gt;</span></div>' +
      '<div class="mc-crit-burst">' +
        critSvg("#4ade80", -14, -24, 18, 6) + critSvg("#facc15", 16, 26, 12, 54) +
        critSvg("#38bdf8", -10, -18, 48, 8) + critSvg("#bef264", 18, 28, 46, 56) +
      '</div>' +
      '<div class="mc-puffs">' +
        '<i class="mc-puff-p" style="left:16px;top:24px;--px:-12px;--px2:-28px"></i>' +
        '<i class="mc-puff-p" style="left:54px;top:16px;--px:6px;--px2:14px;animation-delay:.04s"></i>' +
        '<i class="mc-puff-p" style="left:118px;top:28px;--px:0px;--px2:6px;animation-delay:.06s"></i>' +
        '<i class="mc-puff-p" style="left:188px;top:20px;--px:-6px;--px2:-14px;animation-delay:.03s"></i>' +
        '<i class="mc-puff-p" style="left:256px;top:26px;--px:10px;--px2:24px;animation-delay:.05s"></i>' +
        '<i class="mc-puff-p" style="left:310px;top:18px;--px:14px;--px2:30px"></i>' +
      '</div>' +
      '<div class="mc-toast"><div class="skin-bg-slot" data-bg-slot="toast"></div>' +
        '<div class="mc-idle-notes">' + noteSvg("#4ade80") + noteSvg("#fde047") + noteSvg("#38bdf8") + noteSvg("#f472b6") + '</div>' +
        '<div class="mc-disc-only art-wrap">' +
          '<svg class="mc-disc-svg" viewBox="0 0 16 16" shape-rendering="crispEdges">' +
            '<rect x="5" y="0" width="6" height="16" fill="#09090b"/><rect x="3" y="1" width="10" height="14" fill="#09090b"/>' +
            '<rect x="1" y="3" width="14" height="10" fill="#09090b"/><rect x="0" y="5" width="16" height="6" fill="#09090b"/>' +
            '<rect x="5" y="1" width="6" height="1" fill="#27272a"/><rect x="3" y="2" width="10" height="1" fill="#18181b"/>' +
            '<rect x="1" y="5" width="1" height="6" fill="#3f3f46"/><rect x="14" y="5" width="1" height="6" fill="#3f3f46"/>' +
            '<rect x="2" y="3" width="2" height="1" fill="#52525b"/><rect x="12" y="12" width="2" height="1" fill="#52525b"/>' +
            '<rect x="5" y="14" width="6" height="1" fill="#27272a"/>' +
          '</svg>' +
          '<div class="mc-disc-label"><img class="art-img skin-cover" src="' + art + '" alt=""><i class="mc-disc-spindle"></i></div>' +
        '</div>' +
        '<div class="mc-txt text">' +
          '<div class="mc-kicker skin-custom-label" data-default="Achievement Get!">Achievement Get!</div>' +
          '<div class="title skin-title"><span class="run">' + title + '</span></div>' +
          '<div class="artist skin-artist">' + artist + '</div>' +
        '</div>' +
      '</div>' +
      mkLyr("mc-lyrics", "♪", true) +
      '<div class="mc-ench-motes">' +
        '<i style="left:28px;top:66px"></i><i style="left:62px;top:56px;animation-delay:-1.1s"></i>' +
        '<i style="left:140px;bottom:34px;animation-delay:-.5s"></i><i style="left:210px;bottom:32px;animation-delay:-1.7s"></i>' +
        '<i style="left:265px;bottom:36px;animation-delay:-2.2s"></i><i style="left:325px;top:62px;animation-delay:-.8s"></i>' +
      '</div>' +
      '<div class="mc-hud-bottom">' +
        '<div class="mc-xp-sparks">' +
          orbSvg.replace("<svg ", '<svg style="left:14%" ') +
          orbSvg.replace("<svg ", '<svg style="left:38%" ') +
          orbSvg.replace("<svg ", '<svg style="left:62%" ') +
          orbSvg.replace("<svg ", '<svg style="left:82%" ') +
          '<i style="left:20%"></i><i style="left:45%"></i><i style="left:70%"></i><i style="left:90%"></i>' +
        '</div>' +
        '<div class="mc-stat-row">' +
          '<div class="mc-hearts">' + heartsHtml + '</div>' +
          '<div class="mc-xp-lvl skin-lvl">Lv.' + Math.round(pct) + '</div>' +
          '<div style="color:#f8fafc;background:rgba(0,0,0,.55);padding:2px 5px;border-radius:2px">' + metaHtml + '</div>' +
        '</div>' +
        '<div class="mc-xp-wrap"><div class="prog-fill mc-xp-fill" style="width:' + pct + '%"></div><div class="mc-xp-ticks"></div></div>' +
        '<div class="mc-hotbar"><div class="skin-bg-slot" data-bg-slot="hotbar"></div>' + slotsHtml + '</div>' +
      '</div>';
  }

  if (famId === "filmstrip") {
    let holes = "";
    for (let hx = 10; hx < 306; hx += 18) {
      holes += '<rect x="' + hx + '" y="6" width="10" height="7" rx="1.5" fill="#000"/><rect x="' + hx + '" y="111" width="10" height="7" rx="1.5" fill="#000"/>';
    }
    return '' +
      '<div class="fs-proj-beam"></div>' +
      '<div class="fs-idle-cone"></div>' +
      '<div class="fs-strip-wrap">' +
        '<div class="fs-dust-glint"><i></i><b style="left:28px;top:22px"></b><b style="left:72px;top:48px"></b><b style="left:50px;top:30px"></b></div>' +
        '<svg viewBox="0 0 314 124" width="314" height="124" xmlns="http://www.w3.org/2000/svg">' +
          '<defs>' +
            '<mask id="fs-m-' + uid + '"><rect width="314" height="124" rx="4" fill="#fff"/>' + holes + '<rect x="6" y="20" width="60" height="84" rx="2" fill="#444"/><rect x="248" y="20" width="60" height="84" rx="2" fill="#444"/></mask>' +
            '<clipPath id="fs-c-' + uid + '"><rect x="74" y="19" width="166" height="86" rx="3"/></clipPath>' +
            '<radialGradient id="fs-v-' + uid + '" cx="50%" cy="50%" r="65%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".48"/></radialGradient>' +
          '</defs>' +
          '<rect x="1" y="1" width="312" height="122" rx="4" fill="var(--fs-film)" stroke="var(--fs-sprocket)" stroke-width="1.3" mask="url(#fs-m-' + uid + ')"/>' +
          '<rect x="74" y="19" width="166" height="86" rx="3" fill="#0b0b0c" stroke="var(--fs-sprocket)" stroke-width="1.1"/>' +
          '<circle cx="157" cy="62" r="24" fill="none" stroke="var(--fs-sprocket)" stroke-width="1.2" stroke-dasharray="3 3" opacity=".65"/>' +
          '<path d="M 145 62 H 169 M 157 50 V 74" stroke="var(--fs-sprocket)" stroke-width="1.2" opacity=".65"/>' +
          '<image class="art-img skin-cover" href="' + art + '" x="74" y="19" width="166" height="86" preserveAspectRatio="xMidYMid slice" clip-path="url(#fs-c-' + uid + ')"/>' +
          '<rect x="74" y="19" width="166" height="86" rx="3" fill="url(#fs-v-' + uid + ')" pointer-events="none"/>' +
          '<circle cx="157" cy="62" r="20" fill="none" stroke="var(--fs-sprocket)" stroke-width=".75" stroke-dasharray="2 4" opacity=".4" pointer-events="none"/>' +
          '<text class="skin-custom-label" data-default="FILM 35MM // 400TX" x="14" y="17" font-family="JetBrains Mono, monospace" font-size="6.5" font-weight="700" fill="var(--fs-sprocket)" opacity=".82">FILM 35MM // 400TX</text>' +
          '<text x="206" y="17" font-family="JetBrains Mono, monospace" font-size="6.5" font-weight="700" fill="var(--fs-sprocket)" opacity=".82">FRAME #042</text>' +
        '</svg>' +
      '</div>' +
      '<div class="fs-title-flag"><div class="skin-bg-slot" data-bg-slot="title"></div><div class="title skin-title"><span class="run">' + title + '</span></div></div>' +
      '<div class="fs-sub-strip text"><div class="skin-bg-slot" data-bg-slot="subtitle"></div><span class="artist skin-artist">' + artist + '</span><span class="by skin-by">' + by + '</span></div>' +
      '<div class="fs-prog-rail"><div class="prog-fill fs-prog-fill" style="width:' + pct + '%"></div><div class="prog-dot fs-prog-pin" style="left:' + pct + '%"></div></div>' +
      '<div class="fs-counter">' + metaHtml + '</div>' +
      mkLyr("fs-lyrics", "CC", false);
  }

  if (famId === "astrolabe") {
    const r = 68;
    const circ = +(2 * Math.PI * r).toFixed(1);
    const dashOff = +(circ * (1 - pct / 100)).toFixed(1);
    const rad = (-90 + pct * 3.6) * Math.PI / 180;
    const px = +(86 + r * Math.cos(rad)).toFixed(1);
    const py = +(86 + r * Math.sin(rad)).toFixed(1);
    return '' +
      '<div class="as-dial">' +
        '<svg class="as-orbital" viewBox="0 0 172 172" xmlns="http://www.w3.org/2000/svg">' +
          '<defs><clipPath id="as-c-' + uid + '"><circle cx="86" cy="86" r="44"/></clipPath></defs>' +
          '<g class="as-rings-slow">' +
            '<circle class="as-outer-trace" cx="86" cy="86" r="78" fill="none" stroke="var(--as-ring)" stroke-width="1" stroke-dasharray="2 4"/>' +
            '<circle cx="86" cy="86" r="68" fill="none" stroke="var(--as-ring)" stroke-width="1.4" opacity=".45"/>' +
            '<line x1="86" y1="4" x2="86" y2="16" stroke="var(--as-gold)" stroke-width="1.3"/><line x1="86" y1="156" x2="86" y2="168" stroke="var(--as-gold)" stroke-width="1.3"/>' +
            '<line x1="4" y1="86" x2="16" y2="86" stroke="var(--as-gold)" stroke-width="1.3"/><line x1="156" y1="86" x2="168" y2="86" stroke="var(--as-gold)" stroke-width="1.3"/>' +
          '</g>' +
          '<g class="as-inner-rev">' +
            '<circle cx="86" cy="86" r="56" fill="none" stroke="var(--as-gold)" stroke-width=".9" stroke-dasharray="10 6" opacity=".55"/>' +
            '<polygon points="86,27 89,33 83,33" fill="var(--as-gold)" opacity=".8"/>' +
            '<polygon points="86,145 89,139 83,139" fill="var(--as-gold)" opacity=".8"/>' +
          '</g>' +
          '<circle class="as-prog-arc" cx="86" cy="86" r="' + r + '" fill="none" stroke="var(--as-gold)" stroke-width="2.6" stroke-linecap="round" transform="rotate(-90 86 86)" stroke-dasharray="' + circ + '" stroke-dashoffset="' + dashOff + '"/>' +
          '<circle cx="86" cy="86" r="46" fill="var(--as-bg)" stroke="var(--as-gold)" stroke-width="1.5"/>' +
          '<image class="art-img skin-cover" href="' + art + '" x="42" y="42" width="88" height="88" preserveAspectRatio="xMidYMid slice" clip-path="url(#as-c-' + uid + ')"/>' +
          '<circle class="as-eclipse-shadow" cx="86" cy="86" r="45" fill="#020617" opacity="0" clip-path="url(#as-c-' + uid + ')"/>' +
          '<circle class="as-corona-ping" cx="86" cy="86" r="48" fill="none" stroke="var(--as-gold)" stroke-width="1.6" opacity="0"/>' +
          '<circle class="as-planet-sonar" cx="' + px + '" cy="' + py + '" r="4.5" fill="none" stroke="var(--as-gold)" stroke-width="1.2"/>' +
          '<circle class="as-planet" cx="' + px + '" cy="' + py + '" r="4.2" fill="var(--as-gold)" stroke="#0f172a" stroke-width="1.2"/>' +
        '</svg>' +
      '</div>' +
      '<div class="as-ribbons text">' +
        '<div class="as-r1"><div class="skin-bg-slot" data-bg-slot="title"></div><div class="title skin-title"><span class="run">' + title + '</span></div></div>' +
        '<div class="as-r2"><div class="skin-bg-slot" data-bg-slot="subtitle"></div><span class="artist skin-artist">' + artist + '</span><span class="by-sep"> · </span><span class="by skin-by">' + by + '</span></div>' +
        '<div class="as-r3">' + metaHtml + '</div>' +
        mkLyr("as-lyrics", "✦", false) +
      '</div>';
  }

  if (famId === "glitch_ny") {
    return '' +
      '<div class="gl-ambient-halo"></div>' +
      '<div class="gl-top-kicker"><span>S I G N A L</span><span>3 1 . 1 2</span></div>' +
      '<div class="gl-sparks">' +
        '<i style="right:34px;top:64px"></i><i style="right:148px;top:76px;animation-delay:-.8s"></i>' +
        '<i style="right:84px;top:96px;animation-delay:-1.7s"></i><i style="right:52px;top:88px;animation-delay:-2.4s"></i>' +
        '<i style="right:126px;top:62px;animation-delay:-3.1s"></i><i style="left:108px;top:98px;animation-delay:-1.2s"></i>' +
        '<i style="left:164px;top:86px;animation-delay:-2.9s"></i>' +
      '</div>' +
      '<div class="gl-art-dock art-wrap"><img class="skin-cover" src="' + art + '" alt=""></div>' +
      '<div class="gl-sil"><i style="top:6px;width:54px"></i><i style="top:18px;left:12px;width:72px;opacity:.45"></i><i style="top:31px;left:4px;width:44px"></i></div>' +
      '<div class="gl-pixel-sign"><div class="skin-bg-slot" data-bg-slot="sign"></div><div class="gl-pixel-sub skin-status">' + (paused ? "signal lost" : "new year on air") + '</div><div class="gl-pixel-big skin-custom-label" data-default="31:12">31:12</div></div>' +
      '<div class="gl-track-band text"><div class="skin-bg-slot" data-bg-slot="band"></div>' +
        '<div class="title skin-title"><span class="run">' + title + '</span></div>' +
        '<div class="artist"><span class="skin-artist">' + artist + '</span><span class="by-sep"> · </span><span class="by skin-by">' + by + '</span></div>' +
        '<div class="gl-prog-rail"><div class="prog-fill gl-prog-fill" style="width:' + pct + '%"></div></div>' +
        '<div style="margin-top:4px;color:var(--gl-ink)">' + metaHtml + '</div>' +
      '</div>' +
      '<div class="gl-advisory">TRACK<span class="skin-mode">' + (own ? "OWN" : "LIVE") + '</span>REQ</div>' +
      mkLyr("gl-lyrics", ">", false);
  }

  if (famId === "snow_iphone") {
    return '' +
      '<div class="sni-bokeh-back"><div class="skin-bg-slot" data-bg-slot="back"></div><div class="skin-back-text"></div>' +
        '<div class="sni-snow-dots">' +
          '<i style="left:16px;top:6px"></i><i style="left:46px;top:14px;animation-delay:-1.7s"></i>' +
          '<i style="left:82px;top:4px;animation-delay:-2.9s"></i><i style="left:128px;top:18px;animation-delay:-.8s"></i>' +
        '</div>' +
        '<div class="sni-clock-ghost"><span>31.12</span><b>23</b><b>59</b></div>' +
      '</div>' +
      '<div class="sni-outer-snow">' +
        '<i style="left:188px;top:2px;animation-delay:-1.2s"></i><i style="left:242px;top:6px;animation-delay:-2.1s"></i>' +
        '<i style="left:298px;top:4px;animation-delay:-3s"></i><i style="left:336px;top:10px;animation-delay:-.7s"></i>' +
      '</div>' +
      '<div class="sni-glass"><div class="skin-bg-slot" data-bg-slot="front"></div>' +
        '<div class="sni-top">' +
          '<div class="sni-art art-wrap"><img class="skin-cover" src="' + art + '" alt=""><div class="ig-story-eq"><span class="eq"><i></i><i></i><i></i><i></i></span></div></div>' +
          '<div class="ig-info text" style="flex:1">' +
            '<div class="ig-head-meta"><span class="skin-custom-label" data-default="❄ Winter Mix">❄ Winter Mix</span><span>23:59</span></div>' +
            '<div class="title skin-title"><span class="run">' + title + '</span></div>' +
            '<div class="artist skin-artist">' + artist + '</div>' +
            '<div class="by skin-by">❄ ' + by + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ig-scrub-wrap">' +
          '<div class="ig-scrub-track"><div class="prog-fill ig-scrub-fill" style="width:' + pct + '%"></div><div class="prog-dot ig-scrub-dot" style="left:' + pct + '%"></div></div>' +
          '<div class="ig-times"><span class="skin-tcur">' + curTime + '</span><span class="skin-trem">' + remTime + '</span></div>' +
        '</div>' +
        '<div class="ig-controls">' +
          '<div class="ig-vol">' +
            '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M16 8.5a4.5 4.5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
            '<span class="ig-vol-bar"><i></i></span>' +
          '</div>' +
          '<div class="ig-tr-btns">' +
            '<svg width="14" height="12" viewBox="0 0 24 20" fill="currentColor"><polygon points="12,10 22,3 22,17"/><polygon points="2,10 12,3 12,17"/></svg>' +
            '<svg class="icon-pause" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="4.5" height="16" rx="1"/><rect x="14.5" y="4" width="4.5" height="16" rx="1"/></svg>' +
            '<svg class="icon-play" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>' +
            '<svg class="ig-next-btn" width="14" height="12" viewBox="0 0 24 20" fill="currentColor"><polygon points="12,10 2,3 2,17"/><polygon points="22,10 12,3 12,17"/></svg>' +
          '</div>' +
          '<div style="width:66px;text-align:right;font:600 8px/1 monospace;opacity:.55">WINTER</div>' +
        '</div>' +
      '</div>' +
      mkLyr("sni-lyrics", "❄", false);
  }

  return '' +
    '<svg class="crt-antennas" viewBox="0 0 120 28" xmlns="http://www.w3.org/2000/svg">' +
      '<line x1="60" y1="26" x2="22" y2="6" stroke="#334155" stroke-width="3.6" stroke-linecap="round"/>' +
      '<line x1="60" y1="26" x2="98" y2="4" stroke="#334155" stroke-width="3.6" stroke-linecap="round"/>' +
      '<line x1="60" y1="26" x2="22" y2="6" stroke="#cbd5e1" stroke-width="1.6" stroke-linecap="round"/>' +
      '<line x1="60" y1="26" x2="98" y2="4" stroke="#cbd5e1" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle class="crt-ant-bulb" cx="22" cy="6" r="3.2" fill="var(--crt-acc)"/><circle class="crt-ant-bulb" cx="98" cy="4" r="3.2" fill="var(--crt-osd)"/>' +
    '</svg>' +
    '<div class="crt-box"><div class="skin-bg-slot" data-bg-slot="frame"></div>' +
      '<div class="crt-tube"><div class="skin-bg-slot" data-bg-slot="screen"></div>' +
        '<div class="crt-shut-dot"></div>' +
        '<div class="crt-static"></div>' +
        '<div class="crt-osd"><span class="crt-osd-state"><span class="crt-osd-dot"></span><b class="skin-status" style="font-weight:inherit">' + (paused ? "II PAUSE" : "▶ PLAY") + '</b></span><span class="skin-custom-label" data-default="DEC 31 · 23:59">DEC 31 · 23:59</span></div>' +
        '<div class="crt-center">' +
          '<div class="crt-art art-wrap"><img class="skin-cover" src="' + art + '" alt=""></div>' +
          '<div class="crt-info text">' +
            '<div class="title skin-title"><span class="run">' + title + '</span></div>' +
            '<div class="artist skin-artist">' + artist + '</div>' +
            '<div class="by skin-by">' + by + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="crt-prog-wrap">' +
          '<div class="crt-prog-bar"><div class="prog-fill crt-prog-fill" style="width:' + pct + '%"></div></div>' +
          '<div style="color:var(--crt-osd)">' + metaHtml + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="crt-side-panel">' +
        '<div class="crt-led"></div>' +
        '<div class="crt-dial"><i></i></div>' +
        '<div class="crt-speaker"></div>' +
      '</div>' +
    '</div>' +
    mkLyr("crt-lyrics", "[CC]", true);
};

// A missing layer inherits the single background from pre-0.64 configurations.
// An explicitly cleared layer is kept so the old image cannot reappear.
window.pcTargets = family => (window.WIDGET_BG_TARGETS[family] || [
  {id:"bg",name:"Основной фон"},{id:"overlay",name:"Верхний слой"}
]).filter(t=>t.id!=="both");
window.pcLayer = (family,id,media,opts) => {
  const targets=pcTargets(family);
  const key=family+"."+id;
  const legacy=opts && opts.bg_target;
  const prior=targets.some(t=>t.id===legacy)||legacy==="both"?legacy:targets[0].id;
  const inherit=id==="bg" || id!=="overlay" && (prior==="both" || prior===id);
  const layer=media.layers && media.layers[key] || (inherit ? {
    bg:media.bg||"",bg_dim:media.bg_dim||0,bg_blur:media.bg_blur||0,bg_t:media.bg_t||{}
  } : {bg:"",bg_dim:0,bg_blur:0,bg_t:{}});
  return {key,layer};
};
