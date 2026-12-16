# TRACE — Technical Architecture

## 1. Current Implementation Status (`TRACE-001`)

The project has migrated from the starter Pages Router template to the **Next.js App Router** architecture (`next@15.3.1`, `react@19.0.0`, `phaser@4.0.0`, `typescript@^5` strict mode, Tailwind CSS v4, Zustand v5):

- **App Router Pages**:
  - [src/app/page.tsx](../src/app/page.tsx) — Main client-hosted game entry (`TraceGameShell`).
  - [src/app/credits/page.tsx](../src/app/credits/page.tsx) — Attribution & normalized asset manifest viewer.
  - [src/app/layout.tsx](../src/app/layout.tsx) & [src/app/globals.css](../src/app/globals.css) — `Press Start 2P`, `Inter`, and `JetBrains Mono` fonts + official TRACE color theme tokens.
- **Phaser Engine Layer (`src/game/`)**:
  - [src/game/main.ts](../src/game/main.ts) — `384×216` logical canvas, `pixelArt: true`, `antialias: false`, `roundPixels: true`, `Scale.FIT`, Arcade Physics (`gravity: 0`).
  - [src/components/game/PhaserGame.tsx](../src/components/game/PhaserGame.tsx) — Client-only mount (`ssr: false`), strict cleanup on unmount (`game.destroy(true)`), `ResizeObserver` + `ScaleManager.getParentBounds()` integer scaling, and Zustand screen-to-scene synchronization (`MenuBackdropScene` ↔ `ApartmentScene`).
  - [src/game/scenes/ApartmentScene.ts](../src/game/scenes/ApartmentScene.ts) — Renders the `24×18` Tiled-compatible JSON map (`APARTMENT_MAP`), builds static collision bodies, spawns career-specific player sprite and Caretaker NPC Arthur Vance, detects directional interactions, locks keyboard input (with `resetKeys()`) whenever React overlays are open, and throttles position checkpoints.
  - [src/game/systems/movement.ts](../src/game/systems/movement.ts) — Normalized diagonal movement math, 4-direction facing resolver, Y-depth sorting, and directional interaction scoring.
- **Data-Driven Content (`src/content/`)**:
  - [src/content/careers.ts](../src/content/careers.ts), [src/content/quests/openingQuest.ts](../src/content/quests/openingQuest.ts), [src/content/messages/openingMessages.ts](../src/content/messages/openingMessages.ts), [src/content/npcs/apartmentNpcs.ts](../src/content/npcs/apartmentNpcs.ts), [src/content/maps/apartmentMap.ts](../src/content/maps/apartmentMap.ts).
- **State & Persistence (`src/stores/`, `src/lib/`)**:
  - [src/stores/gameStore.ts](../src/stores/gameStore.ts) — Zustand store coordinating game progression, dialogue state, TRACE OS Messages, HUD state, and settings.
  - [src/lib/save/localSave.ts](../src/lib/save/localSave.ts) — Versioned `localStorage` guest save (`trace_save_v1`) and settings (`trace_settings_v1`) with strict schema validation.

---

## 2. Target Technology Stack (Full Roadmap)

| Layer | Technology | Status in TRACE-001 |
|---|---|---|
| App Framework | Next.js App Router + TypeScript (`strict: true`) | **Implemented** |
| Styling & UI | Tailwind CSS + shadcn/ui patterns + Lucide icons | **Tailwind + Lucide Implemented** |
| Client State | Zustand | **Implemented** |
| Game Engine | Phaser 4 + Tiled-compatible tilemaps | **Implemented (`ApartmentScene`)** |
| Audio | Howler.js (later milestones) / WebAudio synth SFX | **WebAudio SFX Implemented** |
| Code Editor & Python | Monaco Editor + Pyodide (isolated browser sandbox) | *Planned (future milestone)* |
| Database & Auth | PostgreSQL + Prisma ORM + Auth.js | *Planned (future milestone)* |
| Media Storage | Local `public/assets` + Cloudflare R2 resolver | **Local Resolver Implemented** |
| Testing | Vitest + Playwright | **Implemented & Passing** |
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
- `ApartmentScene` locks and resets keyboard keys whenever `activeOverlay !== 'none'` or `screen !== 'playing'`, preventing dialogue/UI inputs from leaking into player movement or leaving keys stuck.

### AD-003: Isolated Browser Python Execution (Pyodide — Future Milestone)
- Player Python code will run strictly client-side inside a sandboxed execution boundary beyond a bare Web Worker (blocking network access, isolating from authenticated storage/cookies, enforcing timeouts and cancellation).

### AD-004: Deterministic Cybersecurity Simulations (Future Milestone)
- Security gameplay operates exclusively against fictional, deterministic models (synthetic logs, permissions, and incident records)—never scanning external targets or exposing exploitable production services.

### AD-005: Persistence & Authorization Model
- **TRACE-001**: Local guest saves in `localStorage` (`trace_save_v1`) with strict runtime validation (`isValidSaveData`).
- **Future Milestones**: PostgreSQL + Prisma + Auth.js with server-side session ownership checks on all private save operations.

### AD-006: Unified Asset Resolver (Local + Cloudflare R2)
- [src/lib/assets/manifest.ts](../src/lib/assets/manifest.ts) resolves assets from `public/assets/...` in development and supports `NEXT_PUBLIC_ASSET_BASE_URL` for CDN/R2 public media delivery without exposing any secret credentials in browser bundles.
