# TRACE — Authentication & Server Authorization (`TRACE-007`)

TRACE integrates **Auth.js v5 (`next-auth@5.0.0-beta.32`)** with `@auth/prisma-adapter` and **database-backed sessions** (`session: { strategy: 'database' }`).

---

## 1. OAuth Configuration (GitHub & Google)

Authentication credentials live strictly in server environment variables (`trace/.env`):

```bash
AUTH_SECRET="<openssl rand -base64 32>"
AUTH_TRUST_HOST="true"

# Optional GitHub OAuth App
# Callback URL: http://localhost:8080/api/auth/callback/github
AUTH_GITHUB_ID=""
AUTH_GITHUB_SECRET=""

# Optional Google OAuth Client
# Redirect URI: http://localhost:8080/api/auth/callback/google
AUTH_GOOGLE_ID=""
AUTH_GOOGLE_SECRET=""
```

- Providers are registered dynamically inside `src/auth.ts` **only when both ID and secret are configured**.
- The UI queries `/api/auth/providers-status` and never exposes fake or non-functional sign-in buttons when OAuth credentials are absent; Guest Mode remains 100% playable offline/locally.
- `useSecureCookies` is managed natively by Auth.js: HTTPS deployments receive `__Secure-` prefixed `HttpOnly`, `SameSite=Lax` cookies, while local HTTP dev (`localhost` / `127.0.0.1`) continues functioning cleanly.

---

## 2. Authorization & Account Ownership Guarantees

Every private endpoint (`src/app/api/profile`, `characters`, `saves`, `preferences`) executes through `requireAuthenticatedUser()` (`src/server/auth/session.ts`):
1. Calls `await auth()` and verifies `session?.user?.id` against PostgreSQL `Session` records. Unauthenticated requests receive `401 UNAUTHORIZED`.
2. Ownership (`ownerId === authenticatedUserId`) is enforced server-side in `characterService.ts` and `cloudSaveService.ts`. Foreign character/save IDs fail with `404` to prevent cross-account data access or existence leakage.
3. Fictional gameplay RBAC inside Security Center never substitutes for real server authorization, and browser-side Python execution remains trapped inside an opaque sandboxed `<iframe sandbox="allow-scripts">` with strict CSP (`connect-src ${origin}/pyodide/ blob: data:`), preventing access to session cookies, DOM, `localStorage`, or `/api/*` APIs.
