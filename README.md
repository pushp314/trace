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
- `TRACE-006 — Cybersecurity Career and Digital Investigation Engine` (`v0.6.0`)
- `TRACE-007 — Database, Authentication, Cloud Saves and Media Infrastructure` (`v0.7.0`)
- `TRACE-008 — Game Polish, Quality Assurance and Production Release` (`v1.0.0-alpha` / **TRACE v1.0 Alpha**)
- `TRACE-009 — Living World Simulation and Autonomous AI Citizens` (`Living World Update`)
- `TRACE-010 — Economy, Banking, Employment and Commerce` (`Economy Update`)
- `TRACE-011 — Final MVP, Public Beta and Production Readiness` (`v1.0.0-beta.1` / **Public Beta MVP**)

Implemented across milestones:
- **Next.js App Router + Phaser 4 (`384×216` logical viewport)**: Nearest-neighbor pixel rendering, responsive integer scaling, clean route teardown, isolated `.next-dev` vs `.next` builds, and audio-context safety.
- **13 Interconnected Pixel-Art Maps (`WorldManager` & `WorldScene`)**: Starting Apartment (`24×18`), Nova City District 01 (`64×40`), Acme Labs Reception (`30×22`), Engineering Department (`36×24`), Security Department (`36×24`), Digital Forensics Lab (`24×18`), **NovaBank District 01 Branch (`22×16`)**, **NovaMart Grocery (`22×16`)**, plus 5 enterable Maple Row & Loft interiors (`18×14` — *Chen Residence*, *Brooks Family Home*, *Victor's Electronics & Loft*, *Bennett Townhouse*, *Mercer Alley Loft*).
- **Persistent Nova Credits (`NC`) Economy (`src/features/economy/`, `src/features/trace-os/`)**: Authoritative integer `NC` ledger (`TransactionLedger`), **NovaBank** (`Current` + `Savings` + transfers + filters + bills + civic safety net), **Employment & Calendar Payroll** (`22,000–200,000 NC` tiers + bounded catch-up + leave/attendance), **CareerHub**, **Personal Finance**, **NovaMart** & **Victor's Electronics** commerce with bounded supply pricing & daily P&L accounting, and 4 missions (`ECO-001`..`ECO-004`), backed by 12 relational PostgreSQL economy tables.
- **Living World & Bounded Local AI Citizens (`src/features/living-world/`, `src/server/ai/`)**: Persistent `WorldClock` (pause/speed/bed-sleep + capped `<= 720m` offline catch-up), integer `EconomyEngine`, 5 autonomous citizens (**Maya Chen**, **Daniel Brooks**, **Victor Hale**, **Sofia Bennett**, **Noah Mercer**) with family NPCs, per-citizen bounded memories (24 active + 6 day summaries), strict `AgentActionValidator`, `DeterministicFallbackProvider`, and optional local Ollama `qwen2.5-coder:7b` (`1` loaded model, serial `maxConcurrent=1` queue, `num_ctx: 2048`, `num_predict: 256`, `keep_alive: 60s`), interactive **Citizens `[L]`** free-text conversation modal, plus PostgreSQL `CitizenAgentState` / `CitizenMemory` persistence.
- **RPG Progression & Investigation Systems**:
  - `ProgressionEngine` (`100 × (L - 1) × L / 2` XP curve, multi-level gains, skill points, explicit separation of level vs mission/skill rank promotion gates).
  - Data-driven `QuestEngine` (cycle detection, 5 categories: Main Story, Career Assignments `PY-001`..`PY-003` / `SEC-001`..`SEC-003`, Side Investigation, Learning, Personal), Journal + SVG World Map, `SkillTreeEngine` (4 branches per career + Software-as-Equipment abilities), `InventoryEngine` (pixel `trace-item-icons.png` grid, story-essential lock), `EvidenceEngine` (`observed` vs `reported` vs `inferred` origins + incident filtering), and strictly idempotent `RewardEngine`.
- **TRACE OS Embedded Workstation Environment (`src/features/trace-os/`)**:
  - `WorkstationManager` for Personal Laptop (`APT-4B-PERSONAL`), Engineering Workstation (`ACME-ENG-B2`), and Security & Forensics Workstation (`ACME-SOC-A2`).
  - `WindowManager` & `TraceOsDesktop` with Launcher, Taskbar, draggable/resizable/minimizable/maximizable windows, responsive mobile maximization, and Notification Center.
  - Virtual Applications: **Messages**, **File Explorer** (`VirtualFileSystem` with POSIX path normalization & CSV/JSON/MD/PY/LOG previews), **Work Portal** (synced with `QuestEngine` and live automated Python/Security submission gating), **Terminal** (safe simulated CLI commands), **Code Studio** (Monaco Editor + isolated browser Pyodide Python execution, behavioural test runner, traceback diagnosis, and progressive 5-stage mentor guidance), **Toolbox** (career-aware runner executing unlocked Python & Security tools against synthetic datasets), **Security Center** (multi-tab deterministic SOC workbench: Triage & Logs filters, Chronological Timeline w/ annotations, `DeductionEngine` Hypothesis Board, `SEC-002` RBAC Policy + 4-case Regression Suite, Detection Engineering TP/FP/FN Lab, Structured Incident Reports, and progressive Elena Ward mentor hints), **Network Lab** (interactive internal trust-boundary diagram & firewall `ALLOW`/`DENY` segmentation simulation for `SEC-003`), **Evidence**, **Knowledge Base** (28 Python & Cybersecurity articles), **Journal Summary**, and **Settings**.
  - **Public Beta Showcase, Feedback & Triage (`v1.0.0-beta.1`)**: Public landing showcase on `/` with career previews and gameplay screenshots, interactive **Field Guide (`HelpOnboardingModal`)**, in-game & menu **Send Beta Feedback (`FeedbackModal` -> `/api/feedback`)**, opt-out minimal funnel metrics (`/api/metrics`), public **Privacy & Data Disclosure (`/privacy`)**, fail-closed maintainer triage (`/admin/feedback` via `TRACE_ADMIN_EMAILS`), and dual AI operating modes (`PUBLIC_SIMULATION` deterministic default in production vs `LOCAL_AI` shared Ollama for local dev).

---

## Local Startup Instructions

From inside `trace/`:

```bash
cp .env.example .env   # Configure DATABASE_URL, AUTH_SECRET, and optional OAuth/R2 vars
npm install
npm run db:migrate     # Apply PostgreSQL Prisma migrations
npm run dev            # Starts Next.js dev server at http://localhost:8080 (uses .next-dev/)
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
npm test               # Vitest unit & DB integration tests
npm run test:e2e       # Playwright Chromium E2E suites (starts production server on :3080)
npm run assets:upload-r2  # Dry-run verification of public assets for Cloudflare R2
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
| `L` | Open Citizens Free-Text Conversation Hub |
| `F11` | Toggle Fullscreen Gameplay |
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
- [docs/SECURITY_SIMULATIONS.md](./docs/SECURITY_SIMULATIONS.md) — Deterministic security simulation architecture, RBAC regression, detection tuning, and Network Lab
- [docs/INCIDENT_AUTHORING.md](./docs/INCIDENT_AUTHORING.md) — Authoring data-driven cybersecurity incidents and evidence specs
- [docs/DEDUCTION_ENGINE.md](./docs/DEDUCTION_ENGINE.md) — Evidence epistemology (`observed` vs `reported` vs `inferred`) and hypothesis validation
- [docs/DATABASE.md](./docs/DATABASE.md) — Local PostgreSQL provisioning, Prisma schema, and production role guidance
- [docs/AUTHENTICATION.md](./docs/AUTHENTICATION.md) — Auth.js v5 OAuth configuration, database sessions, and server authorization
- [docs/CLOUD_SAVES.md](./docs/CLOUD_SAVES.md) — Cloud sync checkpoints, optimistic concurrency conflicts, offline fallback, and guest migration
- [docs/R2_SETUP.md](./docs/R2_SETUP.md) — Cloudflare R2 public media pipeline and dry-run/execute sync workflow
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Production Docker, Compose, Nginx, and VPS deployment guide
- [docs/PRODUCTION_CHECKLIST.md](./docs/PRODUCTION_CHECKLIST.md) — Pre-deployment operational & security checklist
- [docs/BACKUP_AND_RECOVERY.md](./docs/BACKUP_AND_RECOVERY.md) — PostgreSQL backup and restore verification procedures
- [docs/SECURITY_REVIEW.md](./docs/SECURITY_REVIEW.md) — Release security review across Pyodide isolation, Auth.js, validation, and headers
- [docs/RELEASE_NOTES.md](./docs/RELEASE_NOTES.md) — `TRACE v1.0.0-beta.1` release summary
- [docs/KNOWN_ISSUES.md](./docs/KNOWN_ISSUES.md) — Known beta limitations and post-Beta roadmap notes
- [docs/PRIVACY_AND_FEEDBACK.md](./docs/PRIVACY_AND_FEEDBACK.md) — Privacy notice, minimal telemetry, feedback triage, and fail-closed admin rules
- [docs/RELEASE_READINESS_REPORT.md](./docs/RELEASE_READINESS_REPORT.md) — Full project audit, playtest metrics, and Go/No-Go beta recommendation
- [docs/LIVING_WORLD.md](./docs/LIVING_WORLD.md) — Living World clock, five autonomous citizens, households, residences, economy & accessibility UI
- [docs/AI_AGENT_ARCHITECTURE.md](./docs/AI_AGENT_ARCHITECTURE.md) — Single-model Ollama serialization, schema/anti-spoiler guardrails, fallback, and M4 benchmarks
- [docs/ECONOMY.md](./docs/ECONOMY.md) — Authoritative Nova Credits (`NC`), double-entry ledger, citizen finances & safety nets
- [docs/BANKING.md](./docs/BANKING.md) — Playable NovaBank branch, Current/Savings transfers & bill settlement
- [docs/EMPLOYMENT.md](./docs/EMPLOYMENT.md) — Configurable salaries (`22,000–200,000 NC`), payroll catch-up, attendance & CareerHub
- [docs/BUSINESS_SIMULATION.md](./docs/BUSINESS_SIMULATION.md) — NovaMart, Victor's Electronics, bounded pricing & daily accounting
- [docs/ECONOMY_BALANCING.md](./docs/ECONOMY_BALANCING.md) — Living cost curves, relief grants & product/employer extension guide
- [docs/CHANGELOG.md](./docs/CHANGELOG.md) — Release and milestone history
