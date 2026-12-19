# TRACE — Backup & Recovery Guide

TRACE stores persistent authenticated user data (`User`, Auth.js sessions/accounts, `Character`, `GameSave` JSONB snapshots, `PlayerPreferences`) in PostgreSQL.

## 1. Automated Logical Backup Script

`scripts/db-backup.sh` creates compressed custom-format PostgreSQL dumps (`pg_dump --format=custom --no-owner --no-acl`) without echoing secrets:

```bash
cd trace
./scripts/db-backup.sh                # Writes timestamped dump under ./backups/
./scripts/db-backup.sh /var/backups   # Writes to custom directory
```

Backups default to `chmod 600` and `/backups` + `*.dump` are gitignored so snapshots are never committed.

---

## 2. Backup + Restore Verification Drill

`scripts/db-restore-verify.sh` automates end-to-end backup verification:

1. Generates a fresh custom-format `.dump` via `./scripts/db-backup.sh`.
2. Restores either into:
   - a temporary `trace_restore_verify` database (when `RESTORE_ADMIN_URL` is provided by a DB administrator/VPS superuser), **or**
   - an empty isolated shadow database (`SHADOW_DATABASE_URL`, e.g., `trace_shadow`) when running with a minimally privileged application role (`trace_app`) that lacks `CREATEDB`.
3. Refuses to touch `DATABASE_URL` or any non-empty target database.
4. Verifies all **11 core & release schema tables** (`User`, `Account`, `Session`, `Character`, `GameSave`, `PlayerPreferences`, `CitizenAgentState`, `EconomicAccount`, `FeedbackSubmission`, `MvpMetricEvent`, `_prisma_migrations`) and counts applied `_prisma_migrations` entries.
5. Cleans up the temporary target database/schema on exit.

Run locally or in ops maintenance windows:
```bash
./scripts/db-restore-verify.sh
```

---

## 3. VPS Docker Production Backup Commands

When running under `docker-compose.prod.yml`:

```bash
# Backup directly from private Postgres container
docker exec -t trace-postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  --format=custom --no-owner --no-acl > "trace_prod_$(date -u +%Y%m%dT%H%M%SZ).dump"

# Restore into freshly initialized Postgres container
docker compose -f docker-compose.prod.yml stop trace
cat trace_prod_TIMESTAMP.dump | docker exec -i trace-postgres pg_restore \
  -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --no-acl
docker compose -f docker-compose.prod.yml start trace
```

## 4. Recommended Retention Schedule

- Pre-migration snapshot before every production release.
- Daily automated off-host snapshot retained for 14 days.
- Weekly restore verification drill against a disposable database.
