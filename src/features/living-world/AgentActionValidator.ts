import { z } from 'zod';
import {
    ALLOWED_AGENT_ACTIONS,
    type AgentInferenceRequest,
    type AgentProposal,
    type CitizenId,
} from '@/features/living-world/types';

export const agentProposalSchema = z.object({
    agentId: z.enum(['maya_chen', 'daniel_brooks', 'victor_hale', 'sofia_bennett', 'noah_mercer']),
    intent: z.string().trim().min(2).max(140),
    actionType: z.enum([
        'TALK',
        'GO_TO_LOCATION',
        'ATTEND_WORK',
        'STUDY',
        'REST',
        'VISIT_FAMILY',
        'BUY_ITEM',
        'OFFER_HELP',
        'DECLINE_REQUEST',
        'REQUEST_MEETING',
        'REPORT_OBSERVATION',
        'CHANGE_GOAL',
        'WAIT',
    ]),
    targetId: z.string().trim().min(1).max(64),
    dialogue: z.string().trim().max(420).optional(),
    rationale: z.string().trim().min(2).max(160),
});

export interface ProposalValidationResult {
    valid: boolean;
    proposal?: AgentProposal;
    reason?: string;
}

const FORBIDDEN_OUTPUT_PATTERNS = [
    /\bdrop\s+table\b/i,
    /\bselect\s+\*\s+from\b/i,
    /<script\b/i,
    /\bhttps?:\/\/(?!127\.0\.0\.1)/i,
    /\bgrant_xp\b|\badd_credits\b|\bunlock_mission\b/i,
];

export function sanitizeUntrustedDialogueText(raw?: string): string | undefined {
    if (!raw) return undefined;
    const stripped = raw
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .replace(/[<>]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 420);
    return stripped.length > 0 ? stripped : undefined;
}

export function validateAgentProposal(
    rawProposal: unknown,
    expectedAgentId: CitizenId,
    request: AgentInferenceRequest,
): ProposalValidationResult {
    const parsed = agentProposalSchema.safeParse(rawProposal);
    if (!parsed.success) {
        return {
            valid: false,
            reason: `Schema validation failed: ${parsed.error.issues[0]?.message ?? 'invalid format'}`,
        };
    }

    const prop = parsed.data;
    if (prop.agentId !== expectedAgentId) {
        return {
            valid: false,
            reason: `Mismatched agentId "${prop.agentId}" (expected "${expectedAgentId}").`,
        };
    }

    if (
        !ALLOWED_AGENT_ACTIONS.includes(prop.actionType) ||
        !request.allowedActions.includes(prop.actionType)
    ) {
        return {
            valid: false,
            reason: `Action "${prop.actionType}" is not permitted in this context.`,
        };
    }

    if (!request.allowedTargets.includes(prop.targetId)) {
        return {
            valid: false,
            reason: `Target "${prop.targetId}" is not in agent's allowedTargets.`,
        };
    }

    const cleanDialogue = sanitizeUntrustedDialogueText(prop.dialogue);
    for (const pattern of FORBIDDEN_OUTPUT_PATTERNS) {
        if (
            (cleanDialogue && pattern.test(cleanDialogue)) ||
            pattern.test(prop.intent) ||
            pattern.test(prop.rationale)
        ) {
            return {
                valid: false,
                reason: 'Proposal contained disallowed script/control pattern.',
            };
        }
    }

    // Prevent leaking Archivist spoilers before Act II regardless of LLM hallucinations
    if (
        cleanDialogue &&
        /archivist\s+is\s+(marcus|adrian|elena|maya|daniel|evelyn)/i.test(cleanDialogue)
    ) {
        return {
            valid: false,
            reason: 'Proposal attempted to assert an unauthorized character spoiler.',
        };
    }

    return {
        valid: true,
        proposal: {
            agentId: prop.agentId,
            intent: prop.intent.replace(/[<>]/g, '').slice(0, 140),
            actionType: prop.actionType,
            targetId: prop.targetId,
            dialogue: cleanDialogue,
            rationale: prop.rationale.replace(/[<>]/g, '').slice(0, 160),
        },
    };
}
