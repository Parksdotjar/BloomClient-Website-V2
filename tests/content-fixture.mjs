import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createContentApi } from "../server/content/api.mjs";
const db = new DatabaseSync(":memory:");
db.exec(
  "CREATE TABLE user(id TEXT PRIMARY KEY); INSERT INTO user VALUES('owner')",
);
const api = createContentApi({
  database: db,
  siteOrigin: "http://127.0.0.1:4190",
  env: { BLOOM_CONTENT_OWNER_USER_IDS: "owner" },
  auth: {
    api: {
      getSession: async ({ headers }) =>
        headers.get("cookie")?.includes("fixture=owner")
          ? { user: { id: "owner" } }
          : null,
    },
  },
});
api.importEntries(JSON.parse(fs.readFileSync("server/content/seed.json")));
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};
http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1:4190");
    if (await api.handle(req, res, url.pathname, url)) return;
    const admin = url.pathname.startsWith("/admin/");
    let relative = decodeURIComponent(
      admin ? url.pathname.slice(7) : url.pathname.slice(1),
    );
    if (relative.includes("..")) {
      res.writeHead(400);
      res.end();
      return;
    }
    if (!relative || relative.endsWith("/")) relative += "index.html";
    const file = path.resolve(admin ? "../BloomAdmin/dist" : "dist", relative);
    try {
      const bytes = fs.readFileSync(file);
      res.writeHead(200, {
        "content-type": mime[path.extname(file)] || "application/octet-stream",
      });
      res.end(bytes);
    } catch {
      res.writeHead(404);
      res.end();
    }
  })
  .listen(4190, "127.0.0.1", () =>
    console.log("Local publishing integration fixture listening on 4190"),
  );
