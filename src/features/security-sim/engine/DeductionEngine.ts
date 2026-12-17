import type {
    DeductionHypothesisSpec,
    DeductionValidationInput,
    DeductionValidationResult,
} from '../types/securitySim';

export class DeductionEngine {
    static validateHypothesis(
        hypotheses: DeductionHypothesisSpec[],
        input: DeductionValidationInput,
    ): DeductionValidationResult {
        if (!input.selectedHypothesisId) {
            return {
                valid: false,
                status: 'incomplete',
                feedback:
                    'Select a working conclusion hypothesis on the Deduction Board before validating.',
                missingEvidenceIds: [],
            };
        }

        const chosen = hypotheses.find((h) => h.id === input.selectedHypothesisId);
        if (!chosen) {
            return {
                valid: false,
                status: 'incomplete',
                feedback: 'Selected hypothesis could not be found for this case.',
                missingEvidenceIds: [],
            };
        }

        const collectedSet = new Set(input.collectedEvidenceIds);
        const attachedSet = new Set([
            ...input.supportingEvidenceIds,
            ...input.contradictoryEvidenceIds,
        ]);

        // Ensure players attach real collected records rather than guessing blindly.
        if (attachedSet.size === 0) {
            return {
                valid: false,
                status: 'incomplete',
                feedback:
                    'Attach supporting or contradictory evidence records to test your hypothesis. Never submit claims without evidence.',
                missingEvidenceIds: chosen.requiredSupportingEvidenceIds,
            };
        }

        // Warn specifically if player only relies on an unverified employee statement.
        const onlyStatementAttached =
            attachedSet.size === 1 && attachedSet.has('ev_sec001_statement');
        if (onlyStatementAttached) {
            return {
                valid: false,
                status: 'unverified_claim',
                feedback:
                    'Elena Ward: An employee statement alone reflects recollection, not verified fact. Corroborate T. Bennett’s claim against authentication logs and hardware asset records.',
                missingEvidenceIds: ['ev_sec001_auth_log', 'ev_sec001_device'],
            };
        }

        if (!chosen.isSupportedConclusion) {
            return {
                valid: false,
                status: 'unsupported',
                feedback: chosen.mentorFeedbackWhenSelected,
                missingEvidenceIds: [],
            };
        }

        const missingRequired = chosen.requiredSupportingEvidenceIds.filter(
            (id) => !collectedSet.has(id) || !input.supportingEvidenceIds.includes(id),
        );
        const missingContradictory = chosen.requiredContradictoryEvidenceIds.filter(
            (id) => !collectedSet.has(id) || !input.contradictoryEvidenceIds.includes(id),
        );

        const allMissing = [...missingRequired, ...missingContradictory];
        if (allMissing.length > 0) {
            return {
                valid: false,
                status: 'incomplete',
                feedback:
                    missingContradictory.length > 0
                        ? 'Good working hypothesis, but also inspect and weigh the contradictory evidence (such as the employee statement) so your analysis accounts for discrepancies cleanly.'
                        : 'Attach all required technical telemetry records supporting this conclusion (ensure they are collected and selected as supporting evidence).',
                missingEvidenceIds: allMissing,
            };
        }

        return {
            valid: true,
            status: 'corroborated',
            feedback: chosen.mentorFeedbackWhenSelected,
            missingEvidenceIds: [],
        };
    }
}
