# Cloudflare deployment: K-VVIP

The production application is built from this GitHub repository and deployed to the Cloudflare Worker `kuvvipgate`. The existing Express/Vite server runs in the Cloudflare Container.

## Cloudflare database

Application data is stored in the Cloudflare D1 database `kvvip-production`. The Worker binds it as `KVVIP_DB`. The Container reaches D1 through the authenticated internal Worker endpoint `/__internal/d1`.

The Durable Object generates and persists a cryptographically random D1 proxy token and JWT signing secret in its own persistent storage. Those values are passed to the Container at startup and are never committed to GitHub or displayed in logs. An optional `JWT_SECRET` Worker secret can override the generated JWT key.

The initial D1 schema is in `migrations/0001_cloudflare_d1.sql`. It creates the 13 application tables from `shared/schema.ts`.

## Optional integrations

- `SENDGRID_API_KEY`: enables outbound email. If absent, email delivery is disabled but it no longer prevents the application from starting.
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID`, `TRONGRID_API_KEY`, `ETHERSCAN_API_KEY`, and `BSCSCAN_API_KEY` are optional integrations.

## Deploy

Cloudflare Workers Builds watches `main`. The D1 database and initial schema are already provisioned in Cloudflare. Keep future SQL migrations in `migrations/` and apply them to the intended D1 database before deploying Worker code that depends on them.

## File uploads

The existing deposit-proof upload handler writes to the Container filesystem. That filesystem is ephemeral. A separate R2 migration is still required before uploaded proofs can be considered durable across Container replacement.
