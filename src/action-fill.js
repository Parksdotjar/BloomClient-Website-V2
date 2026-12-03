import { animate } from "motion";

// Only the existing pale primary actions, never provider marks or destructive controls.
export const actionFillSelector = [
  "a.cut-action", "button.cut-action", ".studio-cover .project-action", ".signin-card .primary-action",
  ".connect-approve", ".community-discord .community-route-action",
  '.dashboard-main .ticket-form-footer button[type="submit"]',
  '.dashboard-main .ticket-reply button[type="submit"]',
  ".dashboard-main [data-save-profile]", ".dashboard-main [data-new-ticket]",
  ".dashboard-main .ticket-empty-state > button",
].join(",");

// Give plain text its own foreground paint without duplicating labels or controls.
function wrapText(el) {
  for (const node of [...el.childNodes]) {
    if (node.nodeType !== 3 || !node.textContent.trim()) continue;
    const label = el.ownerDocument.createElement("span");
    label.dataset.fillLabel = "";
    node.replaceWith(label);
    label.append(node);
  }
}

export function initializeActionFill(doc, { animateValue = animate } = {}) {
  const win = doc.defaultView;
  const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  const hover = win.matchMedia?.("(any-hover: hover)");
  const states = new Map();
  const disabled = (el) => el.matches(':disabled, [aria-disabled="true"]') ||
    el.closest('[hidden], [inert], [aria-disabled="true"]');
  const find = (target) => target?.closest?.(actionFillSelector);
  const cancel = (state) => {
    state.version++;
    state.playback?.cancel();
    state.playback = null;
  };
  const ensure = (el) => {
    let state = states.get(el);
    if (state) return state;
    wrapText(el);
    el.setAttribute("data-action-fill", "");
    state = { el, progress: 0, version: 0, pointer: false, keyboard: false, shown: false, playback: null };
    states.set(el, state);
    return state;
  };
  const origin = (el, state, event) => {
    const box = el.getBoundingClientRect();
    const x = event ? Math.max(0, Math.min(box.width, event.clientX - box.left)) : box.width / 2;
    const y = event ? Math.max(0, Math.min(box.height, event.clientY - box.top)) : box.height / 2;
    // Percentages keep the origin attached to the control when its label resizes.
    const center = box.width && box.height ? `${100 * x / box.width}% ${100 * y / box.height}%` : "50% 50%";
    el.style.setProperty("--fill-origin", center);
  };
  const render = (state, progress) => {
    state.progress = Math.max(0, Math.min(1, progress));
    const face = state.progress === 1 ? "covered" : state.progress === 0 ? "" : "moving";
    if (state.el.dataset.actionFill !== face) state.el.dataset.actionFill = face;
    state.el.style.setProperty("--fill-radius", `${state.progress * 100}%`);
  };
  const paint = (el, state, immediate = false) => {
    const show = !disabled(el) && (state.pointer || state.keyboard);
    if (state.shown === show && !immediate) return;
    const from = state.progress;
    cancel(state);
    state.shown = show;
    const to = show ? 1 : 0;
    if (immediate || reduced?.matches || !el.isConnected) { render(state, to); return; }
    const version = state.version;
    const playback = animateValue(from, to, {
      duration: show ? 0.34 : 0.24,
      ease: [0.65, 0, 0.35, 1],
      onUpdate(value) {
        if (state.version === version && el.isConnected) render(state, value);
      },
    });
    state.playback = playback;
    Promise.resolve(playback).then(() => {
      if (state.playback === playback) { render(state, to); cancel(state); }
    }).catch(() => {});
  };
  const enter = (event) => {
    if (event.pointerType !== "mouse" || hover?.matches === false) return;
    const el = find(event.target);
    if (!el || el.contains(event.relatedTarget) || disabled(el)) return;
    const state = ensure(el);
    // Keep the circle's origin during a reversal: repositioning a visible disk jumps.
    if (!state.shown && !state.playback) origin(el, state, event);
    state.pointer = true;
    paint(el, state);
  };
  const leave = (event) => {
    const el = find(event.target);
    if (!el || el.contains(event.relatedTarget)) return;
    const state = states.get(el);
    if (!state) return;
    state.pointer = false;
    paint(el, state);
  };
  const focus = (event) => {
    const el = find(event.target) || (event.target.matches?.(".community-discord") &&
      event.target.querySelector(".community-route-action"));
    if (!el || disabled(el) || !event.target.matches(":focus-visible")) return;
    const state = ensure(el);
    if (!state.shown && !state.playback) origin(el, state);
    state.keyboard = true;
    paint(el, state);
  };
  const blur = (event) => {
    const el = find(event.target) || (event.target.matches?.(".community-discord") &&
      event.target.querySelector(".community-route-action"));
    const state = states.get(el);
    if (!state) return;
    state.keyboard = false;
    paint(el, state);
  };
  const reset = (el, state) => {
    state.pointer = state.keyboard = false;
    paint(el, state, true);
  };
  const observer = new win.MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "childList" && states.has(record.target)) wrapText(record.target);
    }
    for (const [el, state] of states) {
      if (!el.isConnected) {
        cancel(state);
        states.delete(el);
      } else if (disabled(el)) reset(el, state);
    }
  });
  observer.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["disabled", "aria-disabled", "hidden", "inert"] });
  const preferenceChanged = () => {
    for (const [el, state] of states) {
      if (hover?.matches === false) state.pointer = false;
      paint(el, state, true);
    }
  };
  const clear = () => { for (const [el, state] of states) reset(el, state); };
  doc.addEventListener("pointerover", enter);
  doc.addEventListener("pointerout", leave);
  doc.addEventListener("focusin", focus);
  doc.addEventListener("focusout", blur);
  win.addEventListener("blur", clear);
  reduced?.addEventListener("change", preferenceChanged);
  hover?.addEventListener("change", preferenceChanged);
  return () => {
    observer.disconnect();
    doc.removeEventListener("pointerover", enter);
    doc.removeEventListener("pointerout", leave);
    doc.removeEventListener("focusin", focus);
    doc.removeEventListener("focusout", blur);
    win.removeEventListener("blur", clear);
    reduced?.removeEventListener("change", preferenceChanged);
    hover?.removeEventListener("change", preferenceChanged);
    for (const [el, state] of states) {
      cancel(state);
      el.style.removeProperty("--fill-origin");
      el.style.removeProperty("--fill-radius");
      for (const label of el.querySelectorAll(":scope > [data-fill-label]")) label.replaceWith(...label.childNodes);
      el.removeAttribute("data-action-fill");
    }
    states.clear();
  };
}
