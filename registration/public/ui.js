(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function initials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "";
    const a = parts[0].charAt(0);
    const b = parts.length > 1 ? parts[1].charAt(0) : "";
    return (a + b).toUpperCase();
  }

  function formatDate(value, short) {
    if (!value) return "—";
    const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (!m) return String(value);
    return short
      ? m[3] + "." + m[2] + " · " + m[4] + ":" + m[5]
      : m[3] + "." + m[2] + "." + m[1] + " · " + m[4] + ":" + m[5];
  }

  function normalizeTg(value) {
    const v = String(value || "").trim()
      .replace(/^https?:\/\//i, "")
      .replace(/^(t\.me|telegram\.me)\//i, "")
      .replace(/^@+/, "")
      .replace(/\/+$/, "");
    return v ? "@" + v : "";
  }

  function normalizeVk(value) {
    let v = String(value || "").trim();
    if (!v) return "";
    if (!/^https?:\/\//i.test(v)) v = "https://" + v.replace(/^\/+/, "");
    return v;
  }

  function shortLink(url) {
    const v = String(url || "").replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    return v.length > 32 ? v.slice(0, 31) + "…" : v;
  }

  function link(href, text) {
    const a = el("a", null, text);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  function infoRow(label, value) {
    const row = el("div", "member-card__row");
    row.appendChild(el("span", "member-card__label", label));
    const val = el("span", "member-card__value");
    if (value instanceof Node) val.appendChild(value);
    else val.textContent = value;
    row.appendChild(val);
    return row;
  }

  function infoItem(label, value) {
    const item = el("div", "info-item");
    item.appendChild(el("div", "label", label));
    const val = el("div", "value");
    if (value instanceof Node) val.appendChild(value);
    else val.textContent = value;
    item.appendChild(val);
    return item;
  }

  function memberCard(opts) {
    const li = el("li", "member-card" + (opts.ghost ? " member-card--ghost" : ""));

    const left = el("div", "member-card__left");
    const avatar = el(
      "span",
      "avatar" + (opts.index === 1 ? "" : " avatar--soft") + (opts.ghost ? " avatar--ghost" : ""),
      opts.name ? initials(opts.name) : String(opts.index)
    );
    const wrap = el("div", "member-card__name-wrap");
    wrap.appendChild(el("span", "member-name" + (opts.name ? "" : " is-empty"), opts.name || opts.emptyText || "Не заполнено"));
    wrap.appendChild(el("span", "member-role", opts.role));
    left.append(avatar, wrap);

    const right = el("div", "member-card__right");
    right.appendChild(infoRow("Группа", opts.group || "—"));

    if (opts.tg !== undefined) {
      const tgValue = opts.tg
        ? (opts.links ? link("https://t.me/" + opts.tg.replace(/^@+/, ""), opts.tg) : opts.tg)
        : "—";
      right.appendChild(infoRow("Telegram", tgValue));
    }

    if (opts.vk !== undefined) {
      const vkValue = opts.vk
        ? (opts.links ? link(opts.vk, shortLink(opts.vk)) : shortLink(opts.vk))
        : "—";
      right.appendChild(infoRow("VK", vkValue));
    }

    li.append(left, right);
    return li;
  }

  /* ---------- Тосты ---------- */

  let region = null;

  function ensureRegion() {
    if (!region || !region.isConnected) {
      region = el("div", "toast-region");
      region.setAttribute("aria-live", "polite");
      document.body.appendChild(region);
    }
    return region;
  }

  function toast(message, options) {
    const opts = options || {};
    const type = opts.type || "info";
    const duration = opts.duration === undefined ? 4500 : opts.duration;
    const root = ensureRegion();

    while (root.children.length >= 3) root.removeChild(root.firstChild);

    const box = el("div", "toast" + (type !== "info" ? " toast--" + type : ""));
    box.appendChild(el("span", "toast__icon", type === "error" ? "!" : type === "success" ? "✓" : "✦"));
    box.appendChild(el("span", "toast__text", message));

    let timer = null;

    function dismiss() {
      if (timer) { clearTimeout(timer); timer = null; }
      if (!box.parentNode) return;
      if (reduceMotion.matches) { box.remove(); return; }
      box.classList.add("toast--out");
      box.addEventListener("animationend", function () { box.remove(); }, { once: true });
      setTimeout(function () { box.remove(); }, 400);
    }

    if (opts.actionLabel && typeof opts.onAction === "function") {
      const action = el("button", "toast__action", opts.actionLabel);
      action.type = "button";
      action.addEventListener("click", function () {
        dismiss();
        opts.onAction();
      });
      box.appendChild(action);
    }

    const close = el("button", "toast__close", "✕");
    close.type = "button";
    close.setAttribute("aria-label", "Закрыть уведомление");
    close.addEventListener("click", dismiss);
    box.appendChild(close);

    root.appendChild(box);
    if (duration > 0) timer = setTimeout(dismiss, duration);
    return dismiss;
  }

  /* ---------- Конфетти ---------- */

  function confetti() {
    if (reduceMotion.matches) return;
    const colors = ["#D8E430", "#EB6C91", "#FFFFFF", "#CDB9FA"];
    for (let i = 0; i < 18; i++) {
      const star = el("span", "confetti-star", "✦");
      star.style.left = (Math.random() * 100) + "vw";
      star.style.color = colors[i % colors.length];
      star.style.fontSize = (14 + Math.random() * 14) + "px";
      star.style.animationDuration = (1.7 + Math.random() * 1.2) + "s";
      star.style.animationDelay = (Math.random() * 0.35) + "s";
      document.body.appendChild(star);
      star.addEventListener("animationend", function () { star.remove(); }, { once: true });
      setTimeout(function () { star.remove(); }, 4500);
    }
  }

  window.UI = {
    el,
    initials,
    formatDate,
    normalizeTg,
    normalizeVk,
    shortLink,
    link,
    infoRow,
    infoItem,
    memberCard,
    toast,
    confetti,
    reduceMotion
  };
})();