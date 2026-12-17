import type { IncidentReportRecord, SecurityIncidentState } from '@/types/game';
import type { FullSecurityIncidentSpec } from '../types/securitySim';

export interface IncidentReportValidationResult {
    readyToSubmit: boolean;
    reasons: string[];
}

export class IncidentManager {
    static deriveIncidentState(params: {
        hasOpenedIncident: boolean;
        collectedEvidenceCount: number;
        requiredEvidenceCount: number;
        deductionPassed: boolean;
        remediationPassed: boolean;
        needsRemediation: boolean;
        submittedAt: string | null;
    }): SecurityIncidentState {
        if (params.submittedAt) return 'resolved';
        if (params.deductionPassed && (!params.needsRemediation || params.remediationPassed)) {
            return 'ready_for_review';
        }
        if (params.collectedEvidenceCount < params.requiredEvidenceCount) {
            return params.hasOpenedIncident ? 'awaiting_evidence' : 'assigned';
        }
        return 'investigation_in_progress';
    }

    static validateIncidentReport(
        spec: FullSecurityIncidentSpec,
        draft: Omit<IncidentReportRecord, 'submittedAt' | 'incidentId' | 'missionId'>,
        deductionPassed: boolean,
        remediationPassed: boolean,
    ): IncidentReportValidationResult {
        const reasons: string[] = [];

        if (!deductionPassed) {
            reasons.push('Validate a supported conclusion on the Deduction Board first.');
        }
        if (spec.requiresPolicyRemediation && !remediationPassed) {
            reasons.push(
                'Fix the authorization configuration and pass all Policy Regression Tests first.',
            );
        }
        if (spec.requiresNetworkSegmentation && !remediationPassed) {
            reasons.push(
                'Segment the legacy host inside Network Lab and pass the topology policy checks first.',
            );
        }
        if (draft.summary.trim().length < 10) {
            reasons.push('Provide a concise incident summary.');
        }
        if (draft.observedFacts.trim().length < 10) {
            reasons.push('Document key observed technical facts.');
        }
        if (draft.limitations.trim().length < 8) {
            reasons.push(
                'Note any evidence limitations or gaps (never infer missing facts from gaps alone).',
            );
        }
        if (draft.attachedEvidenceIds.length === 0) {
            reasons.push('Attach at least one collected evidence record.');
        }
        if (draft.recommendedActions.length === 0) {
            reasons.push('Select at least one proportionate defensive action.');
        }
        if (spec.id === 'inc_sec_001' && draft.classification === 'confirmed_compromise') {
            reasons.push(
                'SEC-001 evidence shows suspicious activity only—do not classify as a confirmed compromise without proof.',
            );
        }

        return {
            readyToSubmit: reasons.length === 0,
            reasons,
        };
    }
}
