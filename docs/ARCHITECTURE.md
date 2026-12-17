# TRACE — Technical Architecture

## 1. Current Implementation Status (`TRACE-004`)

TRACE runs on **Next.js 15 App Router** (`next@15.3.1`, `react@19.0.0`, `phaser@4.0.0`, `typescript@^5` strict mode, Tailwind CSS v4, Zustand v5, `@monaco-editor/react` + `monaco-editor`):

- **App Router Pages & Build Isolation**:
  - [src/app/page.tsx](../src/app/page.tsx), [src/app/credits/page.tsx](../src/app/credits/page.tsx), [src/app/layout.tsx](../src/app/layout.tsx), [src/app/globals.css](../src/app/globals.css).
  - [next.config.mjs](../next.config.mjs) uses `distDir: process.env.NEXT_DIST_DIR || '.next'`; `npm run dev` targets `.next-dev/` so development servers never collide with `npm run build` / Playwright `.next/` outputs.
- **Phaser World Engine (`src/game/`)**:
  - [src/game/main.ts](../src/game/main.ts) — `384×216` logical canvas, `pixelArt: true`, `antialias: false`, `roundPixels: true`, `audio: { noAudio: true }` (audio handled cleanly via WebAudio synthesizer in `src/lib/audio/sfx.ts` so HMR/StrictMode teardowns cannot close an active `AudioContext`), Arcade Physics (`gravity: 0`).
  - [src/game/scenes/WorldScene.ts](../src/game/scenes/WorldScene.ts) & [src/game/systems/WorldManager.ts](../src/game/systems/WorldManager.ts) — Reusable multi-map loader (`apartment`, `nova_city`, `acme_reception`, `engineering_dept`, `security_dept`), NPC waypoint patrols, fade transitions, and keyboard lock when UI overlays or TRACE OS are active.
  - Core Engines in `src/game/systems/`: `DialogueEngine.ts`, `ProgressionEngine.ts` (`100*(L-1)*L/2` XP curve & rank separation), `QuestEngine.ts` (cycle detection), `SkillTreeEngine.ts`, `InventoryEngine.ts`, `EvidenceEngine.ts`, `RewardEngine.ts` (txId-idempotent), `WorkstationManager.ts`.
- **TRACE OS Desktop & Virtual Apps (`src/features/trace-os/`)**:
  - **Application Registry & Authoring** ([appRegistry.ts](../src/features/trace-os/registry/appRegistry.ts)): Add a new app by defining a `TraceOsAppDefinition` entry in `TRACE_OS_APPS`, assigning permitted `WorkstationId`s, and registering its React body inside `renderAppContent()` in [TraceOsDesktop.tsx](../src/features/trace-os/desktop/TraceOsDesktop.tsx).
  - **Window Lifecycle** ([WindowManager.ts](../src/features/trace-os/windows/WindowManager.ts), [useTraceOsStore.ts](../src/features/trace-os/stores/useTraceOsStore.ts), [WindowFrame.tsx](../src/features/trace-os/components/WindowFrame.tsx)): Ephemeral window state (drag, resize, focus z-index, minimize, maximize, viewport clamping, singleton reuse) lives strictly in `useTraceOsStore`, isolated from persistent progression state. Pressing `Escape` closes popovers, then the top focused window, before exiting the workstation cleanly.
  - **Virtual Filesystem & Simulated Terminal** ([VirtualFileSystem.ts](../src/features/trace-os/filesystem/VirtualFileSystem.ts), [TerminalRegistry.ts](../src/features/trace-os/terminal/TerminalRegistry.ts)): POSIX path normalization blocks traversal above `/home`; virtual file edits override read/write files locally in `virtualFileEdits`; Terminal executes strictly deterministic commands (`help`, `clear`, `pwd`, `ls`, `cd`, `cat`, `whoami`, `date`, `history`, `echo`) and refuses host/external commands.
- **State & Versioned Persistence (`src/stores/`, `src/lib/`)**:
  - [src/stores/gameStore.ts](../src/stores/gameStore.ts) — Single authoritative Zustand progression, quest, evidence, inventory, reward, notification, and virtual workspace store connected via typed [gameEvents.ts](../src/lib/events/gameEvents.ts).
  - [src/lib/save/localSave.ts](../src/lib/save/localSave.ts) — Schema-validated `trace_save_v4` with automatic non-destructive migration from `trace_save_v1`, `trace_save_v2`, and `trace_save_v3`.

---

## 2. Target Technology Stack (Full Roadmap)

| Layer | Technology | Status in TRACE-004 |
|---|---|---|
| App Framework | Next.js App Router + TypeScript (`strict: true`) | **Implemented** |
| Styling & UI | Tailwind CSS + shadcn/ui patterns + Lucide icons | **Implemented** |
| Client State | Zustand (`useGameStore` + ephemeral `useTraceOsStore`) | **Implemented** |
| Game Engine | Phaser 4 + Tiled-compatible 5-map world | **Implemented (`WorldManager` / `WorldScene`)** |
| Audio | WebAudio synth ambience & SFX (Howler.js later) | **Implemented** |
| Code Editor & Python | Monaco Editor (`CodeStudioApp`) + Pyodide runner | **Monaco Implemented (`CodeStudioApp`); Pyodide planned for TRACE-005** |
| Security Simulation | Security Center synthetic telemetry UI | **Initial Triage UI Implemented; Grading planned for TRACE-006** |
| Database & Auth | PostgreSQL + Prisma ORM + Auth.js | *Planned (future milestone)* |
| Media Storage | Local `public/assets` + Cloudflare R2 resolver | **Local Resolver Implemented** |
| Testing | Vitest + Playwright | **Implemented (35 unit tests + E2E specs)** |
| Deployment | Docker + Nginx + GitHub | *Planned (future milestone)* |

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

### AD-004: Deterministic Cybersecurity Simulations (Future Milestone)
- Security gameplay operates exclusively against fictional, deterministic models (synthetic logs, permissions, and incident records)—never scanning external targets or exposing exploitable production services.

### AD-005: Persistence & Authorization Model
- **TRACE-001..005**: Local guest saves in `localStorage` (`trace_save_v5`, migrating seamlessly from `v1`/`v2`/`v3`/`v4`) with strict runtime validation (`isValidSaveData`), validated Python exercise snapshots, unlocked software tools, mentor hint progress, and `RewardEngine` idempotent `rewardTransactions`.
- **Future Milestones**: PostgreSQL + Prisma + Auth.js with server-side session ownership checks on all private save operations.

### AD-006: Unified Asset Resolver (Local + Cloudflare R2)
- [src/lib/assets/manifest.ts](../src/lib/assets/manifest.ts) resolves assets from `public/assets/...` in development and supports `NEXT_PUBLIC_ASSET_BASE_URL` for CDN/R2 public media delivery without exposing any secret credentials in browser bundles.

### AD-007: TRACE OS Extension & Content Authoring
- **Add a Workstation**: Register a `WorkstationDefinition` in [WorkstationManager.ts](../src/game/systems/WorkstationManager.ts).
- **Add an Application**: Add metadata to `TRACE_OS_APPS` in [appRegistry.ts](../src/features/trace-os/registry/appRegistry.ts), enable its ID inside target workstation `availableApps`, and map its React component in `renderAppContent()` in [TraceOsDesktop.tsx](../src/features/trace-os/desktop/TraceOsDesktop.tsx).
- **Add Virtual Files / Terminal Commands / KB / Messages**: Append typed entries in [virtualFilesCatalog.ts](../src/content/virtual-files/virtualFilesCatalog.ts), `TERMINAL_COMMANDS` in [TerminalRegistry.ts](../src/features/trace-os/terminal/TerminalRegistry.ts), [knowledgeBaseCatalog.ts](../src/content/knowledge-base/knowledgeBaseCatalog.ts), and [traceOsMessages.ts](../src/content/messages/traceOsMessages.ts).
