(function () {
  "use strict";

  const body = document.getElementById("teamsBody");
  const tableWrapper = document.getElementById("tableWrapper");
  const loadingState = document.getElementById("loadingState");
  const errorState = document.getElementById("errorState");
  const errorText = document.getElementById("errorText");
  const emptyState = document.getElementById("emptyState");
  const noResults = document.getElementById("noResults");
  const retryBtn = document.getElementById("retryBtn");
  const refreshBtn = document.getElementById("refreshBtn");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const searchInput = document.getElementById("searchInput");
  const statusFilter = document.getElementById("statusFilter");
  const sortSelect = document.getElementById("sortSelect");
  const statTotal = document.getElementById("statTotal");
  const statNew = document.getElementById("statNew");
  const statChecked = document.getElementById("statChecked");

  const modal = document.getElementById("teamModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalMeta = document.getElementById("modalMeta");
  const modalInfo = document.getElementById("modalInfo");
  const modalMembers = document.getElementById("modalMembers");
  const modalClose = document.getElementById("modalClose");
  const toggleStatusBtn = document.getElementById("toggleStatusBtn");
  const deleteBtn = document.getElementById("deleteBtn");

  const ROLES = ["Капитан", "Участник 2", "Участник 3", "Участник 4", "Запасной 5", "Запасной 6"];

  let teams = [];
  let currentId = null;
  let lastTrigger = null;
  let loading = false;
  let mutating = false;

  function setState(name) {
    loadingState.hidden = name !== "loading";
    errorState.hidden = name !== "error";
    emptyState.hidden = name !== "empty";
    noResults.hidden = name !== "noresults";
    tableWrapper.hidden = name !== "table";
  }

  function statusPill(status) {
    const checked = status === "checked";
    return UI.el("span", "status " + (checked ? "status--checked" : "status--sent"), checked ? "Проверена" : "Новая");
  }

  function filtered() {
    const q = searchInput.value.trim().toLowerCase();
    const status = statusFilter.value;

    const list = teams.filter((t) => {
      if (status !== "all" && (t.status || "new") !== status) return false;
      if (!q) return true;
      return [t.team_name, t.player_1, t.group_1, t.tg_cap, t.player_2, t.player_3, t.player_4]
        .some((v) => String(v || "").toLowerCase().includes(q));
    });

    const sort = sortSelect.value;
    if (sort === "name") list.sort((a, b) => String(a.team_name).localeCompare(String(b.team_name), "ru"));
    else if (sort === "old") list.sort((a, b) => a.id - b.id);
    else list.sort((a, b) => b.id - a.id);

    return list;
  }

  function renderRows(list) {
    body.innerHTML = "";
    const frag = document.createDocumentFragment();

    list.forEach((t, index) => {
      const tr = document.createElement("tr");
      tr.dataset.id = t.id;
      tr.style.animationDelay = Math.min(index * 30, 240) + "ms";

      [
        ["cell-team", t.team_name],
        ["", t.player_1],
        ["", t.group_1],
        ["", UI.formatDate(t.created_at, true)]
      ].forEach(([cls, text]) => {
        const td = document.createElement("td");
        if (cls) td.className = cls;
        td.textContent = text == null || text === "" ? "—" : text;
        tr.appendChild(td);
      });

      const tdStatus = document.createElement("td");
      tdStatus.appendChild(statusPill(t.status));
      tr.appendChild(tdStatus);

      const tdAction = document.createElement("td");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-answer";
      btn.textContent = "Открыть";
      btn.setAttribute("aria-label", "Открыть заявку команды " + t.team_name);
      tdAction.appendChild(btn);
      tr.appendChild(tdAction);

      frag.appendChild(tr);
    });

    body.appendChild(frag);
  }

  function render() {
    statTotal.textContent = teams.length;
    statNew.textContent = teams.filter((t) => (t.status || "new") !== "checked").length;
    statChecked.textContent = teams.filter((t) => t.status === "checked").length;

    if (!teams.length) { setState("empty"); return; }

    const list = filtered();
    if (!list.length) { setState("noresults"); return; }

    renderRows(list);
    setState("table");
  }

  async function load() {
    if (loading) return;
    loading = true;
    refreshBtn.disabled = true;
    setState("loading");

    try {
      const response = await fetch("/api/teams");
      if (!response.ok) throw new Error("Сервер ответил ошибкой " + response.status);
      const data = await response.json();
      teams = Array.isArray(data) ? data : [];
      render();
    } catch (error) {
      errorText.textContent = error && error.name === "TypeError"
        ? "Не удалось связаться с сервером. Проверь, что он запущен (npm start)."
        : (error.message || "Не удалось загрузить заявки");
      setState("error");
    } finally {
      loading = false;
      refreshBtn.disabled = false;
    }
  }

  function syncModalStatus(team) {
    const pill = modalInfo.querySelector(".status");
    if (pill) {
      pill.className = "status " + (team.status === "checked" ? "status--checked" : "status--sent");
      pill.textContent = team.status === "checked" ? "Проверена" : "Новая";
    }
    toggleStatusBtn.textContent = team.status === "checked" ? "Вернуть в новые" : "Отметить проверенной ✦";
  }

  function openModal(id) {
    const team = teams.find((t) => t.id === id);
    if (!team) return;

    currentId = id;
    lastTrigger = document.activeElement;

    modalTitle.textContent = team.team_name;
    modalMeta.textContent = "Заявка №" + team.id + " · " + UI.formatDate(team.created_at);

    modalInfo.innerHTML = "";
    modalInfo.append(
      UI.infoItem("Капитан", team.player_1),
      UI.infoItem("Группа", team.group_1),
      UI.infoItem("Telegram", team.tg_cap
        ? UI.link("https://t.me/" + String(team.tg_cap).replace(/^@+/, ""), team.tg_cap)
        : "—"),
      UI.infoItem("VK", team.vk_cap ? UI.link(team.vk_cap, UI.shortLink(team.vk_cap)) : "—"),
      UI.infoItem("Статус", statusPill(team.status))
    );

    modalMembers.innerHTML = "";
    for (let i = 1; i <= 6; i++) {
      const name = team["player_" + i];
      if (!name) continue;
      modalMembers.appendChild(UI.memberCard({
        index: i,
        role: ROLES[i - 1],
        name,
        group: team["group_" + i],
        links: true,
        tg: i === 1 ? team.tg_cap : undefined,
        vk: i === 1 ? team.vk_cap : undefined
      }));
    }

    syncModalStatus(team);
    if (!modal.open) modal.showModal();
  }

  async function toggleStatus() {
    if (mutating) return;
    const team = teams.find((t) => t.id === currentId);
    if (!team) return;

    mutating = true;
    const previous = team.status || "new";
    const next = previous === "checked" ? "new" : "checked";

    team.status = next;
    render();
    syncModalStatus(team);

    try {
      const response = await fetch("/api/teams/" + team.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.ok) throw new Error(payload.error || "Не удалось изменить статус");

      modal.close();
      UI.toast(next === "checked" ? "Заявка проверена ✦" : "Заявка снова в новых", { type: "success" });
    } catch (error) {
      team.status = previous;
      render();
      syncModalStatus(team);
      UI.toast(error.message || "Не удалось изменить статус", { type: "error" });
    } finally {
      mutating = false;
    }
  }

  async function deleteCurrent() {
    if (mutating) return;
    const team = teams.find((t) => t.id === currentId);
    if (!team) return;

    mutating = true;
    const snapshot = { ...team };

    teams = teams.filter((t) => t.id !== snapshot.id);
    modal.close();
    render();

    try {
      const response = await fetch("/api/teams/" + snapshot.id, { method: "DELETE" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.ok) throw new Error(payload.error || "Не удалось удалить заявку");

      UI.toast("Заявка «" + snapshot.team_name + "» удалена", {
        duration: 8000,
        actionLabel: "Отменить",
        onAction: async () => {
          try {
            const restoreResponse = await fetch("/api/teams/restore", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ team: snapshot })
            });
            const restorePayload = await restoreResponse.json().catch(() => ({}));
            if (!restoreResponse.ok || !restorePayload.ok) {
              throw new Error(restorePayload.error || "Не удалось восстановить заявку");
            }
            teams.push(snapshot);
            teams.sort((a, b) => b.id - a.id);
            render();
            UI.toast("Заявка восстановлена ✦", { type: "success" });
          } catch (error) {
            UI.toast(error.message || "Не удалось восстановить заявку", { type: "error" });
            load();
          }
        }
      });
    } catch (error) {
      teams.push(snapshot);
      teams.sort((a, b) => b.id - a.id);
      render();
      UI.toast(error.message || "Не удалось удалить заявку", { type: "error" });
    } finally {
      mutating = false;
    }
  }

  body.addEventListener("click", (event) => {
    const tr = event.target.closest("tr[data-id]");
    if (tr) openModal(Number(tr.dataset.id));
  });

  modalClose.addEventListener("click", () => modal.close());

  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });

  modal.addEventListener("close", () => {
    currentId = null;
    if (lastTrigger && document.contains(lastTrigger)) {
      lastTrigger.focus();
    }
    lastTrigger = null;
  });

  toggleStatusBtn.addEventListener("click", toggleStatus);
  deleteBtn.addEventListener("click", deleteCurrent);

  refreshBtn.addEventListener("click", load);
  retryBtn.addEventListener("click", load);
  searchInput.addEventListener("input", render);
  statusFilter.addEventListener("change", render);
  sortSelect.addEventListener("change", render);

  resetFiltersBtn.addEventListener("click", () => {
    searchInput.value = "";
    statusFilter.value = "all";
    sortSelect.value = "new";
    render();
    searchInput.focus();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || modal.open) return;
    const tag = (event.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "select" || tag === "textarea") return;
    event.preventDefault();
    searchInput.focus();
  });

  load();
})();