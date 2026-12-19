import { appendAgentMemory } from '@/features/living-world/AgentMemoryService';
import { stepCitizenDeterministicRoutine } from '@/features/living-world/AgentScheduler';
import {
    CITIZEN_IDS,
    createInitialCitizenAgentState,
} from '@/features/living-world/citizensCatalog';
import { createInitialEconomyLedger } from '@/features/living-world/EconomyEngine';
import { seedInitialCitizenRelationships } from '@/features/living-world/RelationshipEngine';
import type {
    CitizenAgentState,
    CitizenId,
    LivingWorldPreset,
    LivingWorldState,
} from '@/features/living-world/types';
import {
    advanceWorldClock,
    computeBoundedOfflineCatchup,
    createInitialWorldClock,
    getTotalWorldMinutes,
} from '@/features/living-world/WorldClock';
import { appendWorldEvent, generateBoundedWorldEvent } from '@/features/living-world/WorldEventBus';
import type { MapId } from '@/types/game';

export const DEFAULT_MAX_BG_DECISIONS_PER_MINUTE = 2;

export function createInitialLivingWorldState(nowIso = new Date().toISOString()): LivingWorldState {
    const rawAgents = {
        maya_chen: createInitialCitizenAgentState('maya_chen'),
        daniel_brooks: createInitialCitizenAgentState('daniel_brooks'),
        victor_hale: createInitialCitizenAgentState('victor_hale'),
        sofia_bennett: createInitialCitizenAgentState('sofia_bennett'),
        noah_mercer: createInitialCitizenAgentState('noah_mercer'),
    } satisfies Record<CitizenId, CitizenAgentState>;

    const agents = seedInitialCitizenRelationships(rawAgents);
    const clock = createInitialWorldClock(nowIso);

    return {
        clock,
        agents,
        economy: createInitialEconomyLedger(),
        events: [
            {
                id: 'wev_init_1',
                kind: 'ai_decision_applied',
                title: 'Morning Routines Begin in Nova City',
                summary:
                    'District 01 residents start their weekday routines across homes, shops, and Acme Labs.',
                worldMinute: getTotalWorldMinutes(clock),
                day: clock.day,
            },
        ],
        conversationsByAgent: {},
        lastBackgroundInferenceAtMs: 0,
        recentBackgroundTimestampsMs: [],
        nextEventDayTrigger: 1,
    };
}

export function stepLivingWorldMinutes(
    state: LivingWorldState,
    deltaMinutes: number,
    options?: {
        nowIso?: string;
        preset?: LivingWorldPreset;
        aiEnabled?: boolean;
        backgroundBudgetPerMin?: number;
        nowMs?: number;
    },
): {
    nextState: LivingWorldState;
    queuedDecisionCitizenId: CitizenId | null;
} {
    if (state.clock.paused || deltaMinutes <= 0) {
        return { nextState: state, queuedDecisionCitizenId: null };
    }

    const nowIso = options?.nowIso ?? new Date().toISOString();
    const { nextClock, daysCrossed } = advanceWorldClock(state.clock, deltaMinutes, nowIso);

    let nextLedger = state.economy;
    const nextAgents = { ...state.agents };

    for (const id of CITIZEN_IDS) {
        const res = stepCitizenDeterministicRoutine(
            nextAgents[id],
            nextLedger,
            nextClock,
            deltaMinutes,
        );
        nextAgents[id] = res.agent;
        nextLedger = res.ledger;
    }

    let nextEvents = state.events;
    let nextEventDayTrigger = state.nextEventDayTrigger;

    // Emit bounded narrative/workplace world event once per simulated ~4 hours or on day crossing
    const totalMin = getTotalWorldMinutes(nextClock);
    const bucket = Math.floor(totalMin / 240);
    if (bucket > nextEventDayTrigger || daysCrossed > 0) {
        nextEventDayTrigger = bucket;
        const generated = generateBoundedWorldEvent(nextAgents, nextClock, totalMin);
        if (generated) {
            const appended = appendWorldEvent(nextEvents, generated);
            nextEvents = appended.events;
            if (generated.agentId) {
                nextAgents[generated.agentId] = appendAgentMemory(nextAgents[generated.agentId], {
                    type: 'world_event',
                    summary: generated.summary,
                    importance: generated.isStorySensitive ? 7 : 5,
                    worldMinute: totalMin,
                    verified: !generated.isStorySensitive,
                });
            }
        }
    }

    // Determine if selective background LLM evaluation should trigger (strict rate budget)
    let queuedDecisionCitizenId: CitizenId | null = null;
    const nowMs = options?.nowMs ?? Date.now();
    const preset = options?.preset ?? 'balanced';
    const budget =
        preset === 'economy' || !options?.aiEnabled
            ? 0
            : Math.max(
                  0,
                  Math.min(
                      2,
                      options?.backgroundBudgetPerMin ?? DEFAULT_MAX_BG_DECISIONS_PER_MINUTE,
                  ),
              );

    const recentWindow = state.recentBackgroundTimestampsMs.filter((t) => nowMs - t < 60_000);
    if (
        budget > 0 &&
        recentWindow.length < budget &&
        nowMs - state.lastBackgroundInferenceAtMs >= 30_000 &&
        nextEvents[0]?.agentId
    ) {
        queuedDecisionCitizenId = nextEvents[0].agentId;
    }

    return {
        nextState: {
            ...state,
            clock: nextClock,
            agents: nextAgents,
            economy: nextLedger,
            events: nextEvents,
            recentBackgroundTimestampsMs: recentWindow,
            nextEventDayTrigger,
        },
        queuedDecisionCitizenId,
    };
}

export function applyOfflineCatchup(
    state: LivingWorldState,
    currentRealMs = Date.now(),
): LivingWorldState {
    const minutes = computeBoundedOfflineCatchup(state.clock, currentRealMs);
    if (minutes <= 0) {
        return {
            ...state,
            clock: {
                ...state.clock,
                lastSimulatedAtIso: new Date(currentRealMs).toISOString(),
            },
        };
    }

    return stepLivingWorldMinutes(state, minutes, {
        nowIso: new Date(currentRealMs).toISOString(),
        preset: 'economy',
        aiEnabled: false,
        nowMs: currentRealMs,
    }).nextState;
}

export function getAutonomousCitizensInMap(
    state: LivingWorldState,
    mapId: MapId,
): CitizenAgentState[] {
    const list: CitizenAgentState[] = [];
    for (const id of CITIZEN_IDS) {
        const agent = state.agents[id];
        if (agent.currentLocation === mapId) {
            list.push(agent);
        }
    }
    return list;
}
