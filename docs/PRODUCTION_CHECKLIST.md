# TRACE v1.0.0-beta.1 — Production Readiness Checklist

Use this checklist prior to any staging or VPS rollout.

## Infrastructure & Networking
- [ ] PostgreSQL runs on an internal Docker network (`trace_internal`) with no public port `5432` exposed.
- [ ] `trace` application container binds strictly to `127.0.0.1:3000` behind Nginx TLS termination.
- [ ] `nginx/trace.conf` updated with target domain name and valid Let's Encrypt / TLS certificates (`sudo nginx -t` passes).
- [ ] Content-Security-Policy retains `'wasm-unsafe-eval'` / `blob:` worker & frame sources needed for local Pyodide, Monaco, and Phaser.

## Secrets & Authentication
- [ ] `.env.production` permissions set to `chmod 600` and excluded from git/Docker images.
- [ ] Strong unique `POSTGRES_PASSWORD` and `AUTH_SECRET` (`openssl rand -base64 32`) generated.
- [ ] `AUTH_URL` matches HTTPS public origin; GitHub / Google OAuth redirect URIs match `/api/auth/callback/{github,google}` (or blank if guest-only).
- [ ] `AI_MODE="PUBLIC_SIMULATION"` and `ENABLE_LOCAL_OLLAMA="false"` verified in `.env.production` so production never calls Ollama or paid external AI APIs.
- [ ] `TRACE_ADMIN_EMAILS` configured strictly with maintainer email addresses for `/admin/feedback` and `/api/admin/feedback`.
- [ ] Zero R2 secret keys (`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`) or `DATABASE_URL` values exposed in `NEXT_PUBLIC_*` vars.

## Data, Media & Backups
- [ ] `docker compose -f docker-compose.prod.yml --profile ops run --rm migrate` applies cleanly.
- [ ] `./scripts/db-backup.sh` and `./scripts/db-restore-verify.sh` tested successfully.
- [ ] If using Cloudflare R2 CDN, `npm run assets:upload-r2` dry-run reviewed before `--execute` and `NEXT_PUBLIC_ASSET_BASE_URL` verified over HTTPS.

## Verification & Monitoring
- [ ] `GET /api/health` returns `200`, `status: "ready"`, `version: "1.0.0-beta.1"`, `database: "connected"`, and `x-request-id` header.
- [ ] `GET /api/living-world/status` returns `aiMode: "PUBLIC_SIMULATION"`.
- [ ] Unauthenticated `GET /api/profile`, `GET /api/characters`, and `GET /api/admin/feedback` return `401`; non-admin authenticated `GET /api/admin/feedback` returns `403`.
- [ ] Automated suite (`format:check`, `typecheck`, `lint`, `npm test`, `npm run build`, `npx playwright test --workers=1`) passes cleanly.
- [ ] Explicit Product Owner approval obtained prior to VPS deployment, DNS cutover, or R2 bucket writes.
