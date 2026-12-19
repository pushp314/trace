# TRACE — Development Roadmap

Development follows strict milestone-by-milestone execution. Each milestone is implemented, linted, type-checked, tested, visually verified in a browser, and documented before moving to the next.

---

## Status Overview

| Milestone | Scope | Status |
|---|---|---|
| **M0: Project Initialization & Spec Recording** | Inspect starter template, record full master specification in `AGENTS.md`, `README.md`, and `docs/*` | **Completed** |
| **TRACE-001: First Playable Environment** | Next.js App Router, Tailwind, Phaser 4 (`384×216`), normalized CC0/OGA assets, Main Menu, Career Select, `24×18` Apartment, 4-dir player + collision, Arthur Vance NPC, HUD, local guest saves | **Completed** |
| **TRACE-002: World Exploration, NPCs & Story Engine** | 5 interconnected maps (`WorldManager`/`WorldScene`), 11 NPCs, conditional `DialogueEngine`, bottom RPG `DialogueBox`, 12-objective intro + career intros (`PY-001`/`SEC-001`), Journal World Map, `gameEvents`, Save v2, WebAudio ambience | **Completed** |
| **TRACE-003: Career Progression, Quest Engine, Inventory & Evidence** | `ProgressionEngine` (`100*(L-1)*L/2` + rank gate separation), `QuestEngine`, `SkillTreeEngine` (8 branches + Software Tools), `InventoryEngine` (pixel `trace-item-icons.png`), `EvidenceEngine` + Board, idempotent `RewardEngine`, Save v3 | **Completed** |
| **TRACE-004: TRACE OS, Interactive Workstations & Virtual Apps** | `WorkstationManager` (`APT-4B`, `ENG-B2`, `SOC-A2`), `WindowManager` + Desktop Shell, `VirtualFileSystem` + File Explorer, Messages w/ threads & replies, Work Portal, simulated `TerminalRegistry`, Monaco **Code Studio**, **Security Center**, Evidence, Knowledge Base (14 articles), Settings, Notification Center, Save v4 | **Completed** |
| **TRACE-005: Python Runtime, Engineering Missions & Software Equipment** | Isolated browser Pyodide runtime (`pyodide@314.0.8`), opaque sandbox iframe + CSP + Module Worker, `PythonExecutionController`, behavioural test runner, **Code Studio** execution/errors/mentor hints, **Toolbox** app, `PY-001`, `PY-002`, `PY-003`, Work Portal submission, MIRROR storyline reveals, expanded Python KB, Save v5 | **Completed** |
| **TRACE-006: Cybersecurity Career & Digital Investigation Engine** | `SecuritySimulationEngine`, `DeductionEngine`, `IncidentManager`, multi-tab **Security Center** (Logs/Timeline/Deduction/RBAC Regression/Detection Lab/Incident Reports), **Network Lab**, career-aware **Toolbox**, **Digital Forensics Lab** (`forensics_lab`), `SEC-001`/`SEC-002`/`SEC-003`, MIRROR-WATCH/MIRR-ACL-BYPASS/ARCHIVE-MIRR-02 reveals, Save v6 | **Completed** |
| **TRACE-007: Database, Authentication, Cloud Saves & Media Infrastructure** | PostgreSQL + Prisma ORM, Auth.js v5 database sessions + optional GitHub/Google OAuth, 3-character profiles, cloud checkpoint sync, optimistic concurrency conflict resolution, guest migration, `AccountProfileModal` / HUD status, Cloudflare R2 asset sync script | **Completed** |
| **TRACE-008: Game Polish, QA & Production Release (`v1.0 Alpha`)** | Story convergence & Project MIRROR cliffhanger debrief, contact shadows & zone ambience tinting, lazy-loaded TRACE OS/UI chunks, structured redacting logger & `/api/health` readiness, Docker/Compose + Nginx + GitHub Actions CI + PostgreSQL backup/restore verification, responsive layout & 13 release screenshots | **Completed (v1.0 Alpha)** |
| **TRACE-009: Living World Simulation & Autonomous AI Citizens** | Persistent `WorldClock`, 5 autonomous citizens (**Maya Chen**, **Daniel Brooks**, **Victor Hale**, **Sofia Bennett**, **Noah Mercer**) + family NPCs, 5 enterable `18×14` residences, integer `EconomyEngine`, bounded memory + epistemic isolation, serialized local Ollama (`qwen2.5-coder:7b`) + `DeterministicFallbackProvider`, **Citizens `[L]`** free-text dialogue, Web Speech narration, Fullscreen/`[E]`/CTA UX polish, `CitizenAgentState`/`CitizenMemory` PostgreSQL tables, and dev diagnostics inspector | **Completed** |
| **TRACE-010: Economy, Banking, Employment & Commerce** | Authoritative Nova Credits (`NC`), double-entry `TransactionLedger`, playable **NovaBank** (`22×16`) & **NovaMart** (`22×16`), upgraded **Victor's Electronics**, TRACE OS **NovaBank** / **Personal Finance** / **CareerHub** / **NovaCity Stores**, configurable salary tiers (`22k–200k NC`), calendar payroll catch-up, scheduled household bills & civic relief, daily P&L restocking, `ECO-001..004`, Save `v8`, and 12 relational PostgreSQL economy models | **Completed** |
| **TRACE-011: Final MVP, Public Beta & Production Readiness (`v1.0.0-beta.1`)** | Public landing showcase (`/`), Field Guide onboarding help, dual AI modes (`PUBLIC_SIMULATION` vs `LOCAL_AI`), guest/auth Beta Feedback loop (`FeedbackModal`, `/api/feedback`), fail-closed maintainer triage (`/admin/feedback`), minimal opt-out funnel metrics (`/api/metrics`), `/privacy` disclosure, updated Docker/Nginx/DB verification, and beta release QA | **Completed (v1.0.0-beta.1)** |

---

## Milestone Sequence & Future Act II Roadmap

> Note: Post-Alpha Chapter 2 & VPS production deployment require explicit Product Owner approval.

1. **TRACE-001 — First Playable Environment** *(Completed)*
   - App Router, Tailwind CSS, strict TS, ESLint, Prettier, Vitest, Playwright.
   - Normalized pixel-art assets + manifest, `MenuBackdropScene`, `ApartmentScene` (`24×18`), player controller, NPC dialogue, TRACE OS Messages, compact HUD, and local guest save persistence.

2. **TRACE-002 — World Exploration, NPCs & Story Engine** *(Completed)*
   - 5 interconnected maps (`WorldManager` / `WorldScene`), 11 NPCs, `DialogueEngine`, 12-objective opening quest, Journal World Map, and Save v2.

3. **TRACE-003 — Career Progression, Quest Engine, Inventory & Evidence** *(Completed)*
   - `ProgressionEngine`, `QuestEngine`, `SkillTreeEngine`, `InventoryEngine`, `EvidenceEngine`, idempotent `RewardEngine`, and Save v3.

4. **TRACE-004 — TRACE OS, Interactive Workstations & Virtual Applications** *(Completed)*
   - `WorkstationManager`, `WindowManager`, `VirtualFileSystem`, Messages, Work Portal, Terminal, Monaco Code Studio, Security Center, KB, and Save v4.

5. **TRACE-005 — Python Runtime, Engineering Missions & Software Equipment** *(Completed)*
   - Isolated browser Pyodide runtime (`sandboxHtml.ts`), behavioural test runner, **Code Studio** grading, **Toolbox**, `PY-001`..`PY-003`, and Save v5.

6. **TRACE-006 — Cybersecurity Career & Digital Investigation Engine** *(Completed)*
   - Deterministic `SecuritySimulationEngine`, `DeductionEngine`, `IncidentManager`, `SecurityCenterApp`, `NetworkLabApp`, Digital Forensics Lab (`forensics_lab`), `SEC-001`..`SEC-003`, and Save v6.

7. **TRACE-007 — Database, Authentication, Cloud Saves & Media Infrastructure** *(Completed)*
   - PostgreSQL + Prisma ORM, Auth.js session ownership, multi-character profiles, cloud save sync & conflict resolution, guest migration, and Cloudflare R2 asset pipeline.

8. **TRACE-008 — Game Polish, QA & Production Release (`v1.0 Alpha`)** *(Completed)*
   - Visual/audio/story polish (`ChapterCompleteModal`, N cliffhanger convergence, contact shadows & atmosphere grading), lazy-loaded TRACE OS components, observability/healthchecks, Docker + Compose + Nginx + GitHub Actions CI packaging, and PostgreSQL backup/restore verification.

9. **TRACE-009 — Living World Simulation and Autonomous AI Citizens** *(Completed)*
   - 5 persistent citizens across 5 enterable Maple Row & Loft interiors (`18×14`), family NPCs, `WorldClock` + sleep time-skip, capped offline catch-up (`<= 720m`), integer economy, strict `AgentActionValidator`, `BoundedSerialInferenceQueue` (`qwen2.5-coder:7b` `num_ctx: 2048`), **Citizens `[L]`** free-text dialogue modal, Web Speech dialogue narration, Fullscreen & modal readability polish, `CitizenAgentState`/`CitizenMemory` DB tables, and Living World presets.

10. **TRACE-010 — Economy, Banking, Employment and Commerce** *(Completed)*
   - Authoritative integer Nova Credits (`NC`), balanced `TransactionLedger`, playable **NovaBank** & **NovaMart**, upgraded **Victor's Electronics**, TRACE OS banking/employment/finance/commerce apps, configurable payroll & scheduled expenses, daily business restocking & P&L, citizen wallet syncing, 4 `ECO` missions, 12 PostgreSQL economy tables, and Save `v8` migration.

11. **TRACE-011 — Final MVP, Public Beta and Production Readiness (`v1.0.0-beta.1`)** *(Completed)*
   - Public landing showcase on `/` with career previews & screenshots, interactive `HelpOnboardingModal`, `/privacy` disclosure, `FeedbackModal` + PostgreSQL feedback & metrics models, fail-closed `/admin/feedback` maintainer triage + CSV export, `PUBLIC_SIMULATION` production AI default, and Release Readiness verification.

12. **Post-Beta Act II (`Planned Future Expansion`)**
   - Unmasking Sublevel `MIRR-0X` & **The Archivist**, additional Nova City districts & Café interior, Howler.js streaming music tracks, and live VPS deployment upon explicit approval.
