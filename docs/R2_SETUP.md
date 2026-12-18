# TRACE — Cloudflare R2 Public Asset Pipeline

Public visual assets (tilesets, sprites, portraits, pixel UI icons, licenses, and `asset-manifest.json`) are resolved through `resolveAssetUrl()` in `src/lib/assets/manifest.ts` and synchronized via `scripts/upload-r2.mjs`.

---

## 1. Security Boundaries

- **Never store private saves, user data, database credentials, or Auth secrets in the R2 bucket.**
- **Never commit `R2_*` credentials or embed credentials inside `NEXT_PUBLIC_ASSET_BASE_URL`.** `resolveAssetUrl()` explicitly rejects any URL containing `username:password`.
- **Keep `/pyodide/` isolated**: `resolveAssetUrl()` always keeps `/pyodide/...` on same-origin so the Python runtime sandbox CSP (`connect-src ${origin}/pyodide/ blob: data:`) stays tightly locked and never loosens to external media origins.

---

## 2. Configuration & Safe Synchronization

In `trace/.env`:

```bash
# Development default: leave NEXT_PUBLIC_ASSET_BASE_URL empty to serve from /public/assets/
NEXT_PUBLIC_ASSET_BASE_URL=""

# Server / CLI upload credentials (keep server-side only)
R2_ACCOUNT_ID=""
R2_ACCESS_KEY_ID=""
R2_SECRET_ACCESS_KEY=""
R2_BUCKET_NAME=""
```

Preview asset hashes, MIME types, and immutable versioned object keys without uploading:

```bash
npm run assets:upload-r2
```

When explicitly ready to sync public game media to your authorized Cloudflare R2 bucket:

```bash
node scripts/upload-r2.mjs --execute
```

`upload-r2.mjs` verifies every file referenced in `public/assets/asset-manifest.json`, computes SHA-256 digests, uploads immutable versioned keys (`v<manifestVersion>/<path>.<hash8>.<ext>` with `max-age=31536000, immutable`) + canonical paths (`max-age=86400`), retries transient failures, and **never deletes remote objects automatically**.
