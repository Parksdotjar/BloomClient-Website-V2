import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM, VirtualConsole } from 'jsdom';
const source = await readFile(new URL('../public/page-transition-fallback.js', import.meta.url), 'utf8');
const key = 'bloom-navigation-frame-v2';
function app({ native = false, reduced = false, popover = true, packet, autoPaint = true, url = 'https://bloomclient.org/' } = {}) {
  const dom = new JSDOM('<!doctype html><html><head><style>body { color: white; background-image: url("/flower.png"); }</style></head><body><a id="next" href="/dashboard/">Dashboard</a><a id="hash" href="#main">Anchor</a><input type="password" value="private-value"><div onclick="bad()">Content</div><script>/* must not be copied */</script></body></html>', { url, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
  const win = dom.window;
  const paints = [];
  win.requestAnimationFrame = callback => { if (autoPaint) queueMicrotask(() => callback(0)); else paints.push(callback); return paints.length; };
  const paint = () => paints.splice(0).forEach(callback => callback(0));
  const topLayer = [];
  const firstPaints = [];
  if (popover) win.HTMLElement.prototype.showPopover = function() {
    this.setAttribute('data-top-layer-test', ''); topLayer.push(this);
    firstPaints.push({ picture: this.querySelector('iframe')?.contentDocument?.body?.textContent, surround: !!this.querySelector('[data-transition-backdrop]') });
  };
  win.matchMedia = () => ({ matches: reduced, addEventListener() {} });
  if (native) { win.CSSViewTransitionRule = function() {}; win.onpageswap = null; }
  const animations = [];
  win.Element.prototype.animate = function(frames, options) {
    let complete, reject;
    const finished = new Promise((resolve, fail) => { complete = resolve; reject = fail; });
    const animation = { element: this, frames, options, complete, finished, paused: false, cancelled: false, cancel() { this.cancelled = true; reject(new Error('cancelled')); }, pause() { this.paused = true; }, play() { this.paused = false; } };
    animations.push(animation);
    return animation;
  };
  let now = 0, id = 0;
  const timers = new Map();
  win.setTimeout = (callback, ms) => { timers.set(++id, { callback, at: now + ms }); return id; };
  win.clearTimeout = id => timers.delete(id);
  const advance = ms => { now += ms; for (const [id, timer] of timers) if (timer.at <= now) { timers.delete(id); timer.callback(); } };
  if (packet) win.sessionStorage.setItem(key, JSON.stringify(packet));
  win.eval(source);
  return { dom, win, doc: win.document, animations, advance, paint, topLayer, firstPaints };
}

test('page accent is stable by route, including index URLs and reduced motion', () => {
  for (const route of ['/changelog/', '/changelog/index.html', '/changelog', '/projects/delight-launcher/changelog/']) {
    const fixture = app({ url: `https://bloomclient.org${route}`, reduced: true });
    assert.equal(fixture.doc.documentElement.style.getPropertyValue('--page-accent'), '#28765e');
    assert.equal(fixture.doc.querySelector('[data-transition-stage]'), null);
    fixture.dom.window.close();
  }
});

test('rounding and scaling share an easing curve and stay rounded throughout the handoff', async () => {
  const outgoing = app({ url: 'https://bloomclient.org/community/' });
  void outgoing.win.bloomNavigate('/team/');
  const [scale, mask] = outgoing.animations;
  assert.deepEqual(mask.frames.map(frame => frame.transform).join(), scale.frames.map(frame => frame.transform).join());
  assert.equal(mask.frames[0].borderRadius, '0px');
  assert.equal(mask.frames[1].borderRadius, '28px');
  assert.equal(mask.options.duration, scale.options.duration);
  assert.equal(mask.options.easing, scale.options.easing);
  const packet = JSON.parse(outgoing.win.sessionStorage.getItem(key));
  const incoming = app({ url: packet.to, packet, autoPaint: false });
  const surface = incoming.doc.querySelector('[data-transition-backdrop]');
  assert.equal(surface.style.borderRadius, mask.frames[1].borderRadius);
  assert.equal(surface.style.transform, mask.frames[1].transform);
  await flush();
  incoming.paint(); await flush(); incoming.paint(); await flush();
  assert.equal(incoming.doc.documentElement.dataset.bloomNavigation, 'crossfading');
  incoming.animations[0].complete(); await flush();
  const restore = incoming.animations.find(animation => animation.element === surface);
  assert.equal(restore.frames[0].borderRadius, '28px');
  assert.equal(restore.frames[1].borderRadius, '0px');
  assert.equal(restore.frames[1].transform, 'scale(1)');
  assert.equal(incoming.topLayer.length, 1);
  incoming.doc.dispatchEvent(new incoming.win.KeyboardEvent('keydown', { key: 'Escape' }));
  outgoing.doc.dispatchEvent(new outgoing.win.KeyboardEvent('keydown', { key: 'Escape' }));
  await flush(); incoming.dom.window.close(); outgoing.dom.window.close();
});

test('entering Replay Studio uses the document transition and preserves CSP-compatible picture styles', () => {
  for (const path of ['/dashboard/', '/replay/home/', '/replay/@parks/']) {
    const { win, doc, dom } = app({ url: 'https://delightproductions.org' + path });
    const stylesheet = doc.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = '/assets/shell.css';
    Object.defineProperty(stylesheet, 'sheet', { value: { cssRules: [] } });
    doc.head.append(stylesheet);
    doc.body.style.opacity = '1';
    const link = doc.querySelector('#next');
    link.href = '/replay/studio/';
    const event = new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    const packet = JSON.parse(win.sessionStorage.getItem(key));
    assert.equal(packet.to, link.href);
    const picture = new win.DOMParser().parseFromString(packet.html, 'text/html');
    assert.equal(picture.querySelector('link[rel="stylesheet"][blocking="render"]').href, stylesheet.href);
    assert.equal(picture.querySelector('style, [style]'), null);
    doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape' }));
    dom.window.close();
  }
  const { win, doc, dom } = app({ url: 'https://delightproductions.org/replay/studio/' });
  doc.querySelector('#next').href = '#customize';
  const event = new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
  doc.querySelector('#next').dispatchEvent(event);
  assert.equal(event.defaultPrevented, false);
  assert.equal(win.sessionStorage.getItem(key), null);
  dom.window.close();
});

test('additional product and connection destinations use the fallback transition', () => {
  for (const path of ['/downloads/', '/link-player/', '/discord/verify/', '/projects/delight-studio/motion/', '/projects/delight-studio/color/']) {
    const { win, doc, dom } = app();
    void win.bloomNavigate(path);
    assert.equal(JSON.parse(win.sessionStorage.getItem(key)).to, 'https://bloomclient.org' + path);
    doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape' }));
    dom.window.close();
  }
});
test('compatibility path stores a short-lived script-free outgoing picture before scaling', () => {
  const { dom, win, doc, animations } = app();
  const event = new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
  doc.querySelector('#next').dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(doc.documentElement.dataset.bloomNavigation, 'leaving');
  assert.equal(doc.querySelectorAll('[data-transition-frame]').length, 0, 'scale the live page without making a second page');
  assert.equal(animations[0].element, doc.documentElement, 'the viewport, including the body margins and rails, must scale as one scene');
  assert.equal(doc.body.style.transform, '', 'never scale the narrow body separately');
  assert.ok(doc.querySelector('[data-transition-canvas]'), 'viewport margins need a background that scales with the scene');
  assert.match(doc.documentElement.style.clipPath, /^polygon\(/, 'absolute viewport corners must not grow when changelog data changes the document height');
  const packet = JSON.parse(win.sessionStorage.getItem(key));
  assert.equal(packet.to, 'https://bloomclient.org/dashboard/');
  assert.ok(Date.now() - packet.at < 1000);
  assert.ok(!packet.html.includes('<script'));
  assert.ok(!packet.html.includes('onclick'));
  assert.ok(!packet.html.includes('private-value'));
  assert.ok(packet.html.includes('https://bloomclient.org/flower.png'), 'frozen stylesheet URLs remain valid inside the old-page picture');
  dom.window.close();
});
test('native browsers, reduced motion, modified clicks and same-page anchors stay native', () => {
  for (const options of [{ native: true }, { reduced: true }, { popover: false }, { modified: true }, { anchor: true }]) {
    const { dom, win, doc } = app(options);
    const event = new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: !!options.modified });
    doc.querySelector(options.anchor ? '#hash' : '#next').dispatchEvent(event);
    assert.equal(event.defaultPrevented, false);
    assert.equal(win.sessionStorage.getItem(key), null);
    assert.equal(doc.documentElement.hasAttribute('data-bloom-navigation'), false);
    dom.window.close();
  }
});
test('arrival consumes the picture and disables scripts, forms and interaction in its frame', () => {
  const { dom, win, doc } = app({ packet: { to: 'https://bloomclient.org/', at: Date.now(), html: '<!doctype html><p>Old page</p>', x: 0, y: 0, width: 1280, height: 720, contentWidth: 1265 } });
  assert.equal(win.sessionStorage.getItem(key), null);
  assert.equal(doc.documentElement.dataset.bloomNavigation, 'arriving');
  const frame = doc.querySelector('[data-transition-frame]');
  assert.equal(frame.getAttribute('sandbox'), 'allow-same-origin');
  assert.equal(frame.getAttribute('aria-hidden'), 'true');
  assert.equal(frame.inert, true);
  assert.equal(frame.closest('[data-transition-stage]').getAttribute('popover'), 'manual');
  assert.equal(frame.closest('[data-transition-stage]').hasAttribute('data-top-layer-test'), true, 'old viewport stays independent of the destination root transform');
  assert.equal(frame.style.width, '1280px', 'preserve the original viewport instead of subtracting its scrollbar twice');
  assert.equal(frame.style.transformOrigin, '632.5px 360px');
  assert.equal(frame.style.clipPath, 'inset(0px 15px 0px 0px)');
  assert.equal(frame.contentDocument.body.textContent, 'Old page', 'the picture is populated synchronously, without a srcdoc navigation');
  assert.equal(frame.hasAttribute('srcdoc'), false);
  dom.window.close();
});
test('stale or mismatched handoffs never hide a directly loaded page', () => {
  for (const packet of [{ to: 'https://bloomclient.org/', at: Date.now() - 61000, html: 'old' }, { to: 'https://bloomclient.org/dashboard/', at: Date.now(), html: 'old' }]) {
    const { dom, win, doc } = app({ packet });
    assert.equal(win.sessionStorage.getItem(key), null);
    assert.equal(doc.documentElement.hasAttribute('data-bloom-navigation'), false);
    assert.equal(doc.querySelector('[data-transition-frame]'), null);
    dom.window.close();
  }
});

test('picture and neutral surround share one atomic top-layer stage throughout crossfade', async () => {
  for (const [width, height, contentWidth] of [[1280, 720, 1265], [390, 844, 375]]) {
    const fixture = app({ autoPaint: false, packet: { id: 'edges', to: 'https://bloomclient.org/', at: Date.now(), html: '<p>Old page</p>', x: 0, y: 0, width, height, contentWidth } });
    const layer = fixture.doc.querySelector('[data-transition-layer]');
    const surround = fixture.doc.querySelector('[data-transition-backdrop]');
    const stage = fixture.doc.querySelector('[data-transition-stage]');
    assert.deepEqual(fixture.topLayer, [stage], 'one scene must be shown, never independently painted popovers');
    assert.deepEqual(fixture.firstPaints, [{ picture: 'Old page', surround: true }], 'picture and rounded surround exist before the first visible paint');
    assert.deepEqual([...stage.children], [layer, surround]);
    assert.ok(Number(surround.style.zIndex) > Number(layer.style.zIndex), 'surround always own the outer edges');
    assert.equal(layer.style.width, `${width}px`);
    assert.equal(layer.style.height, `${height}px`);
    const bounds = layer.style.clipPath.match(/[\d.]+/g).map(Number);
    const expected = [height * .04, width - contentWidth + contentWidth * .04, height * .04, contentWidth * .04];
    bounds.forEach((value, index) => assert.ok(Math.abs(value - expected[index]) < .001, 'picture surface is clipped to the scaled window, including its bottom edge'));
    await flush(); fixture.paint(); await flush(); fixture.paint(); await flush();
    assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, 'crossfading');
    assert.deepEqual(fixture.topLayer, [stage], 'starting the fade must not reopen, reorder or replace the stage');
    assert.equal(fixture.animations[0].element, layer, 'fade the pre-promoted surface, not the iframe or the surrounding mask');
    assert.equal(layer.style.willChange, 'opacity');
    assert.equal(layer.querySelector('iframe').style.willChange, '');
    fixture.doc.dispatchEvent(new fixture.win.KeyboardEvent('keydown', { key: 'Escape' }));
    await flush(); fixture.dom.window.close();
  }
});

const flush = () => new Promise(resolve => setImmediate(resolve));
test('slow navigation retains its handoff instead of timing out halfway', async () => {
  const app = appFixture();
  const navigating = app.win.bloomNavigate('/dashboard/');
  app.animations.forEach(animation => animation.complete()); await flush();
  assert.ok(app.animations.every(animation => animation.options.duration === 850));
  assert.equal(app.doc.documentElement.dataset.bloomNavigation, 'holding');
  assert.equal(app.animations[0].cancelled, false, 'keep the same compositor frame during the hold');
  app.advance(150); await flush();
  assert.equal(app.animations[0].cancelled, false);
  app.advance(104); await flush();
  assert.equal(app.doc.documentElement.dataset.bloomNavigation, 'holding');
  app.advance(1); await navigating;
  assert.equal(app.doc.documentElement.dataset.bloomNavigation, 'loading');
  app.advance(10000); await flush();
  assert.ok(app.win.sessionStorage.getItem(key));
  assert.equal(app.doc.documentElement.dataset.bloomNavigation, 'loading');
  app.doc.dispatchEvent(new app.win.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.equal(app.doc.documentElement.dataset.bloomNavigation, undefined);
  assert.equal(app.win.sessionStorage.getItem(key), null);
  assert.equal(app.animations[0].cancelled, true);
  app.dom.window.close();
});




const appFixture = app;
test('cancelled arrival cannot write stale animation styles or hide the next page', async () => {
  const fixture = app({ packet: { id: 'arrival', to: 'https://bloomclient.org/', at: Date.now(), html: '<p>Old page</p>', x: 0, y: 0 } });
  await flush();
  fixture.doc.querySelector('[data-transition-frame]').dispatchEvent(new fixture.win.Event('load'));
  await flush();
  assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, 'crossfading');
  fixture.advance(10000); await flush();
  assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, 'crossfading', 'no wall-clock watchdog cancels active motion');
  fixture.doc.dispatchEvent(new fixture.win.KeyboardEvent('keydown', { key: 'Escape' }));
  fixture.animations[0].complete(); await flush();
  assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, undefined);
  assert.equal(fixture.doc.querySelectorAll('[data-transition-frame]').length, 0);
  assert.equal(fixture.doc.querySelectorAll('[data-transition-stage], [data-transition-layer], [data-transition-canvas], [data-transition-backdrop]').length, 0);
  assert.equal(fixture.doc.documentElement.style.transform, '');
  assert.equal(fixture.doc.documentElement.style.clipPath, '');
  assert.equal(fixture.doc.body.style.transform, '');
  assert.equal(fixture.doc.body.style.clipPath, '');
  assert.notEqual(fixture.doc.body.inert, true);
  fixture.dom.window.close();
});

test('arrival keeps the full viewport at the same scale through crossfade and removes all scene layers', async () => {
  const fixture = app({ packet: { id: 'complete', to: 'https://bloomclient.org/', at: Date.now(), html: '<p>Old page</p>', x: 0, y: 0 } });
  await flush();
  const frame = fixture.doc.querySelector('[data-transition-frame]');
  frame.dispatchEvent(new fixture.win.Event('load')); await flush();
  assert.equal(fixture.doc.documentElement.style.transform, 'scale(.92)');
  assert.equal(frame.style.transform, 'scale(.92)');
  assert.equal(fixture.doc.body.style.transform, '');
  fixture.animations[0].complete(); await flush();
  assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, 'entering');
  assert.equal(fixture.animations[1].element, fixture.doc.documentElement);
  assert.equal(fixture.doc.querySelector('[data-transition-layer]'), null);
  fixture.animations.slice(1).forEach(animation => animation.complete()); await flush();
  assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, undefined);
  assert.equal(fixture.doc.documentElement.style.transform, '');
  assert.equal(fixture.doc.querySelector('[data-transition-canvas]'), null);
  assert.equal(fixture.doc.querySelector('[data-transition-stage]'), null);
  assert.notEqual(fixture.doc.body.inert, true);
  fixture.dom.window.close();
});

test('crossfade primes the visible destination behind the opaque picture before fading its surface', async () => {
  const fixture = app({ autoPaint: false, packet: { id: 'paint', to: 'https://bloomclient.org/', at: Date.now(), html: '<p>Complete outgoing picture</p>', x: 0, y: 0 } });
  await flush();
  assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, 'priming');
  assert.equal(fixture.animations.length, 0);
  assert.equal(fixture.doc.querySelector('iframe').contentDocument.body.textContent, 'Complete outgoing picture');
  const layer = fixture.doc.querySelector('[data-transition-layer]');
  assert.equal(layer.style.opacity, '1', 'old page must stay opaque while the destination gets its own paint');
  assert.equal(fixture.doc.documentElement.style.transform, 'scale(.92)');
  fixture.paint(); await flush();
  assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, 'priming');
  assert.equal(fixture.animations.length, 0, 'no fade during destination preparation');
  fixture.paint(); await flush();
  assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, 'crossfading');
  assert.equal(fixture.animations[0].element, layer);
  assert.equal(fixture.animations[0].options.duration, 850);
  fixture.doc.dispatchEvent(new fixture.win.KeyboardEvent('keydown', { key: 'Escape' }));
  await flush(); fixture.dom.window.close();
});
test('backgrounding pauses motion and restoring the tab resumes it', async () => {
  const fixture = app();
  fixture.win.bloomNavigate('/dashboard/');
  Object.defineProperty(fixture.doc, 'hidden', { configurable: true, value: true });
  fixture.doc.dispatchEvent(new fixture.win.Event('visibilitychange'));
  assert.equal(fixture.animations[0].paused, true);
  Object.defineProperty(fixture.doc, 'hidden', { configurable: true, value: false });
  fixture.doc.dispatchEvent(new fixture.win.Event('visibilitychange'));
  assert.equal(fixture.animations[0].paused, false);
  fixture.doc.dispatchEvent(new fixture.win.KeyboardEvent('keydown', { key: 'Escape' }));
  await flush(); fixture.dom.window.close();
});

test('cancellation during destination priming cannot revive or leave behind the scene', async () => {
  const fixture = app({ autoPaint: false, packet: { id: 'cancel-prime', to: 'https://bloomclient.org/', at: Date.now(), html: '<p>Old page</p>', x: 0, y: 0 } });
  await flush();
  assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, 'priming');
  fixture.doc.dispatchEvent(new fixture.win.KeyboardEvent('keydown', { key: 'Escape' }));
  fixture.paint(); await flush(); fixture.paint(); await flush();
  assert.equal(fixture.animations.length, 0);
  assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, undefined);
  assert.equal(fixture.doc.documentElement.style.transform, '');
  assert.equal(fixture.doc.querySelector('[data-transition-stage]'), null);
  assert.notEqual(fixture.doc.body.inert, true);
  fixture.dom.window.close();
});
