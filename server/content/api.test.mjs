import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { createContentApi } from "./api.mjs";
const data = {
  title: "Version test",
  version: "test",
  date: "2026-10-20",
  releaseUrl: "",
  markdown: "## New\n\n- A test",
};
test("private drafts, publication, conflicts, restore, native grants and revocation", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(
    "PRAGMA foreign_keys=ON; CREATE TABLE user(id TEXT PRIMARY KEY); INSERT INTO user VALUES ('owner'),('other');",
  );
  const auth = {
    api: {
      getSession: async ({ headers }) =>
        headers.get("x-test-user")
          ? { user: { id: headers.get("x-test-user") } }
          : null,
    },
  };
  const api = createContentApi({
    database: db,
    auth,
    siteOrigin: "http://test",
    env: { BLOOM_CONTENT_OWNER_USER_IDS: "owner" },
  });
  const server = http.createServer((req, res) =>
    api.handle(
      req,
      res,
      new URL(req.url, "http://test").pathname,
      new URL(req.url, "http://test"),
    ),
  );
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const call = async (path, method = "GET", body, user = "owner", token) => {
    const r = await fetch(base + path, {
      method,
      headers: {
        "content-type": "application/json",
        origin: "http://test",
        ...(user ? { "x-test-user": user } : {}),
        ...(token ? { authorization: "Bearer " + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: r.status, body: await r.json() };
  };
  try {
    assert.equal(
      (await call("/v1/owner/content/entries", "GET", null, "other")).status,
      403,
    );
    assert.equal(
      (await call("/v1/owner/content/entries", "GET", null, null)).status,
      401,
    );
    let entry = (await call("/v1/owner/content/entries", "POST", data)).body;
    const path = "/v1/owner/content/entries/" + entry.id;
    assert.equal(
      (await call("/v1/content/changelog", "GET", null, null)).body.entries
        .length,
      0,
    );
    assert.equal(
      (await call(path, "PUT", { ...data, expectedRevision: "wrong" })).status,
      409,
    );
    entry = (
      await call(path + "/publish", "POST", {
        expectedRevision: entry.draft.revision,
      })
    ).body;
    assert.equal(
      (await call("/v1/content/changelog")).body.entries[0].markdown,
      data.markdown,
    );
    const original = entry.draft.revision;
    entry = (
      await call(path, "PUT", {
        ...data,
        markdown: "## Fixed\n- Changed",
        expectedRevision: original,
      })
    ).body;
    assert.equal(
      (await call("/v1/content/changelog")).body.entries[0].markdown,
      data.markdown,
    );
    entry = (
      await call(path + "/publish", "POST", {
        expectedRevision: entry.draft.revision,
      })
    ).body;
    assert.match(
      (await call("/v1/content/changelog")).body.entries[0].markdown,
      /Changed/,
    );
    entry = (
      await call(path + "/restore", "POST", {
        expectedRevision: entry.draft.revision,
        revision: original,
      })
    ).body;
    assert.equal(entry.draft.markdown, data.markdown);
    await call(path + "/unpublish", "POST", {
      expectedRevision: entry.draft.revision,
    });
    assert.equal((await call("/v1/content/changelog")).body.entries.length, 0);
    const verifier = "a".repeat(43),
      challenge = createHash("sha256").update(verifier).digest("base64url");
    const grant = (
      await call("/v1/content/native/begin", "POST", { challenge }, null)
    ).body;
    assert.equal(
      (
        await call(
          "/v1/content/native/exchange",
          "POST",
          { id: grant.id, verifier },
          null,
        )
      ).status,
      202,
    );
    assert.equal(
      (
        await call(
          "/v1/content/native/approve",
          "POST",
          { id: grant.id },
          "other",
        )
      ).status,
      403,
    );
    await call("/v1/content/native/approve", "POST", { id: grant.id });
    const session = (
      await call(
        "/v1/content/native/exchange",
        "POST",
        { id: grant.id, verifier },
        null,
      )
    ).body;
    assert.equal(
      (
        await call(
          "/v1/owner/content/session",
          "GET",
          null,
          null,
          session.token,
        )
      ).status,
      200,
    );
    assert.equal(
      (
        await call(
          "/v1/content/native/exchange",
          "POST",
          { id: grant.id, verifier },
          null,
        )
      ).status,
      400,
    );
    await call("/v1/owner/content/session", "DELETE", {}, null, session.token);
    assert.equal(
      (
        await call(
          "/v1/owner/content/session",
          "GET",
          null,
          null,
          session.token,
        )
      ).status,
      401,
    );
  } finally {
    api.close();
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    db.close();
  }
});
