import {
    ALLOWED_AGENT_ACTIONS,
    type AgentInferenceRequest,
    type AgentInferenceResult,
    type AgentProposal,
} from '@/features/living-world/types';

export interface AgentInferenceProvider {
    readonly name: 'ollama' | 'deterministic_fallback' | 'mock';
    proposeDecision(
        request: AgentInferenceRequest,
        signal?: AbortSignal,
    ): Promise<AgentInferenceResult>;
    healthCheck?(signal?: AbortSignal): Promise<{
        ok: boolean;
        model?: string;
        latencyMs?: number;
        error?: string;
    }>;
}

export const OLLAMA_PROPOSAL_JSON_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['agentId', 'intent', 'actionType', 'targetId', 'rationale'],
    properties: {
        agentId: {
            type: 'string',
            enum: ['maya_chen', 'daniel_brooks', 'victor_hale', 'sofia_bennett', 'noah_mercer'],
        },
        intent: { type: 'string', minLength: 2, maxLength: 140 },
        actionType: {
            type: 'string',
            enum: [...ALLOWED_AGENT_ACTIONS],
        },
        targetId: { type: 'string', minLength: 1, maxLength: 64 },
        dialogue: { type: 'string', maxLength: 420 },
        rationale: { type: 'string', minLength: 2, maxLength: 160 },
    },
} as const;

export function buildCompactInferencePrompt(req: AgentInferenceRequest): {
    system: string;
    user: string;
} {
    const memoryLines =
        req.memories.length > 0
            ? req.memories
                  .slice(0, 5)
                  .map((m) => `- [${m.type}${m.verified ? '' : ', unverified'}] ${m.summary}`)
                  .join('\n')
            : '- No notable recent memories.';

    const knowledgeLines = req.agent.relevantStoryKnowledge.slice(0, 5).join(' | ');

    const system = [
        `You roleplay ${req.agent.name} (${req.agent.occupation}) in Nova City (2032) for the fictional game TRACE.`,
        `Traits: ${req.agent.traits.join(', ')}. Goals: ${req.agent.personalGoals.join('; ')}.`,
        'Return ONLY JSON matching the schema.',
        'Never invent unlearned plot secrets, never grant XP/items/credits directly, and select targetId ONLY from allowedTargets and actionType ONLY from allowedActions.',
        'Keep dialogue grounded, natural, 1-3 concise sentences matching character personality.',
    ].join(' ');

    const user = [
        `Time: Day ${req.worldContext.day} (${req.worldContext.weekday} ${req.worldContext.timeLabel}) | WorkHours=${req.worldContext.isWorkingHours}`,
        `Location: ${req.agent.currentLocation} | Activity: ${req.agent.currentActivity}`,
        `State: Energy=${req.agent.energy}/100, Social=${req.agent.socialNeeds}/100, Stress=${req.agent.stress}/100, Credits=${req.agent.balance}`,
        `Known Facts: ${knowledgeLines || 'Daily neighborhood life only.'}`,
        `Memories:\n${memoryLines}`,
        `allowedActions: ${req.allowedActions.join(', ')}`,
        `allowedTargets: ${req.allowedTargets.join(', ')}`,
        req.playerMessage
            ? `Player (${req.playerName ?? 'Investigator'}, ${req.playerCareerTitle ?? 'Colleague'}) says: "${req.playerMessage.slice(0, 260)}"`
            : 'Task: Choose a grounded next personal or social reaction given current schedule/state.',
    ].join('\n');

    return { system, user };
}

export function extractJsonProposalFromText(rawText: string): Partial<AgentProposal> | null {
    const trimmed = rawText.trim();
    if (!trimmed) return null;

    const tryParse = (candidate: string): Partial<AgentProposal> | null => {
        try {
            const parsed = JSON.parse(candidate) as unknown;
            if (parsed && typeof parsed === 'object') {
                return parsed as Partial<AgentProposal>;
            }
        } catch {
            // Try brace slice fallback below
        }
        return null;
    };

    const direct = tryParse(trimmed);
    if (direct) return direct;

    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
        return tryParse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    return null;
}
