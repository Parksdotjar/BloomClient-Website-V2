import { animate } from "motion";

// Only the existing pale primary actions, never provider marks or destructive controls.
export const actionFillSelector = [
  "a.cut-action", "button.cut-action", ".signin-card .primary-action",
  ".connect-approve", ".community-discord .community-route-action",
  '.dashboard-main .ticket-form-footer button[type="submit"]',
  '.dashboard-main .ticket-reply button[type="submit"]',
  ".dashboard-main [data-save-profile]", ".dashboard-main [data-new-ticket]",
  ".dashboard-main .ticket-empty-state > button",
].join(",");

/** A decorative difference layer inverts the real label/icon together with its face.
 * No duplicate controls, cloned labels, click interception or pointermove loop. */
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
    if (state && state.layer.parentElement === el) return state;
    if (state) cancel(state);
    const layer = doc.createElement("span");
    layer.className = "action-fill-layer";
    layer.setAttribute("aria-hidden", "true");
    const ink = doc.createElement("span");
    ink.className = "action-fill-ink";
    layer.append(ink);
    el.append(layer);
    el.setAttribute("data-action-fill", "");
    state = { layer, ink, cells: [], progress: 0, version: 0, pointer: false, keyboard: false, shown: false, playback: null };
    states.set(el, state);
    return state;
  };
  const origin = (el, state, event) => {
    const box = el.getBoundingClientRect();
    const x = event ? Math.max(0, Math.min(box.width, event.clientX - box.left)) : box.width / 2;
    const y = event ? Math.max(0, Math.min(box.height, event.clientY - box.top)) : box.height / 2;
    const size = 8;
    const radius = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + size;
    const pixels = doc.createDocumentFragment();
    state.cells = [];
    // Fixed-size cells follow the same circular wave. Spatial noise scatters
    // only its leading edge; cells never shimmer or rerandomize while moving.
    for (let row = 0; row < Math.ceil(box.height / size); row++) {
      for (let col = 0; col < Math.ceil(box.width / size); col++) {
        const left = col * size, top = row * size;
        const width = Math.min(size, box.width - left);
        const height = Math.min(size, box.height - top);
        let hash = Math.imul(col + 1, 374761393) ^ Math.imul(row + 1, 668265263);
        hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
        const noise = ((hash ^ (hash >>> 16)) >>> 0) / 4294967295;
        const distance = Math.hypot(left + width / 2 - x, top + height / 2 - y);
        const threshold = Math.max(0.015, Math.min(0.985, (distance + (noise - 0.5) * size * 4.5) / radius));
        const pixel = doc.createElement("span");
        pixel.className = "action-fill-pixel";
        Object.assign(pixel.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
        pixels.append(pixel);
        state.cells.push({ pixel, threshold, visible: false });
      }
    }
    state.ink.replaceChildren(pixels);
    state.progress = 0;
  };
  const render = (state, progress) => {
    state.progress = Math.max(0, Math.min(1, progress));
    for (const cell of state.cells) {
      const visible = state.progress >= cell.threshold;
      if (visible === cell.visible) continue;
      cell.visible = visible;
      cell.pixel.style.opacity = visible ? "1" : "0";
    }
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
      duration: show ? 0.5 : 0.38,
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
  const observer = new win.MutationObserver(() => {
    for (const [el, state] of states) {
      if (!el.isConnected || state.layer.parentElement !== el) {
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
      state.layer.remove();
      el.removeAttribute("data-action-fill");
    }
    states.clear();
  };
}
