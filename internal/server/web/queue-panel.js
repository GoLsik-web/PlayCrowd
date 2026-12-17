// Отдельный контроллер очереди. Неподвижные строки ожидания не участвуют в сортировке.
window.createQueuePanel = ({$, icon, esc, mmss, trackLine, minutesLeft, swap, say, post, openFix, state}) => {
  let knownOrderIds = null;
  let dragId = null;

  function renderOrders(s) {
    const list = s.queue;
    const box = $("orders");

    $("orders-count").textContent = list.length;
    $("orders-count").classList.toggle("zero", list.length === 0);

    const left = list.reduce((sum, i) => sum + i.duration_ms, 0);
    $("queue-rest").textContent = list.length ? I18N.t("ещё {time}", { time: minutesLeft(left) }) : "";

    $("queue-pause").textContent = s.paused ? I18N.t("возобновить заказы") : I18N.t("остановить заказы");
    $("queue-pause").classList.toggle("on", s.paused);
    $("queue-clear").hidden = list.length === 0;

    if (!list.length) {
      swap(box, s.twitch.reward_ready ? `
        <div class="preview">
          <div class="preview-label">так награду видят зрители</div>
          <div class="preview-card">
            <div class="preview-cost">${s.twitch.reward_cost}</div>
            <div class="preview-text">
              <div class="preview-title">${esc(s.twitch.reward_title)}</div>
              <div class="preview-prompt">${I18N.t("Напиши артиста и название или ссылку. Если трек не найдётся — баллы вернутся.")}</div>
            </div>
          </div>
        </div>` : `
        <div class="void">
          <div class="rule"></div>
          <div class="mark">Очередь пуста</div>
          <div class="say">Заказы появятся здесь, когда на канале заработает награда за баллы.</div>
        </div>`);
      knownOrderIds = new Set();
      return;
    }

    // При первой отрисовке подсвечивать нечего: иначе после перезагрузки
    // страницы мигнёт весь список разом.
    const first = knownOrderIds === null;

    box.innerHTML = `<ul class="rows queue-rows">${list.map((r, i) => {
      const fresh = !first && !knownOrderIds.has(r.id) ? " fresh" : "";
      // Заказ, который ждёт конца трека стримера, уже вынут из очереди и
      // живёт у плеера: двигать и удалять его нечего, перетаскивать тоже.
      // Но показать обязаны — иначе его не видно нигде: из очереди пропал,
      // а «В эфире» ещё пусто. Ровно так 27.08 заказ и «потерялся».
      if (r.waiting) {
        return `<li class="waiting-row">
          <span class="grip">${icon("clock")}</span>
          <span class="idx">${String(i + 1).padStart(2, "0")}</span>
          <span class="body">
            <span class="ttl">${esc(trackLine(r.artist, r.title))}</span>
            <span class="sub">
              ${r.provider === "youtube" ? `<span class="tag miss">YouTube</span>` : ""}
              ${esc(r.requester)}
              <span class="tag">${r.starting ? "запускается…" : "заиграет сразу после трека стримера"}</span>
            </span>
          </span>
          <span class="len">${r.duration_ms > 0 ? mmss(r.duration_ms) : "—"}</span>
          <span class="deal"></span>
        </li>`;
      }
      return `<li class="${fresh.trim()}" draggable="true" data-id="${r.id}">
        <span class="grip" title="перетащи, чтобы поменять порядок">${icon("grip-vertical")}</span>
        <span class="idx">${String(i + 1).padStart(2, "0")}</span>
        <span class="body">
          <span class="ttl">${esc(trackLine(r.artist, r.title))}</span>
          <span class="sub">
            ${r.source === "donation" ? `<span class="chip money">донат</span>` : r.source==="points" ? `<span class="pc-points">${I18N.t("Баллы")}</span>` : ""}
            ${r.provider==="spotify" ? '<span class="pc-spotify">Spotify</span>' : ""}
            ${r.uncertain ? `<span class="tag doubt" title="совпадение неточное">неточно</span>` : ""}
            ${r.provider === "youtube" ? `<span class="tag miss">YouTube</span>` : ""}
            ${esc(r.requester)}
            ${r.raw_request ? `<span class="asked" title="${esc(r.raw_request)}">${esc(r.raw_request)}</span>` : ""}
          </span>
        </span>
        <span class="len">${r.duration_ms > 0 ? mmss(r.duration_ms) : "—"}</span>
        <span class="deal">
          <button class="icon-btn" data-queue="${r.id}" data-act="fix" title="Не тот трек — выбрать правильный">${icon("search")}</button>
          <button class="icon-btn" data-queue="${r.id}" data-act="top" title="Наверх">${icon("arrow-up")}</button>
          ${r.refundable ? `
          <button class="icon-btn" data-queue="${r.id}" data-act="refund" title="Удалить и вернуть баллы">${icon("rotate-cw")}</button>
          <button class="icon-btn kill" data-queue="${r.id}" data-act="remove" title="Удалить, баллы не возвращать">${icon("trash-2")}</button>` : `
          <button class="icon-btn" data-queue="${r.id}" data-act="remove" title="${I18N.t("Убрать заказ")}">${icon("x")}</button>`}
        </span>
      </li>`;
    }).join("")}</ul>`;

    wireDrag(box);
    knownOrderIds = new Set(list.map((r) => r.id));
  }

  // Перетаскивание порядка. Родной drag&drop браузера: своя реализация на
  // мышиных событиях ломается на каждом обновлении списка.
  function wireDrag(box) {
    box.querySelectorAll("li[draggable]").forEach((li) => {
      li.ondragstart = (e) => {
        dragId = li.dataset.id;
        li.classList.add("dragging");
        e.dataTransfer.effectAllowed = "move";
      };
      li.ondragend = () => {
        li.classList.remove("dragging");
        box.querySelectorAll("li").forEach((x) => x.classList.remove("over"));
        dragId = null;
      };
      li.ondragover = (e) => {
        e.preventDefault();
        if (li.dataset.id !== dragId) li.classList.add("over");
      };
      li.ondragleave = () => li.classList.remove("over");
      li.ondrop = (e) => {
        e.preventDefault();
        li.classList.remove("over");
        if (!dragId || li.dataset.id === dragId) return;

        const ids = [...box.querySelectorAll("li[data-id]")].map((x) => x.dataset.id);
        const from = ids.indexOf(dragId);
        if (from < 0 || !ids.includes(li.dataset.id)) return;
        ids.splice(from, 1);
        ids.splice(ids.indexOf(li.dataset.id), 0, dragId);

        // Отказ сервера ловим наравне с обрывом связи: иначе панель
        // показывает новый порядок, следующее состояние молча возвращает
        // старый, и выглядит это как «перетаскивание отскакивает само».
        fetch("/api/queue/reorder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(ids.map(Number)),
        })
          .then((r) => { if (!r.ok) say(I18N.t("Не смог поменять порядок"), true); })
          .catch(() => say(I18N.t("Не смог поменять порядок"), true));
      };
    });
  }

  function confirmRemoval(item) {
    return new Promise(resolve => {
      const dialog = document.createElement("dialog");
      dialog.className = "stream-demo";
      dialog.setAttribute("aria-labelledby","remove-heading");
      dialog.innerHTML = `
        <h2 id="remove-heading"></h2>
        <p></p>
        <form method="dialog" class="demo-buttons">
          <button value="cancel" class="act key" autofocus>${I18N.t("Отмена")}</button>
          <button value="remove" class="act">${I18N.t("Убрать заказ")}</button>
        </form>`;
      dialog.querySelector("h2").textContent = item.refundable ? I18N.t("Удалить без возврата баллов?") :
        I18N.t("Снять донатный заказ? Деньги автоматически не возвращаются.");
      dialog.querySelector("p").textContent = item.requester + " · " + trackLine(item.artist, item.title);
      dialog.onclose = () => {
        dialog.remove();
        resolve(dialog.returnValue === "remove");
      };
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  async function queueAction(button) {
    const {queue:id, act} = button.dataset;
    const findItem = () => state()?.queue?.find(row => String(row.id) === id && !row.waiting);
    const item = findItem();
    if (!item) return;
    if (act === "fix") return openFix(id);
    if (act === "refund" && !item.refundable) return;
    if (act === "remove" && (item.refundable || item.source === "donation")) {
      if (!await confirmRemoval(item)) return;
      const current = findItem();
      if (!current || current.title !== item.title || current.artist !== item.artist || current.requester !== item.requester) return;
    }
    const path = {
      top: `/api/queue/${id}/top`,
      remove: `/api/queue/${id}/remove`,
      refund: `/api/queue/${id}/remove?refund=1`,
    }[act];
    if (path) return post(path,button);
  }
  return {renderOrders,queueAction};
};
