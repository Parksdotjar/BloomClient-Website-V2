# Live content publishing

Implemented October 20, 2026. The website's static release notes have been migrated to the account database through `content_entries`, `content_revisions`, and the idempotent seed import. Eight existing releases retain their text, dates, categories, and links. `seed.json` is migration input; subsequent editing happens in the database.

The module receives the existing account runtime (`database`, `auth`, `siteOrigin`). Install its handler before the generic owner/account routers. Use `BloomAdmin/scripts/integrate-backend.mjs <backend folder>` against staged source to apply the focused entrypoint/Dockerfile wiring; never overwrite the live backend with the older `server/deploy-base` snapshot.

Owner access uses `BLOOM_CONTENT_OWNER_USER_IDS`, falling back to the existing configured `BLOOM_SUPPORT_OWNER_USER_IDS`. Every request rechecks that immutable account ID; signed-in nonowners are denied. The native approval flow uses a single-use, five-minute SHA-256 verifier challenge. Native sessions last 30 days, are stored hashed in SQLite, and are revoked on sign-out. Browser writes retain same-origin checks. Public events only contain a revision number.

Content shares the existing account database and its backup policy. Uploaded media is stored in the database and publicly readable only when referenced by a currently published revision. PNG/JPEG/WebP files are limited to 4 MB. Preview and website sanitize Markdown using the same renderer. Publish checks the draft revision and commits the public revision before sending events. Repeated publication of the same revision is idempotent.

## Verification

- `node --test server/content/api.test.mjs`
- `node tests/content-media.mjs`
- `npm test && npm run build`
- Start `node tests/content-fixture.mjs`, then run `node tests/publishing-ui.mjs`. It uses a real in-memory content API with isolated test authentication and two browser contexts; nothing is sent to production.
- `tests/publishing-live.mjs` is an explicitly invoked production check. It republishes unchanged existing content and asserts the open public page receives that revision. Its session is read from a private temporary file and never printed. Do not include this script in unattended test globbing.

## Deployment performed

The new module was staged into the existing API source and tested inside the Node 22 production image before restart. Caddy now proxies `/v1/content/*` with immediate stream flushing. Existing auth/account/ticket/Social routes were preserved. The website update added build assets and replaced only the changelog page, plus the new `/admin/` and `/admin-connect/` destinations. Other website pages were retained.

Protected backups are under `/opt/bloom-backups/admin-<timestamp>/`: source archive, original Caddy config, and an online SQLite backup. The previous Docker image is tagged `bloom-minecraft-api:before-admin`. Recovery is to restore the previous website files and Caddy configuration, retag that previous image as `:local`, and restart the API. Retain the current database unless data recovery is explicitly required; additive content tables do not break the previous service.

After the initial deployment, drafts, publish/update/unpublish, and media require no website rebuild. SSE delivers revisions to open pages; visibility/reconnect/focus refresh plus a 15-second fallback repairs missed events. Anonymous draft requests and unpublished image requests fail closed.
