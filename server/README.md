# Bloom support service

`support/tickets.mjs` is loaded by Bloom's existing account API. It stores tickets and messages in the same protected SQLite database as Bloom accounts, while keeping authorization tied to immutable account IDs.

Production owners are configured with `BLOOM_SUPPORT_OWNER_USER_IDS`. The browser never decides who is an owner; every owner endpoint checks that server-side role before returning ticket data.

## Partner applications

The account API mounts support/partner-applications.mjs before existing handlers. Its schema is shared with the website. The server validates and stores applications in the account database; review requires the verified Parks Google session. The integration script patches the current production entrypoint by checked anchors; do not replace the live backend with the older deploy-base snapshot. Back up the account database before rollout.
