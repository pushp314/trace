# TRACE — Security Simulation Engine (`TRACE-006`)

All security investigations inside **TRACE** run deterministically inside the client browser against fictional company logs, authorization policies, infrastructure topologies, and simulated detection exercises. Zero live network scans, offensive payloads, or external HTTP requests are ever executed.

---

## 1. Architecture Overview (`src/features/security-sim/`)

- **Types (`src/features/security-sim/types/securitySim.ts`)**: Defines `SecurityEventFilterCriteria`, `TimelineEntry`, `DeductionHypothesisSpec`, `RbacPolicyRule`, `AccessControlTestCase`, `NetworkTopologyNode`, `NetworkFirewallRule`, `DetectionExerciseSpec`, `DetectionRuleConfig`, `DetectionEvaluationResult`, and `FullSecurityIncidentSpec`.
- **Engine (`src/features/security-sim/engine/SecuritySimulationEngine.ts`)**:
  - `filterSecurityEvents(events, criteria)` — Filters by incident, category (`auth`, `access_control`, `network`, `device`, `statement`, `historical`), event type, actor, device, source IP, severity, ISO timestamp window, and keyword search.
  - `buildChronologicalTimeline(events, categoryFilter)` — Orders events chronologically and tags source reliability (`Observed Fact`, `Corroborated`, `Employee Claim`, `historical`).
  - `evaluateAccessRequest(rules, request)` & `runRbacRegressionTests(rules, testCases)` — Simulates gateway authentication + server-side RBAC + resource ownership (`actorId === resourceOwnerId`) decisions for `SEC-002`, catching horizontal IDOR bypasses while verifying zero legitimate regressions.
  - `evaluateDetectionRule(exercise, config)` — Evaluates sliding-window alert thresholds against labeled ground-truth events, surfacing `truePositives`, `falsePositives` (SOC alert fatigue), `falseNegatives`, and corrective tuning guidance.
  - `evaluateNetworkSegmentation(nodes, rules)` — Verifies internal trust-boundary isolation for `SEC-003` (`ARCHIVE-MIRR-02` isolated via `DENY` toward App API and Primary Database while Employee Workstations and Production API paths stay `ALLOW`).

---

## 2. Workstation Applications & Labs

1. **Security Center (`SecurityCenterApp.tsx`)**: Multi-tab SOC investigation desk:
   - *Triage & Logs*: Multi-dimension event filter, sort order, asset inspection, and persisted analyst notes.
   - *Timeline*: Chronological causal ordering, source confidence labels, and persisted player annotations per event.
   - *Deduction Board*: Supporting vs. contradictory evidence linking and multi-hypothesis validation.
   - *Policy & Detection*: `SEC-002` RBAC rule editor + live 4-case security regression suite, plus interactive Detection Engineering tuning labs (`det_sec_001_bruteforce`, `det_sec_003_legacy_route`).
   - *Incident Report*: Structured report composer distinguishing observed facts, investigation limitations, classification (`suspicious_unconfirmed` vs. `confirmed_compromise` vs. `policy_defect` vs. `misconfiguration`), and proportionate defensive controls.
2. **Network Lab (`NetworkLabApp.tsx`)**: Interactive SVG internal trust-boundary diagram (`10.42.8.0/24` Workstations, Internal Edge Firewall, App API, Primary DB, SIEM, Legacy `ARCHIVE-MIRR-02`) with live `ALLOW`/`DENY` rule toggles and deterministic policy simulation checks.
3. **Career-Aware Toolbox (`ToolboxApp.tsx`)**: Unlocks persistent security tools (`Incident Timeline Builder`, `Permission Auditor`, `Architecture Reviewer`) synced to inventory and executed strictly on approved synthetic datasets.

---

## 3. Non-Negotiable Safety Boundaries

- No real IP/domain scanning, port probing, or external network requests.
- No server-side execution of user configurations or offensive security tooling.
- Synthetic identifiers only (`t.bennett`, `DEV-8841`, `10.42.*`, `C-1042`, `ARCHIVE-MIRR-02`).
