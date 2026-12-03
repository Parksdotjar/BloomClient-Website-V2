import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import test from "node:test";
import { JSDOM } from "jsdom";
import { projectRoutes } from "../scripts/project-routes.mjs";
import { metadataTags, siteMetadata } from "../scripts/site-metadata.mjs";
import { createAccountMenuMotion } from "../src/account-menu-motion.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const parse = (html) => new JSDOM(html).window.document;
const pagePaths = ["index.html", "changelog/index.html", "tickets/index.html", "team/index.html", "community/index.html", "signin/index.html", "connect/index.html", "connect/connected/index.html", "dashboard/index.html", "owner/index.html", "privacypolicy/index.html", "tos/index.html", "admin-connect/index.html"];

test("Discord verification waits for consent on a fresh link and completes after consented sign-in", async () => {
  const [html, source, community] = await Promise.all([
    read("discord/verify/index.html"), read("src/discord-verification.js"), read("community/index.html"),
  ]);
  assert.ok(parse(community).querySelector('a[href="https://delightproductions.org/discord/verify/"]'));
  for (const returning of [false, true]) {
    const token = "a".repeat(43);
    const dom = new JSDOM(html, {
      runScripts: "outside-only", url: "https://delightproductions.org/discord/verify/" + (returning ? "" : "#" + token),
    });
    const { window } = dom;
    if (returning) window.sessionStorage.setItem("delight.editors.verification", token);
    const actions = [];
    window.fetch = async (url) => {
      const action = url.split("/").at(-1);
      actions.push(action);
      return {
        ok: true, json: async () => action === "status"
          ? { linked: false, accountName: "Delight User" }
          : { name: "discord-editor", linked: true, member: true },
      };
    };
    await window.eval(source);
    assert.equal(window.location.hash, "");
    assert.deepEqual(actions, returning ? ["status", "inspect", "link"] : ["status", "inspect"]);
    assert.equal(window.document.querySelector("[data-approval]").hidden, returning);
    assert.equal(window.document.querySelector("[data-complete]").hidden, !returning);
    if (returning) {
      assert.match(window.document.querySelector("[data-complete-copy]").textContent, /Member role is active/);
      assert.equal(window.document.querySelector("[data-complete] a").getAttribute("href"), "/dashboard/#connections");
    } else {
      assert.equal(window.document.querySelector("[data-account-name]").textContent, "Delight User");
      assert.match(window.document.querySelector("[data-connection-detail]").textContent, /Discord account discord-editor/);
    }
    window.close();
  }
});

test("Dashboard Connections shows the Discord divider and row only for a linked account", async () => {
  const [html, source] = await Promise.all([
    read("dashboard/index.html"), read("public/editors-discord-connection.js"),
  ]);
  for (const host of ["delightproductions.org", "bloomclient.org"]) {
    const dom = new JSDOM(html, {
      runScripts: "outside-only", pretendToBeVisual: true, url: "https://" + host + "/dashboard/#connections",
    });
    const { window } = dom;
    const row = window.document.querySelector("[data-editors-connection]");
    assert.equal(row.hidden, true);
    let linked = false;
    window.fetch = async () => ({
      ok: true, json: async () => ({ linked, name: "discord-editor", member: null }),
    });
    const showConnections = async () => {
      row.closest("[data-dashboard-view]").hidden = false;
      window.document.dispatchEvent(new window.CustomEvent("bloom:dashboard-view"));
      await new Promise((resolve) => setImmediate(resolve));
    };
    window.eval(source);
    await showConnections();
    assert.equal(row.hidden, true);
    linked = true;
    await showConnections();
    assert.equal(row.hidden, false);
    assert.equal(row.querySelector("[data-editors-connection-name]").textContent, "Discord · discord-editor");
    assert.equal(row.querySelector("[data-editors-connection-manage]").textContent, host === "bloomclient.org" ? "Open Discord" : "Manage");
    linked = false;
    await showConnections();
    assert.equal(row.hidden, true);
    assert.equal(row.querySelector("[data-editors-connection-name]").textContent, "");
    window.close();
  }
});

test("launcher links, canonical metadata and the sitemap use the Delight Launcher address", async () => {
  const base = "/projects/delight-launcher/";
  const origin = "https://delightproductions.org";
  const home = parse(await read("index.html"));
  assert.ok(home.querySelector(`a.catalog-card[href="${base}"]`));
  const launcher = await read("projects/delight-launcher/index.html");
  const markup = projectRoutes().transformIndexHtml.handler(launcher, { path: base });
  const navigation = parse(markup);
  const files = new Map();
  siteMetadata().generateBundle.call({ emitFile: ({ fileName, source }) => files.set(fileName, source) });
  const sitemap = files.get("sitemap.xml");
  assert.doesNotMatch(sitemap, /projects\/bloom-client/);
  for (const section of ["", "changelog/", "tickets/", "team/", "community/"]) {
    const url = origin + base + section;
    assert.ok(navigation.querySelector(`a[href="${base}${section}"]`), url);
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), url);
    const tags = metadataTags(section ? "/" + section : base);
    assert.equal(tags.find(tag => tag.attrs.rel === "canonical").attrs.href, url);
    assert.equal(tags.find(tag => tag.attrs.property === "og:url").attrs.content, url);
  }
});

test("old launcher bookmarks redirect permanently in development and preview", async t => {
  const query = "?tag=a%2Bb&tag=c";
  for (const hook of ["configureServer", "configurePreviewServer"]) {
    const stack = [];
    projectRoutes()[hook]({ middlewares: { use: handler => stack.push(handler) } });
    const server = createServer((req, res) => {
      let i = 0;
      function next() {
        if (i < stack.length) return stack[i++](req, res, next);
        res.writeHead(404).end();
      }
      next();
    });
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const origin = `http://127.0.0.1:${server.address().port}`;
    for (const section of ["", "/changelog", "/tickets", "/team", "/community"]) {
      for (const suffix of ["", "/", "/index.html"]) {
        const old = "/projects/bloom-client" + section + suffix + query;
        const method = suffix === "/index.html" ? "HEAD" : "GET";
        const response = await fetch(origin + old, { method, redirect: "manual" });
        assert.equal(response.status, 308, old);
        assert.equal(response.headers.get("location"), "/projects/delight-launcher" + section + "/" + query, old);
      }
    }
    for (const path of ["/projects/delight-launcher/", "/projects/bloom-client/unknown/"]) {
      assert.equal((await fetch(origin + path, { redirect: "manual" })).status, 404, path);
    }
  }
});

test("the homepage uses authentic Delight assets and factual content without embedded previews", async () => {
  const html = await read("projects/delight-launcher/index.html");
  const doc = parse(html);
  assert.ok(doc.querySelector('.brand img[src="/delight-logo.png"]'));
  assert.equal(doc.querySelector("h1").textContent.trim(), "Delight Launcher");
  const screenshot = doc.querySelector('.hero img[src="/client-home.png"]');
  assert.ok(screenshot);
  assert.ok(screenshot.getAttribute("alt").includes("Launcher Home"));
  assert.match(doc.querySelector(".hero .primary-action").getAttribute("href"), /^https:\/\/github\.com\/Parksdotjar\/BloomClient-V2\/releases\/download\/[^/]+\/[^/]+_x64-setup\.exe$/);
  assert.equal(doc.querySelector(".hero .source-action").getAttribute("href"), "https://github.com/Parksdotjar/BloomClient-V2");
  assert.match(doc.querySelector(".hero-summary").textContent, /Manage instances, install content, tune performance, and launch from one place\./);
  assert.equal(doc.querySelectorAll("iframe, [data-client-demo], [data-demo], .snippet-reset").length, 0);
  assert.doesNotMatch(html, /client-demo\.(?:js|css)|\/demo\/|Interactive preview|Reset \w+ preview/);
  assert.equal(doc.querySelector(".scroll-cue").getAttribute("href"), "#features");
  assert.ok(doc.getElementById("features"));
  const capabilities = [...doc.querySelectorAll("#features article h3")].map((item) => item.textContent.replace(/\s+/g, " ").trim());
  assert.equal(capabilities.length, 5);
  for (const capability of ["Instances", "Skins and cloaks", "File sync", "Screenshots"]) assert.ok(capabilities.includes(capability));
  assert.doesNotMatch(html, /#1|best launcher|level up|adventure|community chat|testimonial|Coming soon/i);
  assert.ok(doc.querySelector('[data-account-control] a[href="/signin/"]'));
  assert.doesNotMatch(html, /onclick=|javascript:/i);
});

test("the portfolio match uses local DM Sans and keeps presentation textures static", async () => {
  const [html, baseCss, portfolioCss, ...surfaceCss] = await Promise.all([
    read("projects/delight-launcher/index.html"), read("src/style.css"), read("src/portfolio.css"),
    read("src/portfolio-support.css"), read("src/portfolio-workspace.css"), read("src/portfolio-pages.css"),
    read("src/header-rail.css"),
  ]);
  const css = [baseCss, portfolioCss, ...surfaceCss].join("\n");
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /src="\/src\/account-header\.js"/);
  assert.doesNotMatch(css, /:hover[^}]*transform\s*:(?!\s*none\b)[^;}]+/s);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(css, /backdrop-filter|filter:\s*(?:blur|drop-shadow)\(|(?:box|text)-shadow\s*:(?!\s*none\b)[^;}]+/i);
  assert.match(css, /@import\s+["']@fontsource(?:-variable)?\/dm-sans(?:\/[^"']+)?["']/);
  assert.match(baseCss, /@import\s+["']\.\/portfolio\.css["']/);
  assert.doesNotMatch(css, /fonts\.googleapis|fonts\.gstatic|@import\s+["']https?:/);
  assert.doesNotMatch(css, /animation:[^;}]*infinite/);
  assert.doesNotMatch(portfolioCss, /@keyframes/);
  // Gradients draw the reference's fixed grids, dots, hatching and texture masks.
  // Their styles must not introduce motion, blur, or animated background positions.
  for (const block of portfolioCss.matchAll(/([^{}]+)\{([^{}]*gradient\([^{}]*)\}/g)) {
    assert.doesNotMatch(block[2], /animation\s*:(?!\s*none\b)[^;}]+/i);
    assert.doesNotMatch(block[2], /transition\s*:[^;}]*(?:\ball\b|background-position|transform)/i);
  }
  const pkg = JSON.parse(await read("package.json"));
  assert.equal(pkg.scripts.build, "vite build");
  assert.equal(pkg.scripts.predev, undefined);
});

test("dashboard keeps distinct labeled global navigation and account views", async () => {
  const doc = parse(await read("dashboard/index.html"));
  const globalNav = doc.querySelector('header nav[aria-label="Primary navigation"]');
  const accountNav = doc.querySelector('aside nav[aria-label="Account dashboard"]');
  assert.ok(globalNav);
  assert.ok(accountNav);
  assert.ok(!globalNav.contains(accountNav));
  const buttons = [...accountNav.querySelectorAll("button[data-view-target]")];
  assert.deepEqual(buttons.map((button) => button.dataset.viewTarget), ["overview", "profile", "connections", "accounts", "security", "tickets"]);
  for (const button of buttons) {
    assert.ok(button.textContent.trim(), "tabs retain visible text labels");
    assert.equal(button.type, "button");
    const view = doc.querySelector(`[data-dashboard-view="${button.dataset.viewTarget}"]`);
    assert.ok(view);
    const heading = doc.getElementById(view.getAttribute("aria-labelledby"));
    assert.ok(heading && view.contains(heading));
    assert.equal(heading.getAttribute("tabindex"), "-1", "view headings accept programmatic focus");
  }
});

test("account menu keeps capability-gated destinations and keyboard dismissal", async () => {
  const source = (await read("src/account-header.js")).replace(/^import[^\n]+;\r?$/gm, "");
  for (const owner of [false, true]) {
    const dom = new JSDOM('<body><div data-account-control></div></body>', { runScripts: "outside-only", url: "https://bloomclient.org/" });
    const { window } = dom;
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    window.createAccountMenuMotion = createAccountMenuMotion;
    window.getCachedAccountPreview = () => null;
    window.getAccount = async () => ({ user: { id: "fixture", name: "Fixture User", email: "fixture@example.test", image: "/fixture-profile.png" } });
    window.getAccountCapabilities = async () => ({ owner });
    window.safeAvatar = (image) => {
      const avatar = window.document.createElement("img");
      avatar.src = image;
      return avatar;
    };
    window.addAnotherAccount = () => {};
    window.signOutCurrentAccount = async () => {};
    window.eval(source);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const control = window.document.querySelector("[data-account-control]");
    const trigger = control.querySelector("button[aria-haspopup=menu]");
    const menu = control.querySelector("[role=menu]");
    assert.ok(trigger && menu);
    assert.equal(menu.hidden, true);
    assert.equal(Boolean(menu.querySelector('a[href="/owner/"]')), owner);
    assert.ok(menu.querySelector('a[href="/dashboard/"]'));
    assert.equal(menu.querySelector('[role="group"][aria-label="Dashboards"]').children.length, owner ? 2 : 1);
    assert.equal(menu.querySelector('[role="group"][aria-label="Account actions"]').children.length, 2);
    assert.equal(trigger.querySelector("img").getAttribute("src"), "/fixture-profile.png");
    trigger.click();
    assert.equal(menu.hidden, false);
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    window.document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    assert.equal(menu.hidden, true);
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
    assert.equal(window.document.activeElement, trigger);
    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    trigger.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    assert.equal(menu.hidden, false);
    assert.equal(window.document.activeElement, items[0]);
    items[0].dispatchEvent(new window.KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }));
    assert.equal(window.document.activeElement, items.at(-1));
    items.at(-1).dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    assert.equal(window.document.activeElement, items[0]);
    const outside = window.document.createElement("button");
    window.document.body.append(outside);
    outside.focus();
    assert.equal(menu.hidden, true);
    outside.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    assert.equal(window.document.activeElement, outside, "a closed menu never steals Escape focus");
    assert.equal(trigger.querySelector(".account-trigger-label").textContent, "Fixture User");
    trigger.click();
    window.dispatchEvent(new window.PageTransitionEvent('pageshow', { persisted: false }));
    assert.equal(menu.hidden, false, 'a late initial pageshow must not close an opened menu');
    window.dispatchEvent(new window.PageTransitionEvent('pageshow', { persisted: true }));
    assert.equal(menu.hidden, true, 'history restoration resets stale menu state');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    dom.window.close();
  }
});

test("account links finish the stack before handing off to the existing page transition", async () => {
  const source = (await read("src/account-header.js")).replace(/^import[^\n]+;\r?$/gm, "");
  const dom = new JSDOM('<body><div data-account-control></div></body>', { runScripts: "outside-only", url: "https://bloomclient.org/" });
  const { window } = dom, calls = [], destinations = [];
  window.getCachedAccountPreview = () => null;
  window.getAccount = async () => ({ user: { id: "fixture", name: "Fixture", email: "fixture@example.test" } });
  window.getAccountCapabilities = async () => ({ owner: true });
  window.safeAvatar = () => window.document.createElement("span");
  window.addAnotherAccount = () => {};
  window.signOutCurrentAccount = async () => {};
  window.bloomNavigate = href => destinations.push(href);
  window.createAccountMenuMotion = menu => createAccountMenuMotion(menu, { animateValue(from, to, options) {
    const call = { stop() {}, finish() { options.onUpdate(to); options.onComplete(); } };
    calls.push(call); return call;
  } });
  window.eval(source);
  await new Promise(resolve => setTimeout(resolve, 0));
  const doc = window.document, trigger = doc.querySelector('.account-trigger'), menu = doc.querySelector('.account-menu');
  trigger.click(); calls[0].finish();
  const link = menu.querySelector('a[href="/dashboard/"]');
  const click = new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
  link.dispatchEvent(click);
  assert.equal(click.defaultPrevented, true);
  assert.deepEqual(destinations, []);
  assert.equal(menu.inert, true); assert.equal(menu.hidden, false);
  trigger.click();
  assert.equal(trigger.getAttribute('aria-expanded'), 'false', 'a committed navigation cannot reopen the outgoing menu');
  menu.querySelector('a[href="/owner/"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  calls[1].finish();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(menu.hidden, true);
  assert.deepEqual(destinations, ['https://bloomclient.org/dashboard/']);
  window.close();
});

test("sign in and dashboard expose real account controls", async () => {
  const [signin, dashboard, authScript, dashboardScript, notificationScript] = await Promise.all([
    read("signin/index.html"),
    read("dashboard/index.html"),
    read("src/auth-client.js"),
    read("src/dashboard.js"),
    read("src/notification-bar.js"),
  ]);
  assert.match(signin, /data-provider="google"/);
  assert.match(signin, /data-provider="github"/);
  assert.match(signin, /google-mark\.svg/);
  assert.match(signin, /github-mark\.svg/);
  assert.doesNotMatch(signin, /Account capabilities|Your Delight access|DELIGHT ACCOUNT/);
  assert.match(dashboard, /Connected accounts/);
  assert.match(dashboard, /class="site-header"/);
  assert.match(dashboard, /data-site-notification/);
  assert.match(dashboard, /data-view-target="overview"/);
  assert.doesNotMatch(dashboard, /dashboard-account-switcher|data-sidebar-account-menu/);
  assert.match(dashboard, /data-connection-help-popover/);
  assert.match(dashboard, /data-revoke-sessions/);
  assert.match(dashboard, /data-delete-account/);
  assert.match(dashboard, /data-view-target="tickets"/);
  assert.match(dashboard, /data-ticket-create-form/);
  assert.match(authScript, /createAuthClient/);
  assert.match(dashboardScript, /linkSocial/);
  assert.match(dashboardScript, /unlinkAccount/);
  assert.match(dashboardScript, /revokeOtherSessions/);
  assert.match(dashboardScript, /deleteUser/);
  assert.match(dashboardScript, /notify\("Profile saved\."\s*,\s*"success"\)/);
  assert.match(dashboardScript, /"info"/);
  assert.match(dashboardScript, /"error"/);
  assert.doesNotMatch(dashboard, /dashboard-notice|Return to website/);
  assert.doesNotMatch(dashboard, /dashboard-sidebar-title/);
  assert.doesNotMatch(dashboard, /dashboard-information|<span class="eyebrow">DASHBOARD/);
  assert.match(notificationScript, /3000/);
});

test("the top-level destinations are real standalone pages", async () => {
  const pages = await Promise.all(["changelog/index.html", "tickets/index.html", "team/index.html", "community/index.html"].map(read));
  assert.match(pages[0], /release-timeline/);
  assert.match(pages[1], /My Tickets/);
  assert.match(pages[2], /AI assists/i);
  assert.match(pages[3], /discord\.gg\/9GbQxVCBhX/);
  for (const page of pages) assert.match(page, /Primary navigation/);
});

test("team and community use real structured destinations", async () => {
  const [team, community] = await Promise.all([read("team/index.html"), read("community/index.html")]);
  assert.match(team, /class="team-owner"/);
  assert.match(team, /class="team-work-list"/);
  assert.match(team, /AI-assisted development/);
  assert.match(community, /class="community-routes"/);
  assert.match(community, /discord\.gg\/9GbQxVCBhX/);
  assert.match(community, /Parksdotjar\/BloomClient-V2/);
  assert.doesNotMatch(community, /TWITTER|Link pending/i);
});

test("signed-in account chrome hydrates without a Sign in flash", async () => {
  const [auth, header, css] = await Promise.all([read("src/auth-client.js"), read("src/account-header.js"), read("src/style.css")]);
  assert.match(auth, /bloom\.account-preview\.v1/);
  assert.match(auth, /cacheAccountPreview\(account\.user\)/);
  assert.match(header, /getCachedAccountPreview/);
  assert.match(header, /header-account-placeholder/);
  assert.match(css, /data-account-control[^}]*not\(\[data-account-ready\]\)[^}]*visibility:\s*hidden/s);
});

test("every page uses the supplied Delight wing favicon", async () => {
  const paths = ["index.html", "changelog/index.html", "tickets/index.html", "team/index.html", "community/index.html", "signin/index.html", "connect/index.html", "connect/connected/index.html", "dashboard/index.html", "owner/index.html", "privacypolicy/index.html", "tos/index.html"];
  const pages = await Promise.all(paths.map(read));
  for (const page of pages) assert.match(page, /href="\/delight-logo\.png" type="image\/png"/);
});

test("all website surfaces load the shared local UI layer before feature scripts", async () => {
  for (const path of pagePaths) {
    const doc = parse(await read(path));
    const scripts = [...doc.querySelectorAll('script[type="module"][src]')];
    assert.equal(scripts[0]?.getAttribute("src"), "/src/ui.js", `${path} initializes shared icons and motion first`);
    assert.ok(doc.querySelector('link[rel="stylesheet"][href="/src/style.css"]'), `${path} shares the design system`);
    const csp = doc.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute("content");
    assert.ok(csp?.includes("default-src 'self'"), `${path} retains same-origin defaults`);
    assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
    assert.equal(doc.querySelectorAll("iframe, [data-client-demo]").length, 0);
  }
});

test("native Social connection always requires explicit account approval", async () => {
  const [html, connected, script] = await Promise.all([read("connect/index.html"), read("connect/connected/index.html"), read("src/connect.js")]);
  assert.match(html, /Connect Delight Launcher/);
  assert.match(html, /data-connect-accounts/);
  assert.match(html, /data-connect-approve/);
  assert.match(script, /listDeviceSessions|getSavedAccounts/);
  assert.match(script, /multiSession\.setActive/);
  assert.match(script, /v1\/social\/native\/approve/);
  assert.match(script, /location\.replace\("\/connect\/connected\/"\)/);
  assert.match(connected, /Connected to Delight Launcher/);
  assert.match(connected, /return to Delight Launcher now/);
  assert.match(script, /location\.replace\(result\.callbackUrl\)/);
  assert.match(script, /native\/cancel/);
});

test("the changelog is a real filterable release timeline", async () => {
  const [html, script] = await Promise.all([read("changelog/index.html"), read("src/changelog.js")]);
  assert.match(html, /class="release-timeline"/);
  const entries = JSON.parse(await read("server/content/seed.json"));
  assert.equal(entries.length, 8);
  assert.equal(entries[0].version, "1.1.6");
  assert.equal(entries[0].date, "2026-10-08");
  assert.match(script, /EventSource/);
  assert.match(script, /v1\/content\/changelog/);
  assert.match(html, /Filter updates/);
  assert.match(html, /data-filter="new"/);
  assert.ok(entries.some(e => e.markdown.includes("## Fix")));
  assert.match(script, /aria-pressed/);
  assert.match(script, /group\.hidden/);
});

test("tickets are account-backed with a progressive real submission flow", async () => {
  const [html, script, legacy] = await Promise.all([read("tickets/index.html"), read("src/tickets.js"), read("src/support-redirect.js")]);
  const signedOut = parse(html).querySelector("[data-tickets-signed-out]");
  assert.equal(signedOut.querySelector("h2").textContent, "Sign in to use tickets");
  assert.equal(signedOut.querySelector("a").getAttribute("href"), "/signin/?returnTo=%2Ftickets%2F");
  assert.match(html, /No ticket history|data-public-ticket-list/);
  assert.match(html, /data-form-step="category"/);
  assert.match(html, /data-form-step="issue"/);
  assert.match(html, /data-form-step="details"/);
  assert.match(script, /listTickets/);
  assert.match(script, /createTicket/);
  assert.match(script, /Issue: \$\{data\.get\("issue"\)\}/);
  assert.match(script, /Cape or cloak is missing/);
  assert.match(legacy, /location\.replace/);
});

test("primary navigation uses Tickets instead of Support", async () => {
  const pages = await Promise.all(["projects/delight-launcher/index.html", "changelog/index.html", "dashboard/index.html", "owner/index.html", "team/index.html", "community/index.html"].map(read));
  for (const page of pages) {
    assert.match(page, /href="\/tickets\/"/);
    assert.doesNotMatch(page, />Support<\/a>/);
  }
});

test("tickets have real user and owner surfaces", async () => {
  const [owner, ownerScript, ticketsScript, api, header] = await Promise.all([
    read("owner/index.html"), read("src/owner.js"), read("src/dashboard-tickets.js"), read("src/tickets-api.js"), read("src/account-header.js"),
  ]);
  assert.match(owner, /data-owner-panel="tickets"/);
  assert.match(owner, /data-owner-ticket-list/);
  assert.match(ownerScript, /listOwnerTickets/);
  assert.match(ownerScript, /replyToTicket/);
  assert.match(ownerScript, /setTicketStatus/);
  assert.match(ticketsScript, /createTicket/);
  assert.match(ticketsScript, /replyToTicket/);
  assert.match(api, /v1\/account\/capabilities/);
  assert.match(header, /capabilities\.owner/);
  assert.match(header, /Owner dashboard/);
});

test("ticket conversations preserve labeled reply controls and message state hooks", async () => {
  const [dashboard, ownerScript, ticketsScript] = await Promise.all([read("dashboard/index.html"), read("src/owner.js"), read("src/dashboard-tickets.js")]);
  const doc = parse(dashboard);
  const thread = doc.querySelector("[data-ticket-thread]");
  assert.ok(thread.hidden, "conversation is hidden until a ticket is opened");
  assert.equal(thread.getAttribute("aria-live"), "polite");
  assert.ok(thread.querySelector("[data-ticket-subject]"));
  assert.ok(thread.querySelector("[data-ticket-status]"));
  assert.ok(thread.querySelector("[data-ticket-messages]"));
  assert.equal(thread.querySelector("[data-ticket-back]").getAttribute("aria-label"), "Back to tickets");
  const reply = thread.querySelector("form[data-ticket-reply-form]");
  const message = reply.elements.namedItem("message");
  assert.ok(message.required);
  assert.equal(message.maxLength, 5000);
  assert.ok(reply.querySelector(`label[for="${message.id}"]`)?.textContent.trim());
  assert.equal(reply.querySelector('button[aria-label="Send reply"]').type, "submit");
  assert.match(ownerScript, /aria-label\", \"Send reply/);
  assert.match(ticketsScript, /body\.textContent = message\.body/);
  assert.match(ticketsScript, /article\.dataset\.author = message\.authorRole/);
});

test("privacy and terms are complete standalone legal pages", async () => {
  const [home, signin, privacy, terms] = await Promise.all([
    read("projects/delight-launcher/index.html"),
    read("signin/index.html"),
    read("privacypolicy/index.html"),
    read("tos/index.html"),
  ]);
  assert.match(privacy, /Google user data/);
  assert.match(privacy, /encrypted at rest/);
  assert.match(privacy, /Retention and deletion/);
  assert.match(terms, /Acceptable use/);
  assert.match(terms, /MIT License/);
  assert.match(terms, /independent project/);
  assert.match(signin, /href="\/tos\/"/);
  assert.match(signin, /href="\/privacypolicy\/"/);
  assert.match(home, /href="\/privacypolicy\/"/);
});
