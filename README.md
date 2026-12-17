# TRACE — The Art of Investigation

> *Every system leaves a trace. Every person has a secret.*

TRACE is a single-player, browser-based, story-driven technological investigation RPG set in Nova City in 2032. Combining classic top-down pixel-art RPG exploration, detective deduction, career simulation, and authentic Python / cybersecurity problem-solving, players join Acme Labs while quietly investigating their older brother's disappearance and the mystery surrounding **Project MIRROR**.

---

## Current Status

**Milestones Completed**:
- `TRACE-001 — First Playable Environment` (`v0.1.0`)
- `TRACE-002 — World Exploration, NPCs and Story Engine` (`v0.2.0`)
- `TRACE-003 — Career Progression, Quest Engine, Inventory and Evidence System` (`v0.3.0`)
- `TRACE-004 — TRACE OS, Interactive Workstations and Virtual Applications` (`v0.4.0`)
- `TRACE-005 — Python Runtime, Engineering Missions and Software Equipment` (`v0.5.0`)

Implemented across milestones:
- **Next.js App Router + Phaser 4 (`384×216` logical viewport)**: Nearest-neighbor pixel rendering, responsive integer scaling, clean route teardown, isolated `.next-dev` vs `.next` builds, and audio-context safety.
- **5 Interconnected Pixel-Art Maps (`WorldManager` & `WorldScene`)**: Starting Apartment (`24×18`), Nova City District 01 (`64×40`), Acme Labs Reception (`30×22`), Engineering Department (`36×24`), and Security Department (`36×24`), with 11 named NPCs, fade transitions, patrol waypoints, ambient/SFX synthesis, and conditional data-driven `DialogueEngine`.
- **RPG Progression & Investigation Systems**:
  - `ProgressionEngine` (`100 × (L - 1) × L / 2` XP curve, multi-level gains, skill points, explicit separation of level vs mission/skill rank promotion gates).
  - Data-driven `QuestEngine` (cycle detection, 5 categories: Main Story, Career Assignments `PY-001`/`SEC-001`, Side Investigation, Learning, Personal), Journal + SVG World Map, `SkillTreeEngine` (4 branches per career + Software-as-Equipment abilities), `InventoryEngine` (pixel `trace-item-icons.png` grid, story-essential lock), `EvidenceEngine` (distinguishing direct observations vs witness statements + manual hypothesis threads), and strictly idempotent `RewardEngine`.
- **TRACE OS Embedded Workstation Environment (`src/features/trace-os/`)**:
  - `WorkstationManager` for Personal Laptop (`APT-4B-PERSONAL`), Engineering Workstation (`ACME-ENG-B2`), and Security Workstation (`ACME-SOC-A2`).
  - `WindowManager` & `TraceOsDesktop` with Launcher, Taskbar, draggable/resizable/minimizable/maximizable windows, responsive mobile maximization, and Notification Center.
  - Virtual Applications: **Messages**, **File Explorer** (`VirtualFileSystem` with POSIX path normalization & CSV/JSON/MD/PY/LOG previews), **Work Portal** (synced with `QuestEngine` and live automated Python submission gating), **Terminal** (safe simulated CLI commands), **Code Studio** (Monaco Editor + isolated browser Pyodide Python execution, behavioural test runner, traceback diagnosis, and progressive 5-stage mentor guidance), **Toolbox** (Software-as-Equipment runner executing player-authored tools against synthetic datasets), **Security Center** (synthetic `SEC-001` telemetry filter/sort & analyst notes; grading deferred to `TRACE-006`), **Evidence**, **Knowledge Base** (expanded Python + Cybersecurity articles), **Journal Summary**, and **Settings**.
  - Versioned `localStorage` guest persistence (`trace_save_v5`) with automatic migration from `v1`, `v2`, `v3`, and `v4`.

---

## Local Startup Instructions

From inside `trace/`:

```bash
npm install
npm run dev        # Starts Next.js dev server at http://localhost:8080 (uses .next-dev/)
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
npm test               # Vitest unit tests (7 suites, 43 tests)
npm run test:e2e       # Playwright Chromium E2E suites (starts production server on :3080)
```

---

## Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` or Arrow Keys | Move (4-direction, normalized diagonal) |
| `E` or `Enter` | Interact / Advance dialogue |
| `C` | Toggle Character Profile / Promotion Ladder |
| `J` | Toggle Investigator Journal & World Map |
| `I` | Toggle Inventory & Software Tools |
| `K` | Toggle Career Skill Tree |
| `B` | Toggle Investigation Evidence Board |
| `Tab` | Toggle Case Objectives |
| `Escape` | Close active TRACE OS window / Exit workstation / Pause |

---

## Documentation Index

- [AGENTS.md](./AGENTS.md) — Engineering rules, security boundaries, and milestone workflow
- [docs/GAME_DESIGN.md](./docs/GAME_DESIGN.md) — Narrative, characters, careers, controls, art direction, and TRACE OS design
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Technology stack, directory layout, architectural decisions, and persistence plan
- [docs/ASSETS.md](./docs/ASSETS.md) — Pixel-art specifications, normalized asset manifest, and license attribution
- [docs/ROADMAP.md](./docs/ROADMAP.md) — Milestone tracking and planned roadmap
- [docs/PYTHON_RUNTIME.md](./docs/PYTHON_RUNTIME.md) — Isolated Pyodide runtime lifecycle, resource limits, and error diagnosis
- [docs/EXECUTION_ISOLATION.md](./docs/EXECUTION_ISOLATION.md) — Execution sandbox layers, CSP rules, threat model, and known limitations
- [docs/MISSION_AUTHORING.md](./docs/MISSION_AUTHORING.md) — Authoring Python exercises, behavioural tests, and Toolbox tools
- [docs/CHANGELOG.md](./docs/CHANGELOG.md) — Release and milestone history
