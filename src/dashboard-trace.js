import { animate } from "motion/mini";

export function initializeDashboardTrace(doc, { animateElement = animate } = {}) {
  const workspace = doc.querySelector(".dashboard-workspace");
  const sidebar = workspace?.querySelector(".dashboard-sidebar");
  const nav = sidebar?.querySelector("nav");
  if (!nav) return () => {};
  const win = doc.defaultView;
  const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  const marker = doc.createElement("span");
  marker.className = "dashboard-trace-marker";
  marker.setAttribute("aria-hidden", "true");
  const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("dashboard-trace-line");
  svg.setAttribute("aria-hidden", "true");
  const line = doc.createElementNS(svg.namespaceURI, "path");
  line.setAttribute("pathLength", "1");
  svg.append(line);
  workspace.append(marker, svg);
  workspace.dataset.dashboardTrace = "";
  let selected, generation = 0, disposed = false;
  const animations = new Set();
  const cancel = () => {
    generation++;
    for (const playback of animations) playback.cancel();
    animations.clear();
    svg.style.opacity = "0";
  };
  const play = (element, frames, options) => {
    const playback = animateElement(element, frames, options);
    animations.add(playback);
    return Promise.resolve(playback).then(() => {
      if (animations.delete(playback)) playback.cancel();
    });
  };
  const sync = (moving = true) => {
    if (disposed || doc.documentElement.dataset.bloomNavigation) return;
    const button = nav.querySelector("button.active");
    const heading = workspace.querySelector('[data-dashboard-view]:not([hidden]) .dashboard-heading, [data-owner-panel]:not([hidden]) .dashboard-heading');
    if (!button || !heading) return;
    if (moving && selected === button) return;
    const before = win.getComputedStyle(marker).transform;
    const first = !selected;
    selected = button;
    cancel();
    const version = generation;
    const root = workspace.getBoundingClientRect(), tab = button.getBoundingClientRect();
    const rail = sidebar.getBoundingClientRect(), title = heading.getBoundingClientRect();
    const mobile = win.innerWidth <= 800;
    const x = mobile ? tab.left - root.left : rail.right - root.left - 6;
    const y = mobile ? tab.bottom - root.top + 3 : tab.top + tab.height / 2 - root.top;
    const width = mobile ? tab.width : 12;
    const destination = `translate(${x}px, ${y}px)`;
    marker.style.width = `${width}px`;
    marker.style.transform = destination;
    marker.hidden = false;
    const endX = title.right - root.left, endY = title.bottom - root.top - 0.5;
    const middleX = title.left - root.left - 16;
    line.setAttribute("d", mobile
      ? `M ${title.left - root.left} ${endY} H ${endX}`
      : `M ${x + 6} ${y} H ${middleX} V ${endY} H ${endX}`);
    line.style.strokeDashoffset = "1";
    if (first || !moving || reduced?.matches) return;
    play(marker, { transform: [before === "none" ? destination : before, destination] }, {
      duration: 0.26, ease: [0.65, 0, 0.35, 1],
    }).then(async () => {
      if (generation !== version || disposed) return;
      svg.style.opacity = "1";
      line.style.strokeDashoffset = "0";
      await play(line, { strokeDashoffset: [1, 0] }, { duration: 0.34, ease: [0.4, 0, 0.2, 1] });
      if (generation !== version || disposed) return;
      svg.style.opacity = "0";
      await play(svg, { opacity: [1, 1, 0] }, { duration: 0.42, times: [0, 0.45, 1] });
    }).catch(() => {});
  };
  const observer = new win.MutationObserver(() => sync());
  observer.observe(nav, { subtree: true, attributes: true, attributeFilter: ["class"] });
  const reposition = () => sync(false);
  doc.addEventListener("bloom:dashboard-view", sync);
  doc.addEventListener("bloom:navigation-settled", reposition);
  win.addEventListener("resize", reposition);
  win.addEventListener("pagehide", cancel);
  reduced?.addEventListener("change", reposition);
  doc.fonts?.ready.then(() => { if (!disposed) reposition(); });
  marker.hidden = true;
  sync(false);
  return () => {
    disposed = true;
    cancel(); observer.disconnect();
    doc.removeEventListener("bloom:dashboard-view", sync);
    doc.removeEventListener("bloom:navigation-settled", reposition);
    win.removeEventListener("resize", reposition);
    win.removeEventListener("pagehide", cancel);
    reduced?.removeEventListener("change", reposition);
    marker.remove(); svg.remove(); delete workspace.dataset.dashboardTrace;
  };
}
