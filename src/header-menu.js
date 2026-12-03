import { animate } from "motion/mini";

export function initializeHeaderMenu(doc, { animateElement = animate, navigate = href => doc.defaultView.bloomNavigate ? doc.defaultView.bloomNavigate(href) : doc.defaultView.location.assign(href) } = {}) {
  const header = doc.querySelector('.site-header');
  const nav = header?.querySelector('nav[aria-label="Primary navigation"]');
  if (!nav || header.hasAttribute('data-menu-ready')) return () => {};
  const preference = doc.defaultView.matchMedia?.('(prefers-reduced-motion: reduce)');
  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.className = 'navigation-toggle';
  toggle.setAttribute('aria-label', 'Open navigation');
  toggle.setAttribute('aria-expanded', 'false');
  nav.id = 'primary-navigation';
  toggle.setAttribute('aria-controls', nav.id);
  for (let i = 0; i < 2; i++) {
    const line = doc.createElement('span');
    line.setAttribute('aria-hidden', 'true');
    toggle.append(line);
  }
  nav.before(toggle);
  nav.hidden = true;
  nav.inert = true;
  header.dataset.menuReady = '';
  header.dataset.navOpen = 'false';
  let open = false;
  let revision = 0;
  let completion = Promise.resolve();
  let navigating = false;
  const animations = new Map();
  const listeners = [];
  const listen = (target, type, listener) => {
    target.addEventListener(type, listener);
    listeners.push(() => target.removeEventListener(type, listener));
  };
  const clear = () => {
    for (const [element, playback] of animations) {
      playback.cancel();
      element.style.removeProperty('opacity');
      element.style.removeProperty('transform');
    }
    animations.clear();
  };
  const settle = () => { clear(); nav.hidden = !open; };
  const setOpen = (next, restoreFocus = false) => {
    if (next === open) return completion;
    const elements = [nav, ...toggle.children];
    const before = elements.map(element => {
      const css = doc.defaultView.getComputedStyle(element);
      return { opacity: css.opacity, transform: css.transform };
    });
    clear();
    const version = ++revision;
    open = next;
    if (!open && (restoreFocus || nav.contains(doc.activeElement))) toggle.focus();
    header.dataset.navOpen = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.inert = !open;
    if (open) nav.removeAttribute('aria-hidden');
    else nav.setAttribute('aria-hidden', 'true');
    nav.hidden = false;
    if (preference?.matches) { settle(); return completion = Promise.resolve(); }
    const pending = elements.map((element, index) => {
      const css = doc.defaultView.getComputedStyle(element);
      const playback = animateElement(element, {
        opacity: [before[index].opacity, css.opacity],
        transform: [before[index].transform, css.transform],
      }, { duration: open ? .28 : .22, ease: [.22, .61, .36, 1] });
      animations.set(element, playback);
      return Promise.resolve(playback);
    });
    completion = Promise.all(pending).then(() => { if (version === revision) settle(); }).catch(() => {});
    return completion;
  };
  listen(toggle, 'click', () => setOpen(!open));
  listen(toggle, 'keydown', event => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    setOpen(true);
    nav.querySelector('a')?.focus();
  });
  listen(doc, 'keydown', event => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    setOpen(false, true);
  });
  listen(doc, 'click', event => {
    if (open && !nav.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  listen(doc, 'focusin', event => {
    if (open && !nav.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  listen(nav, 'click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const closed = setOpen(false);
    // Keep new tabs, downloads, external destinations and same-page anchors native.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const destination = new URL(link.href, doc.baseURI);
    const current = new URL(doc.URL);
    if (destination.origin !== current.origin || (destination.pathname === current.pathname && destination.search === current.search)) return;
    if (preference?.matches) return;
    event.preventDefault();
    if (navigating) return;
    navigating = true;
    // Complete the disclosure before the browser captures its outgoing page snapshot.
    // A bounded fallback keeps navigation working if an animation is interrupted.
    let timer;
    Promise.race([closed, new Promise(resolve => { timer = doc.defaultView.setTimeout(resolve, 300); })]).then(() => {
      doc.defaultView.clearTimeout(timer);
      navigate(destination.href);
    });
  });
  listen(doc.defaultView, 'pageshow', () => { navigating = false; });
  listen(doc, 'bloom:navigation-settled', () => { navigating = false; });
  if (preference) listen(preference, 'change', () => { if (preference.matches) { revision++; settle(); } });
  return () => {
    revision++;
    clear();
    listeners.forEach(remove => remove());
    toggle.remove();
    nav.hidden = false;
    nav.inert = false;
    nav.removeAttribute('aria-hidden');
    delete header.dataset.menuReady;
    delete header.dataset.navOpen;
  };
}

if (typeof document !== 'undefined') {
  const compact = window.matchMedia('(max-width: 980px)');
  let dispose;
  function syncNavigation() {
    dispose?.();
    dispose = compact.matches ? initializeHeaderMenu(document) : undefined;
  }
  compact.addEventListener('change', syncNavigation);
  syncNavigation();
}
