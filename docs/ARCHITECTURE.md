# TRACE — Technical Architecture

## 1. Current Implementation Status (`TRACE-010 / Economy Update`)

TRACE runs on **Next.js 15 App Router** (`next@15.5.31`, `react@19.0.0`, `phaser@4.0.0`, `typescript@^5` strict mode, Tailwind CSS v4, Zustand v5, Prisma ORM v6 + PostgreSQL, Auth.js v5, Zod, `@aws-sdk/client-s3`, `@monaco-editor/react` + `monaco-editor`, `pyodide`):

- **App Router Pages & Build Isolation**:
  - [src/app/page.tsx](../src/app/page.tsx), [src/app/credits/page.tsx](../src/app/credits/page.tsx), [src/app/layout.tsx](../src/app/layout.tsx), [src/app/globals.css](../src/app/globals.css).
  - [next.config.mjs](../next.config.mjs) uses `distDir: process.env.NEXT_DIST_DIR || '.next'`; `npm run dev` targets `.next-dev/` so development servers never collide with `npm run build` / Playwright `.next/` outputs.
- **Phaser World Engine (`src/game/`)**:
  - [src/game/main.ts](../src/game/main.ts) — `384×216` logical canvas, `pixelArt: true`, `antialias: false`, `roundPixels: true`, `audio: { noAudio: true }` (audio handled cleanly via WebAudio synthesizer in `src/lib/audio/sfx.ts` so HMR/StrictMode teardowns cannot close an active `AudioContext`), Arcade Physics (`gravity: 0`).
  - [src/game/scenes/WorldScene.ts](../src/game/scenes/WorldScene.ts) & [src/game/systems/WorldManager.ts](../src/game/systems/WorldManager.ts) — Reusable multi-map loader (`apartment`, `nova_city`, `acme_reception`, `engineering_dept`, `security_dept`, `forensics_lab`, `novabank`, `novamart`, and 5 Maple Row `residence_*` interiors), NPC waypoint patrols, fade transitions, crisp sans-serif `[E]` prompts, and keyboard lock when UI overlays or TRACE OS are active.
- **Persistent Economy, Banking & Commerce (`src/features/economy/`)**:
  - Integer Nova Credits (`NC`), double-entry idempotent `TransactionLedger`, `BankingService`, `EmploymentEngine` & `PayrollService` (`22,000–200,000 NC`), `ExpenseScheduler`, `PricingEngine`, `ShopEngine`, and `BusinessAccountingService` (daily overhead & automated restocking), paired with TRACE OS **NovaBank**, **CareerHub**, **Personal Finance**, **NovaCity Stores**, and in-world `ShopModal`. See [ECONOMY.md](./ECONOMY.md), [BANKING.md](./BANKING.md), [EMPLOYMENT.md](./EMPLOYMENT.md), and [BUSINESS_SIMULATION.md](./BUSINESS_SIMULATION.md).
- **Living World Simulation & Local AI (`src/features/living-world/`, `src/server/ai/`)**:
  - Persistent `WorldClock`, `WorldEventBus`, `AgentManager`, `AgentScheduler`, `AgentMemoryService`, `RelationshipEngine`, integer `EconomyEngine`, `AgentDecisionEngine`, `AgentActionValidator`, `SimulationPersistenceService`, plus loopback-locked serialized `OllamaProvider` (`qwen2.5-coder:7b`, `maxConcurrent=1`, `num_ctx: 2048`) and `DeterministicFallbackProvider`. See [LIVING_WORLD.md](./LIVING_WORLD.md) and [AI_AGENT_ARCHITECTURE.md](./AI_AGENT_ARCHITECTURE.md).
  - Core Engines in `src/game/systems/`: `DialogueEngine.ts`, `ProgressionEngine.ts` (`100*(L-1)*L/2` XP curve & rank separation), `QuestEngine.ts` (cycle detection), `SkillTreeEngine.ts`, `InventoryEngine.ts`, `EvidenceEngine.ts` (`observed` / `reported` / `inferred` classification), `RewardEngine.ts` (txId-idempotent), `WorkstationManager.ts`.
- **Deterministic Security Simulation (`src/features/security-sim/`)**:
  - `SecuritySimulationEngine.ts`, `DeductionEngine.ts`, `IncidentManager.ts`, plus typed specs in `src/content/security/` (`incidentsCatalog.ts`, `detectionExercises.ts`, `securityHints.ts`, `securityToolsCatalog.ts`). See [SECURITY_SIMULATIONS.md](./SECURITY_SIMULATIONS.md), [DEDUCTION_ENGINE.md](./DEDUCTION_ENGINE.md), and [INCIDENT_AUTHORING.md](./INCIDENT_AUTHORING.md).
- **TRACE OS Desktop & Virtual Apps (`src/features/trace-os/`)**:
  - **Application Registry & Authoring** ([appRegistry.ts](../src/features/trace-os/registry/appRegistry.ts)): Add a new app by defining a `TraceOsAppDefinition` entry in `TRACE_OS_APPS`, assigning permitted `WorkstationId`s, and registering its React body inside `renderAppContent()` in [TraceOsDesktop.tsx](../src/features/trace-os/desktop/TraceOsDesktop.tsx).
  - **Window Lifecycle** ([WindowManager.ts](../src/features/trace-os/windows/WindowManager.ts), [useTraceOsStore.ts](../src/features/trace-os/stores/useTraceOsStore.ts), [WindowFrame.tsx](../src/features/trace-os/components/WindowFrame.tsx)): Ephemeral window state (drag, resize, focus z-index, minimize, maximize, viewport clamping, singleton reuse) lives strictly in `useTraceOsStore`, isolated from persistent progression state. Pressing `Escape` closes popovers, then the top focused window, before exiting the workstation cleanly.
  - **Virtual Filesystem & Simulated Terminal** ([VirtualFileSystem.ts](../src/features/trace-os/filesystem/VirtualFileSystem.ts), [TerminalRegistry.ts](../src/features/trace-os/terminal/TerminalRegistry.ts)): POSIX path normalization blocks traversal above `/home`; virtual file edits override read/write files locally in `virtualFileEdits`; Terminal executes strictly deterministic commands (`help`, `clear`, `pwd`, `ls`, `cd`, `cat`, `whoami`, `date`, `history`, `echo`) and refuses host/external commands.
- **Backend, Auth & Persistence (`prisma/`, `src/server/`, `src/app/api/`, `src/stores/`, `src/lib/`)**:
  - [prisma/schema.prisma](../prisma/schema.prisma) — PostgreSQL schema (`User`, Auth.js `Account`/`Session`/`VerificationToken`, `Character` with 3-per-account cap, `GameSave` JSONB snapshots w/ revision tracking, `PlayerPreferences`, `CitizenAgentState`, `CitizenMemory`).
  - [src/auth.ts](../src/auth.ts) & [src/server/auth/session.ts](../src/server/auth/session.ts) — Auth.js v5 + `@auth/prisma-adapter` database sessions, optional GitHub/Google OAuth, and `requireAuthenticatedUser()` ownership enforcement.
  - [src/lib/validation/saveValidation.ts](../src/lib/validation/saveValidation.ts) — Strict Zod save snapshot validation (`256 KB` cap, `32 KB` code cap, world boundary & enum checks), bounded HTTP body parsing, and rate limiting.
  - [src/stores/gameStore.ts](../src/stores/gameStore.ts) & [src/lib/save/cloudSaveClient.ts](../src/lib/save/cloudSaveClient.ts) — Debounced checkpoint sync (`never` per movement frame), optimistic concurrency conflict resolution (`409 SAVE_CONFLICT`), account-scoped local cache (`trace_save_v6_acct_<userId>_<charId>`), and guest-to-account import (`v1`–`v6`). See [DATABASE.md](./DATABASE.md), [AUTHENTICATION.md](./AUTHENTICATION.md), [CLOUD_SAVES.md](./CLOUD_SAVES.md), and [R2_SETUP.md](./R2_SETUP.md).

---

## 2. Target Technology Stack (Full Roadmap)

| Layer | Technology | Status in TRACE-007 |
|---|---|---|
| App Framework | Next.js App Router + TypeScript (`strict: true`) | **Implemented** |
| Styling & UI | Tailwind CSS + shadcn/ui patterns + Lucide icons | **Implemented** |
| Client State | Zustand (`useGameStore` + ephemeral `useTraceOsStore`) | **Implemented** |
| Game Engine | Phaser 4 + Tiled-compatible 13-map world | **Implemented (`WorldManager` / `WorldScene`)** |
| Economy & Banking | `EconomyEngine`, `TransactionLedger`, `NovaBank`, `CareerHub`, `NovaMart`, `Victor's Electronics` | **Implemented (`TRACE-010`)** |
| Living World & AI | `AgentManager`, `WorldClock`, `EconomyEngine`, serialized Ollama (`qwen2.5-coder:7b`) + fallback | **Implemented (`TRACE-009`)** |
| Audio & Voice | WebAudio synth ambience/SFX + Web Speech API narration (`voice.ts`) | **Implemented** |
| Code Editor & Python | Monaco Editor (`CodeStudioApp`) + Isolated Pyodide Sandbox | **Implemented (`PY-001`..`PY-003` + `ToolboxApp`)** |
| Security Simulation | `SecuritySimulationEngine`, `DeductionEngine`, `SecurityCenterApp`, `NetworkLabApp` | **Implemented (`SEC-001`..`SEC-003` + `ToolboxApp`)** |
| Database & Auth | PostgreSQL + Prisma ORM + Auth.js v5 (`PrismaAdapter`) | **Implemented (`trace_dev` local DB + API routes)** |
| Media Storage | Local `public/assets` + Cloudflare R2 (`@aws-sdk/client-s3`) | **Implemented (`upload-r2.mjs` + `resolveAssetUrl`)** |
| Testing | Vitest + Playwright | **Implemented (11 unit suites / 63 tests + 13 E2E specs)** |
| Deployment | Docker + Nginx + GitHub Actions CI | **Packaged (`Dockerfile`, `docker-compose.prod.yml`, `nginx/trace.conf`, `.github/workflows/ci.yml`)** |

---

## 3. Key Architectural Decisions

### AD-001: Decoupled Engine, UI, and Typed Content
- Phaser handles tilemaps, camera, physics/collision, animations, depth sorting, and spatial triggers.
- React + Zustand handle Main Menu, Career Select, HUD, Dialogue, TRACE OS Messages, Journal, and Inventory without mutating React state on every animation frame (position sync is throttled and only updates on checkpoints/stops).
- Quests, dialogues, NPCs, messages, and maps live in `src/content/` as typed modules with stable IDs.

### AD-002: Client-Only Phaser Lifecycle & Input Isolation
- `TraceGameShell` imports `PhaserGame` via `next/dynamic(..., { ssr: false })`.
- `PhaserGame` destroys the Phaser instance on unmount so route changes (`/` ↔ `/credits`) never duplicate `<canvas>` elements.
- `WorldScene` locks and resets keyboard keys whenever `activeOverlay !== 'none'` or `screen !== 'playing'`, preventing dialogue, RPG overlays, TRACE OS terminal commands, or Monaco typing from leaking into player movement.

### AD-003: Isolated Browser Python Execution (`Pyodide 314.0.8`)
- Player Python code runs strictly client-side inside an opaque `<iframe sandbox="allow-scripts">` (no `allow-same-origin`, `allow-top-navigation`, or `allow-popups`), a strict `<meta http-equiv="Content-Security-Policy">` restricting network strictly to local static `/pyodide/` assets, a dedicated ES Module Web Worker, worker-level `fetch`/`XHR`/`WebSocket` guards, and `PythonExecutionController` schema + `requestId` checks. See [PYTHON_RUNTIME.md](./PYTHON_RUNTIME.md) and [EXECUTION_ISOLATION.md](./EXECUTION_ISOLATION.md).

### AD-004: Deterministic Cybersecurity Simulations (`TRACE-006`)
- Security gameplay operates exclusively against fictional, deterministic models (synthetic logs, RBAC ownership rules, Detection tuning datasets, and Network Lab firewall policies)—never scanning external targets or exposing exploitable production services. See [SECURITY_SIMULATIONS.md](./SECURITY_SIMULATIONS.md) and [DEDUCTION_ENGINE.md](./DEDUCTION_ENGINE.md).

### AD-005: Persistence & Authorization Model
- **TRACE-001..010**: Guest saves persist cleanly in `localStorage` (`trace_save_v6` holding `version: 8` snapshots, migrating from `v1`..`v7`). Authenticated users persist multi-character profiles (max 3), `JSONB` `GameSave` snapshots with monotonic revision concurrency, `CitizenAgentState`/`CitizenMemory` simulation tables, and 12 relational PostgreSQL economy tables (`EconomicAccount`, `LedgerTransaction`, `LedgerEntry`, `Employer`, `EmploymentContract`, `PayrollRecord`, `ScheduledExpense`, `Business`, `Product`, `ShopInventory`, `PurchaseRecord`, `EconomicEvent`) with strict `zod` validation, rate/payload guards, and server-derived session ownership (`requireAuthenticatedUser()`). See [DATABASE.md](./DATABASE.md), [AUTHENTICATION.md](./AUTHENTICATION.md), [CLOUD_SAVES.md](./CLOUD_SAVES.md), [LIVING_WORLD.md](./LIVING_WORLD.md), [AI_AGENT_ARCHITECTURE.md](./AI_AGENT_ARCHITECTURE.md), and [ECONOMY.md](./ECONOMY.md).

### AD-006: Unified Asset Resolver (Local + Cloudflare R2)
- [src/lib/assets/manifest.ts](../src/lib/assets/manifest.ts) resolves assets from `public/assets/...` in development, supports credential-free `NEXT_PUBLIC_ASSET_BASE_URL` for CDN/R2 delivery, strictly keeps `/pyodide/` same-origin, and pairs with `scripts/upload-r2.mjs` (`--dry-run` / `--execute`, SHA-256 content hashes, versioned keys, no remote deletions).

### AD-007: TRACE OS Extension & Content Authoring
- **Add a Workstation**: Register a `WorkstationDefinition` in [WorkstationManager.ts](../src/game/systems/WorkstationManager.ts).
- **Add an Application**: Add metadata to `TRACE_OS_APPS` in [appRegistry.ts](../src/features/trace-os/registry/appRegistry.ts), enable its ID inside target workstation `availableApps`, and map its React component in `renderAppContent()` in [TraceOsDesktop.tsx](../src/features/trace-os/desktop/TraceOsDesktop.tsx).
- **Add Virtual Files / Terminal Commands / KB / Messages**: Append typed entries in [virtualFilesCatalog.ts](../src/content/virtual-files/virtualFilesCatalog.ts), `TERMINAL_COMMANDS` in [TerminalRegistry.ts](../src/features/trace-os/terminal/TerminalRegistry.ts), [knowledgeBaseCatalog.ts](../src/content/knowledge-base/knowledgeBaseCatalog.ts), and [traceOsMessages.ts](../src/content/messages/traceOsMessages.ts).
