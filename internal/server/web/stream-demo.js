// Демо использует изолированный предпросмотр OBS. Ни один обработчик не отправляет команды плееру.
(() => {
  const compact = document.getElementById("compact-toggle");
  let retry;
  async function resize(active) {
    clearTimeout(retry);
    if (!window.srCompact) return;
    if (!await window.srCompact(active,document.body.dataset.mini || localStorage.getItem("pc-mini") || "queue") && document.body.classList.contains("compact") === active)
      retry = setTimeout(() => resize(active), 300);
  }
  window.pcResize = resize;
  function caption() {
    compact.textContent = I18N.t(document.body.classList.contains("compact") ? "Полный вид" : "Компактно");
  }
  I18N.onChange(caption);
  function setCompact(active) {
    const changed = document.body.classList.contains("compact") !== active;
    document.body.classList.toggle("compact", active);
    caption();
    if (changed) resize(active);
    compact.setAttribute("aria-pressed", String(active));
  }
  try { setCompact(localStorage.getItem("panel-compact") === "1"); } catch {}
  compact.onclick = () => {
    const active = !document.body.classList.contains("compact");
    setCompact(active);
    try { localStorage.setItem("panel-compact", active ? "1" : "0"); } catch {}
  };

  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-stream-demo]");
    if (!trigger) return;
    const t = key => I18N.t(key);
    const dialog = document.createElement("dialog");
    dialog.className = "stream-demo";
    dialog.setAttribute("aria-labelledby", "demo-heading");
    dialog.innerHTML = `
      <div class="eyebrow"><i class="live"></i> ${t("Демо без подключения")}</div>
      <h2 id="demo-heading" aria-live="polite"></h2>
      <p>${t("Пример для OBS. Звук, баллы и настоящая очередь не затрагиваются.")}</p>
      <iframe inert tabindex="-1" title="${t("Виджет OBS")}"></iframe>
      <div class="demo-items"></div>
      <p class="demo-message" role="status"></p>
      <div class="demo-buttons">
        <button class="act key" id="sample-next" autofocus>${t("Следующий трек")}</button>
        <button class="act" id="sample-add">${t("Добавить заказ")}</button>
        <button class="act" id="sample-reset">${t("Сбросить демо")}</button>
        <button class="act" id="sample-close">${t("Закрыть демо")}</button>
      </div>`;
    const el = selector => dialog.querySelector(selector);
    const frame = el("iframe");
    const songs = [
      ["Velvet Hour", "Sora Lane", "maya"],
      ["Night Ferries", "Harbor Nine", "fox"],
      ["Soft Signals", "Nami Road", "nova"],
      ["Blue Station", "Alex Moss", "leo"]
    ];
    const background = ["Morning Light", "East Garden", ""];
    let now, queue, index, widget;
    function draw(message = "") {
      const [title, artist, requester] = now;
      el("h2").textContent = title + " · " + (requester ? "@" + requester : t("Твоя музыка"));
      el(".demo-items").textContent = queue.length ?
        t("Следом") + " · " + queue.map(s => s[0]).join("  /  ") : t("В очереди пока нет заказов");
      el(".demo-message").textContent = message;
      el("#sample-next").disabled = now === background && !queue.length;
      el("#sample-add").disabled = queue.length >= 5;
      widget?.next({title, artist, requester, source: requester ? "order" : "own",
        duration_ms: 192000, position_ms: 36000, cover_url: ""});
    }
    function reset() {
      now = songs[0];
      queue = [songs[1]];
      index = 2;
      draw();
    }
    el("#sample-next").onclick = () => {
      now = queue.shift() || background;
      draw(now === background ? t("Очередь закончилась. Снова играет твоя музыка.") : "");
    };
    el("#sample-add").onclick = () => {
      queue.push(songs[index++ % songs.length]);
      draw(queue.length >= 5 ? t("Демо: доступно до 5 заказов") : t("Заказ добавлен"));
    };
    el("#sample-reset").onclick = reset;
    el("#sample-close").onclick = () => dialog.close();
    dialog.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dialog.close();
      }
    });
    dialog.onclose = () => { dialog.remove(); trigger.focus(); };
    frame.onload = () => {
      widget = frame.contentWindow?.wxPreview;
      if (!widget) return;
      widget.setLang(I18N.lang());
      widget.dress({position:"center-middle", show_lyrics:false, motion:false, show_art:true,
        show_requester:true, show_bar:true, preset:"efir/lime", scale:1});
      draw(el(".demo-message").textContent);
    };
    frame.src = "/widget?preview=1&sample=1";
    document.body.append(dialog);
    reset();
    dialog.showModal();
  });
})();
