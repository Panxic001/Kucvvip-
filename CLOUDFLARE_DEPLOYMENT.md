# Cloudflare deployment: K-VVIP

The production application is built from this GitHub repository and deployed to the Cloudflare Worker `kuvvipgate`. The existing Express/Vite server runs in the Cloudflare Container.

## Cloudflare database

Application data is stored in the Cloudflare D1 database `kvvip-production`. The Worker binds it as `KVVIP_DB`. The Container reaches D1 through the authenticated internal Worker endpoint `/__internal/d1`; the proxy token is never committed to GitHub.

The initial D1 schema is in `migrations/0001_cloudflare_d1.sql`. It creates the 13 application tables from `shared/schema.ts`.

## Required Worker configuration

- `D1_PROXY_TOKEN`: Cloudflare Worker secret shared only with the Container through its runtime environment.
- `JWT_SECRET`: strong random secret used to sign application authentication tokens.
- `D1_PROXY_URL`: non-secret Worker variable pointing to `https://gatewaykulockvipzdash.com/__internal/d1`.

## Optional integrations

- `SENDGRID_API_KEY`: enables outbound email. If absent, email delivery is disabled but it no longer prevents the application from starting.
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID`, `TRONGRID_API_KEY`, `ETHERSCAN_API_KEY`, and `BSCSCAN_API_KEY` are optional integrations.

## Deploy

Cloudflare Workers Builds watches `main`. The build must apply the D1 migrations remotely before deploying the Worker. Do not commit secrets to GitHub.

## File uploads

The existing deposit-proof upload handler writes to the Container filesystem. That filesystem is ephemeral. A separate R2 migration is still required before uploaded proofs can be considered durable across Container replacement.
