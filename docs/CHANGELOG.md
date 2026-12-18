# Changelog

All notable milestones and architectural changes to **TRACE — The Art of Investigation** will be recorded in this file.

## [1.0.0-alpha] - 2026-12-19 — TRACE-008: Game Polish, Quality Assurance & Production Release

### Added & Improved
- **Story Convergence & Alpha Campaign Debrief (`ChapterCompleteModal`, `worldDialogues.ts`, `traceOsMessages.ts`, `gameStore.ts`)**: Completing either `PY-003` or `SEC-003` unlocks `completedAlphaCampaign`, dispatches N's encrypted convergence transmission (`msg_n_alpha_cliffhanger`), enables **Marcus Vale**'s gated briefing, and exposes the non-blocking **ALPHA DEBRIEF** view linking both tracks to Project MIRROR and `2029-04-17` Building B without revealing **The Archivist**'s identity.
- **Visual, Audio & UX Polish**: Added grounded character contact shadows and zone ambient grading in `WorldScene` and `MenuBackdropScene`, eager `<img>` sprite previews (`PixelSpritePreview.tsx`), `evidence_found` / `level_up` / `error` WebAudio chimes with warm low-pass ambience filtering (`src/lib/audio/sfx.ts`), objective hints inside the HUD card (`GameHud.tsx`), dynamic lazy loading for TRACE OS apps (`TraceOsDesktop.tsx`) and game overlays, desktop keyboard advisory below `1024px` (`MainMenuOverlay.tsx`), and updated credits (`CreditsModal.tsx`, `/credits`).
- **Observability, Security & Production Packaging**: Added redacting structured server logger (`src/server/observability/logger.ts`), `x-request-id` correlation headers across `/api/*`, readiness `/api/health` (`version: '1.0.0-alpha'`, `database`, `uptimeSeconds`), security response headers & standalone packaging (`next.config.mjs`), multi-stage `Dockerfile`, `.dockerignore`, private-DB `docker-compose.prod.yml`, `.env.production.example`, `nginx/trace.conf`, GitHub Actions CI (`.github/workflows/ci.yml`), and PostgreSQL backup/restore verification scripts (`scripts/db-backup.sh`, `scripts/db-restore-verify.sh`).
- **Release Docs & Verification**: Bumped version to `1.0.0-alpha`; authored [DEPLOYMENT.md](./DEPLOYMENT.md), [PRODUCTION_CHECKLIST.md](./PRODUCTION_CHECKLIST.md), [BACKUP_AND_RECOVERY.md](./BACKUP_AND_RECOVERY.md), [SECURITY_REVIEW.md](./SECURITY_REVIEW.md), [RELEASE_NOTES.md](./RELEASE_NOTES.md), and [KNOWN_ISSUES.md](./KNOWN_ISSUES.md).

## [0.7.0] - 2026-12-18 — TRACE-007: Database, Authentication, Cloud Saves and Media Infrastructure

### Added
- **PostgreSQL & Prisma Backend (`prisma/schema.prisma`, `src/server/`)**: Provisioned dedicated local database (`trace_dev`) and minimally privileged `trace_app` role; modeled `User`, Auth.js `Account`/`Session`/`VerificationToken`, `Character` (capped at 3 per account), `GameSave` (`JSONB` snapshots + monotonic `revision`), and `PlayerPreferences`.
- **Auth.js v5 & Strict Server Authorization (`src/auth.ts`, `src/app/api/`)**: Added database-session Auth.js integration with optional GitHub/Google OAuth, `requireAuthenticatedUser()` ownership checks preventing cross-account access, Zod untrusted save validation (`saveValidation.ts`, `256 KB` payload limit, `32 KB` code cap, world bounds), request size limits, and write rate limiting across `/api/profile`, `/api/characters`, `/api/saves`, `/api/saves/import-guest`, and `/api/preferences`.
- **Cloud Sync, Conflict Resolution, Guest Migration & R2 Pipeline**: Added `AccountProfileModal`, `SaveConflictModal`, Main Menu `LOAD GAME` / `MY PROFILE` / `SIGN IN`, HUD sync status indicator (`Saved locally`, `Synchronizing...`, `Cloud save complete`, `Offline`, `Conflict detected`), debounced/checkpoint cloud sync (never on raw movement frames), shared-browser account-scoped cache isolation, `scripts/upload-r2.mjs` (dry-run & SHA-256 versioned S3 upload), and security update `next@15.5.31`.

## [0.6.0] - 2026-12-18 — TRACE-006: Cybersecurity Career and Digital Investigation Engine

### Added
- **Deterministic Security Simulation & Deduction Engines (`src/features/security-sim/`)**: Added `SecuritySimulationEngine` (event filtering, chronological timeline synthesis, gateway + RBAC ownership evaluation + 4-case security regression suite, Detection Engineering TP/FP/FN alert-fatigue tuner, and Network segmentation policy verifier), `DeductionEngine` (distinguishing `observed`, `reported`, and `inferred` records, rejecting witness-only claims with Elena Ward feedback), and `IncidentManager`.
- **Upgraded Security Center, Network Lab & Career-Aware Toolbox**: Transformed **Security Center** into a 5-tab investigation workbench (*Triage & Logs*, *Timeline* with persisted annotations, *Deduction Board*, *Policy & Detection* lab, *Incident Report* composer + Elena progressive hints). Added **Network Lab** (`network_lab`) with interactive SVG internal trust-boundary diagram and firewall `ALLOW`/`DENY` rule toggles. Extended **Toolbox** to display and run unlocked Security tools (`Incident Timeline Builder`, `Permission Auditor`, `Architecture Reviewer`).
- **Digital Forensics Lab & Three Complete Security Investigations**: Added playable `24×18` **Digital Forensics Lab** (`forensics_lab` map north of Security Dept.) with Forensics Vault Cabinet evidence discovery, completed `SEC-001 — The Midnight Login` (`MIRROR-WATCH 2029-04-17`), added `SEC-002 — Someone Else's Records` (`MIRR-ACL-BYPASS`), added `SEC-003 — The Forgotten Server` (`ARCHIVE-MIRR-02` & brother cohort trail), expanded Security Knowledge Base to 14 articles, and upgraded saves to `v6` (`trace_save_v6`) migrating `v1`–`v5`.

## [0.5.0] - 2026-12-17 — TRACE-005: Python Runtime, Engineering Missions & Software Equipment

### Added
- **Isolated Browser Python Runtime (`src/features/python-runtime/`)**: Integrated genuine local `pyodide@314.0.8` execution (`scripts/sync-pyodide.mjs` -> `public/pyodide/`), CORS policy strictly on `/pyodide/:path*` (`next.config.mjs`), opaque `<iframe sandbox="allow-scripts">` with strict CSP (`default-src 'none'`, `connect-src ${origin}/pyodide/ blob: data:`), ES Module Web Worker with runtime `fetch`/`XMLHttpRequest`/`WebSocket` locks, unique `requestId` + schema-validated message protocol, `32 KB` output stream capping, `16 KB` source / `64 KB` input limits, hard timeouts, and clean Stop cancellation/recovery.
- **Upgraded Code Studio, Work Portal & New Toolbox App**: Extended Monaco Code Studio with Run, Run Tests, Stop, Save (plus 1.2s debounced workspace persistence), Reset confirmation, runtime status badge, error line highlighting + beginner traceback explanations linked to Knowledge Base articles, behavioural test results panel, mission requirements, and 5-stage progressive Adrian Cole / Maya Chen hints. Gated Work Portal assignment submission on matching tested code hashes (invalidated immediately on post-pass edits). Added **Toolbox** app to inspect validated snapshots and execute unlocked tools (`Transaction Calculator`, `Data Validator`, `Record Comparator`) against synthetic datasets.
- **Python Missions, Story Reveals & Save v5**: Upgraded `PY-001 — The Broken Routine` (`calculate_total`), added `PY-002 — The Missing Records` (`process_records` & `MIRROR-SYNC` reveal) and `PY-003 — The Duplicate Employee` (`compare_employee_records` & `E-0412` brother cohort clue), expanded Python Knowledge Base, wired consistent `ACM-0172` employee identifier + `mirror_0172.json` reveal, and upgraded local save schema to `v5` (`trace_save_v5`) with `v1`–`v4` migration preserving player code edits.

## [0.4.0] - 2026-12-17 — TRACE-004: TRACE OS, Interactive Workstations & Virtual Applications

### Added
- **Workstation & Window Architecture**: Added `WorkstationManager` (`ws_apartment_pc`, `ws_engineering_b2`, `ws_security_a2`), `appRegistry.ts`, `WindowManager.ts` (dragging, resizing, focus stacking, singleton reuse, minimize/maximize, viewport boundary clamping), `useTraceOsStore.ts`, `WindowFrame.tsx`, and `TraceOsDesktop.tsx`.
- **Virtual Filesystem & Terminal**: Added `VirtualFileSystem.ts` and `virtualFilesCatalog.ts` (`/home/user`, `/home/intern`, `/home/analyst`) with path traversal defense, read-only guards, CSV/JSON/MD/PY/LOG previews, and `TerminalRegistry.ts` supporting `help`, `clear`, `pwd`, `ls`, `cd`, `cat`, `whoami`, `date`, `history`, `echo` while safely rejecting unsupported commands.
- **Workstation Applications**: Built Messages (conditional career threads, attachments, predefined replies), File Explorer (auto-logging story evidence once), Work Portal (synced directly with `QuestEngine`), **Code Studio** (Monaco Editor loaded locally with Python syntax highlighting, file tabs, save/unsaved tracking, prerecorded `PY-001` traceback, and explicit `TRACE-005` Pyodide boundary), **Security Center** (`SEC-001` simulated authentication events, filter/sort, analyst notes), Evidence app, Knowledge Base (14 career guides), Journal Summary, and extended Settings + Notification Center.
- **Persistence & Verification**: Upgraded local save schema to `v4` (`trace_save_v4`) persisting virtual file edits, discovered files, terminal history, replies, workstation notes, and notifications with migration from `v1`/`v2`/`v3`. Verified with 35 passing Vitest unit tests, strict TypeScript/ESLint/Next build, and Playwright E2E coverage across both career workstations.

## [0.3.0] - 2026-12-17 — TRACE-003: Career Progression, Quest Engine, Inventory & Evidence System

### Added
- **Progression & Rank Systems**: Added `ProgressionEngine.ts` (`100*(L-1)*L/2` XP curve, multi-level gains, skill point grants) and 7-tier Python & Cybersecurity rank ladders explicitly separating level eligibility from mission/skill prerequisites.
- **Quest, Skill, Inventory, Evidence & Reward Engines**: Added `QuestEngine.ts` (5 categories, DFS cycle detection), `SkillTreeEngine.ts` (8 branches, 36 skills, 9 Software-as-Equipment tool abilities), `InventoryEngine.ts` (8 categories, story-essential item lock, pixel icons in `public/assets/ui/trace-item-icons.png`), `EvidenceEngine.ts` (observed facts vs witness statements vs hypotheses + notes), and idempotent `RewardEngine.ts` + `ProfileModal`, `SkillTreeModal`, upgraded `JournalModal`, `InventoryModal`, `EvidenceBoardModal`, and `trace_save_v3` migration.

## [0.2.0] - 2026-12-17 — TRACE-002: World Exploration, NPCs & Story Engine

### Added
- **5-Map World & Story Engine**: Replaced single-scene setup with reusable `WorldManager` and `WorldScene`, adding `nova_city` (`64×40`), `acme_reception` (`30×22`), `engineering_dept` (`36×24`), and `security_dept` (`36×24`), `11` NPCs with pixel portraits, `trace-world-extras.png` tileset, `DialogueEngine` + bottom RPG `DialogueBox`, 12-objective opening quest, Journal World Map, `gameEvents` typed event bus, WebAudio ambience, and `trace_save_v2` migration.

## [0.1.0] - 2026-12-17 — TRACE-001: First Playable Environment

### Added
- **App Router & Tooling**: Migrated from starter Pages Router to Next.js App Router (`src/app/page.tsx`, `src/app/credits/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`) with Tailwind CSS v4, strict TypeScript (`noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`), ESLint (`next lint`), Prettier, Vitest, and Playwright.
- **Asset Pipeline (`scripts/normalize-assets.mjs`)**: Extracted and normalized Kenney Roguelike Indoors (`kenney-indoors-packed.png`), Kenney Roguelike Modern City (`kenney-modern-city-packed.png`), Kenney Pixel UI (`kenney-pixel-ui-packed.png`), Puny Characters (`player-python.png`, `player-security.png`, palette-adapted `npc-caretaker.png`), and original TRACE 16×16 props (`trace-apartment-extras.png`), generating `public/assets/asset-manifest.json` and retaining licenses in `public/assets/licenses/`.
- **Phaser 4 Engine Integration**:
  - `384×216` logical viewport with nearest-neighbor texture filtering, disabled antialiasing, and responsive integer scaling (`src/game/main.ts`, `src/components/game/PhaserGame.tsx`).
  - `MenuBackdropScene`: live animated Nova City street corner behind the Main Menu and Career Select screens.
  - `ApartmentScene`: coherent `24×18` Tiled-compatible apartment map (`src/content/maps/apartmentMap.ts`) with `ground`, `decorative`, `collision`, and `foreground` layers, Y-sorted depth, camera follow, 4-direction normalized movement & idle/walk animations (`src/game/systems/movement.ts`), wall/furniture collisions, contextual `[E]` prompts, and input locking when UI overlays are active.
- **Gameplay, Story & UI**:
  - Main Menu (`New Game`, conditional `Continue`, `Settings`, `Credits`), Character & Career Selection (`Python Engineer` / `Cybersecurity Engineer` with pixel sprite previews).
  - Opening quest **"A New Beginning"** (`Collect your employee ID`, `Inspect your messages`, `Speak to the building caretaker`, `Leave the apartment`), Caretaker NPC **Arthur Vance** explaining controls naturally in dialogue with branching choice, TRACE OS **Messages** modal with Message 1 & Message 2 (`N`), Journal (`J`), Inventory (`I`), Objectives (`Tab`), Pause/Settings (`Esc`), compact HUD, and `localStorage` guest save/restore (`src/lib/save/localSave.ts`, `src/stores/gameStore.ts`).
- **Automated Verification**:
  - Unit tests (`tests/unit/`): 13 passing tests covering movement/collision math, 24×18 map structure, and local save/quest progression.
  - Playwright E2E test (`tests/e2e/trace-001.spec.ts`): end-to-end Chrome verification of menu, route navigation without Phaser duplication, career select, movement, wall collision, dialogue input lock, item pickup, TRACE OS Messages, NPC dialogue, reload persistence, quest completion, and `1280×720` / `1920×1080` scaling with zero console/page errors.

## [0.0.1] - 2026-12-17 — Project Initialization & Specification Documentation

### Added
- Recorded the TRACE Master Game Development Specification across `AGENTS.md`, `README.md`, `docs/GAME_DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/ASSETS.md`, `docs/ROADMAP.md`, and `docs/CHANGELOG.md`.
