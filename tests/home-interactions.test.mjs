import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { initializeHomeInteractions } from '../src/home-interactions.js';

function fixture(reduce = false) {
  const dom = new JSDOM(readFileSync(new URL('../projects/delight-launcher/index.html', import.meta.url), 'utf8'), { pretendToBeVisual: true, url: 'https://bloomclient.org/' });
  const win = dom.window, doc = win.document, preference = new win.EventTarget();
  preference.matches = reduce;
  win.matchMedia = query => query.includes('reduced-motion') ? preference : { matches: false };
  win.HTMLElement.prototype.getBoundingClientRect = function () { return { width: 10, height: this.matches('button') ? 80 : 40 }; };
  const calls = [];
  const animateValue = (from, to, options) => {
    const call = { from, to, options, stopped: false, stop() { this.stopped = true; }, at(value) { options.onUpdate(value); }, finish() { options.onUpdate(to); options.onComplete?.(); } };
    calls.push(call); return call;
  };
  const stop = initializeHomeInteractions(doc, { animateValue });
  const buttons = [...doc.querySelectorAll('.capability-toggle')];
  const move = (index, x, y, pointerType = 'mouse') => {
    const event = new win.MouseEvent('pointermove', { bubbles: true, clientX: x, clientY: y });
    Object.defineProperty(event, 'pointerType', { value: pointerType }); buttons[index].dispatchEvent(event);
  };
  return { dom, win, doc, calls, stop, buttons, move, preference };
}

test('Home expands one factual capability, preserves heading names and never changes document height', () => {
  const app = fixture(), { doc, buttons, calls } = app;
  const total = () => [...doc.querySelectorAll('.home-capabilities article')].reduce((n, row) => n + parseFloat(row.style.height), 0);
  const initial = total();
  assert.equal(calls.length, 0, 'no initial entrance');
  assert.equal(buttons[0].getAttribute('aria-expanded'), 'true');
  assert.equal(buttons[0].querySelector('.sr-only').textContent, 'Mods, packs and shaders');
  buttons[3].click();
  assert.equal(buttons.filter(button => button.getAttribute('aria-expanded') === 'true').length, 1);
  assert.equal(doc.querySelectorAll('.home-capabilities article p:not([hidden])').length, 1);
  calls.at(-1).at(.45); assert.ok(Math.abs(total() - initial) < .01);
  calls.forEach(call => call.finish()); assert.ok(Math.abs(total() - initial) < .01);
  assert.match(doc.querySelector('.home-capabilities article p:not([hidden])').textContent, /controls and server lists/);
  app.stop(); app.dom.window.close();
});

test('letter pressure travels from first to last and stale completions cannot overwrite rapid selection', () => {
  const app = fixture(), { buttons, calls } = app;
  buttons[1].click(); const firstSet = [...calls];
  firstSet.forEach(call => call.at(.18));
  const letters = [...buttons[1].querySelectorAll('.home-letter')];
  assert.ok(Number(letters[0].style.fontWeight) > Number(letters.at(-1).style.fontWeight));
  buttons[4].click(); const lastSet = calls.slice(firstSet.length);
  lastSet.forEach(call => call.finish()); firstSet.forEach(call => call.finish());
  assert.equal(buttons[4].getAttribute('aria-expanded'), 'true');
  assert.equal(buttons[1].getAttribute('aria-expanded'), 'false');
  assert.ok(firstSet.some(call => call.stopped));
  assert.equal(Number(letters[0].style.fontWeight), 550);
  app.stop(); app.dom.window.close();
});

test('moving row edges and touch scrolling never trigger new hover selections', () => {
  const app = fixture();
  app.move(1, 100, 120); assert.equal(app.buttons[1].getAttribute('aria-expanded'), 'true');
  app.move(2, 100, 120); assert.equal(app.buttons[1].getAttribute('aria-expanded'), 'true');
  app.move(3, 120, 140, 'touch'); assert.equal(app.buttons[1].getAttribute('aria-expanded'), 'true');
  app.buttons[3].click(); assert.equal(app.buttons[3].getAttribute('aria-expanded'), 'true');
  app.stop(); app.dom.window.close();
});

test('project details preserve native navigation and reduced motion cancels active jobs', () => {
  const app = fixture(), link = app.doc.querySelector('.home-project a');
  const enter = new app.win.MouseEvent('pointerenter'); Object.defineProperty(enter, 'pointerType', { value: 'mouse' });
  link.dispatchEvent(enter);
  assert.ok(app.calls.length > 0);
  app.preference.matches = true; app.preference.dispatchEvent(new app.win.Event('change'));
  assert.ok(app.calls.every(call => call.stopped));
  assert.equal(link.querySelector('.resource-details').getAttribute('aria-hidden'), 'false');
  assert.equal(link.getAttribute('href'), '/changelog/');
  const click = new app.win.MouseEvent('click', { cancelable: true, ctrlKey: true });
  link.addEventListener('click', event => { assert.equal(event.defaultPrevented, false); event.preventDefault(); }, { once: true });
  link.dispatchEvent(click);
  app.stop(); app.dom.window.close();
});

test('reduced-motion and keyboard activation show content immediately', () => {
  const app = fixture(true);
  app.buttons[2].focus(); app.buttons[2].click();
  assert.equal(app.calls.length, 0);
  assert.equal(app.doc.activeElement, app.buttons[2]);
  assert.equal(app.buttons[2].getAttribute('aria-expanded'), 'true');
  assert.equal(app.doc.getElementById(app.buttons[2].getAttribute('aria-controls')).hidden, false);
  app.stop(); app.dom.window.close();
});
