import {
  ArrowDown, ArrowLeftRight, ArrowUp, ArrowUpRight, Check, ChevronLeft,
  ChevronRight, FileText, Info, LayoutDashboard, Link, LogOut, MessageCircle,
  Monitor, Plus, Send, ShieldCheck, Ticket, UserRound, UsersRound,
} from "lucide";
import { animate } from "motion/mini";
import "./header-rail.js";
import "./header-menu.js";
import { initializeActionFill } from "./action-fill.js";
import { initializeDashboardTrace } from "./dashboard-trace.js";
import { initializeJumpFeedback } from "./jump-feedback.js";

// Only the icons used by Delight are bundled. Provider and product marks stay intact.
const icons = {
  "arrow-down": ArrowDown, "arrow-left-right": ArrowLeftRight, "arrow-up": ArrowUp,
  "arrow-up-right": ArrowUpRight, check: Check, "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight, "file-text": FileText, info: Info,
  "layout-dashboard": LayoutDashboard, link: Link, "log-out": LogOut,
  "message-circle": MessageCircle, monitor: Monitor, plus: Plus, send: Send,
  "shield-check": ShieldCheck, ticket: Ticket, "user-round": UserRound,
  "users-round": UsersRound,
};
const svgNS = "http://www.w3.org/2000/svg";

export function createIcon(name, doc = document) {
  const definition = icons[name];
  if (!definition) return null;
  const icon = doc.createElementNS(svgNS, "svg");
  const attrs = {
    viewBox: "0 0 24 24", width: "20", height: "20", fill: "none",
    stroke: "currentColor", "stroke-width": "1.7", "stroke-linecap": "round",
    "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false",
    "data-bloom-icon": name,
  };
  for (const [key, value] of Object.entries(attrs)) icon.setAttribute(key, value);
  for (const [tag, attributes] of definition) {
    const node = doc.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
    icon.append(node);
  }
  return icon;
}

const iconRules = [
  ['.site-header nav a[href*="features"] > svg', "monitor"],
  ['.site-header nav a[href="/changelog/"] > svg', "file-text"],
  ['.site-header nav a[href="/tickets/"] > svg', "ticket"],
  ['.site-header nav a[href="/team/"] > svg', "users-round"],
  ['.site-header nav a[href="/community/"] > svg', "message-circle"],
  ['[data-view-target="overview"] > svg, [data-owner-view="overview"] > svg', "layout-dashboard"],
  ['[data-view-target="profile"] > svg', "user-round"],
  ['[data-view-target="connections"] > svg, [data-view-target="connections"] .route-icon > svg', "link"],
  ['[data-view-target="accounts"] > svg, [data-view-target="accounts"] .route-icon > svg', "users-round"],
  ['[data-view-target="security"] > svg, [data-view-target="security"] .route-icon > svg', "shield-check"],
  ['[data-view-target="tickets"] > svg, [data-owner-view="tickets"] > svg', "ticket"],
  ['.dashboard-sidebar-actions [data-switch-account] > svg', "arrow-left-right"],
  ['[data-sign-out] > svg', "log-out"],
  ['.account-menu a[href="/dashboard/"] > svg', "layout-dashboard"],
  ['.account-menu a[href="/owner/"] > svg', "shield-check"],
  ['.auth-home > svg, [data-ticket-back] > svg, [data-cancel-ticket] > svg, .owner-sidebar .dashboard-sidebar-actions a > svg', "chevron-left"],
  ['.route-chevron, .public-ticket-chevron, .community-follow nav a > svg', "chevron-right"],
  ['.public-ticket-icon > svg', "ticket"],
  ['[aria-label="Send reply"] > svg, .ticket-detail-fields button[type="submit"] svg', "send"],
  ['.tickets-sent-icon > svg', "check"],
  ['.community-route-action > svg, .release-link > svg', "arrow-up-right"],
  ['.scroll-cue > svg', "arrow-down"],
  ['.team-ai-note > svg, [data-connection-help] > svg', "info"],
  ['[data-change-type="new"] > .change-symbol', "plus"],
  ['[data-change-type="improved"] > .change-symbol', "arrow-up"],
  ['[data-change-type="fixed"] > .change-symbol', "check"],
];

function matching(root, selector) {
  return [...(root.matches?.(selector) ? [root] : []), ...root.querySelectorAll(selector)];
}

function replaceIcon(element, name) {
  if (element.getAttribute("data-bloom-icon") === name) return;
  const icon = createIcon(name, element.ownerDocument);
  if (!icon) return;
  for (const name of ["class", "id", "width", "height"]) {
    if (element.hasAttribute(name)) icon.setAttribute(name, element.getAttribute(name));
  }
  element.replaceWith(icon);
}

export function enhanceIcons(root) {
  for (const [selector, name] of iconRules) {
    for (const element of matching(root, selector)) replaceIcon(element, name);
  }
  for (const element of matching(root, "[data-icon]")) replaceIcon(element, element.dataset.icon);
  for (const button of matching(root, '.account-menu button[role="menuitem"]')) {
    const name = button.textContent.trim() === "Switch account" ? "arrow-left-right"
      : button.textContent.trim() === "Sign out" ? "log-out" : null;
    const existing = button.querySelector("svg");
    if (name && existing) replaceIcon(existing, name);
  }
  for (const element of matching(root, ".ticket-row-arrow")) {
    if (element.querySelector("[data-bloom-icon]")) continue;
    element.replaceChildren(createIcon("chevron-right", element.ownerDocument));
  }
}

const panelSelector = [
  "[data-dashboard-view]", "[data-owner-panel]",
  "[data-ticket-home]", "[data-ticket-compose]", "[data-ticket-thread]",
  "[data-tickets-signed-out]", "[data-tickets-home]", "[data-tickets-create]",
  "[data-tickets-sent]", "[data-form-step]", "[data-connection-help-popover]",
].join(",");
const motionSelector = panelSelector;

/** Presentation only: hidden, focus, ARIA, and timings remain owned by each feature. */
export function initializeUI(doc, { animateElement = animate } = {}) {
  const stopActionFill = initializeActionFill(doc);
  const stopDashboardTrace = initializeDashboardTrace(doc, { animateElement });
  const stopJumpFeedback = initializeJumpFeedback(doc, { animateElement });
  const win = doc.defaultView;
  const preference = win.matchMedia?.("(prefers-reduced-motion: reduce)");
  const active = new Map();
  const state = new WeakMap();

  const currentState = (element) => element.hidden ? "hidden" : "visible";
  const cancel = (element) => {
    if (!active.has(element)) return;
    active.get(element)?.cancel();
    active.delete(element);
    element.style.removeProperty("opacity");
    element.style.removeProperty("transform");
  };
  const transition = (element) => {
    const next = currentState(element);
    const previous = state.get(element);
    state.set(element, next);
    if (next === previous) return;
    cancel(element);
    // Never animate initially visible content, hidden ancestors, or reduced motion.
    if (!previous || preference?.matches || element.closest("[hidden]") ||
      !element.isConnected || next !== "visible") return;
    const isMenu = element.matches("[data-connection-help-popover]");
    const properties = isMenu
      ? { opacity: [0, 1], transform: ["translateY(-4px)", "translateY(0px)"] }
      : { opacity: [0.65, 1] };
    const playback = animateElement(element, properties, {
      duration: isMenu ? 0.16 : 0.2,
      ease: [0.2, 0, 0, 1],
    });
    active.set(element, playback);
    // Remove completed effects so CSS remains authoritative. Never change hidden.
    Promise.resolve(playback).then(() => {
      if (active.get(element) === playback) cancel(element);
    }).catch(() => {});
  };
  const register = (root) => {
    // Pixel fill cells are inert presentation, not controls needing icon scans.
    if (root.closest?.(".action-fill-layer")) return;
    enhanceIcons(root);
    for (const element of matching(root, motionSelector)) {
      if (!state.has(element)) state.set(element, currentState(element));
    }
  };
  register(doc);
  const observer = new win.MutationObserver((records) => {
    const changed = new Set();
    for (const record of records) {
      if (record.type === "childList") {
        for (const node of record.addedNodes) if (node.nodeType === 1) register(node);
        for (const element of active.keys()) if (!element.isConnected) cancel(element);
      } else if (record.target.matches(motionSelector)) changed.add(record.target);
    }
    for (const element of changed) transition(element);
  });
  observer.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class"] });
  const onPreferenceChange = () => {
    if (preference.matches) for (const element of active.keys()) cancel(element);
  };
  preference?.addEventListener("change", onPreferenceChange);
  return () => {
    stopActionFill();
    stopDashboardTrace();
    stopJumpFeedback();
    observer.disconnect();
    preference?.removeEventListener("change", onPreferenceChange);
    for (const element of active.keys()) cancel(element);
  };
}

if (typeof document !== "undefined") initializeUI(document);
