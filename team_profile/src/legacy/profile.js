import { USE_MOCK, loadProfile, clearToken } from "../api";

function getInitials(fullName) {
  const parts = String(fullName || "").trim().split(/\s+/);
  const first = parts[0] ? parts[0][0] : "";
  const second = parts[1] ? parts[1][0] : "";
  return (first + second).toUpperCase();
}

function formatDate(isoString) {
  if (!isoString) return "-";
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return "-";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${day}.${month}.${year} ${hours}:${minutes}`;
}

const STATUS_LABELS = { not_sent: "Не отправлено", sent: "Отправлено", checked: "Проверено" };
const STATUS_CLASSES = { not_sent: "status--not-sent", sent: "status--sent", checked: "status--checked" };
const ROLE_LABELS = { captain: "Капитан", member: "Участник" };

const el = (id) => document.getElementById(id);

function renderTeamInfo(team) {
  const nameEl = el("teamName");
  const countEl = el("teamMembersCount");
  const captainEl = el("teamCaptain");

  if (nameEl) nameEl.textContent = team?.name || "-";

  const members = Array.isArray(team?.members) ? team.members : [];
  if (countEl) countEl.textContent = String(members.length);

  if (captainEl) {
    const captain = members.find((m) => m.role === "captain");
    captainEl.textContent = captain ? captain.fullName : "-";
  }
}

function renderMembers(members) {
  const list = el("memberList");
  if (!list) return;
  list.replaceChildren();

  const safeMembers = Array.isArray(members) ? members : [];

  safeMembers.forEach((member) => {
    const card = document.createElement("div");
    card.className = "member-card";

    const left = document.createElement("div");
    left.className = "member-card__left";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = getInitials(member.fullName);

    const nameWrap = document.createElement("div");
    nameWrap.className = "member-card__name-wrap";

    const name = document.createElement("div");
    name.className = "member-name";
    name.textContent = member.fullName || "Без имени";

    nameWrap.appendChild(name);

    left.appendChild(avatar);
    left.appendChild(nameWrap);

    const right = document.createElement("div");
    right.className = "member-card__right";

    const rows = [
      { label: "Роль", value: ROLE_LABELS[member.role] || "Участник" },
      { label: "Вуз", value: member.university },
      { label: "Группа", value: member.group },
    ];

    rows.forEach(({ label, value }, index) => {
      if (index > 0) {
        const divider = document.createElement("div");
        divider.className = "member-card__divider";
        right.appendChild(divider);
      }

      const row = document.createElement("div");
      row.className = "member-card__row";

      const l = document.createElement("span");
      l.className = "member-card__label";
      l.textContent = label;

      const v = document.createElement("span");
      v.className = "member-card__value";
      v.textContent = value || "—";

      row.appendChild(l);
      row.appendChild(v);
      right.appendChild(row);
    });

    card.appendChild(left);
    card.appendChild(right);

    list.appendChild(card);
  });
}

function renderSubmissions(submissions) {
  const tbody = el("submissionsBody");
  const table = el("submissionsTable");
  const empty = el("submissionsEmpty");
  const loading = el("submissionsLoading");
  const error = el("submissionsError");
  if (!tbody || !table || !empty || !loading || !error) return;

  loading.hidden = true;
  error.hidden = true;
  tbody.replaceChildren();

  const safeSubs = Array.isArray(submissions) ? submissions : [];

  if (safeSubs.length === 0) {
    table.hidden = true;
    empty.hidden = false;
    return;
  }

  table.hidden = false;
  empty.hidden = true;

  safeSubs.forEach((sub) => {
    const tr = document.createElement("tr");

    const tdTitle = document.createElement("td");
    tdTitle.textContent = sub.riddleTitle || `Загадка #${sub.riddleId ?? "?"}`;

    const tdStatus = document.createElement("td");
    const statusSpan = document.createElement("span");
    statusSpan.className = "status " + (STATUS_CLASSES[sub.status] || "");
    statusSpan.textContent = STATUS_LABELS[sub.status] || sub.status || "-";
    tdStatus.appendChild(statusSpan);

    const tdDate = document.createElement("td");
    tdDate.textContent = formatDate(sub.submittedAt);

    const tdAction = document.createElement("td");
    if (sub.status === "not_sent") {
      if (sub.canSubmit && sub.riddleId != null) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-answer";
        btn.textContent = "Ответить";
        btn.dataset.riddleId = String(sub.riddleId);
        btn.addEventListener("click", () => openAnswerForm(sub.riddleId, sub.riddleTitle));
        tdAction.appendChild(btn);
      } else {
        const span = document.createElement("span");
        span.className = "action-locked";
        span.textContent = "Недоступно";
        tdAction.appendChild(span);
      }
    } else {
      const span = document.createElement("span");
      span.className = "action-done";
      span.textContent = "—";
      tdAction.appendChild(span);
    }

    tr.appendChild(tdTitle);
    tr.appendChild(tdStatus);
    tr.appendChild(tdDate);
    tr.appendChild(tdAction);
    tbody.appendChild(tr);
  });
}

function setLoadingState() {
  const loading = el("submissionsLoading");
  const error = el("submissionsError");
  const table = el("submissionsTable");
  const empty = el("submissionsEmpty");
  if (loading) loading.hidden = false;
  if (error) error.hidden = true;
  if (table) table.hidden = true;
  if (empty) empty.hidden = true;
}

function setErrorState() {
  const loading = el("submissionsLoading");
  const error = el("submissionsError");
  const table = el("submissionsTable");
  const empty = el("submissionsEmpty");
  if (loading) loading.hidden = true;
  if (error) error.hidden = false;
  if (table) table.hidden = true;
  if (empty) empty.hidden = true;
}

function openAnswerForm(riddleId, riddleTitle) {
  const modal = el("answerModal");
  const mount = el("answerFormMount");
  const title = el("answerModalTitle");
  if (!modal || !mount || !title) return;

  title.textContent = riddleTitle
    ? `Ответ: ${riddleTitle}`
    : `Ответ на загадку #${riddleId}`;
  mount.replaceChildren();

  if (window.SawalkAnswerForm && typeof window.SawalkAnswerForm.mount === "function") {
    window.SawalkAnswerForm.mount(mount, {
      riddleId,
      onSuccess: () => {
        closeAnswerModal();
        init();
      }
    });
  } else {
    const p = document.createElement("p");
    p.className = "answer-modal__fallback";
    p.textContent = "Форма ответа ещё не подключена. (Ожидается window.SawalkAnswerForm.mount)";
    mount.appendChild(p);
  }

  if (typeof modal.showModal === "function") modal.showModal();
  else modal.setAttribute("open", "");
}

function closeAnswerModal() {
  const modal = el("answerModal");
  const mount = el("answerFormMount");
  if (!modal) return;
  if (typeof modal.close === "function") modal.close();
  else modal.removeAttribute("open");
  if (mount) mount.replaceChildren();
}

function setupLogout() {
  const btn = el("logoutBtn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  });
}

let isLoading = false;

async function init() {
  if (isLoading) return;
  isLoading = true;

  setLoadingState();

  try {
    const data = await loadProfile();
    renderTeamInfo(data.team);
    renderMembers(data.team.members);
    renderSubmissions(data.submissions);
  } catch (err) {
    console.error("[profile] load failed", {
      step: "loadProfile",
      message: err?.message,
      error: err
    });
    setErrorState();
  } finally {
    isLoading = false;
  }
}

export function mountProfile() {
  const answerModal = el("answerModal");
  const answerModalClose = el("answerModalClose");
  const retry = el("retryBtn");

  if (answerModalClose) {
    answerModalClose.addEventListener("click", closeAnswerModal);
  }
  if (answerModal) {
    answerModal.addEventListener("click", (e) => {
      if (e.target === answerModal) closeAnswerModal();
    });
  }

  if (retry) {
    retry.addEventListener("click", () => init());
  }

  window.addEventListener("submission:created", (e) => {
    console.debug("[profile] submission:created", e.detail);
    closeAnswerModal();
    init();
  });

  setupLogout();
  init();
}