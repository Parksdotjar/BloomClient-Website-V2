import { randomUUID, randomBytes, createHash } from "node:crypto";
import { fromNodeHeaders } from "better-auth/node";

const hash = (v) => createHash("sha256").update(v).digest("base64url");
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
const json = (res, status, data, extra = {}) => {
  res.writeHead(status, {
    "content-type": "application/json",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    ...extra,
  });
  res.end(JSON.stringify(data));
};
async function body(req) {
  if (!req.headers["content-type"]?.startsWith("application/json"))
    fail(415, "JSON required");
  let size = 0;
  const parts = [];
  for await (const part of req) {
    size += part.length;
    if (size > 7 * 1024 * 1024) fail(413, "File too large");
    parts.push(part);
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString());
  } catch {
    fail(400, "Invalid JSON");
  }
}
function clean(input) {
  const text = (key, max) => {
    if (typeof input[key] !== "string" || input[key].length > max)
      fail(400, `Invalid ${key}`);
    return input[key].trim();
  };
  const title = text("title", 160),
    version = text("version", 50),
    markdown = text("markdown", 200000),
    date = text("date", 10),
    releaseUrl = text("releaseUrl", 500);
  if (
    !title ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    fail(400, "Title and valid date required");
  if (
    releaseUrl &&
    !/^https:\/\/github\.com\/Parksdotjar\/BloomClient-V2\/releases(?:\/|$)/.test(
      releaseUrl,
    )
  )
    fail(400, "Use a Delight Client GitHub release URL");
  return { title, version, markdown, date, releaseUrl };
}

export function createContentApi({
  database: db,
  auth,
  siteOrigin,
  env = process.env,
}) {
  db.exec(`CREATE TABLE IF NOT EXISTS content_entries(id TEXT PRIMARY KEY,draft TEXT,published TEXT,updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS content_revisions(id TEXT PRIMARY KEY,entry TEXT NOT NULL REFERENCES content_entries(id),payload TEXT NOT NULL,author TEXT NOT NULL,created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS content_state(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL);
    INSERT OR IGNORE INTO content_state VALUES(1,0);
    CREATE TABLE IF NOT EXISTS content_sessions(hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS content_grants(id TEXT PRIMARY KEY,challenge TEXT NOT NULL,user_id TEXT,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS content_media(id TEXT PRIMARY KEY,mime TEXT NOT NULL,bytes BLOB NOT NULL,name TEXT NOT NULL,created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS content_audit(id INTEGER PRIMARY KEY,entry TEXT,action TEXT,author TEXT,created INTEGER);`);
  const owners = new Set(
    (env.BLOOM_CONTENT_OWNER_USER_IDS || env.BLOOM_SUPPORT_OWNER_USER_IDS || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  );
  const owner = (id) => owners.has(id);
  const cosmeticReviewers = new Set([env.BLOOM_CONTENT_OWNER_USER_IDS, env.DELIGHT_COSMETIC_REVIEWER_IDS]
    .filter(Boolean).join(",").split(",").map(id => id.trim()).filter(Boolean));
  const mayConnectAdmin = id => owner(id) || cosmeticReviewers.has(id);
  const revision = () =>
    db.prepare("SELECT revision FROM content_state WHERE id=1").get().revision;
  const clients = new Set();
  const broadcast = () => {
    const msg = `data: ${JSON.stringify({ revision: revision() })}\n\n`;
    for (const res of clients) res.write(msg);
  };
  const row = (id) =>
    db.prepare("SELECT * FROM content_entries WHERE id=?").get(id);
  const payload = (id) => {
    const r = db.prepare("SELECT * FROM content_revisions WHERE id=?").get(id);
    return r
      ? { ...JSON.parse(r.payload), revision: r.id, created: r.created }
      : null;
  };
  const serialize = (r) => ({
    id: r.id,
    draft: payload(r.draft),
    publishedRevision: r.published,
    updated: r.updated,
  });
  const transaction = (fn) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const value = fn();
      db.exec("COMMIT");
      return value;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
  const audit = (id, action, user) =>
    db
      .prepare(
        "INSERT INTO content_audit(entry,action,author,created) VALUES(?,?,?,?)",
      )
      .run(id, action, user, Date.now());
  const authenticate = async (req, mutation = false, capability) => {
    const token = req.headers.authorization?.match(
      /^Bearer ([A-Za-z0-9_-]{43})$/,
    )?.[1];
    let user;
    if (token)
      user = db
        .prepare(
          "SELECT user_id FROM content_sessions WHERE hash=? AND expires>?",
        )
        .get(hash(token), Date.now())?.user_id;
    else {
      if (mutation && req.headers.origin !== siteOrigin)
        fail(403, "Invalid origin");
      user = (
        await auth.api.getSession({ headers: fromNodeHeaders(req.headers) })
      )?.user.id;
    }
    if (!user) fail(401, "Sign in required");
    if (capability === "cosmetic-review") {
      if (!cosmeticReviewers.has(user)) fail(403, "Cosmetic reviewer access required");
    } else if (capability === "admin-session") {
      if (!mayConnectAdmin(user)) fail(403, "Admin access required");
    } else if (!owner(user)) fail(403, "Publishing is restricted to the Delight Client owner");
    return user;
  };
  return {
    authorize: authenticate,
    close() {
      for (const res of clients) res.end();
      clients.clear();
    },
    importEntries(entries) {
      return transaction(() => {
        let count = 0;
        for (const data of entries) {
          const id = data.id;
          if (row(id)) continue;
          const p = clean(data);
          const rev = randomUUID();
          db.prepare("INSERT INTO content_entries VALUES(?,?,?,?)").run(
            id,
            rev,
            rev,
            Date.now(),
          );
          db.prepare("INSERT INTO content_revisions VALUES(?,?,?,?,?)").run(
            rev,
            id,
            JSON.stringify(p),
            "migration",
            Date.now(),
          );
          count++;
        }
        if (count)
          db.prepare("UPDATE content_state SET revision=revision+1").run();
        return count;
      });
    },
    async handle(req, res, path, url) {
      if (
        !path.startsWith("/v1/content/") &&
        !path.startsWith("/v1/owner/content")
      )
        return false;
      try {
        const method = req.method;
        if (path === "/v1/content/changelog" && method === "GET") {
          const etag = `"content-${revision()}"`;
          if (req.headers["if-none-match"] === etag) {
            res.writeHead(304, { "cache-control": "no-cache", etag });
            res.end();
            return true;
          }
          const entries = db
            .prepare(
              "SELECT * FROM content_entries WHERE published IS NOT NULL",
            )
            .all()
            .map((r) => ({ id: r.id, ...payload(r.published) }))
            .sort(
              (a, b) => b.date.localeCompare(a.date) || b.created - a.created,
            );
          json(
            res,
            200,
            { revision: revision(), entries },
            { etag, "cache-control": "no-cache" },
          );
          return true;
        }
        if (path === "/v1/content/events" && method === "GET") {
          if (clients.size >= 500) fail(503, "Try again shortly");
          res.writeHead(200, {
            "content-type": "text/event-stream",
            "cache-control": "no-store, no-transform",
            "x-accel-buffering": "no",
          });
          res.write(
            `retry: 3000\ndata: ${JSON.stringify({ revision: revision() })}\n\n`,
          );
          clients.add(res);
          const timer = setInterval(() => res.write(": heartbeat\n\n"), 20000);
          timer.unref();
          res.on("close", () => {
            clearInterval(timer);
            clients.delete(res);
          });
          return true;
        }
        if (path === "/v1/content/native/begin" && method === "POST") {
          const b = await body(req);
          if (!/^[A-Za-z0-9_-]{43}$/.test(b.challenge || ""))
            fail(400, "Invalid challenge");
          db.prepare("DELETE FROM content_grants WHERE expires<?").run(
            Date.now(),
          );
          if (
            db.prepare("SELECT COUNT(*) AS n FROM content_grants").get().n >=
            500
          )
            fail(429, "Try again shortly");
          const id = randomUUID();
          db.prepare("INSERT INTO content_grants VALUES(?,?,NULL,?)").run(
            id,
            b.challenge,
            Date.now() + 300000,
          );
          json(res, 201, { id, url: `${siteOrigin}/admin-connect/?id=${id}` });
          return true;
        }
        if (path === "/v1/content/native/approve" && method === "POST") {
          const user = await authenticate(req, true, "admin-session"),
            b = await body(req);
          if (
            db
              .prepare(
                "UPDATE content_grants SET user_id=? WHERE id=? AND expires>? AND user_id IS NULL",
              )
              .run(user, b.id, Date.now()).changes !== 1
          )
            fail(400, "Connection expired");
          json(res, 200, { approved: true });
          return true;
        }
        if (path === "/v1/content/native/exchange" && method === "POST") {
          const b = await body(req);
          if (!/^[A-Za-z0-9_-]{43,128}$/.test(b.verifier || ""))
            fail(400, "Invalid verifier");
          const grant = db
            .prepare(
              "SELECT * FROM content_grants WHERE id=? AND challenge=? AND expires>?",
            )
            .get(b.id, hash(b.verifier), Date.now());
          if (!grant) fail(400, "Connection expired");
          if (!grant.user_id) {
            json(res, 202, { pending: true });
            return true;
          }
          if (!mayConnectAdmin(grant.user_id)) fail(403, "Admin access required");
          const token = randomBytes(32).toString("base64url");
          transaction(() => {
            db.prepare("DELETE FROM content_grants WHERE id=?").run(grant.id);
            db.prepare("DELETE FROM content_sessions WHERE expires<?").run(
              Date.now(),
            );
            db.prepare("INSERT INTO content_sessions VALUES(?,?,?)").run(
              hash(token),
              grant.user_id,
              Date.now() + 30 * 86400000,
            );
          });
          json(res, 200, { token });
          return true;
        }
        const mediaMatch = path.match(/^\/v1\/content\/media\/([a-f0-9-]+)$/);
        if (mediaMatch && method === "GET") {
          const media = db
            .prepare("SELECT * FROM content_media WHERE id=?")
            .get(mediaMatch[1]);
          if (!media) fail(404, "Image not found");
          const used = db
            .prepare(
              "SELECT 1 FROM content_entries e JOIN content_revisions r ON e.published=r.id WHERE r.payload LIKE ?",
            )
            .get(`%/v1/content/media/${media.id}%`);
          if (!used) await authenticate(req);
          res.writeHead(200, {
            "content-type": media.mime,
            "cache-control": "no-store",
            "x-content-type-options": "nosniff",
          });
          res.end(media.bytes);
          return true;
        }
        const sessionRequest = path === "/v1/owner/content/session" && ["GET","DELETE"].includes(method);
        const user = await authenticate(req, !["GET", "HEAD"].includes(method), sessionRequest ? "admin-session" : undefined);
        if (path === "/v1/owner/content/session") {
          if (method === "DELETE") {
            const token = req.headers.authorization?.slice(7);
            if (token)
              db.prepare("DELETE FROM content_sessions WHERE hash=?").run(
                hash(token),
              );
          }
          json(res, 200, { userId: user, siteOrigin, capabilities: { manageContent:owner(user), reviewCosmetics:cosmeticReviewers.has(user) } });
          return true;
        }
        if (path === "/v1/owner/content/media" && method === "GET") {
          json(res, 200, {
            media: db
              .prepare(
                "SELECT id,name,mime,created FROM content_media ORDER BY created DESC LIMIT 100",
              )
              .all(),
          });
          return true;
        }
        const privateMedia = path.match(
          /^\/v1\/owner\/content\/media\/([a-f0-9-]+)$/,
        );
        if (privateMedia && method === "GET") {
          const m = db
            .prepare("SELECT * FROM content_media WHERE id=?")
            .get(privateMedia[1]);
          if (!m) fail(404, "Image missing");
          json(res, 200, {
            dataUrl: `data:${m.mime};base64,${Buffer.from(m.bytes).toString("base64")}`,
          });
          return true;
        }
        if (path === "/v1/owner/content/media" && method === "POST") {
          const b = await body(req),
            bytes = Buffer.from(
              typeof b.base64 === "string" ? b.base64 : "",
              "base64",
            );
          if (bytes.length > 4 * 1024 * 1024 || bytes.length < 12)
            fail(400, "Use an image under 4 MB");
          const mime = bytes
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            ? "image/png"
            : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
              ? "image/jpeg"
              : bytes.toString("ascii", 0, 4) === "RIFF" &&
                  bytes.toString("ascii", 8, 12) === "WEBP"
                ? "image/webp"
                : null;
          if (!mime) fail(400, "Use PNG, JPEG, or WebP");
          const id = randomUUID();
          db.prepare("INSERT INTO content_media VALUES(?,?,?,?,?)").run(
            id,
            mime,
            bytes,
            String(b.name || "Image").slice(0, 120),
            Date.now(),
          );
          json(res, 201, { id, url: `${siteOrigin}/v1/content/media/${id}` });
          return true;
        }
        if (path === "/v1/owner/content/entries" && method === "GET") {
          json(res, 200, {
            entries: db
              .prepare("SELECT * FROM content_entries ORDER BY updated DESC")
              .all()
              .map(serialize),
          });
          return true;
        }
        if (path === "/v1/owner/content/entries" && method === "POST") {
          const p = clean(await body(req)),
            id = randomUUID(),
            rev = randomUUID();
          transaction(() => {
            db.prepare("INSERT INTO content_entries VALUES(?,?,NULL,?)").run(
              id,
              rev,
              Date.now(),
            );
            db.prepare("INSERT INTO content_revisions VALUES(?,?,?,?,?)").run(
              rev,
              id,
              JSON.stringify(p),
              user,
              Date.now(),
            );
            audit(id, "create", user);
          });
          json(res, 201, serialize(row(id)));
          return true;
        }
        const match = path.match(
          /^\/v1\/owner\/content\/entries\/([a-zA-Z0-9-]+)(?:\/(publish|unpublish|history|restore))?$/,
        );
        if (match) {
          const id = match[1],
            action = match[2],
            entry = row(id);
          if (!entry) fail(404, "Entry not found");
          if (action === "history" && method === "GET") {
            json(res, 200, {
              revisions: db
                .prepare(
                  "SELECT id,created,author FROM content_revisions WHERE entry=? ORDER BY created DESC",
                )
                .all()
                .map((r) => ({ ...r, ...payload(r.id) })),
            });
            return true;
          }
          const b = await body(req);
          if (b.expectedRevision !== entry.draft)
            fail(409, "This entry changed elsewhere. Reload before saving.");
          if (
            (method === "PUT" && !action) ||
            (method === "POST" && action === "restore")
          ) {
            let p;
            if (action === "restore") {
              const old = db
                .prepare(
                  "SELECT * FROM content_revisions WHERE id=? AND entry=?",
                )
                .get(b.revision, id);
              if (!old) fail(404, "Revision not found");
              p = JSON.parse(old.payload);
            } else p = clean(b);
            const rev = randomUUID();
            transaction(() => {
              db.prepare("INSERT INTO content_revisions VALUES(?,?,?,?,?)").run(
                rev,
                id,
                JSON.stringify(p),
                user,
                Date.now(),
              );
              db.prepare(
                "UPDATE content_entries SET draft=?,updated=? WHERE id=?",
              ).run(rev, Date.now(), id);
              audit(id, action || "save", user);
            });
            json(res, 200, serialize(row(id)));
            return true;
          }
          if (method === "POST" && ["publish", "unpublish"].includes(action)) {
            const next = action === "publish" ? entry.draft : null;
            if (next && !payload(next).markdown)
              fail(400, "Write the release notes before publishing");
            if (entry.published !== next) {
              transaction(() => {
                db.prepare(
                  "UPDATE content_entries SET published=?,updated=? WHERE id=?",
                ).run(next, Date.now(), id);
                db.prepare(
                  "UPDATE content_state SET revision=revision+1",
                ).run();
                audit(id, action, user);
              });
              broadcast();
            }
            json(res, 200, serialize(row(id)));
            return true;
          }
        }
        fail(404, "Not found");
      } catch (e) {
        json(res, e.status || 500, {
          error: e.status ? e.message : "Content service unavailable",
        });
      }
      return true;
    },
  };
}
