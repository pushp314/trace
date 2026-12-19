import { createInitialLivingWorldState } from '@/features/living-world/AgentManager';
import { CITIZEN_IDS } from '@/features/living-world/citizensCatalog';
import type { CitizenAgentState, CitizenId, LivingWorldState } from '@/features/living-world/types';

export function sanitizeLivingWorldState(raw: unknown): LivingWorldState {
    const baseline = createInitialLivingWorldState();
    if (!raw || typeof raw !== 'object') return baseline;

    const candidate = raw as Partial<LivingWorldState>;
    const clock =
        candidate.clock && typeof candidate.clock === 'object'
            ? {
                  day:
                      typeof candidate.clock.day === 'number' && candidate.clock.day >= 1
                          ? Math.floor(candidate.clock.day)
                          : baseline.clock.day,
                  minuteOfDay:
                      typeof candidate.clock.minuteOfDay === 'number' &&
                      candidate.clock.minuteOfDay >= 0 &&
                      candidate.clock.minuteOfDay < 1440
                          ? Math.floor(candidate.clock.minuteOfDay)
                          : baseline.clock.minuteOfDay,
                  weekdayIndex:
                      typeof candidate.clock.weekdayIndex === 'number' &&
                      candidate.clock.weekdayIndex >= 0 &&
                      candidate.clock.weekdayIndex < 7
                          ? Math.floor(candidate.clock.weekdayIndex)
                          : baseline.clock.weekdayIndex,
                  paused:
                      typeof candidate.clock.paused === 'boolean'
                          ? candidate.clock.paused
                          : baseline.clock.paused,
                  secondsPerGameMinute:
                      typeof candidate.clock.secondsPerGameMinute === 'number' &&
                      candidate.clock.secondsPerGameMinute >= 0.5 &&
                      candidate.clock.secondsPerGameMinute <= 10
                          ? candidate.clock.secondsPerGameMinute
                          : baseline.clock.secondsPerGameMinute,
                  isHoliday:
                      typeof candidate.clock.isHoliday === 'boolean'
                          ? candidate.clock.isHoliday
                          : baseline.clock.isHoliday,
                  lastSimulatedAtIso:
                      typeof candidate.clock.lastSimulatedAtIso === 'string'
                          ? candidate.clock.lastSimulatedAtIso
                          : baseline.clock.lastSimulatedAtIso,
              }
            : baseline.clock;

    const nextAgents = { ...baseline.agents };
    if (candidate.agents && typeof candidate.agents === 'object') {
        for (const id of CITIZEN_IDS) {
            const rawAgent = (candidate.agents as Record<string, unknown>)[id] as
                Partial<CitizenAgentState> | undefined;
            if (!rawAgent || typeof rawAgent !== 'object') continue;
            const def = baseline.agents[id];
            nextAgents[id] = {
                ...def,
                currentLocation: rawAgent.currentLocation ?? def.currentLocation,
                currentTile: rawAgent.currentTile ?? def.currentTile,
                energy:
                    typeof rawAgent.energy === 'number'
                        ? Math.max(0, Math.min(100, Math.round(rawAgent.energy)))
                        : def.energy,
                socialNeeds:
                    typeof rawAgent.socialNeeds === 'number'
                        ? Math.max(0, Math.min(100, Math.round(rawAgent.socialNeeds)))
                        : def.socialNeeds,
                stress:
                    typeof rawAgent.stress === 'number'
                        ? Math.max(0, Math.min(100, Math.round(rawAgent.stress)))
                        : def.stress,
                balance:
                    typeof rawAgent.balance === 'number' && rawAgent.balance >= 0
                        ? Math.round(rawAgent.balance)
                        : def.balance,
                reputation:
                    typeof rawAgent.reputation === 'number'
                        ? Math.max(0, Math.min(100, Math.round(rawAgent.reputation)))
                        : def.reputation,
                currentActivity:
                    typeof rawAgent.currentActivity === 'string'
                        ? rawAgent.currentActivity.slice(0, 140)
                        : def.currentActivity,
                personalGoals: Array.isArray(rawAgent.personalGoals)
                    ? rawAgent.personalGoals
                          .filter((g): g is string => typeof g === 'string')
                          .slice(0, 4)
                    : def.personalGoals,
                relationships:
                    rawAgent.relationships && typeof rawAgent.relationships === 'object'
                        ? (rawAgent.relationships as Record<string, number>)
                        : def.relationships,
                recentMemories: Array.isArray(rawAgent.recentMemories)
                    ? rawAgent.recentMemories.slice(0, 24)
                    : def.recentMemories,
                archivedSummaries: Array.isArray(rawAgent.archivedSummaries)
                    ? rawAgent.archivedSummaries.slice(0, 6)
                    : def.archivedSummaries,
                relevantStoryKnowledge: Array.isArray(rawAgent.relevantStoryKnowledge)
                    ? rawAgent.relevantStoryKnowledge.slice(0, 12)
                    : def.relevantStoryKnowledge,
                missedWorkStreak:
                    typeof rawAgent.missedWorkStreak === 'number'
                        ? rawAgent.missedWorkStreak
                        : def.missedWorkStreak,
                lastPaidDay:
                    typeof rawAgent.lastPaidDay === 'number'
                        ? rawAgent.lastPaidDay
                        : def.lastPaidDay,
                lastExpenseDay:
                    typeof rawAgent.lastExpenseDay === 'number'
                        ? rawAgent.lastExpenseDay
                        : def.lastExpenseDay,
                lastInteractionMinute:
                    typeof rawAgent.lastInteractionMinute === 'number'
                        ? rawAgent.lastInteractionMinute
                        : def.lastInteractionMinute,
            };
        }
    }

    const conversationsByAgent: LivingWorldState['conversationsByAgent'] = {};
    if (candidate.conversationsByAgent && typeof candidate.conversationsByAgent === 'object') {
        for (const id of CITIZEN_IDS) {
            const list = (candidate.conversationsByAgent as Partial<Record<CitizenId, unknown>>)[
                id
            ];
            if (Array.isArray(list)) {
                conversationsByAgent[id] = list.slice(
                    -16,
                ) as LivingWorldState['conversationsByAgent'][CitizenId];
            }
        }
    }

    return {
        clock,
        agents: nextAgents,
        economy:
            candidate.economy && typeof candidate.economy === 'object'
                ? {
                      transactions: Array.isArray(candidate.economy.transactions)
                          ? candidate.economy.transactions.slice(0, 60)
                          : [],
                      shopCatalogIds: baseline.economy.shopCatalogIds,
                  }
                : baseline.economy,
        events: Array.isArray(candidate.events) ? candidate.events.slice(0, 40) : baseline.events,
        conversationsByAgent,
        lastBackgroundInferenceAtMs:
            typeof candidate.lastBackgroundInferenceAtMs === 'number'
                ? candidate.lastBackgroundInferenceAtMs
                : 0,
        recentBackgroundTimestampsMs: Array.isArray(candidate.recentBackgroundTimestampsMs)
            ? candidate.recentBackgroundTimestampsMs.slice(-10)
            : [],
        nextEventDayTrigger:
            typeof candidate.nextEventDayTrigger === 'number' ? candidate.nextEventDayTrigger : 1,
    };
}
