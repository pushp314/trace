# TRACE — Authoring Security Incidents & Labs

Security missions are purely data-driven definitions registered in `src/content/`—never hardcoded inside Phaser scenes or ad-hoc React switches.

---

## 1. Registering a New Incident

1. **Quest Definition (`src/content/quests/questsCatalog.ts`)**:
   - Add a typed `QuestDefinition` with `careerRequirement: 'cybersecurity_engineer'`, `prerequisites`, ordered/independent objectives, `rewards`, and `supportedInMilestone: true`.
2. **Incident Specification (`src/content/security/incidentsCatalog.ts`)**:
   - Add a `FullSecurityIncidentSpec` entry under `SECURITY_INCIDENT_SPECS`:
     - Unique `id` (e.g. `inc_sec_004`), `missionId`, `prerequisiteMissionId`, `severity`, `requiredEvidenceIds`, `deviceRecords`, `hypotheses`, `availableControlOptions` (marking proportionate vs. disproportionate responses), `relatedKbIds`, `softwareToolId`, `storyRevealTitle`/`storyRevealSummary`, `submitObjectivesToComplete`, and `rewards`.
   - Append synthetic timeline events to `SECURITY_SIM_EVENTS` referencing matching `incidentId` and `evidenceId`.
3. **Evidence & Virtual Files (`src/content/evidence/evidenceCatalog.ts`, `src/content/virtual-files/virtualFilesCatalog.ts`)**:
   - Register every `EvidenceDefinition` with explicit `extendedType` (`auth_log`, `access_control_record`, `employee_statement`, `historical_document`, `configuration`, etc.), `informationClass` (`observed`, `reported`, `inferred`), and `associatedIncidentId`.
   - Place fictional case logs, statements, configs, and manifests inside `/home/analyst/cases/<CODE>/`.
4. **Mentor Hints & Security Tools (`src/content/security/securityHints.ts`, `src/content/security/securityToolsCatalog.ts`)**:
   - Add progressive 5-stage hints from Elena Ward / Daniel Brooks keyed by `missionId`.
   - Define the corresponding unlocked `SecurityToolDefinition` preset for `ToolboxApp`.

---

## 2. Lifecycle & Reward Rules

- `IncidentManager.deriveIncidentState()` transitions an incident cleanly across `assigned` -> `awaiting_evidence` -> `investigation_in_progress` -> `ready_for_review` -> `resolved`.
- Rewards run exclusively through `RewardEngine` (`tx_submit_${missionId}`) so resubmitting or reloading never double-awards XP, credits, skill points, tools, or story evidence.
