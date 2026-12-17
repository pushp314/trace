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
| **TRACE-007+: Persistence, Auth, R2 & Production Packaging** | PostgreSQL + Prisma ORM, Auth.js session ownership, Cloudflare R2 media pipeline, Docker + Nginx | **Planned (Next Milestones)** |

---

## Planned Milestone Sequence (Subject to Product Owner Direction)

> Note: Future milestones will be started only when explicitly requested.

1. **TRACE-001 — First Playable Environment** *(Completed)*
   - App Router, Tailwind CSS, strict TS, ESLint, Prettier, Vitest, Playwright.
   - Normalized pixel-art assets + manifest, `MenuBackdropScene`, `ApartmentScene` (`24×18`), player controller, NPC dialogue, TRACE OS Messages, compact HUD, and local guest save persistence.

2. **TRACE-002 — Nova City Exterior & Acme Labs Lobby**
   - Transition from Apartment 4B to Nova City streetcar / Acme Labs lobby and departments.
   - Meet Adrian Cole, Maya Chen, Elena Ward, and Marcus Vale; Howler.js audio integration.

3. **TRACE-003 — Python Gameplay (Monaco + Isolated Pyodide)**
   - Code Studio app with Monaco Editor and isolated browser-side Pyodide execution sandbox (network-restricted, isolated from app storage/auth, deterministic test runner, timeout, cancellation).

4. **TRACE-006 — Cybersecurity Career & Digital Investigation Engine** *(Completed)*
   - Deterministic `SecuritySimulationEngine`, `DeductionEngine`, `IncidentManager`, `SecurityCenterApp`, `NetworkLabApp`, Digital Forensics Lab (`forensics_lab`), `SEC-001`/`SEC-002`/`SEC-003`, and Save v6.

5. **TRACE-005 — Persistence, Auth & Asset Pipeline**
   - PostgreSQL + Prisma schema, Auth.js session authorization, and Cloudflare R2 Standard media resolution.

6. **TRACE-006 — Storyline Chapters, Project MIRROR & Production Hardening**
   - Branching investigation arcs around Project MIRROR, N, and The Archivist; Docker + Nginx deployment packaging.
