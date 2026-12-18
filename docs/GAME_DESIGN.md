# TRACE — Game Design Document

**Title**: TRACE — The Art of Investigation  
**Tagline**: *Every system leaves a trace. Every person has a secret.*  
**Genre**: Single-player, browser-based, story-driven technological investigation RPG  

---

## 1. Vision & Pillars

TRACE blends:
1. **Classic handheld RPG exploration**: Top-down 2D pixel-art world, NPC conversations, spatial discovery, environmental clues.
2. **Detective investigation & deduction**: Evidence gathering, log inspection, interviews, contradiction spotting, case synthesis.
3. **Professional career simulation**: Structured workplace onboarding, mentorship, deliverables, and rank progression.
4. **Authentic technical problem-solving**: Real browser-executed Python (Pyodide) and deterministic cybersecurity analysis/remediation.
5. **Character progression & branching narrative**: Choices, NPC relationships, and gradual mystery escalation.

Design principle: TRACE must play and feel like a cohesive RPG—not an educational quiz portal with decorative pixel art. Avoid mandatory quizzes after every dialogue; integrate technical work naturally into workplace assignments and investigations.

---

## 2. Setting & Storyline

- **Year & Location**: Nova City, 2032.
- **Atmosphere**: Cozy, modern city atmosphere with subtle mystery; warm interior lighting and natural outdoor spaces.
- **Premise**:
  - The player is a recent computer science graduate arriving in Nova City to start a professional tech career.
  - The player's older brother disappeared while investigating a series of seemingly unrelated technological incidents.
  - The player joins **Acme Labs**, a technology company with both a **Software Engineering Department** and a **Security Department**.
  - An anonymous informant known only as **N** sends cryptic messages suggesting the brother uncovered a secret system called **Project MIRROR**.
  - **Project MIRROR** ties into manipulated digital records, hidden institutional misconduct, and a mysterious recurring figure known as **The Archivist**.
- **Pacing Rule**: Unfold the central mystery gradually through regular workplace assignments, interviews, observations, and technical evidence. Do not reveal the full mystery early.

---

## 3. Main Characters

| Character | Role | Narrative Function |
|---|---|---|
| **Adrian Cole** | Senior Software Engineer | Python career mentor; explains concepts, demonstrates patterns, offers progressive hints. |
| **Maya Chen** | Backend Engineer | Colleague in software engineering; day-to-day collaborator and workplace perspective. |
| **Elena Ward** | Senior Security Engineer | Cybersecurity mentor; guides defensive analysis, incident investigation, and remediation. |
| **Marcus Vale** | Acme Labs Operations Director | Executive authority overseeing Acme Labs operations and institutional boundaries. |
| **N** | Anonymous Informant | Sends cryptic leads connecting workplace anomalies to the missing brother and Project MIRROR. |
| **The Archivist** | Mysterious Recurring Figure | Enigmatic presence linked to record manipulation and Project MIRROR. |

All NPCs must have distinct personalities, motivations, and dialogue styles, tracked alongside relationship/decision state.

---

## 4. Playable Careers & Progression

Both careers inhabit the same Nova City world and main mystery, experiencing different technical assignments and progression tracks. Progression rewards demonstrated ability and completed assignments.

### 4.1 Python Engineer Track
`Intern` → `Junior Developer` → `Software Engineer` → `Backend Engineer` → `Automation Engineer` → `Senior Engineer` → `Principal Engineer`

### 4.2 Cybersecurity Engineer Track
`Intern` → `Junior Analyst` → `Security Analyst` → `Security Engineer` → `Incident Investigator` → `Senior Engineer` → `Principal Investigator`

---

## 5. Core Gameplay Loop

```text
Explore → Receive assignment → Learn relevant concepts → Investigate or build → Validate results → Submit findings → Earn rewards → Unlock storyline
```

Mentorship model:
- Mentors provide clear explanations, worked demonstrations, and progressive hints when the player gets stuck.
- Technical challenges feed directly into narrative progression, evidence unlocks, XP/skills, and career standing.

---

## 6. Controls & Input Handling

| Input | Action |
|---|---|
| `W` `A` `S` `D` / Arrow Keys | 4-directional character movement |
| `E` / `Enter` | Interact with NPCs, terminals, objects, doors |
| `Escape` | Pause game or close active interface |
| `J` | Open/toggle Journal |
| `I` | Open/toggle Inventory |
| `Tab` | Open/toggle Case Objectives (ignored when focused in an input/editor) |

**Input Lock Rule**: Disable world movement input whenever dialogue boxes, menus, TRACE OS windows, or code editors are active.

---

## 7. Art Direction & Color Palette

- **Perspective**: 2D top-down three-quarter-view pixel art.
- **Base Tile Size**: `16x16` px.
- **Logical Viewport**: `384x216` px (16:9), integer-scaled cleanly to fit the display.
- **Rendering**: Pixel-perfect, nearest-neighbor filtering, antialiasing disabled on pixel-art assets.
- **Character Presentation**: 4-direction movement, idle + walking animations, depth sorting by world Y position, consistent proportions.
- **Typography**: Pixel-style headings for game UI; crisp, readable typography for dialogue body text, logs, and code.

### Official Palette

| Swatch | Hex | Intended Usage |
|---|---|---|
| **Midnight** | `#17252E` | Deep shadows, night/UI backgrounds, dark frames |
| **Slate** | `#273B46` | Secondary UI surfaces, window panels, slate accents |
| **Forest** | `#456B56` | Foliage shadows, muted natural/city greens |
| **Grass** | `#81AD79` | Natural outdoor greenery, highlights |
| **Sand** | `#D8C8A8` | Warm neutrals, sidewalks, interior accents |
| **Cream** | `#EEE7D5` | Primary readable text on dark UI, paper/journal surfaces |
| **Teal** | `#58B5A6` | Interactive highlights, TRACE OS accents, tech indicators |
| **Amber** | `#D7AC61` | Warm interior lighting, quest markers, warnings/evidence highlights |

---

## 8. TRACE OS (In-Game Computer)

Interacting with a computer workstation opens the embedded **TRACE OS** desktop environment (`WorkstationManager`), scoped cleanly per machine:
- **Personal Laptop (`APT-4B-PERSONAL`)**: Messages, File Explorer (personal documents), Knowledge Base, Journal Summary, and Settings.
- **Engineering Workstation (`ACME-ENG-B2`)**: Messages, Work Portal (`PY-001`, `PY-002`, `PY-003` submission gating), File Explorer (`/home/intern/`), simulated Terminal, **Code Studio** (Monaco Editor + isolated browser Pyodide runtime, behavioural test runner, error diagnostics, and progressive mentor guidance), **Toolbox** (Software-as-Equipment runner on synthetic datasets), Evidence, Knowledge Base, Journal Summary, and Settings.
- **Security Workstation (`ACME-SOC-A2`)**: Accessible in both Security Operations and Digital Forensics Lab. Includes Messages, Work Portal (`SEC-001`, `SEC-002`, `SEC-003`), File Explorer (`/home/analyst/`), simulated Terminal, **Security Center** (multi-tab Triage, Timeline w/ annotations, `DeductionEngine` Hypothesis Board, `SEC-002` RBAC Regression & Detection Engineering Lab, Structured Incident Reports w/ Elena Ward hints), **Network Lab** (interactive firewall segmentation workbench), career-aware **Toolbox** (`Incident Timeline Builder`, `Permission Auditor`, `Architecture Reviewer`), Evidence, Knowledge Base, Journal Summary, and Settings.

**Milestone Integrity Rule**: Only applications and features implemented for the active milestone are enabled cleanly; zero real network scans or server-side execution exist.

---

## 9. Reusable Core Game Systems

- Scene management (zone transitions, interior/exterior loading)
- Character movement & collision detection (Tiled-compatible layers)
- NPC interactions & schedules/placement
- Data-driven dialogue & branching dialogue choices
- Quest objectives & state progression
- Inventory & Evidence collection
- Career progression, skill trees, XP, and rewards
- Game saves (local guest saves early, authenticated server-synced checkpoints later)
- NPC relationships & player decision tracking
- Technical simulations (Pyodide runner & Security Lab simulations)
- Audio management (`src/lib/audio/sfx.ts` procedural WebAudio synth + zone ambience in Alpha; Howler.js multi-track streaming in Beta)

---

## 10. Alpha Campaign & Narrative Convergence (`TRACE v1.0 Alpha`)

Act I spans both careers from Day 1 in the Apartment (`A New Beginning`) through Nova City, Acme Labs Reception, and three technical assignments per career (`PY-001`..`PY-003` or `SEC-001`..`SEC-003`). Completing either track's capstone (`PY-003` or `SEC-003`) unlocks N's encrypted convergence transmission and the **Project MIRROR Alpha Debrief** (`ALPHA DEBRIEF`), linking suspended identifier `E-0412`, automated `MIRROR-SYNC` jobs, and `2029-04-17` Building B / Sublevel `MIRR-0X` records while preserving **The Archivist**'s identity for Act II.
