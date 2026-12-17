import type { CareerId, QuestDefinition, QuestState } from '@/types/game';

export interface QuestEvalContext {
    career: CareerId;
    completedObjectives: string[];
    completedMissions: string[];
    questStates: Record<string, QuestState>;
    unlockedMissions: string[];
}

export interface EvaluatedQuest {
    quest: QuestDefinition;
    state: QuestState;
    completedCount: number;
    totalCount: number;
    supportedTotalCount: number;
    supportedCompletedCount: number;
}

export function evaluateQuestState(quest: QuestDefinition, ctx: QuestEvalContext): EvaluatedQuest {
    const existingState = ctx.questStates[quest.id];
    const completedSet = new Set(ctx.completedObjectives);

    const requiredObjectives = quest.objectives.filter((obj) => !obj.optional);
    const completedCount = requiredObjectives.filter((obj) => completedSet.has(obj.id)).length;
    const supportedRequired = requiredObjectives.filter(
        (obj) => obj.supportedInMilestone !== false,
    );
    const supportedCompletedCount = supportedRequired.filter((obj) =>
        completedSet.has(obj.id),
    ).length;

    if (existingState === 'failed' || existingState === 'completed') {
        return {
            quest,
            state: existingState,
            completedCount,
            totalCount: requiredObjectives.length,
            supportedTotalCount: supportedRequired.length,
            supportedCompletedCount,
        };
    }

    if (quest.careerRequirement && quest.careerRequirement !== ctx.career) {
        return {
            quest,
            state: 'locked',
            completedCount,
            totalCount: requiredObjectives.length,
            supportedTotalCount: supportedRequired.length,
            supportedCompletedCount,
        };
    }

    const prereqsMet = quest.prerequisites.every(
        (preId) => ctx.questStates[preId] === 'completed' || ctx.completedMissions.includes(preId),
    );

    if (!prereqsMet && existingState !== 'active' && existingState !== 'ready_to_submit') {
        return {
            quest,
            state: 'locked',
            completedCount,
            totalCount: requiredObjectives.length,
            supportedTotalCount: supportedRequired.length,
            supportedCompletedCount,
        };
    }

    const allRequiredDone =
        requiredObjectives.length > 0 &&
        requiredObjectives.every((obj) => completedSet.has(obj.id));

    let state: QuestState = existingState ?? 'available';
    if (allRequiredDone || ctx.completedMissions.includes(quest.id)) {
        state = 'completed';
    } else if (
        completedCount > 0 ||
        existingState === 'active' ||
        (quest.code && ctx.unlockedMissions.includes(quest.id)) ||
        quest.id === 'quest_a_new_beginning'
    ) {
        state = 'active';
    } else if (prereqsMet) {
        state = 'available';
    }

    return {
        quest,
        state,
        completedCount,
        totalCount: requiredObjectives.length,
        supportedTotalCount: supportedRequired.length,
        supportedCompletedCount,
    };
}

export function validateQuestCatalog(quests: QuestDefinition[]): string[] {
    const errors: string[] = [];
    const byId = new Map<string, QuestDefinition>();

    for (const quest of quests) {
        if (byId.has(quest.id)) {
            errors.push(`Duplicate quest ID: ${quest.id}`);
        }
        byId.set(quest.id, quest);
    }

    for (const quest of quests) {
        for (const preId of quest.prerequisites) {
            if (!byId.has(preId)) {
                errors.push(`Quest "${quest.id}" references missing prerequisite "${preId}"`);
            }
        }
        const objIds = new Set<string>();
        for (const obj of quest.objectives) {
            if (objIds.has(obj.id)) {
                errors.push(`Quest "${quest.id}" has duplicate objective "${obj.id}"`);
            }
            objIds.add(obj.id);
        }
    }

    // Cycle detection using DFS 3-color marking (0 = unvisited, 1 = visiting, 2 = visited)
    const color = new Map<string, 0 | 1 | 2>();
    const dfs = (id: string, stack: string[]) => {
        color.set(id, 1);
        const quest = byId.get(id);
        if (quest) {
            for (const preId of quest.prerequisites) {
                if (!byId.has(preId)) continue;
                const preColor = color.get(preId) ?? 0;
                if (preColor === 1) {
                    errors.push(
                        `Circular quest prerequisite detected: ${[...stack, preId].join(' -> ')}`,
                    );
                } else if (preColor === 0) {
                    dfs(preId, [...stack, preId]);
                }
            }
        }
        color.set(id, 2);
    };

    for (const quest of quests) {
        if ((color.get(quest.id) ?? 0) === 0) {
            dfs(quest.id, [quest.id]);
        }
    }

    return errors;
}
