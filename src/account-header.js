import { addAnotherAccount, getAccount, getCachedAccountPreview, safeAvatar, signOutCurrentAccount } from "./auth-client.js";
import { getAccountCapabilities } from "./tickets-api.js";
import { createAccountMenuMotion } from "./account-menu-motion.js";

const control = document.querySelector("[data-account-control]");

const icon = (path) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.innerHTML = path;
  return svg;
};

const appendAccountIdentity = (element, user) => {
  const label = document.createElement("span");
  label.className = "account-trigger-label";
  label.textContent = user.name || "Account";
  const chevron = icon('<path d="m6 9 6 6 6-6"/>');
  chevron.classList.add("account-trigger-chevron");
  element.append(safeAvatar(user.image, user.name, user.email), label, chevron);
};

const renderSignIn = () => {
  const signIn = document.createElement("a");
  signIn.className = "header-signin";
  const updateDestination = () => {
    const here = location.pathname + location.search + location.hash;
    signIn.href = (/^\/(?:projects\/|replay\/|partners\/|@|dashboard\/partner\/)/.test(location.pathname)) ? "/signin/?returnTo=" + encodeURIComponent(here) : "/signin/";
  };
  updateDestination();
  window.addEventListener("delight:partner-location", updateDestination);
  signIn.textContent = "Sign in";
  control.className = "header-auth";
  control.replaceChildren(signIn);
  control.dataset.accountReady = "";
};

const cachedPreview = getCachedAccountPreview();
if (control && cachedPreview) {
  const preview = document.createElement("span");
  preview.className = "account-trigger account-trigger-preview";
  preview.setAttribute("aria-busy", "true");
  appendAccountIdentity(preview, cachedPreview);
  control.className = "header-account header-account-placeholder";
  control.replaceChildren(preview);
  control.dataset.accountReady = "";
}

async function renderAccountControl() {
  if (!control) return;
  let account = null;
  try { account = await getAccount(); } catch { control.dataset.unavailable = "true"; control.dataset.accountReady = ""; return; }
  if (!account) { renderSignIn(); return; }

  const { user } = account;

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "account-trigger";
  trigger.id = "header-account-trigger";
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-haspopup", "menu");
  trigger.setAttribute("aria-controls", "header-account-menu");
  trigger.setAttribute("aria-label", `Account menu for ${user.name || user.email || "Delight account"}`);
  appendAccountIdentity(trigger, user);

  const menu = document.createElement("div");
  menu.className = "account-menu";
  menu.id = "header-account-menu";
  menu.hidden = true;
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-labelledby", trigger.id);

  const identity = document.createElement("div");
  identity.className = "account-menu-identity";
  const name = document.createElement("strong");
  name.textContent = user.name || "Delight account";
  const email = document.createElement("span");
  email.textContent = user.email;
  identity.append(name, email);

  const destinations = document.createElement("div");
  destinations.className = "account-menu-group";
  destinations.setAttribute("role", "group");
  destinations.setAttribute("aria-label", "Dashboards");
  const sessionActions = document.createElement("div");
  sessionActions.className = "account-menu-group account-menu-session";
  sessionActions.setAttribute("role", "group");
  sessionActions.setAttribute("aria-label", "Account actions");

  const dashboard = document.createElement("a");
  dashboard.href = "/dashboard/";
  dashboard.setAttribute("role", "menuitem");
  dashboard.append(icon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'), "Dashboard");

  const capabilities = await getAccountCapabilities().catch(() => ({ owner: false }));
  const ownerDashboard = document.createElement("a");
  ownerDashboard.href = "/owner/";
  ownerDashboard.setAttribute("role", "menuitem");
  ownerDashboard.append(icon('<path d="M12 3 4 7v5c0 5 3.4 8.2 8 9 4.6-.8 8-4 8-9V7l-8-4Z"/><path d="M9 12h6M12 9v6"/>'), "Owner dashboard");

  const switchAccount = document.createElement("button");
  switchAccount.type = "button";
  switchAccount.setAttribute("role", "menuitem");
  switchAccount.append(icon('<path d="M7 7h11l-3-3m3 3-3 3M17 17H6l3 3m-3-3 3-3"/>'), "Switch account");
  switchAccount.addEventListener("click", async () => {
    await close();
    addAnotherAccount();
  });

  const signOut = document.createElement("button");
  signOut.type = "button";
  signOut.className = "account-menu-signout";
  signOut.setAttribute("role", "menuitem");
  signOut.append(icon('<path d="M10 17l5-5-5-5m5 5H3m12-9h5v18h-5"/>'), "Sign out");
  signOut.addEventListener("click", async () => {
    signOut.disabled = true;
    await close();
    await signOutCurrentAccount(user.id);
    location.assign("/");
  });

  destinations.append(dashboard);
  if (capabilities.owner) destinations.append(ownerDashboard);
  sessionActions.append(switchAccount, signOut);
  menu.append(identity, destinations, sessionActions);
  // Menu items are reached through the trigger and arrow keys, while Tab
  // continues to the surrounding page instead of traversing a second tab list.
  for (const item of menu.querySelectorAll('[role="menuitem"]')) item.tabIndex = -1;
  control.replaceChildren(trigger, menu);
  control.className = "header-account";
  control.dataset.accountReady = "";

  const motion = createAccountMenuMotion(menu);
  let navigating = false;

  const items = () => [...menu.querySelectorAll('[role="menuitem"]')]
    .filter((item) => !item.disabled && !item.hidden && item.getAttribute("aria-disabled") !== "true");
  const close = (restoreFocus = false) => {
    const wasOpen = trigger.getAttribute("aria-expanded") === "true";
    trigger.setAttribute("aria-expanded", "false");
    if (wasOpen && (restoreFocus || menu.contains(document.activeElement))) trigger.focus();
    return motion.setOpen(false);
  };
  const open = (last = false) => {
    if (navigating) return;
    trigger.setAttribute("aria-expanded", "true");
    motion.setOpen(true);
    const available = items();
    available[last ? available.length - 1 : 0]?.focus();
  };
  trigger.addEventListener("click", () => {
    if (trigger.getAttribute("aria-expanded") !== "true") open();
    else close();
  });
  trigger.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    open(event.key === "ArrowUp");
  });
  menu.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const available = items();
    if (!available.length) return;
    const current = available.indexOf(document.activeElement);
    const next = event.key === "Home" ? 0
      : event.key === "End" ? available.length - 1
      : current < 0 ? (event.key === "ArrowUp" ? available.length - 1 : 0)
      : (current + (event.key === "ArrowDown" ? 1 : -1) + available.length) % available.length;
    available[next].focus();
  });
  document.addEventListener("click", (event) => { if (!control.contains(event.target)) close(); });
  control.addEventListener("focusout", (event) => {
    if (!control.contains(event.relatedTarget)) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || trigger.getAttribute("aria-expanded") !== "true") return;
    event.preventDefault();
    close(true);
  });
  menu.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    const destination = new URL(link.href, document.baseURI);
    if (destination.origin !== location.origin || (destination.pathname === location.pathname && destination.search === location.search)) return;
    event.preventDefault();
    if (navigating) return;
    navigating = true;
    // Finish the stack before the unchanged page-transition system takes its snapshot.
    close().then(() => {
      if (window.bloomNavigate) window.bloomNavigate(destination.href);
      else location.assign(destination.href);
    });
  });
  window.addEventListener("pageshow", (event) => {
    navigating = false;
    if (!event.persisted) return;
    trigger.setAttribute("aria-expanded", "false");
    motion.setOpen(false, true);
  });
  document.addEventListener("bloom:navigation-settled", () => { navigating = false; });
}

renderAccountControl();
