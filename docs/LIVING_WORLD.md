# TRACE-009 — Living World Simulation Guide

> *Five autonomous Nova City citizens, persistent daily routines, households, integer economy, and narrative continuity.*

---

## 1. Overview

TRACE-009 expands Nova City from static scripted NPCs into a persistent living-world RPG. Five autonomous citizens operate independently of the player's immediate screen location across weekday/weekend schedules, private residences, workplaces, household finances, relationships, and bounded memories—while preserving deterministic playability even when local AI inference is offline or disabled.

---

## 2. The Five Autonomous Citizens & Households

| Citizen ID | Citizen | Occupation | Home Map (`18×14`) | Workplace | Family / Household (Deterministic) | Personal Goal |
|---|---|---|---|---|---|---|
| `maya_chen` | **Maya Chen** | Backend Engineer (reuses `npc_maya`) | `residence_chen` (*Chen Residence, Apt 2A*) | `engineering_dept` | **Liam Chen** (`npc_family_liam`, younger brother) | Establish a clean developer-tooling startup |
| `daniel_brooks` | **Daniel Brooks** | Security Analyst (reuses `npc_daniel`) | `residence_brooks` (*Brooks Family Home #4*) | `security_dept` | **Claire Brooks** (`npc_family_claire`, wife) & son | Earn senior security promotion & stabilize family savings |
| `victor_hale` | **Victor Hale** | Electronics Store Owner | `residence_hale_shop` (*Hale Electronics & Loft*) | `residence_hale_shop` | **Jules Rivera** (`npc_family_jules`, partner & shop co-manager) | Expand Hale Electronics supply & neighborhood workshop |
| `sofia_bennett` | **Sofia Bennett** | Computer Science Student | `residence_bennett` (*Bennett Townhouse #8*) | `nova_city` / CS study desks | **Hannah Bennett** (`npc_family_hannah`, mother) | Graduate & land an engineering internship |
| `noah_mercer` | **Noah Mercer** | Freelance Journalist | `residence_mercer` (*Mercer Alley Loft*) | `nova_city` (Acme Plaza & Park) | Lives independently | Investigate institutional misconduct behind Project MIRROR |

All five residence interiors (`residence_chen`, `residence_brooks`, `residence_hale_shop`, `residence_bennett`, `residence_mercer`) are built from [src/content/maps/residenceMapBuilder.ts](../src/content/maps/residenceMapBuilder.ts) using the licensed Kenney/OGA tilesets and enterable from Maple Row on the south side of `nova_city`.

---

## 3. World Clock, Schedules & Sleep Advancement

- **Persistent Clock ([WorldClock.ts](../src/features/living-world/WorldClock.ts))**: Tracks `day`, `minuteOfDay`, `weekdayIndex` (`Mon`–`Sun`), `paused`, `secondsPerGameMinute` (`2`s default -> `1` game minute per `2` real seconds at `1x`), `isHoliday`, and `lastSimulatedAtIso`.
- **Pause & Speed Controls**: Players can pause/resume the clock directly from the HUD (`hud-clock-toggle-btn`) or tune speed (`0.5x`, `1x`, `2x`) inside Settings (`settings-living-world-section`). Pausing any overlay or TRACE OS pauses world tick accumulation automatically.
- **Sleep Time Advancement**: Interacting with the bed in the starting apartment (`bed_inspect`) offers *"Sleep until 07:30 AM tomorrow (Advance World Clock)"*, deterministically advancing schedules, energy recovery, and daily salary/expense ledger entries cleanly.
- **Bounded Offline Catch-Up**: On save load (`applyOfflineCatchup`), elapsed real-world time is converted at `<= 1` game min per `2` real sec and strictly capped at `MAX_OFFLINE_CATCHUP_GAME_MINUTES = 720` (`12` in-game hours) using deterministic routines (no LLM burst on login).
- **Private Property & Visiting Hours (`canPlayerEnterResidence`)**:
  - `Hale Electronics`: open `09:00 AM – 08:00 PM` (or extended hours for trusted visitors `trust >= 30`).
  - Private Homes (`Chen`, `Brooks`, `Bennett`, `Mercer`): visiting hours `08:00 AM – 09:00 PM` (extended to `11:00 PM` for close trust `>= 35`). Late-night entry shows an informative toast without breaking quest paths.

---

## 4. Integer Economy Foundation (`EconomyEngine.ts`)

- Balances and prices are stored strictly as **integers** (credits), avoiding floating-point drift.
- Workday shifts (`!weekend && !isHoliday && currentLocation === workMapId && hour >= 12`) credit daily salary once per day (`lastPaidDay`).
- Evening cycles (`hour >= 18`) deduct bounded household utilities/groceries once per day (`lastExpenseDay`), capped cleanly so balances never go negative.
- Approved items (`SHOP_CATALOG`: `Nova Roast Coffee`, `USB Serial Logic Probe`, `Systems Interview Workbook`, `Precision Soldering & Multimeter Kit`) are validated deterministically via `validateAndExecutePurchase()` — an LLM may propose `BUY_ITEM`, never mutate currency directly.

---

## 5. Narration, UI Accessibility & Presets

- **Web Speech API Dialogue Narration ([voice.ts](../src/lib/audio/voice.ts))**: Spoken dialogue & citizen replies read aloud automatically when `voiceNarrationEnabled` and `sfxEnabled` are enabled (rate & volume adjustable in Settings, plus manual **Read Aloud** buttons in `DialogueBox` and `CitizenChatModal`).
- **HUD & Modals**: Includes Fullscreen toggle (`F11` / HUD button), crisp sans-serif `[E]` prompt badge & contextual directional CTAs, `WorldClock` readout, `Citizens [L]` free-text conversation modal (`CitizenChatModal`), and `Performance / Living World` Settings presets:
  - **Economy (Battery Saver)**: `0` background AI inferences/min, deterministic routines, minimal resource usage.
  - **Balanced (Default)**: `1` background AI inference/min cap, interactive free-text AI replies prioritized.
  - **Immersive**: `2` background AI inferences/min cap (hardware ceiling).
