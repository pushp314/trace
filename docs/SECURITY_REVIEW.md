# TRACE v1.0.0-beta.1 — Security Architecture & Release Review

This document summarizes the implemented security boundaries for **TRACE Public Beta** (`1.0.0-beta.1`) alongside known browser/host constraints.

## 1. Browser Python Runtime Isolation (`src/features/python-runtime/`)

- **Client-Only Execution**: Arbitrary player Python code runs strictly inside the player's browser via Pyodide `314.0.8` — never on the Next.js server or VPS.
- **Boundary Controls**:
  - Dedicated opaque `<iframe sandbox="allow-scripts">` (omitting `allow-same-origin`, `allow-top-navigation`, and `allow-popups`) so executed Python cannot read parent DOM, cookies, `localStorage`, or Auth.js session state.
  - Strict iframe CSP (`default-src 'none'`, `connect-src ${origin}/pyodide/ blob: data:`) plus COOP/CORS headers scoped solely to `/pyodide/:path*`.
  - Dedicated ES Module Web Worker overriding `fetch`, `XMLHttpRequest`, and `WebSocket` inside Python execution scope.
  - Controller-enforced `requestId` matching, message-type allowlists, `16 KB` source cap, `64 KB` input cap, `32 KB` stdout/stderr cap, hard timeout enforcement, and worker termination on Stop.
- **Honest Limitation**: Browser sandboxes are defense-in-depth inside the user's own browser process; side-channel timing or browser engine vulnerabilities cannot be eliminated purely in JS/WASM, which is why server-side execution of untrusted code is never permitted.

## 2. Deterministic Cybersecurity Simulations (`src/features/security-sim/`)

- **Zero External Offensive Capability**: All topology nodes, firewall rules, logs, employees, and RBAC regression checks run against deterministic in-memory TypeScript datasets.
- **No Exposed Vulnerable Endpoints**: Production builds contain zero intentionally exploitable routes or simulated lab sockets.

## 3. Authentication, Ownership & Input Validation (`src/server/`, `src/app/api/`)

- **Database Sessions (Auth.js v5)**: Session tokens live server-side in PostgreSQL (`Session` table) rather than unrevocable stateless tokens containing secrets.
- **Strict Ownership & Maintainer Allowlist**: Every private API route (`/api/profile`, `/api/characters/*`, `/api/saves/*`, `/api/preferences`, `/api/economy/*`) calls `requireAuthenticatedUser()` and filters queries by `sessionUser.userId`. Admin routes (`/api/admin/feedback`, `/admin/feedback`) enforce `requireAdminUser()` against `TRACE_ADMIN_EMAILS` and fail closed (`401`/`403`) whenever unset or mismatched. Unauthenticated access returns `401`; cross-account reads/writes return `404`/`403`.
- **Save Snapshot Validation**: `src/lib/validation/saveValidation.ts` validates untrusted client payloads with strict `zod` schemas (`256 KB` payload cap, `32 KB` code edit limit, enum checks on maps/careers/quests) and `readJsonBodyBounded` protects HTTP body parsing.
- **Concurrency & Rate Limiting**: Optimistic `revision` checks (`409 SAVE_CONFLICT`) prevent silent overwrite races; per-user in-memory write throttling guards character/save/import endpoints (note: single-process store; Redis recommended if horizontally scaling beyond 1 container).

## 4. Security Headers, Observability & Secret Hygiene

- **HTTP Headers**: Configured across `next.config.mjs` (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`) and `nginx/trace.conf` (adds TLS 1.2/1.3, HSTS, `1m` max body size, API rate limiting, and Pyodide/Monaco-compatible CSP).
- **Redacting Structured Logger (`src/server/observability/logger.ts`)**: Generates `x-request-id` correlation headers and strips sensitive keys (`password`, `secret`, `token`, `cookie`, `authorization`, `snapshot`, `rawSave`, `sourceCode`, `virtualFileEdits`, `code`) before writing logs.
- **Zero Client Secrets**: `DATABASE_URL`, `AUTH_SECRET`, OAuth secrets, and `R2_SECRET_ACCESS_KEY` stay strictly server/CLI side.
