import { animate } from "motion";

const clamp = value => Math.max(0, Math.min(1, value));

/** One reversible timeline for the panel and its three stacked groups. */
export function createAccountMenuMotion(menu, { animateValue = animate } = {}) {
  const win = menu.ownerDocument.defaultView;
  const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  const groups = [...menu.children];
  let open = false, progress = 0, job;
  const clearStyles = () => {
    for (const element of [menu, ...groups]) {
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
    }
  };
  const draw = value => {
    progress = value;
    menu.style.opacity = String(clamp(value * 3));
    menu.style.transform = `translateY(${-6 * (1 - value)}px) scale(${.985 + .015 * value})`;
    groups.forEach((element, index) => {
      const offset = index * .12;
      const part = clamp((value - offset) / (1 - offset));
      element.style.opacity = String(part);
      element.style.transform = `translateY(${-(4 + index * 3) * (1 - part)}px)`;
    });
  };
  const cancel = () => {
    const previous = job;
    job = undefined;
    if (!previous) return;
    win.clearTimeout(previous.timer);
    previous.play?.stop();
    previous.resolve();
  };
  const settle = () => {
    cancel();
    progress = open ? 1 : 0;
    menu.hidden = !open;
    clearStyles();
  };
  const setOpen = (next, immediate = false) => {
    if (next === open && !immediate) return job?.completion || Promise.resolve();
    cancel();
    open = next;
    menu.inert = !open;
    if (open) menu.removeAttribute("aria-hidden");
    else menu.setAttribute("aria-hidden", "true");
    if (immediate || reduced?.matches || progress === Number(open)) {
      settle();
      return Promise.resolve();
    }
    // Paint the retained frame before revealing; reversals never restart at zero.
    draw(progress);
    menu.hidden = false;
    const current = {};
    current.completion = new Promise(resolve => { current.resolve = resolve; });
    job = current;
    const finish = () => { if (job === current) settle(); };
    const duration = (open ? .28 : .22) * Math.abs(Number(open) - progress);
    current.timer = win.setTimeout(finish, duration * 1000 + 100);
    current.play = animateValue(progress, Number(open), {
      duration, ease: [.22, .61, .36, 1],
      onUpdate: value => { if (job === current) draw(value); },
      onComplete: finish,
    });
    return current.completion;
  };
  const onPreference = () => { if (reduced.matches) settle(); };
  const onPageHide = () => setOpen(false, true);
  reduced?.addEventListener("change", onPreference);
  win.addEventListener("pagehide", onPageHide);
  setOpen(false, true);
  return {
    setOpen,
    dispose() {
      setOpen(false, true);
      reduced?.removeEventListener("change", onPreference);
      win.removeEventListener("pagehide", onPageHide);
    },
  };
}
