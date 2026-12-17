// Только чтение. Открытие окна не запускает музыку и не меняет статусы наград.
window.openStreamCheck = function (snapshot) {
  const t = key => I18N.t(key);
  const dialog = document.createElement("dialog");
  dialog.className = "stream-demo stream-check";
  dialog.setAttribute("aria-labelledby","check-title");
  dialog.innerHTML = `
    <h2 id="check-title">${t("Проверка перед эфиром")}</h2>
    <p>${t("Статусы по последним данным приложения. Демо не проверяет вывод звука.")}</p>
    <div class="check-list"></div>
    <h3>${t("Ожидают ответа Twitch")}</h3>
    <div class="check-pending" aria-live="polite"></div>
    <div class="demo-buttons">
      <button class="act key" id="check-refresh">${t("Обновить статус")}</button>
      <button class="act" data-stream-demo>${t("Проверить на примере")}</button>
      <button class="act" id="check-setup">${t("Провести по шагам")}</button>
      <button class="act" id="check-close">${t("Закрыть")}</button>
    </div>`;
  const el = selector => dialog.querySelector(selector);
  const button = el("#check-refresh");
  const list = el(".check-list");
  const pending = el(".check-pending");
  function row(parent, name, value, ok) {
    const line = document.createElement("div");
    const label = document.createElement("span");
    const status = document.createElement("b");
    status.textContent = value;
    label.textContent = name;
    if (ok) status.className="check-ok";
    line.append(label, status);
    parent.append(line);
  }
  async function get(url) {
    const response = await fetch(url, {cache:"no-store"});
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }
  async function refresh() {
    button.disabled = true;
    list.replaceChildren();
    pending.textContent = "…";
    const state = snapshot();
    if (state) {
      for (const step of state.steps) row(list,step.name,step.state==="wait" ? step.hint : step.value,step.state==="done");
      const configured = state.steps.slice(0,3).every(step => step.state === "done");
      row(list, t("Заказы за баллы"), state.paused ? t("Остановлен") : configured ? t("Включён") : t("Требуется настройка"), !state.paused && configured);
    } else list.textContent = t("Нет связи с приложением");
    const [obs, items] = await Promise.all([get("/api/obs").catch(()=>null),get("/api/queue/pending").catch(()=>null)]);
    const ok = obs?.level === "ok" && !obs.no_source;
    row(list,"OBS",!obs ? t("Состояние недоступно") : !obs.enabled ? t("Связь с OBS отключена") :
      obs.no_source ? t("Источник не найден") : ok ? t("Готово") : t("Связь не подтверждена"),ok);
    if (!Array.isArray(items)) pending.textContent=t("Состояние недоступно");
    else if (!items.length) pending.textContent=t("Нет незавершённых операций");
    else {
      pending.textContent=t("Сверка повторится при подключении Twitch.");
      for (const item of items) row(pending,item.user,item.fulfill ? t("Выполнение") : t("Возврат баллов"),false);
    }
    button.disabled = false;
  }
  button.onclick = refresh;
  el("#check-setup").onclick = () => { dialog.close(); window.srSetupOpen(); };
  el("#check-close").onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  refresh();
};
