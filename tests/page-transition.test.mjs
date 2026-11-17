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
  const firstColors = [];
  if (popover) win.HTMLElement.prototype.showPopover = function() {
    this.setAttribute('data-top-layer-test', ''); topLayer.push(this);
    firstPaints.push({ picture: this.querySelector('iframe')?.contentDocument?.body?.textContent, blue: !!this.querySelector('[data-transition-backdrop]'), labels: this.querySelector('[data-transition-art]')?.shadowRoot.querySelectorAll('text').length });
    firstColors.push(this.querySelector('[data-transition-backdrop]')?.style.backgroundColor);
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
  return { dom, win, doc: win.document, animations, advance, paint, topLayer, firstPaints, firstColors };
}

test('page accent is stable by route, including index URLs and reduced motion', () => {
  for (const route of ['/changelog/', '/changelog/index.html', '/changelog']) {
    const fixture = app({ url: `https://bloomclient.org${route}`, reduced: true });
    assert.equal(fixture.doc.documentElement.style.getPropertyValue('--page-accent'), '#28765e');
    assert.equal(fixture.doc.querySelector('[data-transition-stage]'), null);
    fixture.dom.window.close();
  }
});

test('accent handoff starts with the old color and tints the same opaque surface only during crossfade', async () => {
  const outgoing = app({ url: 'https://bloomclient.org/community/' });
  void outgoing.win.bloomNavigate('/team/');
  const packet = JSON.parse(outgoing.win.sessionStorage.getItem(key));
  assert.equal(packet.accent, '#a64e58');
  const incoming = app({ url: packet.to, packet, autoPaint: false });
  const surface = incoming.doc.querySelector('[data-transition-backdrop]');
  const artwork = surface.querySelector('[data-transition-art]');
  assert.deepEqual(incoming.firstColors, outgoing.firstColors, 'never flash the destination color or default blue on arrival');
  assert.equal(surface.style.backgroundColor, 'rgb(166, 78, 88)');
  await flush();
  assert.equal(incoming.doc.documentElement.dataset.bloomNavigation, 'priming');
  assert.equal(incoming.animations.length, 0, 'keep the old color through loading and priming');
  incoming.paint(); await flush(); incoming.paint(); await flush();
  assert.equal(incoming.doc.documentElement.dataset.bloomNavigation, 'crossfading');
  const tint = incoming.animations.find(a => a.frames[0].backgroundColor);
  assert.equal(tint.element, surface);
  assert.equal(tint.frames[0].backgroundColor, '#a64e58');
  assert.equal(tint.frames[1].backgroundColor, '#7053a5');
  assert.equal(tint.options.duration, incoming.animations[0].options.duration);
  assert.equal(tint.options.easing, 'linear');
  assert.equal(surface.querySelector('[data-transition-art]'), artwork);
  assert.equal(incoming.topLayer.length, 1, 'never reopen the stage to change its color');
  assert.equal(surface.style.opacity, '', 'tint must not uncover the document behind the surround');
  incoming.animations[0].complete(); await flush();
  assert.equal(incoming.doc.documentElement.dataset.bloomNavigation, 'crossfading');
  tint.complete(); await flush();
  assert.equal(incoming.doc.documentElement.dataset.bloomNavigation, 'entering');
  assert.equal(surface.style.backgroundColor, 'rgb(112, 83, 165)');
  assert.equal(surface.querySelector('[data-transition-art]'), artwork);
  incoming.doc.dispatchEvent(new incoming.win.KeyboardEvent('keydown', { key: 'Escape' }));
  outgoing.doc.dispatchEvent(new outgoing.win.KeyboardEvent('keydown', { key: 'Escape' }));
  await flush(); incoming.dom.window.close(); outgoing.dom.window.close();
});

test('native snapshots receive the same source/destination accents and clean up only transition tokens', async () => {
  const outgoing = app({ native: true, url: 'https://bloomclient.org/tickets/' });
  const swap = new outgoing.win.Event('pageswap'); swap.viewTransition = {};
  outgoing.win.dispatchEvent(swap);
  const incoming = app({ native: true, url: 'https://bloomclient.org/changelog/' });
  incoming.win.sessionStorage.setItem('bloom-navigation-art-v1', outgoing.win.sessionStorage.getItem('bloom-navigation-art-v1'));
  let finish;
  const reveal = new incoming.win.Event('pagereveal'); reveal.viewTransition = { finished: new Promise(resolve => { finish = resolve; }) };
  incoming.win.dispatchEvent(reveal);
  const style = incoming.doc.documentElement.style;
  assert.equal(style.getPropertyValue('--bloom-transition-from'), '#936125');
  assert.equal(style.getPropertyValue('--bloom-transition-to'), '#28765e');
  finish(); await flush();
  assert.equal(style.getPropertyValue('--bloom-transition-from'), '');
  assert.equal(style.getPropertyValue('--bloom-transition-to'), '');
  assert.equal(style.getPropertyValue('--page-accent'), '#28765e');
  outgoing.dom.window.close(); incoming.dom.window.close();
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

test('picture and blue surround share one atomic top-layer stage throughout crossfade', async () => {
  for (const [width, height, contentWidth] of [[1280, 720, 1265], [390, 844, 375]]) {
    const fixture = app({ autoPaint: false, packet: { id: 'edges', to: 'https://bloomclient.org/', at: Date.now(), html: '<p>Old page</p>', x: 0, y: 0, width, height, contentWidth } });
    const layer = fixture.doc.querySelector('[data-transition-layer]');
    const surround = fixture.doc.querySelector('[data-transition-backdrop]');
    const stage = fixture.doc.querySelector('[data-transition-stage]');
    assert.deepEqual(fixture.topLayer, [stage], 'one scene must be shown, never independently painted popovers');
    assert.deepEqual(fixture.firstPaints, [{ picture: 'Old page', blue: true, labels: 4 }], 'picture, blue and vector artwork exist before the first visible paint');
    assert.deepEqual([...stage.children], [layer, surround]);
    assert.ok(Number(surround.style.zIndex) > Number(layer.style.zIndex), 'blue margins always own the outer edges');
    assert.equal(layer.style.width, `${width}px`);
    assert.equal(layer.style.height, `${height}px`);
    const bounds = layer.style.clipPath.match(/[\d.]+/g).map(Number);
    const expected = [height * .04, width - contentWidth + contentWidth * .04, height * .04, contentWidth * .04];
    bounds.forEach((value, index) => assert.ok(Math.abs(value - expected[index]) < .001, 'picture surface is clipped to the scaled window, including its bottom edge'));
    await flush(); fixture.paint(); await flush(); fixture.paint(); await flush();
    assert.equal(fixture.doc.documentElement.dataset.bloomNavigation, 'crossfading');
    assert.deepEqual(fixture.topLayer, [stage], 'starting the fade must not reopen, reorder or replace the stage');
    assert.equal(fixture.animations[0].element, layer, 'fade the pre-promoted surface, not the iframe or blue margin');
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
  const art = app.doc.documentElement.style.getPropertyValue('--bloom-transition-art');
  app.advance(150); await flush();
  assert.equal(app.doc.documentElement.style.getPropertyValue('--bloom-transition-art'), art);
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
  assert.equal(app.doc.documentElement.style.getPropertyValue('--bloom-transition-art'), '');
  app.dom.window.close();
});

test('backdrop varies between navigations but stays identical across a document handoff', async () => {
  const outgoing = app();
  void outgoing.win.bloomNavigate('/dashboard/');
  const packet = JSON.parse(outgoing.win.sessionStorage.getItem(key));
  const art = outgoing.doc.documentElement.style.getPropertyValue('--bloom-transition-art');
  assert.match(art, /data:image\/svg\+xml/);
  assert.match(outgoing.doc.documentElement.style.getPropertyValue('--bloom-transition-art-reveal'), /animate/);
  const incoming = app({ packet: { ...packet, to: 'https://bloomclient.org/' } });
  assert.equal(incoming.doc.documentElement.style.getPropertyValue('--bloom-transition-art'), art);
  const outgoingArt = outgoing.doc.querySelector('[data-transition-art]').shadowRoot;
  const incomingArt = incoming.doc.querySelector('[data-transition-art]').shadowRoot;
  for (const selector of ['g[font-family]', 'g[stroke="white"]']) {
    assert.equal(incomingArt.querySelector(selector).outerHTML, outgoingArt.querySelector(selector).outerHTML, 'text, symbol geometry and styling survive the handoff exactly');
  }
  assert.ok(outgoingArt.querySelector('animate'), 'retain the initial patch reveal');
  assert.equal(incomingArt.querySelector('animate, mask'), null, 'arrival artwork is complete immediately, without an animation timeline or mask');
  assert.equal(incoming.doc.querySelector('[data-transition-backdrop]').style.backgroundImage, 'none', 'no image decoding can delay artwork at the handoff');
  assert.equal(incomingArt.querySelector('image, foreignObject, script'), null, 'artwork has no external resources or active content');
  const artworkMarkup = incomingArt.innerHTML;
  await flush();
  assert.equal(incoming.doc.documentElement.dataset.bloomNavigation, 'crossfading');
  assert.equal(incoming.doc.querySelector('[data-transition-art]').shadowRoot, incomingArt, 'crossfade keeps the same artwork layer');
  assert.equal(incomingArt.innerHTML, artworkMarkup, 'crossfade must not rewrite or restart artwork');
  incoming.animations[0].complete(); await flush();
  assert.equal(incoming.doc.documentElement.dataset.bloomNavigation, 'entering');
  assert.equal(incoming.doc.querySelector('[data-transition-art]').shadowRoot, incomingArt, 'scale-up keeps the same artwork layer');
  assert.equal(incomingArt.innerHTML, artworkMarkup);
  outgoing.doc.dispatchEvent(new outgoing.win.KeyboardEvent('keydown', { key: 'Escape' }));
  await flush();
  void outgoing.win.bloomNavigate('/team/');
  assert.notEqual(outgoing.doc.documentElement.style.getPropertyValue('--bloom-transition-art'), art);
  outgoing.doc.dispatchEvent(new outgoing.win.KeyboardEvent('keydown', { key: 'Escape' }));
  incoming.doc.dispatchEvent(new incoming.win.KeyboardEvent('keydown', { key: 'Escape' }));
  await flush(); outgoing.dom.window.close(); incoming.dom.window.close();
});

test('native navigation carries the same backdrop and clears it after the transition', async () => {
  const outgoing = app({ native: true });
  const swap = new outgoing.win.Event('pageswap');
  swap.viewTransition = {};
  outgoing.win.dispatchEvent(swap);
  const art = outgoing.doc.documentElement.style.getPropertyValue('--bloom-transition-art');
  const incoming = app({ native: true });
  incoming.win.sessionStorage.setItem('bloom-navigation-art-v1', outgoing.win.sessionStorage.getItem('bloom-navigation-art-v1'));
  const reveal = new incoming.win.Event('pagereveal');
  let finish;
  reveal.viewTransition = { finished: new Promise(resolve => { finish = resolve; }) };
  incoming.win.dispatchEvent(reveal);
  assert.equal(incoming.doc.documentElement.style.getPropertyValue('--bloom-transition-art'), art);
  assert.equal(incoming.win.sessionStorage.getItem('bloom-navigation-art-v1'), null);
  finish(); await flush();
  assert.equal(incoming.doc.documentElement.style.getPropertyValue('--bloom-transition-art'), '');
  outgoing.dom.window.close(); incoming.dom.window.close();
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
