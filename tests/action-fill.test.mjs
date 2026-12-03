import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { initializeActionFill } from "../src/action-fill.js";

function fixture({ reduced = false } = {}) {
  const dom = new JSDOM('<body><a class="cut-action" href="/installer.exe" download><span>Download</span><svg aria-hidden="true"></svg></a><button class="danger-button">Delete</button></body>');
  const doc = dom.window.document;
  const preference = new dom.window.EventTarget();
  preference.matches = reduced;
  const hover = new dom.window.EventTarget();
  hover.matches = true;
  dom.window.matchMedia = (query) => query.includes("reduced-motion") ? preference : hover;
  const calls = [];
  const stop = initializeActionFill(doc, { animateValue(from, to, options) {
    let finish;
    const call = { from, to, options, canceled: false, cancel() { this.canceled = true; }, then(resolve) { finish = resolve; }, finish() { finish?.(); }, sample(value) { options.onUpdate(value); } };
    calls.push(call);
    return call;
  } });
  const button = doc.querySelector("a");
  button.getBoundingClientRect = () => ({ left: 100, top: 50, width: 200, height: 46 });
  const pointer = (type, target = button, { x = 105, y = 60, pointerType = "mouse", relatedTarget = null } = {}) => {
    const event = new dom.window.MouseEvent(type, { bubbles: true, clientX: x, clientY: y, relatedTarget });
    Object.defineProperty(event, "pointerType", { value: pointerType });
    target.dispatchEvent(event);
  };
  return { dom, doc, button, calls, pointer, preference, stop };
}

test("fill starts at the pointer and leaves the original download and accessible label intact", () => {
  const app = fixture();
  let clicked = 0;
  app.button.addEventListener("click", (e) => { e.preventDefault(); clicked++; });
  const label = app.button.firstElementChild;
  app.pointer("pointerover");
  assert.equal(app.button.children.length, 2);
  assert.equal(app.calls[0].from, 0);
  assert.equal(app.calls[0].to, 1);
  app.calls[0].sample(0.5);
  assert.match(app.button.style.getPropertyValue("--fill-origin"), /^2.5% 21.739/);
  assert.equal(app.button.style.getPropertyValue("--fill-radius"), "50%");
  app.calls[0].sample(1);
  assert.equal(app.button.dataset.actionFill, "covered");
  assert.equal(app.button.firstElementChild, label);
  assert.equal(app.button.textContent, "Download");
  assert.equal(app.button.querySelector("svg").getAttribute("aria-hidden"), "true");
  assert.equal(app.button.getAttribute("href"), "/installer.exe");
  assert.ok(app.button.hasAttribute("download"));
  app.button.click();
  assert.equal(clicked, 1);
  app.pointer("pointerover", label, { relatedTarget: app.button });
  assert.equal(app.calls.length, 1, "crossing children does not restart the fill");
  app.stop(); app.dom.window.close();
});

test("rapid exit and re-entry reverse from the current fill without moving the origin", async () => {
  const app = fixture();
  app.pointer("pointerover");
  await Promise.resolve();
  const radius = () => app.button.style.getPropertyValue("--fill-radius");
  app.calls[0].sample(0.37);
  const originalCenter = app.button.style.getPropertyValue("--fill-origin");
  app.pointer("pointerout");
  app.pointer("pointerover", app.button, { x: 298 });
  assert.equal(app.calls.length, 3);
  assert.ok(app.calls[0].canceled && app.calls[1].canceled);
  assert.equal(app.button.style.getPropertyValue("--fill-origin"), originalCenter);
  assert.equal(app.calls[1].from, 0.37);
  assert.equal(app.calls[2].from, 0.37);
  app.calls[2].sample(0.6);
  const beforeStaleUpdate = radius();
  app.calls[0].sample(1);
  app.calls[0].finish();
  await Promise.resolve();
  assert.equal(app.calls[2].canceled, false, "old completion cannot cancel the new animation");
  assert.deepEqual(radius(), beforeStaleUpdate, "old update cannot repaint a new wave");
  app.stop(); app.dom.window.close();
});

test("the disk covers the farthest corner from any edge of the button", () => {
  const app = fixture();
  app.pointer("pointerover", app.button, { x: 100, y: 50 });
  app.calls[0].sample(1);
  assert.equal(app.button.style.getPropertyValue("--fill-origin"), "0% 0%");
  assert.equal(app.button.dataset.actionFill, "covered");
  app.pointer("pointerout");
  app.calls[1].sample(0);
  assert.equal(app.button.style.getPropertyValue("--fill-radius"), "0%");
  assert.equal(app.button.dataset.actionFill, "");
  app.stop(); app.dom.window.close();
});

test("dynamic send buttons retain form submission and reset when disabled", async () => {
  const app = fixture();
  const workspace = app.doc.createElement("main");
  workspace.className = "dashboard-main";
  workspace.innerHTML = '<form class="ticket-reply"><textarea name="message">Reply text</textarea><button type="submit" aria-label="Send reply"><svg></svg></button></form>';
  app.doc.body.append(workspace);
  const send = workspace.querySelector("button");
  send.getBoundingClientRect = () => ({ left: 0, top: 0, width: 42, height: 42 });
  let submits = 0;
  workspace.querySelector("form").addEventListener("submit", e => { e.preventDefault(); submits++; });
  app.pointer("pointerover", send);
  app.calls[0].sample(0.5);
  send.click();
  assert.equal(submits, 1);
  assert.equal(new app.dom.window.FormData(workspace.querySelector("form")).get("message"), "Reply text");
  send.disabled = true;
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(send.style.getPropertyValue("--fill-radius"), "0%");
  const count = app.calls.length;
  app.pointer("pointerover", send);
  assert.equal(app.calls.length, count);
  app.pointer("pointerover", app.doc.querySelector(".danger-button"));
  assert.equal(app.doc.querySelector(".danger-button[data-action-fill]"), null);
  app.stop(); app.dom.window.close();
});

test("keyboard uses the center; reduced motion is immediate and touch does not arm hover", () => {
  const app = fixture({ reduced: true });
  app.pointer("pointerover", app.button, { pointerType: "touch" });
  assert.equal(app.button.getAttribute("data-action-fill"), null);
  app.button.focus();
  assert.equal(app.button.style.getPropertyValue("--fill-origin"), "50% 50%");
  assert.equal(app.button.dataset.actionFill, "covered");
  assert.equal(app.calls.length, 0);
  app.button.blur();
  assert.equal(app.button.dataset.actionFill, "");
  app.stop(); app.dom.window.close();
});

test("plain-text buttons keep updated labels during hover and restore their text nodes on cleanup", async () => {
  const app = fixture();
  app.button.textContent = "Save";
  app.pointer("pointerover");
  assert.equal(app.button.querySelector("[data-fill-label]").textContent, "Save");
  app.button.textContent = "Saving…";
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(app.button.querySelector("[data-fill-label]").textContent, "Saving…");
  app.stop();
  assert.equal(app.button.firstChild.nodeType, 3);
  assert.equal(app.button.textContent, "Saving…");
  app.dom.window.close();
});
