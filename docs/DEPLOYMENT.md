# TRACE v1.0.0-beta.1 — Production Deployment Guide

This guide covers self-hosted VPS deployment packaging for **TRACE — The Art of Investigation** (`1.0.0-beta.1`) using Docker, private PostgreSQL, Nginx TLS termination, and optional Cloudflare R2 public asset delivery.

> **Important**: Never run deployment or R2 uploads automatically without explicit operator review and approval. Inspect `.env.production` and [PRODUCTION_CHECKLIST.md](./PRODUCTION_CHECKLIST.md) first.

---

## 1. Architecture Topology

```text
Internet (HTTPS :443)
   │
   ▼
Host Nginx (nginx/trace.conf)
   ├─ TLS termination, HSTS, CSP, rate limiting (/api/, /api/auth/)
   ├─ Static caching (/_next/static/, /pyodide/, /assets/)
   ▼  proxy_pass http://127.0.0.1:3000
Docker Container: trace-app (Dockerfile runner stage, non-root `nextjs` UID 1001)
   │  trace_internal bridge network (no public DB port)
   ▼
Docker Container: trace-postgres (postgres:16-alpine, persistent volume `trace_pgdata`)
```

---

## 2. Included Production Artifacts

- [Dockerfile](../Dockerfile): Multi-stage Node 22 Alpine image (`deps` → `builder` with `npm run pyodide:sync` + `next build` standalone → minimal unprivileged `runner` user `nextjs`, `HEALTHCHECK` on `/api/health`).
- [.dockerignore](../.dockerignore): Excludes `node_modules`, `.next`, `.env*`, test artifacts, backups, and host caches from Docker build context.
- [docker-compose.prod.yml](../docker-compose.prod.yml): Runs `postgres` (internal network only, port `5432` never published), optional `migrate` profile (`ops`), and `trace` bound exclusively to `127.0.0.1:3000`.
- [.env.production.example](../.env.production.example): Production environment variable template.
- [nginx/trace.conf](../nginx/trace.conf): HTTPS reverse proxy, HTTP→HTTPS redirect, rate-limit zones, request size limit (`1m`), security headers, and CSP compatible with Phaser, Monaco Editor, and Pyodide WebAssembly/workers.

---

## 3. Initial VPS Setup Workflow

1. **Provision secrets cleanly** (on VPS only, never in Git):
   ```bash
   cp .env.production.example .env.production
   chmod 600 .env.production
   # Populate POSTGRES_PASSWORD, DATABASE_URL, AUTH_SECRET (`openssl rand -base64 32`),
   # AUTH_URL (`https://your-domain`), `AI_MODE="PUBLIC_SIMULATION"`, `TRACE_ADMIN_EMAILS`,
   # and optional OAuth/R2 values.
   ```
2. **Export Compose environment & validate configuration**:
   ```bash
   set -a && source .env.production && set +a
   docker compose -f docker-compose.prod.yml config -q
   ```
3. **Start private PostgreSQL & run Prisma migrations**:
   ```bash
   docker compose -f docker-compose.prod.yml up -d postgres
   docker compose -f docker-compose.prod.yml --profile ops run --rm migrate
   ```
4. **Build and launch TRACE**:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build trace
   curl -fsS http://127.0.0.1:3000/api/health
   ```
5. **Configure Nginx + TLS** (after replacing `trace.example.com` and certificate paths):
   - Place `nginx/trace.conf` in `/etc/nginx/sites-available/trace.conf` and symlink to `/etc/nginx/sites-enabled/trace.conf`.
   - Test with `sudo nginx -t && sudo systemctl reload nginx`.

---

## 4. Cloudflare R2 CDN Assets (Optional)

If offloading `public/assets/` to Cloudflare R2:
1. Run dry-run first: `npm run assets:upload-r2`
2. With explicit approval and CLI credentials (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`), execute: `node scripts/upload-r2.mjs --execute`
3. Set `NEXT_PUBLIC_ASSET_BASE_URL` in `.env.production` to the public credential-free R2 CDN URL before building the Docker image (since `NEXT_PUBLIC_*` variables are inlined at Next.js build time).
4. Keep `/pyodide/` same-origin (`resolveAssetUrl` leaves non-`/assets/` paths local).

---

## 5. Rollback Procedure

1. Keep pre-deploy logical PostgreSQL backup using `./scripts/db-backup.sh` before any schema migration.
2. Tag known-good Docker images before rebuilding (`docker tag trace-app:latest trace-app:previous`).
3. To roll back code: check out previous release tag and re-run `docker compose -f docker-compose.prod.yml up -d --build trace`.
4. To roll back database state: stop `trace`, restore verified `.dump` into target DB, and restart.
