# TRACE — Database Architecture & Local PostgreSQL Setup

TRACE uses **PostgreSQL** with **Prisma ORM** (`prisma@6.19.3`) cleanly separated into identity/session tables, character metadata, `JSONB` game save snapshots, and user preferences.

---

## 1. Local Development Provisioning

Ensure PostgreSQL is running locally (`pg_isready`), then create an isolated database role (`trace_app` with `NOSUPERUSER NOCREATEDB NOCREATEROLE`) and dedicated development/shadow databases without touching unrelated databases:

```sql
CREATE ROLE trace_app WITH LOGIN PASSWORD '<STRONG_LOCAL_PASSWORD>' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
CREATE DATABASE trace_dev OWNER trace_app;
CREATE DATABASE trace_shadow OWNER trace_app;
```

Configure `trace/.env` from `trace/.env.example`:

```bash
DATABASE_URL="postgresql://trace_app:<PASSWORD>@localhost:5432/trace_dev?schema=public"
SHADOW_DATABASE_URL="postgresql://trace_app:<PASSWORD>@localhost:5432/trace_shadow?schema=public"
```

Run migrations and generate the Prisma client:

```bash
npm run db:migrate
npm run db:generate
```

> In production deployments (VPS + private PostgreSQL), run `npx prisma migrate deploy` with a migration credential, and connect the running Next.js service as a minimally privileged role holding only table DML permissions (`SELECT, INSERT, UPDATE, DELETE`) without schema DDL rights.

---

## 2. Schema Summary (`prisma/schema.prisma`)

- **`User`, `Account`, `Session`, `VerificationToken`**: Standard Auth.js v5 / `@auth/prisma-adapter` relational models using server-generated CUIDs.
- **`Character`**: Stores `id`, `ownerId` (`User.id`, cascade delete), `displayName`, `career`, `appearance`, `fictionalEmployeeId`, `rank`, `level`, `currentMap`, `createdAt`, `lastPlayedAt`. Indexed on `(ownerId, lastPlayedAt)`. Neither player names nor fictional employee IDs are globally unique database identifiers.
- **`GameSave`**: Stores `id`, `characterId` (`Character.id`, cascade delete), `slot` (default `'primary'`), `schemaVersion` (`6`), `snapshot` (`JSONB` holding `SaveGameData`), monotonic `revision` (`Int`), and timestamps. Unique `(characterId, slot)` constraint + `(characterId, updatedAt)` index.
- **`PlayerPreferences`**: Per-user `audioSettings`, `displaySettings`, `accessibilitySettings`, and `otherSettings` (`JSONB`).
