(function () {
  "use strict";

  const form = document.getElementById("teamForm");
  if (!form) return;

  const layout = document.getElementById("layout");
  const intro = document.getElementById("formIntro");
  const submitBtn = document.getElementById("submitBtn");
  const submitLabel = submitBtn.querySelector(".btn-submit__label");
  const clearBtn = document.getElementById("clearBtn");
  const successView = document.getElementById("successView");
  const againBtn = document.getElementById("againBtn");
  const previewList = document.getElementById("previewList");
  const previewTeam = document.getElementById("previewTeam");
  const previewCaptain = document.getElementById("previewCaptain");
  const progressBar = document.getElementById("progressBar");
  const progressFill = document.getElementById("progressFill");
  const progressLabel = document.getElementById("progressLabel");

  const DRAFT_KEY = "cybercup_team_draft_v1";

  const REQUIRED = [
    "team_name",
    "player_1", "group_1",
    "tg_cap", "vk_cap",
    "player_2", "group_2",
    "player_3", "group_3",
    "player_4", "group_4"
  ];

  const ALL = REQUIRED.concat(["player_5", "group_5", "player_6", "group_6"]);

  const ROLES = ["Капитан", "Участник 2", "Участник 3", "Участник 4", "Запасной 5", "Запасной 6"];

  const MESSAGES = {
    team_name: "Укажи название команды",
    player_1: "Укажи ФИО капитана",
    group_1: "Укажи группу капитана",
    tg_cap: "Укажи Telegram капитана",
    vk_cap: "Укажи ссылку на VK капитана",
    player_2: "Укажи ФИО второго участника",
    group_2: "Укажи группу второго участника",
    player_3: "Укажи ФИО третьего участника",
    group_3: "Укажи группу третьего участника",
    player_4: "Укажи ФИО четвёртого участника",
    group_4: "Укажи группу четвёртого участника"
  };

  let attempted = false;
  let sending = false;
  let draftTimer = null;

  const value = (name) => {
    const input = form.elements[name];
    return input ? input.value.trim() : "";
  };

  const collect = () => {
    const data = {};
    ALL.forEach((name) => { data[name] = value(name); });
    return data;
  };

  const isLink = (v) => /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/[^\s]*)?$/i.test(v);

  const tgName = (v) => v
    .replace(/^https?:\/\//i, "")
    .replace(/^(t\.me|telegram\.me)\//i, "")
    .replace(/^@+/, "")
    .replace(/\/+$/, "");

  function setError(name, message) {
    const input = form.elements[name];
    const errorEl = document.getElementById("err_" + name);
    if (!input) return;
    input.classList.toggle("is-invalid", Boolean(message));
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    if (errorEl) {
      errorEl.textContent = message || "";
      errorEl.hidden = !message;
    }
  }

  function validateAll(scrollToFirst) {
    let ok = true;
    let firstBad = null;

    ALL.forEach((name) => {
      const v = value(name);
      let message = "";

      if (REQUIRED.includes(name) && !v) message = MESSAGES[name];
      else if (name === "vk_cap" && v && !isLink(v)) message = "Похоже, это не ссылка. Пример: https://vk.com/id123";
      else if (name === "tg_cap" && v && !/^[A-Za-z0-9_]{3,}$/.test(tgName(v))) message = "Формат: @username или t.me/username";

      setError(name, message);
      if (message) {
        ok = false;
        if (!firstBad) firstBad = form.elements[name];
      }
    });

    [5, 6].forEach((n) => {
      const p = value("player_" + n);
      const g = value("group_" + n);
      if (p && !g) {
        setError("group_" + n, "Укажи группу запасного");
        ok = false;
        if (!firstBad) firstBad = form.elements["group_" + n];
      } else if (g && !p) {
        setError("player_" + n, "Укажи ФИО запасного");
        ok = false;
        if (!firstBad) firstBad = form.elements["player_" + n];
      }
    });

    if (!ok && scrollToFirst && firstBad) {
      firstBad.focus({ preventScroll: true });
      firstBad.scrollIntoView({
        behavior: UI.reduceMotion.matches ? "auto" : "smooth",
        block: "center"
      });
    }

    return ok;
  }

  function renderPreview() {
    const data = collect();

    previewTeam.textContent = data.team_name || "Без названия";
    previewTeam.classList.toggle("is-empty", !data.team_name);
    previewCaptain.textContent = data.player_1 || "Не указан";
    previewCaptain.classList.toggle("is-empty", !data.player_1);

    previewList.innerHTML = "";
    for (let i = 1; i <= 6; i++) {
      const name = data["player_" + i];
      previewList.appendChild(UI.memberCard({
        index: i,
        role: ROLES[i - 1],
        name,
        group: data["group_" + i],
        ghost: i >= 5 && !name,
        emptyText: i >= 5 ? "Запасной не указан" : "Не заполнено",
        links: false,
        tg: i === 1 ? (data.tg_cap ? UI.normalizeTg(data.tg_cap) : "") : undefined,
        vk: i === 1 ? data.vk_cap : undefined
      }));
    }

    const filled = REQUIRED.filter((name) => data[name]).length;
    const complete = filled === REQUIRED.length;
    progressFill.style.width = Math.round((filled / REQUIRED.length) * 100) + "%";
    progressFill.classList.toggle("is-complete", complete);
    progressBar.setAttribute("aria-valuenow", String(filled));
    progressLabel.textContent = complete
      ? "Всё готово к отправке ✦"
      : "Готовность · " + filled + "/" + REQUIRED.length;
  }

  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(collect())); } catch (e) { /* приватный режим */ }
    }, 250);
  }

  function restoreDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      let any = false;
      ALL.forEach((name) => {
        if (data[name] && form.elements[name]) {
          form.elements[name].value = data[name];
          any = true;
        }
      });
      return any;
    } catch (e) {
      return false;
    }
  }

  function clearDraft() {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* noop */ }
  }

  function showSuccess(data, payload) {
    document.getElementById("successId").textContent = "№" + payload.id;
    document.getElementById("successDate").textContent = UI.formatDate(payload.created_at);
    document.getElementById("successTeam").textContent = data.team_name;
    document.getElementById("successCaptain").textContent = data.player_1;

    const tg = document.getElementById("successTg");
    tg.textContent = data.tg_cap;
    tg.href = "https://t.me/" + data.tg_cap.replace(/^@+/, "");

    const vk = document.getElementById("successVk");
    vk.textContent = UI.shortLink(data.vk_cap);
    vk.href = data.vk_cap;

    const list = document.getElementById("successMembers");
    list.innerHTML = "";
    for (let i = 1; i <= 6; i++) {
      const name = data["player_" + i];
      if (!name) continue;
      list.appendChild(UI.memberCard({
        index: i,
        role: ROLES[i - 1],
        name,
        group: data["group_" + i],
        links: true,
        tg: i === 1 ? data.tg_cap : undefined,
        vk: i === 1 ? data.vk_cap : undefined
      }));
    }

    intro.hidden = true;
    form.hidden = true;
    successView.hidden = false;
    layout.classList.add("is-done");

    window.scrollTo({ top: 0, behavior: UI.reduceMotion.matches ? "auto" : "smooth" });
    document.getElementById("successTitle").focus({ preventScroll: true });
  }

  form.addEventListener("input", () => {
    renderPreview();
    saveDraft();
    if (attempted) validateAll(false);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;

    attempted = true;
    if (!validateAll(true)) {
      UI.toast("Проверь выделенные поля", { type: "error" });
      return;
    }

    const data = collect();
    data.tg_cap = UI.normalizeTg(data.tg_cap);
    data.vk_cap = UI.normalizeVk(data.vk_cap);

    sending = true;
    submitBtn.disabled = true;
    submitBtn.classList.add("is-loading");
    submitLabel.textContent = "Отправляем…";

    try {
      const response = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Не удалось сохранить заявку");
      }

      clearDraft();
      showSuccess(data, payload);
      UI.confetti();
      UI.toast("Заявка принята ✦", { type: "success" });
    } catch (error) {
      const message = error && error.name === "TypeError"
        ? "Сервер недоступен. Запусти npm start и попробуй снова."
        : (error.message || "Не удалось отправить заявку");
      UI.toast(message, { type: "error", duration: 6000 });
    } finally {
      sending = false;
      submitBtn.disabled = false;
      submitBtn.classList.remove("is-loading");
      submitLabel.textContent = "Отправить заявку";
    }
  });

  clearBtn.addEventListener("click", () => {
    form.reset();
    attempted = false;
    ALL.forEach((name) => setError(name, ""));
    clearDraft();
    renderPreview();
    UI.toast("Форма очищена");
    form.elements.team_name.focus();
  });

  againBtn.addEventListener("click", () => {
    successView.hidden = true;
    form.hidden = false;
    intro.hidden = false;
    layout.classList.remove("is-done");
    form.reset();
    attempted = false;
    ALL.forEach((name) => setError(name, ""));
    renderPreview();
    window.scrollTo({ top: 0, behavior: UI.reduceMotion.matches ? "auto" : "smooth" });
    form.elements.team_name.focus();
  });

  if (restoreDraft()) {
    UI.toast("Черновик восстановлен ✦");
  }
  renderPreview();
})();