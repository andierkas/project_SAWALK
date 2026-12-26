import { loadProfile } from "../api";

function getInitials(fullName) {
  const parts = String(fullName || "").trim().split(/\s+/);
  const first = parts[0] ? parts[0][0] : "";
  const second = parts[1] ? parts[1][0] : "";
  return (first + second).toUpperCase();
}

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
      { label: "Группа", value: member.group }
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

function setupLogout() {
  const btn = el("logoutBtn");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    await fetch(`${window.location.protocol}//${window.location.hostname}:3000/api/logout`, {
      method: "POST",
      credentials: "include"
    });
    window.location.replace("/login");
  });
}

let isLoading = false;

async function init() {
  if (isLoading) return;
  isLoading = true;

  try {
    const data = await loadProfile();
    renderTeamInfo(data.team);
    renderMembers(data.team.members);
  } catch (err) {
    console.error("[profile] load failed", {
      step: "loadProfile",
      message: err?.message,
      error: err
    });
  } finally {
    isLoading = false;
  }
}

export function mountProfile() {
  setupLogout();
  init();
}