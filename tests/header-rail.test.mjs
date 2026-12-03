import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { initializeHeaderRail } from "../src/header-rail.js";
import { initializeHeaderMenu } from "../src/header-menu.js";

const markup = await readFile(new URL("../projects/delight-launcher/index.html", import.meta.url), "utf8");

test("menu navigation waits for closing and dispatches only one destination", async () => {
  const dom = new JSDOM(markup, { url: 'https://bloomclient.org/' });
  dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const frames = [];
  const destinations = [];
  const stop = initializeHeaderMenu(dom.window.document, {
    navigate: href => destinations.push(href),
    animateElement: () => {
      let finish;
      const playback = new Promise(resolve => { finish = resolve; });
      playback.cancel = () => {};
      frames.push(finish);
      return playback;
    },
  });
  const doc = dom.window.document;
  doc.querySelector('.navigation-toggle').click();
  frames.splice(0).forEach(finish => finish());
  await new Promise(resolve => setImmediate(resolve));
  const links = doc.querySelectorAll('#primary-navigation a');
  const click = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
  assert.equal(links[1].dispatchEvent(click), false);
  assert.equal(doc.querySelector('.site-header').dataset.navOpen, 'false');
  assert.deepEqual(destinations, [], 'leave only after menu animation finishes');
  links[2].dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  frames.splice(0).forEach(finish => finish());
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(destinations, ['https://bloomclient.org/changelog/']);
  stop(); dom.window.close();
});

test("menu preserves modified clicks, anchors, external links, downloads and reduced motion", () => {
  const dom = new JSDOM(markup, { url: 'https://bloomclient.org/' });
  const preference = { matches: false, addEventListener() {}, removeEventListener() {} };
  dom.window.matchMedia = () => preference;
  const stop = initializeHeaderMenu(dom.window.document, { navigate: () => assert.fail('native navigation must remain native') });
  const link = dom.window.document.querySelector('#primary-navigation a');
  const check = (href, options = {}) => {
    link.href = href;
    const event = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true, ...options });
    link.dispatchEvent(event);
    assert.equal(event.defaultPrevented, false);
  };
  // Suppress jsdom's real navigation after inspecting the handler's default state.
  dom.window.document.addEventListener('click', event => { queueMicrotask(() => event.preventDefault()); });
  check('/changelog/', { ctrlKey: true });
  check('/changelog/', { metaKey: true });
  check('/changelog/', { shiftKey: true });
  check('/changelog/', { button: 1 });
  check('/#features');
  check('https://example.com/');
  link.target = '_blank'; check('/changelog/'); link.target = '';
  link.download = 'file'; check('/changelog/'); link.removeAttribute('download');
  preference.matches = true; check('/changelog/');
  stop(); dom.window.close();
});

test("hamburger hides links and supports keyboard, Escape and outside dismissal", () => {
  const dom = new JSDOM(markup);
  dom.window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
  const doc = dom.window.document;
  const stop = initializeHeaderMenu(doc);
  const button = doc.querySelector('.navigation-toggle');
  const nav = doc.querySelector('#primary-navigation');
  assert.equal(nav.hidden, true);
  assert.equal(nav.inert, true);
  button.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  assert.equal(nav.hidden, false);
  assert.equal(doc.activeElement, nav.querySelector('a'));
  doc.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(nav.hidden, true);
  assert.equal(doc.activeElement, button);
  button.click();
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  doc.body.click();
  assert.equal(nav.hidden, true);
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  stop(); dom.window.close();
});

test("rapid hamburger toggles cannot let an old close hide a reopened menu", async () => {
  const dom = new JSDOM(markup);
  const doc = dom.window.document;
  const finishes = [];
  const stop = initializeHeaderMenu(doc, { animateElement() {
    let finish;
    const playback = new Promise(resolve => { finish = resolve; });
    playback.cancel = () => {};
    finishes.push(finish);
    return playback;
  } });
  const button = doc.querySelector('.navigation-toggle');
  button.click(); button.click(); button.click();
  finishes.slice(0, 6).forEach(finish => finish());
  await new Promise(resolve => setTimeout(resolve, 0));
  const nav = doc.querySelector('#primary-navigation');
  assert.equal(nav.hidden, false);
  assert.equal(nav.inert, false);
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  finishes.forEach(finish => finish());
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(nav.hidden, false);
  stop(); dom.window.close();
});
function setup({ reducedMotion = false, fine = true } = {}) {
  const dom = new JSDOM(markup, { url: "https://bloomclient.org/" });
  const doc = dom.window.document;
  const reduced = new dom.window.EventTarget(); reduced.matches = reducedMotion;
  const pointer = new dom.window.EventTarget(); pointer.matches = fine;
  dom.window.matchMedia = (query) => query.includes("reduced-motion") ? reduced : pointer;
  const style = doc.createElement("style");
  style.textContent = '.nav-title-roll{transform:translateY(0)}[data-preview="true"] .nav-title-roll{transform:translateY(-25px)}';
  doc.head.append(style);
  const calls = [];
  const stop = initializeHeaderRail(doc, { animateElement(element, properties) {
    const call = { element, properties, canceled: false }; calls.push(call);
    return { cancel() { call.canceled = true; }, then() {} };
  } });
  const nav = doc.querySelector('nav[aria-label="Primary navigation"]');
  const links = [...nav.querySelectorAll("a")];
  const enter = (link, pointerType = "mouse") => {
    const event = new dom.window.Event("pointerenter");
    Object.defineProperty(event, "pointerType", { value: pointerType });
    link.dispatchEvent(event);
  };
  return { dom, doc, nav, links, enter, calls, stop, reduced, pointer };
}

test("corner links retain one accessible name and native destinations", () => {
  const app = setup();
  assert.deepEqual(app.links.map(link => link.getAttribute("aria-label")), ["Home", "Changelog", "Tickets", "Team", "Community"]);
  assert.deepEqual(app.links.map(link => link.getAttribute("href")), ["/", "/changelog/", "/tickets/", "/team/", "/community/"]);
  for (const link of app.links) {
    assert.equal(link.querySelector(".nav-title-window").getAttribute("aria-hidden"), "true");
    const click = new app.dom.window.MouseEvent("click", { cancelable: true, ctrlKey: true });
    assert.equal(link.dispatchEvent(click), true, "the enhancement never captures navigation");
  }
  assert.equal(app.calls.length, 0, "no initial entrance animation");
  app.stop(); app.dom.window.close();
});

test("hover and keyboard previews preserve current route and fixed focus", () => {
  const app = setup();
  app.enter(app.links[2]);
  assert.equal(app.links[2].dataset.preview, "true");
  assert.equal(app.links[0].dataset.preview, "false", "the current page stays still");
  assert.equal(app.links[0].getAttribute("aria-current"), "page");
  assert.equal(app.links[2].hasAttribute("aria-current"), false);
  app.links[1].focus();
  app.enter(app.links[4]);
  assert.equal(app.links[4].dataset.preview, "true", "hover affects only the pointer target");
  assert.equal(app.doc.activeElement, app.links[1]);
  app.nav.dispatchEvent(new app.dom.window.Event("pointerleave"));
  assert.equal(app.links[1].dataset.preview, "true");
  app.doc.querySelector(".brand").focus();
  assert.ok(app.links.every(link => link.dataset.preview === "false"), "leaving never rolls the selected page");
  app.stop(); app.dom.window.close();
});

test("touch does not arm navigation and reduced motion cancels interrupted rolls", () => {
  const app = setup();
  app.enter(app.links[3], "touch");
  assert.equal(app.links[0].dataset.preview, "false");
  app.enter(app.links[1]);
  assert.ok(app.calls.length > 0);
  const previous = [...app.calls];
  app.enter(app.links[2]);
  assert.ok(previous.every(call => call.canceled), "rapid changes cancel previous effects");
  app.reduced.matches = true;
  app.reduced.dispatchEvent(new app.dom.window.Event("change"));
  assert.ok(app.calls.every(call => call.canceled));
  const count = app.calls.length;
  app.enter(app.links[4]);
  assert.equal(app.links[4].dataset.preview, "true");
  assert.equal(app.calls.length, count, "reduced motion changes the state immediately");
  app.stop(); app.dom.window.close();
});

test("completed animations release inline frames so later states and breakpoints remain authoritative", async () => {
  const app = setup();
  app.stop();
  const finishes = [];
  const stop = initializeHeaderRail(app.doc, { animateElement(element) {
    let finish;
    const promise = new Promise(resolve => { finish = resolve; });
    finishes.push(() => { element.style.transform = "translateY(-25px)"; element.style.opacity = "0"; finish(); });
    promise.cancel = () => {};
    return promise;
  } });
  app.enter(app.links[1]);
  finishes.forEach(finish => finish());
  await new Promise(resolve => setTimeout(resolve, 0));
  for (const element of app.nav.querySelectorAll('.nav-title-roll, .nav-destination, .nav-drawer-face, .nav-drawer-arrow')) {
    assert.equal(element.style.transform, "");
    assert.equal(element.style.opacity, "");
  }
  app.nav.dispatchEvent(new app.dom.window.Event('pointerleave'));
  assert.equal(app.links[0].dataset.preview, "false");
  stop(); app.dom.window.close();
});
