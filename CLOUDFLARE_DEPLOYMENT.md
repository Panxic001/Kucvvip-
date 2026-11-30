# Cloudflare deployment: kuvvipgate

This project runs the existing Express/Vite application in a Cloudflare Container behind the Worker named `kuvvipgate`.

## Deployment

Cloudflare Workers Builds is connected to this GitHub repository. The production trigger watches `main` and runs:

- Build: `npm run build`
- Deploy: `npx wrangler deploy`

Wrangler builds the Dockerfile image, publishes it to Cloudflare's managed Container registry, and deploys the Worker/Container configuration.

## Runtime variables and secrets

Configure these on the `kuvvipgate` Worker under Settings → Variables and Secrets. The Worker forwards string-valued variables and secrets to the Node container when it starts.

Required for application startup:
- `DATABASE_URL` — Neon/Postgres connection string.
- `SENDGRID_API_KEY` — SendGrid API key (the current email module throws during startup when this is missing).

Strongly recommended:
- `JWT_SECRET` — set a long, random secret; the current application has an insecure development fallback if omitted.
- `TELEGRAM_BOT_TOKEN` — Telegram bot token for notifications.
- `TELEGRAM_ADMIN_CHAT_ID` — destination chat ID for admin notifications.
- `TRONGRID_API_KEY`, `ETHERSCAN_API_KEY`, `BSCSCAN_API_KEY` — blockchain API keys used where applicable.

Set all other environment variables required by the existing application integrations as Worker secrets as well. Do not commit secrets to Git.

After adding or changing runtime secrets, restart the Container by allowing the next scheduled keepalive/start or by sending a request to the Worker.

## Important storage note

The existing deposit-proof upload handler writes files to `/app/uploads/deposit-proofs`. Cloudflare Container local disk is ephemeral and is not a durable file store across container stops/replacements. Before relying on uploaded proofs in production, connect persistent object storage (for example R2) and migrate the upload/read path to it without changing the user-facing upload behavior.

The app is configured as one Container instance because its current background jobs use in-process timers and its uploads use local disk. A five-minute Worker cron keeps that instance warm, but it is not a substitute for a durable upload store or a dedicated durable job scheduler.

## Existing application code

No existing application routes, business logic, or UI files are changed by this deployment setup. The Docker image runs the existing `npm start` command.
