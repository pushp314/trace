# Changelog

All notable milestones and architectural changes to **TRACE — The Art of Investigation** will be recorded in this file.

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
