# AGENTS.md — TRACE Engineering & Development Guidelines

This file defines the mandatory engineering rules, architecture constraints, and milestone workflow for **TRACE — The Art of Investigation** (`trace/`).

---

## 1. Product & Creative Guardrails

- **Title**: TRACE — The Art of Investigation
- **Tagline**: *Every system leaves a trace. Every person has a secret.*
- **Genre**: Single-player, browser-based, story-driven technological investigation RPG.
- **Tone & Quality Bar**: Must play and feel like a genuine handheld-inspired RPG with detective investigation, career simulation, and authentic technical problem-solving—never an educational website with decorative pixel art.
- **Originality**: All characters, locations, organizations, incidents, and dialogue must be original. Do not copy copyrighted game assets or existing TV/film storylines.
- **Visual Rules**:
  - Classic 2D top-down three-quarter-view pixel art (`16x16` base tiles, `384x216` logical viewport, integer scaling, nearest-neighbor filtering, antialiasing disabled).
  - Never use graphics extracted from Pokémon or any commercial game.
  - Never use emoji as player sprites or environmental objects.
  - Never use plain colored rectangles as the final game environment.
  - Inspect actual asset files before creating texture mappings; record source, author, license, paths, dimensions, margins, spacing, and animation frames in the asset manifest and `docs/ASSETS.md`.

---

## 2. Technology Stack & Constraints

- **Frontend / App**: Next.js App Router, TypeScript (`strict: true`), Tailwind CSS, shadcn/ui, Zustand
- **Game Engine**: Phaser (loaded strictly client-side; clean lifecycle teardown; avoid unnecessary React re-renders in the game loop), Tiled-compatible tilemaps, Howler.js
- **Technical Gameplay**: Monaco Editor, Pyodide (browser-side isolated execution), deterministic cybersecurity simulations
- **Backend / Data / Storage**: PostgreSQL (local in dev; private PostgreSQL in prod), Prisma ORM, Auth.js, Cloudflare R2 via S3-compatible SDK
- **Testing & Ops**: Vitest, Playwright, Docker, Nginx, GitHub

### Prohibited Choices
- Do **not** use Supabase, Firebase, paid AI APIs, or paid execution APIs.
- Do **not** introduce additional frameworks without a concrete architectural need.
- Do **not** expose R2 or database credentials in browser bundles.
- Commit the dependency lockfile (`package-lock.json`) whenever dependencies change.

---

## 3. Architecture & Separation of Concerns

Keep the Phaser engine, React UI, and typed storyline/quest content cleanly decoupled:

```text
src/
  app/                      # Next.js App Router pages, layouts, API routes
  game/
    scenes/                 # Reusable Phaser scenes (no hardcoded chapters)
    entities/               # Player, NPC, interactable entities
    systems/                # Movement, collision, dialogue, quests, audio, etc.
    simulations/            # In-world / technical simulation adapters
  components/
    game/                   # Phaser mount bridge, HUD, pause/menus
    dialogue/               # Dialogue box, choices, portraits
    computer/               # TRACE OS desktop & apps
    investigation/          # Case files, evidence board, journal
  content/
    quests/                 # Typed quest definitions with stable IDs
    dialogues/              # Typed dialogue graphs with stable IDs
    npcs/                   # Typed NPC profiles & schedules/behaviors
  stores/                   # Zustand client state stores
  server/                   # Prisma singleton, Auth session guards, DAL services, rate limit
  workers/                  # Isolated runtime helpers
  features/
    python-runtime/         # Isolated Pyodide sandbox iframe + module worker, protocol, controller
    security-sim/           # Deterministic SOC engine, DeductionEngine, IncidentManager
    living-world/           # Living World clock, 5 AI citizens, AgentScheduler, EconomyEngine, AgentDecisionEngine
    economy/                # Nova Credits (NC), double-entry ledger, banking, payroll, CareerHub, stores & P&L
    trace-os/               # TRACE OS desktop, WindowManager, VirtualFS, Code Studio, Security Ctr, Network Lab, Toolbox
  lib/                      # Asset resolver, validation, persistence (local + cloud), auth, helpers
  types/                    # Shared TypeScript interfaces
public/assets/              # Local game assets & asset manifest
prisma/                     # Prisma schema & migrations
nginx/                      # Production reverse-proxy template (`trace.conf`)
scripts/                    # Asset normalization, Pyodide sync, R2 upload, PostgreSQL backup/restore
tests/                      # Vitest & Playwright suites
docs/                       # Design, architecture, security, deployment, backup, release docs
```

### Engine & UI Rules
- Load Phaser exclusively in a client-side component (never SSR).
- Disable player movement input whenever dialogue boxes, menus, TRACE OS windows, or code editors are active.
- Store quests, dialogues, characters, and storyline definitions as typed content files with stable identifiers—do not hardcode entire chapters into individual Phaser scenes.
- In TRACE OS, only enable applications implemented for the active milestone; never present nonfunctional controls as completed features.

---

## 4. Security & Sandboxing Rules

### Python Execution (Pyodide)
- Execute player Python code strictly in the browser inside a dedicated, isolated execution environment.
- A Web Worker alone is **not** a sufficient security boundary: isolate execution from authenticated app data, restrict network access, and prevent access to credentials and application storage (`localStorage`, cookies, IndexedDB, auth tokens).
- Enforce deterministic test cases, synthetic exercise data, output capture, error reporting, execution cancellation, and execution time limits.
- **Never** execute arbitrary player code on the VPS/server.

### Cybersecurity Gameplay
- All environments, logs, permissions, transactions, documents, and incident records must be synthetic and deterministic.
- Never provide functionality to scan arbitrary external targets, collect real credentials, or execute shell commands against external infrastructure.
- The public game must never expose intentionally exploitable production services.

### Persistence & Auth
- Enforce server-side authorization on every private save/read/write operation.
- Never trust client-submitted ownership identifiers (`userId`, `characterId`, etc.); derive ownership from the authenticated session.
- Synchronize meaningful progress checkpoints rather than raw frame-by-frame movement.

---

## 5. Milestone Development Workflow

Implement the project strictly **milestone by milestone**. Do not attempt to build the entire game in a single pass.

For each milestone:
1. Inspect the repository and existing implementation.
2. Create a concise implementation plan.
3. Implement only the requested milestone features.
4. Run linting, type checking, and relevant tests.
5. Run the application locally.
6. Verify actual gameplay in a real browser.
7. Capture screenshots when browser tooling is available.
8. Fix any discovered issues.
9. Update `README.md`, `docs/ROADMAP.md`, `docs/CHANGELOG.md`, and affected docs (`docs/ARCHITECTURE.md`, `docs/ASSETS.md`, `docs/GAME_DESIGN.md`).
10. Report completed work, verification results, remaining limitations, and changed files honestly.

### Truthfulness & Scope Rules
- Never claim an untested feature works.
- Do not modify unrelated repositories, existing production databases, or VPS infrastructure.
- Do not deploy, purchase services, upload assets to cloud storage, or modify production resources without explicit approval.
