import { validateAgentProposal } from '@/features/living-world/AgentActionValidator';
import {
    appendAgentMemory,
    retrieveRelevantMemories,
} from '@/features/living-world/AgentMemoryService';
import { getAllowedTargetsForCitizen } from '@/features/living-world/AgentScheduler';
import type { AgentInferenceProvider } from '@/features/living-world/ai/AgentInferenceProvider';
import { deterministicFallbackProvider } from '@/features/living-world/ai/DeterministicFallbackProvider';
import { validateAndExecutePurchase } from '@/features/living-world/EconomyEngine';
import { adjustAgentRelationship } from '@/features/living-world/RelationshipEngine';
import {
    ALLOWED_AGENT_ACTIONS,
    type AgentInferenceRequest,
    type AgentProposal,
    type CitizenAgentState,
    type EconomyLedgerState,
    type WorldClockState,
} from '@/features/living-world/types';
import {
    formatWorldClock,
    getTotalWorldMinutes,
    getWeekdayName,
    isWorkingHours,
} from '@/features/living-world/WorldClock';

export interface DecisionExecutionOutcome {
    proposal: AgentProposal;
    providerUsed: 'ollama' | 'deterministic_fallback' | 'mock';
    fallbackTriggered: boolean;
    validationError?: string;
    durationMs: number;
    promptTokens?: number;
    evalTokens?: number;
    nextAgent: CitizenAgentState;
    nextLedger: EconomyLedgerState;
}

export class AgentDecisionEngine {
    constructor(
        private readonly primaryProvider: AgentInferenceProvider = deterministicFallbackProvider,
    ) {}

    buildRequest(params: {
        requestId: string;
        agent: CitizenAgentState;
        clock: WorldClockState;
        priority: 'interactive' | 'background';
        playerMessage?: string;
        playerName?: string;
        playerCareerTitle?: string;
    }): AgentInferenceRequest {
        const totalMin = getTotalWorldMinutes(params.clock);
        const memories = retrieveRelevantMemories(params.agent, {
            currentMinute: totalMin,
            queryText: params.playerMessage,
            relatedEntityId: params.playerMessage ? 'player' : undefined,
            limit: 5,
        }).map((m) => ({
            type: m.type,
            summary: m.summary,
            importance: m.importance,
            verified: m.verified,
        }));

        return {
            requestId: params.requestId,
            priority: params.priority,
            agent: {
                id: params.agent.id,
                name: params.agent.name,
                occupation: params.agent.occupation,
                traits: params.agent.traits,
                currentLocation: params.agent.currentLocation,
                homeLocation: params.agent.homeLocation,
                workplace: params.agent.workplace,
                energy: params.agent.energy,
                socialNeeds: params.agent.socialNeeds,
                stress: params.agent.stress,
                balance: params.agent.balance,
                currentActivity: params.agent.currentActivity,
                personalGoals: params.agent.personalGoals,
                relevantStoryKnowledge: params.agent.relevantStoryKnowledge,
                playerTrust: params.agent.relationships.player ?? 0,
            },
            worldContext: {
                day: params.clock.day,
                timeLabel: formatWorldClock(params.clock),
                weekday: getWeekdayName(params.clock),
                isWorkingHours: isWorkingHours(params.clock),
                isHoliday: params.clock.isHoliday,
            },
            memories,
            allowedTargets: getAllowedTargetsForCitizen(params.agent.id, params.clock),
            allowedActions: [...ALLOWED_AGENT_ACTIONS],
            playerMessage: params.playerMessage?.slice(0, 260),
            playerName: params.playerName?.slice(0, 40),
            playerCareerTitle: params.playerCareerTitle?.slice(0, 40),
        };
    }

    async decideAndApply(params: {
        requestId: string;
        agent: CitizenAgentState;
        ledger: EconomyLedgerState;
        clock: WorldClockState;
        priority: 'interactive' | 'background';
        usePrimaryAi: boolean;
        playerMessage?: string;
        playerName?: string;
        playerCareerTitle?: string;
        signal?: AbortSignal;
    }): Promise<DecisionExecutionOutcome> {
        const request = this.buildRequest(params);
        let providerUsed: 'ollama' | 'deterministic_fallback' | 'mock' = 'deterministic_fallback';
        let fallbackTriggered = false;
        let validationError: string | undefined;
        let durationMs = 1;
        let promptTokens: number | undefined;
        let evalTokens: number | undefined;
        let finalProposal: AgentProposal | null = null;

        if (params.usePrimaryAi && this.primaryProvider.name !== 'deterministic_fallback') {
            try {
                const rawResult = await this.primaryProvider.proposeDecision(
                    request,
                    params.signal,
                );
                durationMs = rawResult.durationMs;
                promptTokens = rawResult.promptTokens;
                evalTokens = rawResult.evalTokens;

                const validated = validateAgentProposal(
                    rawResult.proposal,
                    params.agent.id,
                    request,
                );
                if (validated.valid && validated.proposal) {
                    finalProposal = validated.proposal;
                    providerUsed = rawResult.provider;
                } else {
                    fallbackTriggered = true;
                    validationError = validated.reason ?? 'Rejected invalid AI proposal';
                }
            } catch (err) {
                fallbackTriggered = true;
                validationError =
                    err instanceof Error ? err.message : 'Primary inference provider failed';
            }
        }

        if (!finalProposal) {
            const fb = await deterministicFallbackProvider.proposeDecision(request);
            finalProposal = fb.proposal;
            providerUsed = 'deterministic_fallback';
            if (!params.usePrimaryAi) {
                fallbackTriggered = false;
            }
        }

        // Apply validated proposal safely without letting AI mutate unauthorized systems
        const applied = applyValidatedProposal(
            params.agent,
            params.ledger,
            params.clock,
            finalProposal,
            params.playerMessage,
        );

        return {
            proposal: finalProposal,
            providerUsed,
            fallbackTriggered,
            validationError,
            durationMs,
            promptTokens,
            evalTokens,
            nextAgent: applied.agent,
            nextLedger: applied.ledger,
        };
    }
}

export function applyValidatedProposal(
    agent: CitizenAgentState,
    ledger: EconomyLedgerState,
    clock: WorldClockState,
    proposal: AgentProposal,
    playerMessage?: string,
): { agent: CitizenAgentState; ledger: EconomyLedgerState } {
    const worldMinute = getTotalWorldMinutes(clock);
    let nextAgent: CitizenAgentState = {
        ...agent,
        lastInteractionMinute: worldMinute,
    };
    let nextLedger = ledger;

    if (playerMessage) {
        nextAgent = appendAgentMemory(nextAgent, {
            type: 'recent_conversation',
            summary: `Spoke with player about "${playerMessage.slice(0, 70)}". Intent: ${proposal.intent}`,
            importance: 6,
            worldMinute,
            relatedEntityId: 'player',
            verified: true,
        });
        const relDelta =
            proposal.actionType === 'DECLINE_REQUEST'
                ? -2
                : proposal.actionType === 'OFFER_HELP'
                  ? 4
                  : 2;
        nextAgent = adjustAgentRelationship(nextAgent, 'player', relDelta);
    } else {
        nextAgent = appendAgentMemory(nextAgent, {
            type: 'personal_experience',
            summary: `Decided to ${proposal.intent} (${proposal.actionType})`,
            importance: 4,
            worldMinute,
            relatedEntityId: proposal.targetId,
            verified: true,
        });
    }

    if (proposal.actionType === 'BUY_ITEM') {
        const purchase = validateAndExecutePurchase(
            nextAgent,
            nextLedger,
            proposal.targetId,
            clock,
        );
        nextAgent = purchase.agent;
        nextLedger = purchase.ledger;
        if (purchase.approved) {
            nextAgent = appendAgentMemory(nextAgent, {
                type: 'personal_experience',
                summary: purchase.reason,
                importance: 5,
                worldMinute,
                relatedEntityId: proposal.targetId,
                verified: true,
            });
        }
    } else if (proposal.actionType === 'REST') {
        nextAgent = {
            ...nextAgent,
            energy: Math.min(100, nextAgent.energy + 12),
            stress: Math.max(0, nextAgent.stress - 8),
        };
    } else if (proposal.actionType === 'STUDY') {
        nextAgent = {
            ...nextAgent,
            stress: Math.max(0, nextAgent.stress - 3),
        };
    } else if (proposal.actionType === 'CHANGE_GOAL') {
        const cleanGoal = proposal.intent.slice(0, 120);
        if (!nextAgent.personalGoals.includes(cleanGoal)) {
            nextAgent = {
                ...nextAgent,
                personalGoals: [cleanGoal, ...nextAgent.personalGoals].slice(0, 3),
            };
        }
    }

    return { agent: nextAgent, ledger: nextLedger };
}
