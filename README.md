# Delight Client Website

Standalone Delight Client website (formerly Bloom Client). This folder does not modify the older `BloomClient-Website` project.

## Run locally

```powershell
npm install
npm run dev
```

Open `http://127.0.0.1:4176`.

## Verify

```powershell
npm test
npm run build
```

## Hosting with the existing backend

Build output is written to `dist/`. Caddy on the existing Bloom VPS should serve that folder for the final Bloom website hostname and continue reverse-proxying API and future account routes to the Node service on `127.0.0.1:8110`.

The future account routes are `/auth/*`, `/v1/account/*`, and `/v1/social/*`. They should not be exposed in the website navigation until Google/GitHub OAuth, Delight sessions, provider linking, and the account page work end to end.


### Portfolio-derived website

The latest November 9 direction matches the user's portfolio screenshots and the sibling `subscribetoparks.com` source: locally bundled DM Sans, a `#0c0c0c` canvas, a 1180px frame, vertical corner navigation, static margin grids/hatching, and cut-corner controls. This replaces the earlier Instrument Sans editorial masthead. The visual reference is local source, not a runtime dependency on the portfolio. Lucide icons and Motion mini remain locally bundled; motion is limited to functional transitions.

The homepage retains the user-supplied Delight wing logo, original Home screenshot, real download/source links, and factual capability information. Interactive sample previews remain removed. Static grid textures are presentation only; they do not add animation, fake interface content, or new systems.

`npm run build` builds the website directly with Vite. Archived demo experiments are excluded from this repository; normal website builds no longer require the sibling client checkout.

For local account and ticket UI checks, build the site and run `node tests/reskin-fixture.mjs`. The fixture listens only on `127.0.0.1:4195`, uses in-memory data, and never proxies to production. Select a state through `/__fixture/?role=user&scenario=full&to=/tickets/` (roles: guest/user/owner; scenarios: full/empty/error/rate-limit). Browser Admin is served from the sibling BloomAdmin build.

The separately built browser Admin is deployed to `/admin/` with the website. Its native executable is not part of this deployment.

### Ticket route restoration — November 9, 2026

Production verification during the reskin found that the existing support module and ticket database were present, but the running backend did not route requests to that module. The existing support implementation was connected to the request handler; this was a routing repair, with no new ticket schema or replacement account system.

`scripts/integrate-support.mjs` integrates the repository's `server/support/tickets.mjs` into the existing backend. Run it with the reviewed backend directory as its argument. It adds support handling for `/v1/tickets*`, `/v1/owner/tickets*`, and `/v1/account/capabilities` before the account handler, and includes the support directory in the Docker image. Repeated integration against the expected backend layout is idempotent. Other service handlers remain in place.

The helper reads and validates every input before writing. It rejects missing account initialization, unfamiliar Docker instructions, duplicate registrations, and partial or incorrectly ordered support integration without changing the target files. Local synthetic-backend checks cover these failures, an existing Docker copy, and a byte-identical second integration.

The restored production image is `bloom-minecraft-api:support-restored-20261109`. Anonymous checks of the protected ticket and capability routes return HTTP 401, confirming that the routes reach authentication rather than a missing endpoint. Authenticated ticket operations were checked in the isolated local fixture; no production test tickets were created. The anonymous checks alone do not establish an authenticated production submission/reply round trip.

Deployment recovery artifacts:

- Static website before the reskin: `/opt/bloom-backups/editorial-20261109-194103`.
- Static website before the portfolio-source match: `/opt/bloom-backups/editorial-20261109-200504`.
- Backend before restoring support routing: `/opt/bloom-backups/support-routing-20261109-194415`.
- Previous stopped backend container: `bloom-minecraft-api-before-support-20261109`.

Restore the matching static or backend artifact for the change being rolled back. The previous container is retained stopped so it does not compete with the current API listener.

### Delight Client rebrand — November 17, 2026

The public identity, account/support copy, legal-page brand references, favicon and social metadata use Delight Client. Home explains the rename above the hero. `public/delight-logo.png` preserves Parks's supplied logo; `scripts/social-card.html` is the share-image source. `bloomclient.org`, existing repository/installer URLs, account storage keys, API contracts and historical published content remain valid. Old branding may still appear in the existing release and authentic launcher screenshot until those products are separately updated.
