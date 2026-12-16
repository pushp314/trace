# TRACE — The Art of Investigation

> *Every system leaves a trace. Every person has a secret.*

TRACE is a single-player, browser-based, story-driven technological investigation RPG set in Nova City in 2032. Combining classic top-down pixel-art RPG exploration, detective deduction, career simulation, and authentic Python / cybersecurity problem-solving, players join Acme Labs while quietly investigating their older brother's disappearance and the mystery surrounding **Project MIRROR**.

---

## Current Status

**Milestone Completed**: `TRACE-001 — First Playable Environment` (`v0.1.0`)

Implemented in this milestone:
- Next.js App Router (`src/app/`) with strict TypeScript (`strict: true`), Tailwind CSS, ESLint, Prettier, Vitest, and Playwright.
- Client-only Phaser 4 integration (`384×216` logical viewport, nearest-neighbor pixel rendering, responsive integer scaling, clean route unmount/remount).
- Normalized CC0/OpenGameArt pixel-art assets (`kenney-indoors-packed.png`, `kenney-modern-city-packed.png`, `kenney-pixel-ui-packed.png`, `player-python.png`, `player-security.png`, `npc-caretaker.png`, `trace-apartment-extras.png`) with `public/assets/asset-manifest.json` and retained licenses.
- Live pixel-art Nova City Main Menu (`New Game`, conditional `Continue`, `Settings`, `Credits`, plus `/credits` route).
- Character & Career Selection (`Python Engineer` / `Cybersecurity Engineer`) with pixel sprite previews.
- Coherent `24×18` Tiled-compatible Starting Apartment (`ApartmentScene`) with `ground`, `decorative`, `collision`, and `foreground` layers, bedroom, desk/laptop, bookshelf, windows, sofa, kitchen, plants, entrance door, collectible Employee ID, and Caretaker NPC **Arthur Vance**.
- Responsive 4-direction player controller with normalized diagonal movement, idle/walk animations, wall & furniture collisions, camera follow, Y-depth sorting, contextual `[E]` prompts, and overlay input locking.
- Opening quest **"A New Beginning"** (`Collect your employee ID`, `Inspect your messages`, `Speak to the building caretaker`, `Leave the apartment`), TRACE OS **Messages** interface, Journal (`J`), Inventory (`I`), Objectives (`Tab`), Pause/Settings (`Esc`), compact HUD, and `localStorage` guest save/restore.

---

## Local Startup Instructions

From inside `trace/`:

```bash
npm install
npm run dev        # Starts Next.js dev server at http://localhost:8080
```

Production build & run:

```bash
npm run build      # Builds production bundle into .next/
npm run start      # Serves production app at http://localhost:8080
```

Quality checks & tests:

```bash
npm run typecheck      # tsc --noEmit (strict TypeScript)
npm run lint           # next lint
npm run format:check   # prettier --check
npm test               # Vitest unit tests (13 tests)
npm run test:e2e       # Playwright Chromium E2E test (starts production server on :3080)
```

---

## Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` or Arrow Keys | Move (4-direction, normalized diagonal) |
| `E` or `Enter` | Interact / Advance dialogue |
| `J` | Toggle Investigator Journal |
| `I` | Toggle Inventory |
| `Tab` | Toggle Case Objectives |
| `Escape` | Pause / Settings or close active modal |

---

## Documentation Index

- [AGENTS.md](./AGENTS.md) — Engineering rules, security boundaries, and milestone workflow
- [docs/GAME_DESIGN.md](./docs/GAME_DESIGN.md) — Narrative, characters, careers, controls, art direction, and TRACE OS design
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Technology stack, directory layout, architectural decisions, and persistence plan
- [docs/ASSETS.md](./docs/ASSETS.md) — Pixel-art specifications, normalized asset manifest, and license attribution
- [docs/ROADMAP.md](./docs/ROADMAP.md) — Milestone tracking and planned roadmap
- [docs/CHANGELOG.md](./docs/CHANGELOG.md) — Release and milestone history
