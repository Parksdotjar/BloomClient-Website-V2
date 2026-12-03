/* Normal document loads; one inert outgoing picture only where native MPA
   transitions are unavailable. The destination remains the real, live page. */
(() => {
  if (!/^https?:$/.test(location.protocol) || window.__TAURI_INTERNALS__) return;
  const key = 'bloom-navigation-frame-v2';
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const native = typeof CSSViewTransitionRule !== 'undefined' && 'onpageswap' in window;
  const compatible = !!Element.prototype.animate && !!HTMLElement.prototype.showPopover;
  const routes = new Set(['/', '/changelog/', '/tickets/', '/team/', '/community/', '/dashboard/', '/owner/', '/signin/', '/privacypolicy/', '/tos/', '/connect/', '/connect/connected/', '/admin-connect/', '/admin/', '/downloads/', '/link-player/', '/discord/verify/']);
  const replayPage = path => path === '/replay/studio/' || path === '/replay/home/' || /^\/replay\/@[a-z0-9][a-z0-9_-]{1,30}[a-z0-9]\/?$/i.test(path);
  const ease = 'cubic-bezier(.65, 0, .35, 1)';
  const recessedRadius = '28px';
  const root = document.documentElement;
  // Stable page identities, available before stylesheets or application hydration.
  // Some release and status surfaces read these existing page identity properties.
  const palette = {
    '/': ['#2465d8', '128 190 225'],
    '/changelog/': ['#28765e', '128 195 162'],
    '/tickets/': ['#936125', '211 174 111'],
    '/team/': ['#7053a5', '180 157 219'],
    '/community/': ['#a64e58', '220 151 158'],
    '/privacypolicy/': ['#28777d', '125 192 195'],
    '/tos/': ['#7e7040', '192 181 133'],
    '/dashboard/': ['#426d9c', '143 181 218'],
    '/owner/': ['#846737', '200 178 132'],
    '/signin/': ['#4e736a', '149 186 175'],
    '/connect/': ['#416c94', '143 183 216'],
    '/connect/connected/': ['#377b61', '137 194 166'],
    '/admin-connect/': ['#66588e', '171 157 201'],
    '/admin/': ['#5260a0', '153 164 219'],
  };
  for (const section of ['', 'changelog/', 'team/', 'community/', 'tickets/']) {
    const path = '/projects/delight-launcher/' + section;
    routes.add(path);
    palette[path] = palette['/' + section];
  }
  for (const section of ['', 'workflow/', 'motion/', 'color/', 'downloads/']) {
    const path = '/projects/delight-studio/' + section;
    routes.add(path);
    palette[path] = ['#695a9a', '185 175 210'];
  }
  const pagePath = location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  const [pageAccent, pageInk] = palette[pagePath] || palette['/'];
  root.style.setProperty('--page-accent', pageAccent);
  root.style.setProperty('--page-art-accent', pageInk);
  let current;
  const read = () => { try { return JSON.parse(sessionStorage.getItem(key) || 'null'); } catch { return null; } };
  const discard = id => { try { if (!id || read()?.id === id) sessionStorage.removeItem(key); } catch {} };
  const guard = run => { if (run.closed || current !== run) throw new DOMException('Transition cancelled', 'AbortError'); };
  function begin(destination, id = `${Date.now()}-${Math.random()}`) {
    return current = { id, destination, closed: false, controller: new AbortController(), animations: new Set(), held: new Set(), saved: null, frame: null, layer: null, canvas: null, backdrop: null };
  }
  function finish(run) {
    if (!run || run.closed) return;
    run.closed = true;
    run.controller.abort();
    for (const animation of run.animations) animation.cancel();
    for (const animation of run.held) animation.cancel();
    run.animations.clear();
    run.held.clear();
    run.frame?.remove();
    run.layer?.remove();
    run.canvas?.remove();
    run.backdrop?.remove();
    run.stage?.remove();
    if (run.saved) {
      for (const [name, value] of Object.entries(run.saved.styles)) document.documentElement.style[name] = value;
      run.saved.body.inert = run.saved.inert;
    }
    if (current === run) { delete document.documentElement.dataset.bloomNavigation; current = null; }
    discard(run.id);
    document.dispatchEvent(new Event('bloom:navigation-settled'));
  }
  function delay(run, ms) {
    guard(run);
    return new Promise((resolve, reject) => {
      const abort = () => { clearTimeout(timer); reject(new DOMException('Cancelled', 'AbortError')); };
      const timer = setTimeout(() => { run.controller.signal.removeEventListener('abort', abort); resolve(); }, ms);
      run.controller.signal.addEventListener('abort', abort, { once: true });
    });
  }
  async function motion(run, element, frames, duration, easing = 'linear') {
    guard(run);
    const animation = element.animate(frames, { duration, easing, fill: 'forwards' });
    run.animations.add(animation);
    if (document.hidden) animation.pause();
    try {
      await animation.finished;
      guard(run);
      Object.assign(element.style, frames.at(-1));
      // Keep the compositor's finished frame throughout the hold and handoff.
      // Cancelling here can flash an untransformed frame in Firefox.
      run.held.add(animation);
    } finally { run.animations.delete(animation); if (!run.held.has(animation)) animation.cancel(); }
  }
  function stage(run, packet) {
    if (run.stage) return run.stage;
    // One top-layer surface owns both the picture and its surround. Separate
    // popovers can receive their first compositor frames on different paints.
    const surface = document.createElement('div');
    surface.setAttribute('popover', 'manual');
    surface.setAttribute('data-transition-stage', '');
    surface.setAttribute('aria-hidden', 'true');
    surface.inert = true;
    Object.assign(surface.style, { position: 'fixed', inset: '0', width: `${packet.width || innerWidth}px`, height: `${packet.height || innerHeight}px`, maxWidth: 'none', maxHeight: 'none', margin: '0', padding: '0', border: '0', overflow: 'hidden', pointerEvents: 'none', background: 'transparent', isolation: 'isolate' });
    root.append(surface);
    return run.stage = surface;
  }
  function surround(run, packet, scale) {
    const height = packet.height || innerHeight;
    const width = packet.contentWidth || packet.width || innerWidth;
    // A transparent viewport with an opaque outer shadow masks everything outside
    // the page in a single paint. Its rounded opening follows the live page scale.
    const surface = document.createElement('div');
    surface.setAttribute('data-transition-backdrop', '');
    surface.setAttribute('aria-hidden', 'true');
    surface.inert = true;
    Object.assign(surface.style, {
      position: 'absolute', inset: '0 auto auto 0', width: `${width}px`, height: `${height}px`,
      zIndex: '2', pointerEvents: 'none', background: 'transparent', transformOrigin: 'center',
      boxShadow: '0 0 0 100vmax #282828', ...surroundFrame(scale),
    });
    const host = stage(run, packet);
    host.append(surface);
    run.backdrop = surface;
    host.showPopover();
  }
  function surroundFrame(scale) {
    return { transform: `scale(${scale})`, borderRadius: scale === 1 ? '0px' : recessedRadius };
  }
  function scaleScene(run, from, to) {
    return Promise.all([
      motion(run, root, [{ transform: `scale(${from})` }, { transform: `scale(${to})` }], 850, ease),
      motion(run, run.backdrop, [surroundFrame(from), surroundFrame(to)], 850, ease),
    ]);
  }
  function prepare(run) {
    guard(run);
    const body = document.body;
    const root = document.documentElement;
    const names = ['transform', 'transformOrigin', 'clipPath', 'willChange'];
    run.saved = { body, inert: body.inert, styles: Object.fromEntries(names.map(name => [name, root.style[name]])) };
    const rect = root.getBoundingClientRect();
    body.inert = true;
    root.style.willChange = 'transform';
    root.style.transformOrigin = `${rect.width / 2}px ${innerHeight / 2 - rect.top}px`;
    // Absolute viewport corners stay fixed when async content changes page height.
    const top = -rect.top, bottom = top + innerHeight;
    root.style.clipPath = `polygon(0px ${top}px, ${rect.width}px ${top}px, ${rect.width}px ${bottom}px, 0px ${bottom}px)`;
    // Root canvas backgrounds do not transform. Give the viewport margins their
    // own paint inside the same transformed root as the body and its outer rails.
    const canvas = document.createElement('div');
    canvas.setAttribute('data-transition-canvas', '');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { position: 'absolute', left: '0', top: `${-rect.top}px`, width: '100%', height: `${innerHeight}px`, background: getComputedStyle(root).getPropertyValue('--page').trim() || '#0c0c0c', zIndex: '-1', pointerEvents: 'none' });
    root.append(canvas);
    run.canvas = canvas;
  }
  function snapshot(destination) {
    const copy = document.documentElement.cloneNode(true);
    const linkedStylesOnly = replayPage(destination.pathname);
    delete copy.dataset.bloomNavigation;
    // Freeze already-loaded styles into the picture. A fresh iframe must never
    // show unstyled markup while its stylesheet requests resolve again.
    const sheets = [...document.querySelectorAll('link[rel="stylesheet"], style')];
    copy.querySelectorAll('link[rel="stylesheet"], style').forEach((node, index) => {
      const sheet = sheets[index]?.sheet;
      if (!sheet || sheet.disabled) { node.remove(); return; }
      // Replay's picture inherits its CSP. Keep external CSS as an allowed resource.
      if (linkedStylesOnly) {
        if (node.localName === 'link') node.setAttribute('blocking', 'render');
        else node.remove();
        return;
      }
      try {
        const base = sheet.href || document.baseURI;
        const css = [...sheet.cssRules].map(rule => rule.cssText).join('\n').replace(/url\(\s*(['"]?)(.*?)\1\s*\)/g, (_, quote, value) => `url("${new URL(value, base).href}")`);
        const style = document.createElement('style');
        style.textContent = css;
        if (node.media) style.media = node.media;
        node.replaceWith(style);
      } catch { /* Cross-origin styles retain their normal URL. */ }
    });
    copy.querySelectorAll('script, iframe, object, embed, base, meta[http-equiv], link:not([rel="stylesheet"]), [data-transition-stage], [data-transition-layer], [data-transition-canvas], [data-transition-backdrop]').forEach(node => node.remove());
    if (linkedStylesOnly) {
      copy.removeAttribute('style');
      copy.querySelectorAll('[style]').forEach(node => node.removeAttribute('style'));
    }
    copy.querySelectorAll('input, textarea').forEach(node => { node.removeAttribute('value'); node.textContent = ''; });
    for (const node of copy.querySelectorAll('*')) {
      for (const attribute of [...node.attributes]) {
        if (/^on/i.test(attribute.name) || ['autofocus', 'srcdoc', 'nonce'].includes(attribute.name)) node.removeAttribute(attribute.name);
      }
      for (const name of ['src', 'href', 'poster']) {
        if (!node.hasAttribute(name)) continue;
        const url = new URL(node.getAttribute(name), document.baseURI);
        if (!['http:', 'https:', 'data:', 'blob:'].includes(url.protocol)) node.removeAttribute(name);
        else node.setAttribute(name, url.href);
      }
    }
    const images = [...document.images];
    copy.querySelectorAll('img').forEach((image, index) => {
      const original = images[index];
      if (original?.currentSrc) { image.src = original.currentSrc; image.removeAttribute('srcset'); }
      const rect = original?.getBoundingClientRect();
      if (rect && rect.bottom >= 0 && rect.top <= innerHeight) image.loading = 'eager';
    });
    return '<!doctype html>' + copy.outerHTML;
  }
  function picture(run, packet) {
    // The shared top-layer stage is independent of the live root transform/clip.
    // Both therefore use exactly one viewport scale, including the outer rails.
    const layer = document.createElement('div');
    layer.setAttribute('data-transition-layer', '');
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-same-origin');
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('tabindex', '-1');
    frame.setAttribute('data-transition-frame', '');
    frame.inert = true;
    const width = packet.width || innerWidth, height = packet.height || innerHeight;
    const contentWidth = packet.contentWidth || width;
    // Clip the picture's entire surface, not just its iframe. Its initial paint
    // and opacity promotion must never extend into the exposed blue margins.
    const x = contentWidth * (1 - .92) / 2, y = height * (1 - .92) / 2;
    Object.assign(layer.style, { position: 'absolute', inset: '0', width: `${width}px`, height: `${height}px`, maxWidth: 'none', maxHeight: 'none', margin: '0', padding: '0', border: '0', zIndex: '1', overflow: 'hidden', background: 'transparent', pointerEvents: 'none', clipPath: `inset(${y}px ${width - contentWidth + x}px ${y}px ${x}px)`, opacity: '1', isolation: 'isolate', willChange: 'opacity' });
    // Recreate the original layout viewport, including its scrollbar gutter,
    // then crop only that gutter. A 100%-wide iframe would subtract it twice.
    Object.assign(frame.style, { position: 'fixed', inset: '0', width: `${width}px`, height: `${height}px`, border: '0', zIndex: '2147483646', pointerEvents: 'none', transform: 'scale(.92)', transformOrigin: `${contentWidth / 2}px ${height / 2}px`, clipPath: `inset(0px ${width - contentWidth}px 0px 0px)`, background: '#0c0c0c' });
    run.frame = frame; run.layer = layer;
    layer.append(frame);
    stage(run, packet).append(layer);
    // srcdoc navigates asynchronously and can expose an empty first frame.
    // Build the sanitized, script-disabled picture in this same task instead.
    const pictureDocument = frame.contentDocument;
    pictureDocument.open();
    pictureDocument.write(packet.html);
    pictureDocument.close();
    return pictureDocument;
  }
  function readyToPaint(doc) {
    const images = [...doc.images].filter(image => {
      const rect = image.getBoundingClientRect();
      return rect.bottom >= 0 && rect.top <= innerHeight;
    });
    return Promise.all([doc.fonts?.ready, ...images.map(image => image.decode?.().catch(() => {}))]);
  }
  async function readyPicture(doc) {
    if (waitingForPictureStyles(doc) && doc.readyState !== 'complete') {
      await new Promise(resolve => doc.defaultView.addEventListener('load', resolve, { once: true }));
    }
    return readyToPaint(doc);
  }
  function waitingForPictureStyles(doc) {
    return [...doc.querySelectorAll('link[rel="stylesheet"][blocking="render"]')].some(link => !link.sheet);
  }
  const painted = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  function eligible(url) {
    return url.origin === location.origin && (routes.has(url.pathname) || replayPage(url.pathname)) && (url.pathname !== location.pathname || url.search !== location.search);
  }
  async function navigate(href) {
    const destination = new URL(href, location.href);
    if (native || preference.matches || !eligible(destination) || !compatible) { location.assign(destination.href); return; }
    if (current) return;
    const run = begin(destination.href);
    try {
      const menus = [...document.querySelectorAll('button[aria-expanded="true"][aria-controls], button[aria-expanded="true"][aria-haspopup]')];
      menus.forEach(button => button.click());
      if (menus.length) await delay(run, 220);
      guard(run);
      const packet = { id: run.id, to: destination.href, at: Date.now(), html: snapshot(destination), x: scrollX, y: scrollY, width: innerWidth, height: innerHeight, contentWidth: document.documentElement.getBoundingClientRect().width };
      if (packet.html.length > 1500000) throw new Error('Snapshot too large');
      sessionStorage.setItem(key, JSON.stringify(packet));
      prepare(run);
      surround(run, packet, 1);
      document.documentElement.dataset.bloomNavigation = 'leaving';
      await scaleScene(run, 1, .92);
      document.documentElement.dataset.bloomNavigation = 'holding';
      await delay(run, 255);
      guard(run);
      packet.at = Date.now();
      sessionStorage.setItem(key, JSON.stringify(packet));
      document.documentElement.dataset.bloomNavigation = 'loading';
      location.assign(destination.href);
      // No timer tears down a navigation that is still loading.
    } catch (error) {
      const cancelled = run.closed;
      finish(run);
      if (!cancelled && error.name !== 'AbortError') location.assign(destination.href);
    }
  }
  window.bloomNavigate = navigate;
  document.addEventListener('click', event => {
    if (native || !compatible || preference.matches || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const destination = new URL(link.href, document.baseURI);
    if (!eligible(destination)) return;
    event.preventDefault();
    void navigate(destination.href);
  });
  addEventListener('pageshow', event => { if (event.persisted) { finish(current); } });
  document.addEventListener('visibilitychange', () => {
    for (const animation of current?.animations || []) document.hidden ? animation.pause() : animation.play();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && current) {
      if (document.documentElement.dataset.bloomNavigation === 'loading') window.stop();
      finish(current);
    }
  });
  preference.addEventListener('change', () => {
    if (!preference.matches || !current) return;
    const destination = current.destination;
    finish(current);
    if (destination) location.assign(destination);
  });
  const packet = read();
  discard();
  try { sessionStorage.removeItem('bloom-navigation-frame-v1'); } catch {}
  if (!packet || native || !compatible || preference.matches || packet.to !== location.href || Date.now() - packet.at > 60000 || typeof packet.html !== 'string') return;
  const run = begin(null, packet.id);
  document.documentElement.dataset.bloomNavigation = 'arriving';
  let ready;
  try {
    const pictureDocument = picture(run, packet);
    // Finish both layers before opening their single shared top-layer stage.
    surround(run, packet, .92);
    run.frame.contentWindow.scrollTo(packet.x, packet.y);
    // Start readiness checks only after the stage is displayed and the picture
    // has a real viewport. Hidden frames can report fonts ready before layout.
    void pictureDocument.body?.offsetHeight;
    ready = readyPicture(pictureDocument).then(() => {
      if (!run.closed) run.frame?.contentWindow.scrollTo(packet.x, packet.y);
    });
  } catch { finish(run); return; }
  async function arrive() {
    try {
      guard(run);
      prepare(run);
      document.documentElement.style.transform = 'scale(.92)';
      // Only resource preparation is bounded; active animation never has a watchdog.
      await Promise.race([Promise.all([ready, readyToPaint(document)]), delay(run, 2500)]);
      guard(run);
      if (waitingForPictureStyles(run.frame.contentDocument)) return;
      // Reveal and paint the live destination UNDER the still-opaque picture.
      // Doing this at fade start asks Firefox to rasterize the new document and
      // recomposite the iframe in the same frame, causing a visible handoff flash.
      document.documentElement.dataset.bloomNavigation = 'priming';
      await painted();
      guard(run);
      document.documentElement.dataset.bloomNavigation = 'crossfading';
      // Fade the pre-promoted outer surface, never the embedded document itself.
      // Its scale, clipping and opaque paint stay fixed throughout the crossfade.
      await motion(run, run.layer, [{ opacity: 1 }, { opacity: 0 }], 850);
      run.frame.remove(); run.frame = null;
      run.layer.remove(); run.layer = null;
      document.documentElement.dataset.bloomNavigation = 'entering';
      await scaleScene(run, .92, 1);
    } catch {} finally { finish(run); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrive, { once: true });
  else void arrive();
})();
