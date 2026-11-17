import { animate } from "motion/mini";

/** Enhance real anchors in place: hover never intercepts a click or changes focus. */
export function initializeHeaderRail(doc, { animateElement = animate } = {}) {
  const header = doc.querySelector(".site-header");
  const nav = header?.querySelector('nav[aria-label="Primary navigation"]');
  if (!nav || nav.hasAttribute("data-rail-ready")) return () => {};
  nav.dataset.railReady = "";
  const win = doc.defaultView;
  const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  const finePointer = win.matchMedia?.("(hover: hover) and (pointer: fine)");
  const links = [...nav.querySelectorAll("a")];
  const active = new Map();
  const removeListeners = [];
  let hovered = null;
  let focused = null;
  let selected = null;
  const listen = (target, name, listener) => {
    target.addEventListener(name, listener);
    removeListeners.push(() => target.removeEventListener(name, listener));
  };
  const cancel = (element) => {
    active.get(element)?.cancel();
    active.delete(element);
    // Motion mini can commit its final frame inline. Let state + media queries
    // own the resting frame, including when a desktop interaction ends on touch.
    for (const property of ["transform", "opacity", "clip-path"]) element.style.removeProperty(property);
  };
  const play = (element, properties) => {
    if (!element || reduced?.matches) return;
    cancel(element);
    const animation = animateElement(element, properties, { duration: .42, ease: [.22, .61, .36, 1] });
    active.set(element, animation);
    Promise.resolve(animation).then(() => {
      if (active.get(element) === animation) cancel(element);
    }).catch(() => {});
  };
  const present = (link, open, animated) => {
    const roll = link.querySelector(".nav-title-roll");
    const elements = [roll].filter(Boolean);
    // Read the interrupted visual frame before cancelling its animation.
    const before = elements.map((element) => {
      const style = win.getComputedStyle(element);
      return { transform: style.transform, opacity: style.opacity, clipPath: style.clipPath };
    });
    elements.forEach(cancel);
    link.dataset.preview = String(open);
    if (!animated || reduced?.matches) return;
    const after = elements.map((element) => {
      const style = win.getComputedStyle(element);
      return { transform: style.transform, opacity: style.opacity, clipPath: style.clipPath };
    });
    elements.forEach((element, index) => {
      const properties = {};
      for (const property of ["transform", "opacity", "clipPath"]) {
        if (before[index][property] !== after[index][property]) properties[property] = [before[index][property], after[index][property]];
      }
      if (Object.keys(properties).length) play(element, properties);
    });
  };
  const update = () => {
    const next = hovered || focused;
    if (next === selected) return;
    // Reset the previous link immediately; only the interaction target rolls.
    for (const link of links) present(link, link === next, link === next || (!next && link === selected));
    selected = next;
  };
  for (const link of links) {
    present(link, false, false);
    listen(link, "pointerenter", (event) => {
      if (event.pointerType === "touch" || finePointer?.matches === false) return;
      hovered = link;
      update();
    });
    listen(link, "pointerleave", () => { if (hovered === link) hovered = null; update(); });
    listen(link, "focus", () => { focused = link.matches(":focus-visible") ? link : null; update(); });
    listen(link, "blur", () => { focused = null; update(); });
  }
  listen(nav, "pointerleave", () => { hovered = null; update(); });
  const onReducedMotion = () => { if (reduced.matches) [...active.keys()].forEach(cancel); };
  const onPointerChange = () => { hovered = null; update(); };
  if (reduced) listen(reduced, "change", onReducedMotion);
  if (finePointer) listen(finePointer, "change", onPointerChange);
  return () => {
    removeListeners.forEach((remove) => remove());
    [...active.keys()].forEach(cancel);
    delete nav.dataset.railReady;
  };
}

if (typeof document !== "undefined") initializeHeaderRail(document);
