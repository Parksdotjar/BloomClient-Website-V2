import { animate } from "motion/mini";

const notifiers = new WeakMap();
const closedClip = "inset(calc(100% - 1px) 0px 0px 0px)";
const openClip = "inset(0px 0px 0px 0px)";

export function createNotifier(doc, { animateElement = animate } = {}) {
  const win = doc.defaultView;
  const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  let bar = doc.querySelector("[data-site-notification]");
  if (!bar) {
    bar = doc.createElement("div");
    bar.className = "site-notification";
    bar.dataset.siteNotification = "";
    bar.append(doc.createElement("span"));
  }
  const frame = doc.createElement("div");
  frame.className = "notification-frame";
  frame.append(bar);
  doc.body.append(frame);
  bar.hidden = true;
  bar.setAttribute("aria-atomic", "true");
  const message = bar.querySelector("span");
  message.classList.add("notification-message");
  let generation = 0, timer;
  const animations = new Set();
  const cancel = () => {
    for (const playback of animations) playback.cancel();
    animations.clear();
  };
  const play = (element, keyframes, options) => {
    const playback = animateElement(element, keyframes, options);
    animations.add(playback);
    Promise.resolve(playback).then(() => {
      if (animations.delete(playback)) playback.cancel();
    }).catch(() => {});
    return playback;
  };
  const close = (version) => {
    if (generation !== version) return;
    const from = win.getComputedStyle(bar).clipPath || openClip;
    cancel();
    bar.classList.replace("is-visible", "is-leaving");
    bar.style.clipPath = closedClip;
    message.style.opacity = "0";
    const finish = () => {
      if (generation !== version) return;
      bar.hidden = true;
      bar.classList.remove("is-leaving");
      message.textContent = "";
    };
    if (reduced?.matches) { finish(); return; }
    play(message, { opacity: [1, 0] }, { duration: 0.12 });
    Promise.resolve(play(bar, { clipPath: [from, closedClip] }, {
      duration: 0.28, ease: [0.65, 0, 0.35, 1],
    })).then(finish).catch(() => {});
  };
  const notify = (text, kind = "info", duration = 3000) => {
    const version = ++generation;
    win.clearTimeout(timer);
    const from = bar.hidden ? closedClip : win.getComputedStyle(bar).clipPath || openClip;
    cancel();
    bar.dataset.kind = ["success", "error"].includes(kind) ? kind : "info";
    bar.setAttribute("role", kind === "error" ? "alert" : "status");
    bar.setAttribute("aria-live", kind === "error" ? "assertive" : "polite");
    bar.classList.remove("is-leaving");
    bar.classList.add("is-visible");
    message.textContent = text;
    message.style.opacity = "1";
    bar.style.clipPath = openClip;
    bar.hidden = false;
    if (!reduced?.matches) {
      play(bar, { clipPath: [from === "none" ? closedClip : from, openClip] }, {
        duration: 0.32, ease: [0.65, 0, 0.35, 1],
      });
      play(message, { opacity: [0, 1] }, { delay: 0.08, duration: 0.18 });
    }
    timer = win.setTimeout(() => close(version), duration);
  };
  const settle = () => {
    if (!reduced.matches) return;
    cancel();
    if (bar.classList.contains("is-leaving")) {
      bar.hidden = true;
      bar.classList.remove("is-leaving");
      message.textContent = "";
    }
  };
  reduced?.addEventListener("change", settle);
  return {
    notify,
    dispose() {
      generation++;
      win.clearTimeout(timer);
      cancel();
      reduced?.removeEventListener("change", settle);
      frame.remove();
    },
  };
}

export function notify(message, kind = "info", duration = 3000) {
  if (!notifiers.has(document)) notifiers.set(document, createNotifier(document));
  notifiers.get(document).notify(message, kind, duration);
}
