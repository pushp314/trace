# TRACE — Deduction Engine & Evidence Epistemology

The `DeductionEngine` (`src/features/security-sim/engine/DeductionEngine.ts`) powers TRACE's detective-style incident analysis so investigations feel like genuine deduction rather than a multiple-choice quiz.

---

## 1. Observed Facts vs. Reported Claims vs. Inference

Every item in `EVIDENCE_CATALOG` carries two epistemological attributes:
- `reliability` (`telemetry`, `config_or_code`, `npc_statement`, `inference`)
- `informationClass` (`observed`, `reported`, `inferred`)

`EvidenceEngine.classifyEvidenceByOrigin()` separates direct system telemetry (`observed`) from human recollections (`reported`) and analyst notes (`inferred`). Witness claims (such as T. Bennett's midnight sleep report in `SEC-001`) **never** auto-upgrade into verified technical facts on their own.

---

## 2. How `DeductionEngine.validateHypothesis()` Evaluates Reasoning

Given `{ selectedHypothesisId, collectedEvidenceIds, supportingEvidenceIds, contradictoryEvidenceIds }`:

1. **No Evidence Attached (`status: 'incomplete'`)**: Rejects blind guessing; instructs the player to pin and attach collected records first.
2. **Witness-Only Assertion (`status: 'unverified_claim'`)**: Specifically catches attaching `ev_sec001_statement` alone and prompts Elena Ward to explain why testimony must be corroborated against device/auth telemetry.
3. **Unsupported Hypothesis (`status: 'unsupported'`)**: Testing alternative theories carries **zero penalty**. Elena provides domain-specific counter-evidence explaining *why* that conclusion conflicts with observed logs (e.g., why `DEV-8841` + Finance VPN MFA contradicts external theft in `SEC-001`, or why `anonymous -> DENY` proves authentication worked in `SEC-002`).
4. **Incomplete Corroboration (`status: 'incomplete'`)**: Requires both key `supportingEvidenceIds` AND relevant `contradictoryEvidenceIds` so analysts weigh discrepancies honestly rather than cherry-picking.
5. **Corroborated Deduction (`status: 'corroborated'`)**: Unlocks report submission once any required technical remediation (`SEC-002` RBAC regression suite or `SEC-003` Network Lab segmentation) also passes.
