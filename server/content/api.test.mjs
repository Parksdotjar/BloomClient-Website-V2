import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { createContentApi } from "./api.mjs";
function requestJson(base, path, { method, headers, payload }) {
  return new Promise((resolve, reject) => {
    const body = payload === undefined ? undefined : JSON.stringify(payload);
    const requestHeaders = body === undefined ? headers : { ...headers, "content-length": Buffer.byteLength(body) };
    const request = http.request(new URL(path, base), { method, headers: requestHeaders }, (response) => {
      const chunks = [];
      response.setEncoding("utf8");
      response.on("data", chunk => chunks.push(chunk));
      response.on("error", reject);
      response.on("end", () => {
        try {
          resolve({ status: response.statusCode, headers: response.headers, body: JSON.parse(chunks.join("")) });
        } catch (error) {
          reject(error);
        }
      });
    });
    request.on("error", reject);
    request.end(body);
  });
}
const data = {
  title: "Version test",
  version: "test",
  date: "2026-10-20",
  releaseUrl: "",
  markdown: "## New\n\n- A test",
};
test("cosmetic review is explicitly delegated and grants no content or role management", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE user(id TEXT PRIMARY KEY); INSERT INTO user VALUES ('reviewer')");
  const siteOrigin = "https://review.test";
  const auth = {api:{getSession:async ({headers}) => {
    const id=headers.get("x-test-user");
    return id ? {user:{id}} : null;
  }}};
  const options = {database:db, auth, siteOrigin};
  const browser = id => ({host:"review.test", origin:siteOrigin, "x-test-user":id});
  const api = createContentApi({...options, env:{
    BLOOM_CONTENT_OWNER_USER_IDS:"owner", BLOOM_SUPPORT_OWNER_USER_IDS:"support",
    DELIGHT_COSMETIC_REVIEWER_IDS:"reviewer",
  }});
  const server = http.createServer((req,res) => {
    const url=new URL(req.url,siteOrigin);
    return api.handle(req,res,url.pathname,url);
  });
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  const request = (path, method, headers, payload) => requestJson(base,path,{
    method, headers:{"content-type":"application/json",...headers},payload,
  });
  try {
    for (const actor of ["support","replay","ordinary","partner"]) {
      await assert.rejects(api.authorize({headers:browser(actor)},true,"cosmetic-review"), {status:403});
    }
    const fallback = createContentApi({...options,env:{BLOOM_SUPPORT_OWNER_USER_IDS:"support"}});
    await assert.rejects(fallback.authorize({headers:browser("support")},true,"cosmetic-review"), {status:403});
    fallback.close();
    assert.equal(await api.authorize({headers:browser("owner")},true,"cosmetic-review"),"owner");
    await assert.rejects(api.authorize({headers:{...browser("reviewer"),origin:"https://invalid.test"}},true,"cosmetic-review"), {status:403});
    const verifier = "v".repeat(48);
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const grant = await request("/v1/content/native/begin","POST",{},{challenge});
    assert.equal(grant.status,201);
    assert.equal((await request("/v1/content/native/approve","POST",browser("reviewer"),{id:grant.body.id})).status,200);
    const session = await request("/v1/content/native/exchange","POST",{},{id:grant.body.id,verifier});
    assert.equal(session.status,200);
    const bearer = {authorization:"Bearer " + session.body.token};
    assert.equal(await api.authorize({headers:bearer},true,"cosmetic-review"),"reviewer");
    assert.deepEqual((await request("/v1/owner/content/session","GET",bearer)).body.capabilities,{manageContent:false,reviewCosmetics:true});
    for (const headers of [browser("reviewer"),bearer]) {
      assert.equal((await request("/v1/owner/content/users/id/role","PUT",headers,{role:"Partner"})).status,403);
      assert.equal((await request("/v1/owner/content/roles/Partner","PUT",headers,{})).status,403);
      assert.equal((await request("/v1/owner/content/entries","GET",headers)).status,403);
    }
    assert.equal((await request("/v1/owner/content/session","DELETE",bearer,{})).status,200);
    await assert.rejects(api.authorize({headers:bearer},true,"cosmetic-review"), {status:401});
  } finally {
    api.close();
    await new Promise(resolve => server.close(resolve));
    db.close();
  }
});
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
