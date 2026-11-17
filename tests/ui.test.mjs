import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createIcon, enhanceIcons, initializeUI } from "../src/ui.js";
import { createAccountMenuMotion } from "../src/account-menu-motion.js";

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
function fixture(markup, reduced = false) {
  const dom = new JSDOM(`<body>${markup}</body>`);
  const preference = new dom.window.EventTarget();
  preference.matches = reduced;
  dom.window.matchMedia = () => preference;
  const calls = [];
  const stop = initializeUI(dom.window.document, {
    animateElement(element, properties, options) {
      const call = { element, properties, options, canceled: false };
      calls.push(call);
      return { cancel() { call.canceled = true; }, then() {} };
    },
  });
  return { dom, doc: dom.window.document, preference, calls, stop };
}

test("library icons preserve controls, listeners, and authentic provider marks", () => {
  const dom = new JSDOM(`<body><header class="site-header"><nav><a href="/tickets/"><svg class="nav-icon"><path /></svg>Tickets</a></nav></header><button data-provider="google"><img src="/google-mark.svg" alt="Google" /></button></body>`);
  const doc = dom.window.document;
  const link = doc.querySelector("a");
  let clicks = 0;
  link.addEventListener("click", (event) => { event.preventDefault(); clicks++; });
  const mark = doc.querySelector("img");
  enhanceIcons(doc);
  const svg = link.querySelector("svg");
  assert.equal(svg.dataset.bloomIcon, "ticket");
  assert.equal(svg.getAttribute("class"), "nav-icon");
  assert.equal(svg.getAttribute("aria-hidden"), "true");
  assert.ok(svg.querySelectorAll("path").length > 1);
  assert.equal(doc.querySelector("img"), mark);
  link.click();
  assert.equal(clicks, 1);
  enhanceIcons(doc);
  assert.equal(link.querySelector("svg"), svg, "enhancement is idempotent");
  assert.equal(createIcon("<img onerror=alert(1)>", doc), null);
  dom.window.close();
});

test("dynamic reply icons and ticket arrows are enhanced without touching message content", async () => {
  const app = fixture('<div data-ticket-messages><p>Ordinary message text.</p></div>');
  const button = app.doc.createElement("button");
  button.setAttribute("aria-label", "Send reply");
  button.append(app.doc.createElementNS("http://www.w3.org/2000/svg", "svg"));
  app.doc.body.append(button);
  const arrow = app.doc.createElement("span");
  arrow.className = "ticket-row-arrow";
  arrow.textContent = "›";
  app.doc.body.append(arrow);
  await settle();
  assert.equal(button.querySelector("svg").dataset.bloomIcon, "send");
  assert.equal(arrow.querySelector("svg").dataset.bloomIcon, "chevron-right");
  assert.equal(app.doc.querySelector("p").textContent, "Ordinary message text.");
  assert.equal(app.calls.length, 0, "inserting content does not trigger a decorative reveal");
  app.stop();
  app.dom.window.close();
});

test("panel transitions do not delay hiding, change focus, or survive rapid switches", async () => {
  const app = fixture('<button id="trigger">Profile</button><section data-dashboard-view="profile" hidden><input /></section>');
  const panel = app.doc.querySelector("section");
  const input = app.doc.querySelector("input");
  panel.hidden = false;
  input.focus();
  await settle();
  assert.equal(app.calls.length, 1);
  assert.equal(app.doc.activeElement, input);
  assert.equal(app.calls[0].options.duration, 0.2);
  panel.hidden = true;
  assert.equal(panel.hidden, true);
  await settle();
  assert.equal(app.calls[0].canceled, true);
  panel.hidden = false;
  await settle();
  assert.equal(app.calls.length, 2);
  panel.remove();
  await settle();
  assert.equal(app.calls[1].canceled, true);
  app.stop();
  app.dom.window.close();
});

test("reduced motion bypasses transitions and cancels running animation when changed", async () => {
  const app = fixture('<div data-connection-help-popover hidden>Connection help</div>', true);
  const menu = app.doc.querySelector("[data-connection-help-popover]");
  menu.hidden = false;
  await settle();
  assert.equal(app.calls.length, 0);
  menu.hidden = true;
  await settle();
  app.preference.matches = false;
  menu.hidden = false;
  await settle();
  assert.equal(app.calls.length, 1);
  app.preference.matches = true;
  app.preference.dispatchEvent(new app.dom.window.Event("change"));
  assert.equal(app.calls[0].canceled, true);
  assert.equal(menu.hidden, false);
  app.stop();
  app.dom.window.close();
});

test("notifications own their frame effect without a competing panel animation", async () => {
  const app = fixture('<div data-site-notification hidden><span>Saved.</span></div>');
  const notice = app.doc.querySelector("[data-site-notification]");
  notice.hidden = false;
  await settle();
  assert.equal(app.calls.length, 0, "wait for the existing visible state");
  notice.classList.add("is-visible");
  await settle();
  notice.classList.replace("is-visible", "is-leaving");
  await settle();
  assert.equal(app.calls.length, 0);
  notice.classList.remove("is-leaving");
  await settle();
  notice.classList.add("is-visible");
  await settle();
  assert.equal(app.calls.length, 0);
  assert.equal(notice.hidden, false);
  app.stop();
  app.dom.window.close();
});

test("account stack reverses from its current frame and never hides a reopened menu", async () => {
  const app = fixture('<div class="account-menu" hidden><div>Identity</div><div>Dashboards</div><div>Account actions</div></div>');
  const menu = app.doc.querySelector('.account-menu');
  const calls = [];
  const motion = createAccountMenuMotion(menu, { animateValue(from, to, options) {
    const call = { from, to, options, stopped: false, stop() { this.stopped = true; }, finish() { options.onUpdate(to); options.onComplete(); } };
    calls.push(call); return call;
  } });
  motion.setOpen(true);
  assert.equal(menu.hidden, false);
  assert.equal(menu.inert, false);
  calls[0].options.onUpdate(.6);
  const frame = menu.style.transform;
  const groupOpacity = [...menu.children].map(e => Number(e.style.opacity));
  assert.ok(groupOpacity[0] > groupOpacity[1] && groupOpacity[1] > groupOpacity[2]);
  const closing = motion.setOpen(false);
  assert.equal(menu.style.transform, frame, 'closing starts from the displayed frame');
  assert.equal(calls[1].from, .6);
  assert.equal(menu.hidden, false, 'the exit remains painted until it finishes');
  assert.equal(menu.inert, true, 'closing actions immediately leave the interaction tree');
  assert.equal(menu.getAttribute('aria-hidden'), 'true');
  calls[1].options.onUpdate(.25);
  const reopening = motion.setOpen(true);
  assert.equal(calls[2].from, .25);
  calls[0].finish(); calls[1].finish();
  await closing;
  assert.equal(menu.hidden, false);
  assert.equal(menu.inert, false);
  assert.equal(menu.getAttribute('aria-hidden'), null);
  calls[2].finish(); await reopening;
  assert.equal(menu.style.transform, '', 'finished effects release presentation styles');
  const lastClose = motion.setOpen(false);
  calls[3].finish(); await lastClose;
  assert.equal(menu.hidden, true);
  await settle();
  assert.equal(app.calls.length, 0, 'the shared panel animator does not also animate the account menu');
  motion.dispose(); app.stop(); app.dom.window.close();
});

test("account stack settles immediately for reduced motion and resets before leaving the page", async () => {
  const app = fixture('<div class="account-menu" hidden><div>Identity</div><div>Actions</div></div>', true);
  const menu = app.doc.querySelector('.account-menu');
  const calls = [];
  const motion = createAccountMenuMotion(menu, { animateValue(from, to, options) {
    const call = { options, stopped: false, stop() { this.stopped = true; } }; calls.push(call); return call;
  } });
  await motion.setOpen(true); await motion.setOpen(false);
  assert.equal(calls.length, 0); assert.equal(menu.hidden, true);
  app.preference.matches = false;
  const opening = motion.setOpen(true);
  calls[0].options.onUpdate(.5);
  app.preference.matches = true;
  app.preference.dispatchEvent(new app.dom.window.Event('change'));
  await opening;
  assert.equal(calls[0].stopped, true);
  assert.equal(menu.hidden, false); assert.equal(menu.style.opacity, '');
  app.dom.window.dispatchEvent(new app.dom.window.Event('pagehide'));
  assert.equal(menu.hidden, true); assert.equal(menu.inert, true);
  calls[0].options.onComplete(); assert.equal(menu.hidden, true);
  motion.dispose(); app.stop(); app.dom.window.close();
});
