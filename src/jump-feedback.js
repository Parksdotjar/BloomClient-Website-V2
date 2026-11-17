import { animate } from "motion/mini";

export function initializeJumpFeedback(doc, { animateElement = animate } = {}) {
  if (!doc.querySelector(".legal-document, .release-timeline, .product-details")) return () => {};
  const win = doc.defaultView;
  const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  const bracket = doc.createElement("span");
  bracket.className = "jump-feedback";
  bracket.setAttribute("aria-hidden", "true");
  bracket.hidden = true;
  bracket.append(doc.createElement("span"), doc.createElement("span"));
  doc.body.append(bracket);
  let frame, generation = 0, timer;
  const animations = new Set();
  const clear = () => {
    generation++;
    win.cancelAnimationFrame(frame);
    win.clearTimeout(timer);
    for (const playback of animations) playback.cancel();
    animations.clear();
    bracket.hidden = true;
  };
  const show = (heading) => {
    clear();
    const version = generation;
    frame = win.requestAnimationFrame(() => {
      if (version !== generation || !heading?.isConnected || heading.closest("[hidden]") || doc.documentElement.dataset.bloomNavigation) return;
      const range = doc.createRange();
      range.selectNodeContents(heading);
      const rect = range.getBoundingClientRect?.() || heading.getBoundingClientRect();
      const body = doc.body.getBoundingClientRect();
      const x = Math.max(2, rect.left - body.left - doc.body.clientLeft - 8);
      const y = Math.max(2, rect.top - body.top - doc.body.clientTop - 7);
      Object.assign(bracket.style, {
        left: `${x}px`, top: `${y}px`,
        width: `${Math.max(0, Math.min(rect.width + 16, doc.body.clientWidth - x - 2))}px`,
        height: `${rect.height + 14}px`,
      });
      bracket.hidden = false;
      if (reduced?.matches) {
        timer = win.setTimeout(() => { if (generation === version) clear(); }, 850);
        return;
      }
      const plays = [...bracket.children].map((corner, index) => {
        const offset = index ? "translate(6px, 4px)" : "translate(-6px, -4px)";
        const playback = animateElement(corner, {
          opacity: [0, 1, 1, 0],
          transform: [offset, "translate(0px, 0px)", "translate(0px, 0px)", offset],
        }, { duration: 1.05, times: [0, 0.2, 0.75, 1], ease: [0.22, 1, 0.36, 1] });
        animations.add(playback);
        return Promise.resolve(playback);
      });
      Promise.all(plays).then(() => { if (generation === version) clear(); }).catch(() => {});
    });
  };
  const nativeHash = () => {
    let id;
    try { id = decodeURIComponent(win.location.hash.slice(1)); } catch { return; }
    const target = doc.getElementById(id);
    if (!target || target.matches("[data-release]")) return;
    if (target.closest(".legal-document") || target.matches(".product-details")) show(target.querySelector("h2"));
  };
  const clicked = (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest?.("a[href]");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    const url = new URL(link.href, win.location.href);
    if (url.origin === win.location.origin && url.pathname === win.location.pathname && url.search === win.location.search && url.hash && url.hash === win.location.hash) nativeHash();
  };
  const arrived = event => show(event.detail?.heading);
  doc.addEventListener("bloom:anchor-arrived", arrived);
  doc.addEventListener("bloom:navigation-settled", nativeHash);
  doc.addEventListener("click", clicked);
  win.addEventListener("hashchange", nativeHash);
  win.addEventListener("resize", clear);
  win.addEventListener("pagehide", clear);
  reduced?.addEventListener("change", clear);
  nativeHash();
  return () => {
    clear(); bracket.remove();
    doc.removeEventListener("bloom:anchor-arrived", arrived);
    doc.removeEventListener("bloom:navigation-settled", nativeHash);
    doc.removeEventListener("click", clicked);
    win.removeEventListener("hashchange", nativeHash);
    win.removeEventListener("resize", clear);
    win.removeEventListener("pagehide", clear);
    reduced?.removeEventListener("change", clear);
  };
}
