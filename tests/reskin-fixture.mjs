// Loopback-only presentation fixture. No production requests or persistent data.
// Open /__fixture/?role=owner&scenario=full&to=/owner/ to select a session.
// Roles: guest, user, owner. Scenarios: full, empty, error, rate-limit.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { createContentApi } from "../server/content/api.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.BLOOM_FIXTURE_PORT || 4195);
const origin = `http://127.0.0.1:${port}`;
const db = new DatabaseSync(":memory:");
db.exec("CREATE TABLE user(id TEXT PRIMARY KEY); INSERT INTO user VALUES('owner')");
const content = createContentApi({
  database: db,
  siteOrigin: origin,
  env: { BLOOM_CONTENT_OWNER_USER_IDS: "owner" },
  auth: { api: { getSession: async ({ headers }) =>
    headers.get("cookie")?.includes("fixture=owner") ? { user: { id: "owner" } } : null } },
});
content.importEntries(JSON.parse(fs.readFileSync(path.join(root, "server/content/seed.json"))));

const stamp = "2026-11-09T15:15:00.000Z";
const users = {
  user: { id: "fixture-user", name: "Sample Member", email: "member@example.invalid", image: null, emailVerified: true, createdAt: stamp, updatedAt: stamp },
  owner: { id: "owner", name: "Sample Owner", email: "owner@example.invalid", image: process.env.BLOOM_FIXTURE_AVATAR || null, emailVerified: true, createdAt: stamp, updatedAt: stamp },
};
const seed = () => [
  { id: "fixture-1", category: "launcher", subject: "An instance does not open after updating", status: "waiting_on_support", createdAt: stamp, updatedAt: stamp, user: users.user },
  { id: "fixture-2", category: "cosmetics", subject: "A saved cloak is missing from my Locker", status: "waiting_on_user", createdAt: stamp, updatedAt: stamp, user: users.user },
  { id: "fixture-3", category: "technical", subject: "Shader settings reset when switching between two instances with separate configurations", status: "closed", createdAt: stamp, updatedAt: stamp, user: users.user },
];
let tickets = seed();
const messages = new Map();
const thread = (id) => {
  if (!messages.has(id)) messages.set(id, [
    { id: `${id}-1`, authorRole: "user", body: "I can reproduce this after selecting the instance and choosing Launch. The window closes before the game opens.\n\nExpected: the selected instance should open with its saved configuration.", createdAt: stamp },
    { id: `${id}-2`, authorRole: "owner", body: "Thanks for the details. Does the same instance open after restarting Bloom?", createdAt: stamp },
    { id: `${id}-3`, authorRole: "user", body: "Yes. Restarting lets it open once, but the next launch fails again.", createdAt: stamp },
  ]);
  return messages.get(id);
};
const json = (res, status, data) => { res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(data)); };
async function body(req) {
  let value = "";
  for await (const chunk of req) { value += chunk; if (value.length > 65536) throw new Error("Request too large"); }
  return value ? JSON.parse(value) : {};
}
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff" };

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin);
    const pathname = url.pathname;
    const cookies = Object.fromEntries((req.headers.cookie || "").split(";").map((part) => part.trim().split("=")));
    const role = ["user", "owner"].includes(cookies.fixture) ? cookies.fixture : "guest";
    const scenario = cookies.scenario || "full";
    const user = users[role];
    if (pathname === '/__fixture/social-card') {
      res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
      res.end(fs.readFileSync(path.join(root, 'scripts/social-card.html'))); return;
    }
    if (pathname === '/v1/content/changelog' && scenario === 'error') return json(res, 503, { error: 'fixture_service_unavailable' });
    if (pathname === '/v1/content/changelog' && scenario === 'empty') return json(res, 200, { revision: 0, entries: [] });
    if (pathname === "/__fixture/") {
      const nextRole = ["user", "owner"].includes(url.searchParams.get("role")) ? url.searchParams.get("role") : "guest";
      const nextScenario = ["empty", "error", "rate-limit"].includes(url.searchParams.get("scenario")) ? url.searchParams.get("scenario") : "full";
      const target = url.searchParams.get("to") || "/";
      const location = target.startsWith("/") && !target.startsWith("//") ? target : "/";
      res.writeHead(302, { Location: location, "Set-Cookie": [`fixture=${nextRole}; Path=/; SameSite=Lax`, `scenario=${nextScenario}; Path=/; SameSite=Lax`], "Cache-Control": "no-store" }); res.end(); return;
    }
    if (pathname === "/__fixture/reset" && req.method === "POST") { tickets = seed(); messages.clear(); return json(res, 200, { reset: true }); }
    if (pathname === "/v1/account/config") return json(res, 200, { providers: ["google", "github"] });
    if (pathname === "/v1/account/me") return json(res, user ? 200 : 401, user ? { user, accounts: [{ id: "fixture-google", providerId: "google" }, { id: "fixture-github", providerId: "github" }] } : { error: "unauthorized" });
    if (pathname === "/v1/account/capabilities") return json(res, user ? 200 : 401, { owner: role === "owner" });
    if (pathname === "/api/auth/multi-session/list-device-sessions") return json(res, 200, user ? [{ user, session: { id: "fixture-session", token: "fixture-local-only", expiresAt: "2027-01-01T00:00:00.000Z" } }] : []);
    if (pathname === "/api/auth/update-user" && user) { const input = await body(req); user.name = input.name || user.name; return json(res, 200, { status: true }); }
    if (pathname === "/api/auth/revoke-other-sessions" && user) return json(res, 200, { status: true });
    if (pathname === "/api/auth/get-session") return json(res, 200, user ? { user, session: { id: "fixture-session" } } : null);
    if (pathname === "/v1/social/native/approve" && user) return json(res, 200, { approved: true });
    if (pathname === "/v1/social/native/cancel" && user) return json(res, 200, { cancelled: true });
    if (pathname.startsWith("/v1/tickets") || pathname.startsWith("/v1/owner/tickets")) {
      if (!user) return json(res, 401, { error: "unauthorized" });
      if (pathname.startsWith("/v1/owner/") && role !== "owner") return json(res, 403, { error: "owner_required" });
      if (scenario === "error") return json(res, 503, { error: "fixture_service_unavailable" });
      if (pathname === "/v1/tickets" && req.method === "POST") {
        if (scenario === "rate-limit") return json(res, 429, { error: "rate_limit" });
        const input = await body(req);
        if (!input.subject?.trim() || !input.message?.trim()) return json(res, 400, { error: "invalid_ticket" });
        const ticket = { id: `fixture-${Date.now()}`, category: input.category, subject: input.subject, status: "waiting_on_support", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), user };
        tickets.unshift(ticket); messages.set(ticket.id, [{ id: "initial", authorRole: "user", body: input.message, createdAt: ticket.createdAt }]);
        return json(res, 201, { ticket });
      }
      if (["/v1/tickets", "/v1/owner/tickets"].includes(pathname)) return json(res, 200, { tickets: scenario === "empty" ? [] : tickets });
      const match = pathname.match(/^\/v1\/(?:owner\/)?tickets\/([^/]+)(\/messages)?$/);
      const ticket = match && tickets.find((item) => item.id === decodeURIComponent(match[1]));
      if (!ticket) return json(res, 404, { error: "not_found" });
      if (req.method === "PATCH") { const input = await body(req); if (["waiting_on_support", "waiting_on_user", "closed"].includes(input.status)) ticket.status = input.status; return json(res, 200, { ticket }); }
      if (req.method === "POST" && match[2]) {
        const input = await body(req);
        if (!input.message?.trim()) return json(res, 400, { error: "empty_message" });
        thread(ticket.id).push({ id: `message-${Date.now()}`, authorRole: role === "owner" ? "owner" : "user", body: input.message, createdAt: new Date().toISOString() });
        ticket.status = role === "owner" ? "waiting_on_user" : "waiting_on_support";
      }
      return json(res, 200, { ticket, messages: thread(ticket.id) });
    }
    if (await content.handle(req, res, pathname, url)) return;
    // Unimplemented APIs fail closed; they never proxy to the public origin.
    if (pathname.startsWith("/api/") || pathname.startsWith("/v1/")) return json(res, 404, { error: "fixture_route_not_implemented" });
    const admin = pathname.startsWith("/admin/");
    const base = path.resolve(root, admin ? "../BloomAdmin/dist" : "dist");
    let relative = decodeURIComponent(admin ? pathname.slice(7) : pathname.slice(1));
    if (!relative || relative.endsWith("/")) relative += "index.html";
    const file = path.resolve(base, relative);
    if (!file.startsWith(base + path.sep)) return json(res, 403, { error: "invalid_path" });
    try { const bytes = fs.readFileSync(file); res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" }); res.end(bytes); }
    catch { res.writeHead(404); res.end("Not found"); }
  } catch (error) { json(res, 500, { error: error.message }); }
});
server.listen(port, "127.0.0.1", () => console.log(`Reskin fixture: ${origin}/__fixture/?role=owner&scenario=full&to=/owner/`));
function close() { server.close(); content.close(); db.close(); process.exit(); }
process.on("SIGINT", close);
process.on("SIGTERM", close);
