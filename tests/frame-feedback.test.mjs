import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createNotifier } from '../src/notification-bar.js';
import { initializeDashboardTrace } from '../src/dashboard-trace.js';
import { initializeJumpFeedback } from '../src/jump-feedback.js';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));
function fixture(html, reduced = false, url = 'https://bloomclient.org/tos/') {
  const dom = new JSDOM(html, { url, pretendToBeVisual: true });
  const win = dom.window, doc = win.document;
  const preference = new win.EventTarget(); preference.matches = reduced;
  win.matchMedia = () => preference;
  const calls = [], timers = new Map(), frames = new Map(); let id = 0;
  win.setTimeout = callback => { timers.set(++id, callback); return id; };
  win.clearTimeout = key => timers.delete(key);
  win.requestAnimationFrame = callback => { frames.set(++id, callback); return id; };
  win.cancelAnimationFrame = key => frames.delete(key);
  const animateElement = (element, properties, options) => {
    let resolve;
    const playback = new Promise(done => { resolve = done; });
    const call = { element, properties, options, canceled: false, finish: () => resolve() };
    playback.cancel = () => { call.canceled = true; };
    calls.push(call); return playback;
  };
  const tick = collection => { const pending = [...collection.values()]; collection.clear(); pending.forEach(fn => fn()); };
  return { dom, win, doc, preference, calls, animateElement, timers, frame: () => tick(frames), expire: () => tick(timers) };
}

test('frame notifications retain one live region and stale exit cannot hide a newer message', async () => {
  const app = fixture('<div data-site-notification hidden><span></span></div>');
  const { doc, calls } = app, original = doc.querySelector('[data-site-notification]');
  const notifier = createNotifier(doc, app);
  notifier.notify('Saved.', 'success');
  assert.equal(doc.querySelector('[data-site-notification]'), original);
  assert.equal(original.parentElement.className, 'notification-frame');
  assert.equal(original.getAttribute('role'), 'status');
  assert.equal(original.hidden, false);
  app.expire();
  const oldExit = calls.at(-1);
  notifier.notify('<img src=x onerror=alert(1)> could not be saved.', 'error');
  assert.equal(oldExit.canceled, true);
  assert.equal(original.getAttribute('role'), 'alert');
  assert.equal(original.querySelector('img'), null, 'messages remain plain text');
  oldExit.finish(); await flush();
  assert.equal(original.hidden, false);
  assert.match(original.textContent, /could not be saved/);
  assert.equal(app.timers.size, 1);
  app.expire(); calls.at(-1).finish(); await flush();
  assert.equal(original.hidden, true);
  assert.equal(original.textContent, '');
  notifier.dispose(); assert.equal(doc.querySelector('.notification-frame'), null);
  app.dom.window.close();
});

test('reduced-motion notifications settle immediately and cancel an in-flight exit', () => {
  const app = fixture('', true), notifier = createNotifier(app.doc, app);
  notifier.notify('Copied.'); assert.equal(app.calls.length, 0);
  app.expire(); assert.equal(app.doc.querySelector('[data-site-notification]').hidden, true);
  app.preference.matches = false; notifier.notify('Saved.'); app.expire();
  app.preference.matches = true; app.preference.dispatchEvent(new app.win.Event('change'));
  assert.ok(app.calls.every(call => call.canceled));
  assert.equal(app.doc.querySelector('[data-site-notification]').hidden, true);
  notifier.dispose(); app.dom.window.close();
});

function dashboard(owner = false) {
  const attr = owner ? 'data-owner-panel' : 'data-dashboard-view';
  const app = fixture(`<div class="dashboard-workspace"><aside class="dashboard-sidebar"><nav><button class="active">Overview</button><button>Profile</button><button>Tickets</button></nav></aside><main>${['Overview', 'Profile', 'Tickets'].map((name, index) => `<section ${attr}="${name}" ${index ? 'hidden' : ''}><header class="dashboard-heading"><h1 tabindex="-1">${name}</h1></header></section>`).join('')}</main></div>`);
  const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
  app.doc.querySelector('.dashboard-workspace').getBoundingClientRect = () => rect(50, 100, 1100, 700);
  app.doc.querySelector('.dashboard-sidebar').getBoundingClientRect = () => rect(50, 100, 210, 700);
  const buttons = [...app.doc.querySelectorAll('button')], panels = [...app.doc.querySelectorAll('section')];
  buttons.forEach((button, index) => { button.getBoundingClientRect = () => rect(70, 140 + index * 44, 150, 38); });
  app.doc.querySelectorAll('.dashboard-heading').forEach(heading => { heading.getBoundingClientRect = () => rect(300, 140, 750, 90); });
  app.select = index => {
    buttons.forEach((button, i) => button.classList.toggle('active', i === index));
    panels.forEach((panel, i) => { panel.hidden = i !== index; });
  };
  return app;
}

for (const owner of [false, true]) test(`${owner ? 'owner' : 'account'} trace follows selection in phases and discards interrupted connectors`, async () => {
  const app = dashboard(owner), stop = initializeDashboardTrace(app.doc, app);
  assert.equal(app.calls.length, 0, 'no initial entrance');
  app.select(1); await flush();
  assert.equal(app.calls.length, 1); assert.equal(app.calls[0].element.className, 'dashboard-trace-marker');
  app.calls[0].finish(); await flush();
  assert.equal(app.calls[1].element.tagName, 'path');
  const stale = app.calls[1]; app.select(2); await flush();
  assert.equal(stale.canceled, true); stale.finish(); await flush();
  assert.equal(app.calls.length, 3, 'stale connector cannot start its fade');
  app.calls[2].finish(); await flush(); app.calls[3].finish(); await flush();
  assert.equal(app.calls[4].element.classList.contains('dashboard-trace-line'), true);
  assert.equal(app.win.location.hash, '', 'presentation never writes navigation');
  assert.equal(app.doc.activeElement, app.doc.body, 'presentation never takes focus');
  stop(); assert.equal(app.doc.querySelector('.dashboard-trace-marker'), null);
  app.dom.window.close();
});

test('dashboard trace initializes after a page transition and adapts without motion on resize/reduced motion', async () => {
  const app = dashboard(); app.doc.documentElement.dataset.bloomNavigation = 'incoming';
  const stop = initializeDashboardTrace(app.doc, app);
  assert.equal(app.doc.querySelector('.dashboard-trace-marker').hidden, true);
  delete app.doc.documentElement.dataset.bloomNavigation;
  app.doc.dispatchEvent(new app.win.Event('bloom:navigation-settled'));
  assert.equal(app.doc.querySelector('.dashboard-trace-marker').hidden, false);
  app.win.innerWidth = 390; app.win.dispatchEvent(new app.win.Event('resize'));
  assert.equal(app.doc.querySelector('.dashboard-trace-marker').style.width, '150px');
  app.preference.matches = true; app.select(1); await flush();
  assert.equal(app.calls.length, 0);
  stop(); app.dom.window.close();
});

function legal(reduced = false) {
  const app = fixture('<aside><a href="#one">One</a><a href="#two">Two</a></aside><article class="legal-document"><section id="one"><h2>First section</h2></section><section id="two"><h2>Second section</h2></section></article>', reduced);
  Object.defineProperty(app.doc.body, 'clientWidth', { value: 1180 });
  app.doc.querySelectorAll('h2').forEach((heading, index) => { heading.getBoundingClientRect = () => ({ left: 100, top: 200 + index * 100, width: 250, height: 30 }); });
  app.jump = id => { app.win.history.replaceState(null, '', '#' + id); app.win.dispatchEvent(new app.win.Event('hashchange')); app.frame(); };
  return app;
}

test('jump feedback follows the landed heading and rapid jumps cannot clear the new brackets', async () => {
  const app = legal(), stop = initializeJumpFeedback(app.doc, app);
  app.jump('one'); assert.equal(app.calls.length, 2);
  const bracket = app.doc.querySelector('.jump-feedback'), previous = app.calls.slice();
  app.jump('two'); assert.equal(bracket.style.top, '293px');
  assert.ok(previous.every(call => call.canceled));
  previous.forEach(call => call.finish()); await flush();
  assert.equal(bracket.hidden, false);
  assert.equal(app.doc.activeElement, app.doc.body);
  assert.equal(app.win.location.hash, '#two');
  app.calls.slice(2).forEach(call => call.finish()); await flush(); assert.equal(bracket.hidden, true);
  stop(); app.dom.window.close();
});

test('jump feedback respects reduced motion, native links, hidden targets and navigation boundaries', () => {
  const app = legal(true), stop = initializeJumpFeedback(app.doc, app);
  app.jump('one'); const bracket = app.doc.querySelector('.jump-feedback');
  assert.equal(app.calls.length, 0); assert.equal(bracket.hidden, false);
  app.expire(); assert.equal(bracket.hidden, true);
  const event = new app.win.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
  app.doc.querySelector('a').dispatchEvent(event); app.frame();
  assert.equal(event.defaultPrevented, false); assert.equal(bracket.hidden, true);
  app.doc.querySelector('#two').hidden = true; app.jump('two'); assert.equal(bracket.hidden, true);
  app.doc.documentElement.dataset.bloomNavigation = 'incoming'; app.jump('one'); assert.equal(bracket.hidden, true);
  delete app.doc.documentElement.dataset.bloomNavigation;
  app.doc.dispatchEvent(new app.win.Event('bloom:navigation-settled')); app.frame(); assert.equal(bracket.hidden, false);
  app.win.dispatchEvent(new app.win.Event('resize')); assert.equal(bracket.hidden, true);
  stop(); app.dom.window.close();
});

test('release brackets wait for the changelog arrival signal instead of copy-link hashes', () => {
  const app = fixture('<div class="release-timeline"><article id="release-one" data-release><h2>Version 1</h2></article></div>', true, 'https://bloomclient.org/changelog/#release-one');
  const stop = initializeJumpFeedback(app.doc, app); app.frame();
  const bracket = app.doc.querySelector('.jump-feedback'); assert.equal(bracket.hidden, true);
  app.doc.dispatchEvent(new app.win.CustomEvent('bloom:anchor-arrived', { detail: { heading: app.doc.querySelector('h2') } }));
  app.frame(); assert.equal(bracket.hidden, false);
  stop(); app.dom.window.close();
});
