# TRACE v1.0.0-beta.1 — Known Issues & Limitations

This document transparently lists the known scope boundaries and remaining limitations in `1.0.0-beta.1`.

1. **Desktop Viewport & Keyboard Focus**
   - Phaser world navigation (`WASD`/Arrows, `E`/`Enter`) and Monaco **Code Studio** are designed primarily for desktop viewports (`1280×720+`) with a hardware keyboard. On viewports narrower than `1024px`, TRACE OS switches windows cleanly into mobile-maximized mode and the UI displays an explicit desktop keyboard recommendation rather than virtual touch thumbsticks.

2. **Audio Track Provenance (WebAudio Synthesizer vs Howler.js Asset Packs)**
   - Audio uses an internal WebAudio procedural synthesizer (`src/lib/audio/sfx.ts`) supporting SFX, `evidence_found` / `level_up` chimes, and zone ambient beds (`apartment`, `city`, `office`, `lab`, `menu`) without risking browser `AudioContext` closure errors. Dedicated multi-track music files streamed via Howler.js are scheduled for Chapter 2 / Beta.

3. **Optional OAuth Credentials in Local / Guest Environments**
   - Auth.js GitHub and Google OAuth buttons appear only when `AUTH_GITHUB_*` or `AUTH_GOOGLE_*` server environment variables are configured. Without configured OAuth credentials, players play in full local guest mode (`trace_save_v6`), with honest configuration guidance shown in the Account Modal.

4. **Single-Process API Write Rate Limiter**
   - Server API write rate limiting (`src/server/security/rateLimit.ts`) uses an in-memory fixed-window map suitable for single-container VPS deployment. Horizontally scaling across multiple Node containers in Beta should replace it with Redis-backed shared rate limiting.

5. **Campaign Scope (`v1.0.0-beta.1` Act I)**
   - `v1.0.0-beta.1` concludes Act I (`PY-001`..`PY-003`, `SEC-001`..`SEC-003`, `ECO-001`..`ECO-004`) with N's **Project MIRROR** convergence debrief. Restricted Sublevel MIRR-0X, **The Archivist** confrontation, café interior exploration, and Act II quests remain locked intentionally for post-beta updates.

6. **Live VPS, Cloudflare R2 Upload & DNS Not Provisioned Automatically**
   - Docker, Compose, Nginx, GitHub Actions CI, and backup/restore templates are included and tested locally; live VPS provisioning, domain TLS certificates, and R2 bucket uploads (`--execute`) are intentionally withheld until explicit operator approval.

7. **Public Simulation AI Mode in Production**
   - Public deployments default to `AI_MODE=PUBLIC_SIMULATION` (deterministic memory-driven persona engine) and never connect to a developer's local Ollama workstation or paid AI APIs. Self-hosted single-user setups in development can opt into local Ollama (`qwen2.5-coder:7b`).
