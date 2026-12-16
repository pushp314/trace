# TRACE — Development Roadmap

Development follows strict milestone-by-milestone execution. Each milestone is implemented, linted, type-checked, tested, visually verified in a browser, and documented before moving to the next.

---

## Status Overview

| Milestone | Scope | Status |
|---|---|---|
| **M0: Project Initialization & Spec Recording** | Inspect starter template, record full master specification in `AGENTS.md`, `README.md`, and `docs/*` | **Completed** |
| **TRACE-001: First Playable Environment** | Next.js App Router, Tailwind, Phaser 4 (`384×216`), normalized CC0/OGA assets, Main Menu, Career Select, `24×18` Apartment, 4-dir player + collision, Arthur Vance NPC, TRACE OS Messages, HUD, `"A New Beginning"` quest, local guest saves, Vitest + Playwright | **Completed** |
| **TRACE-002+: Future Milestones** | Nova City / Acme Labs zones, Python Studio (Monaco + isolated Pyodide), Security Lab, PostgreSQL + Prisma + Auth.js, Cloudflare R2 | **Awaiting Milestone Specification** |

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

4. **TRACE-004 — Cybersecurity Gameplay (Terminal & Security Lab)**
   - Deterministic Security Lab & simulated Terminal (synthetic logs, permissions, incident records, code review, remediation, regression verification).

5. **TRACE-005 — Persistence, Auth & Asset Pipeline**
   - PostgreSQL + Prisma schema, Auth.js session authorization, and Cloudflare R2 Standard media resolution.

6. **TRACE-006 — Storyline Chapters, Project MIRROR & Production Hardening**
   - Branching investigation arcs around Project MIRROR, N, and The Archivist; Docker + Nginx deployment packaging.
