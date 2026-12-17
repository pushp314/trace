import { CAREER_RANKS } from '@/content/careers';
import type { CareerId, CareerRankDefinition } from '@/types/game';

export const PROGRESSION_CONFIG = {
    baseXpFactor: 100,
    skillPointsPerLevel: 1,
    maxLevel: 60,
} as const;

/**
 * Total cumulative XP required to reach `level` (1-indexed).
 * Level 1 = 0, Level 2 = 100, Level 3 = 300, Level 4 = 600, Level 5 = 1000, Level 6 = 1500.
 */
export function xpRequiredForLevel(level: number): number {
    const safeLevel = Math.max(1, Math.floor(level));
    return (PROGRESSION_CONFIG.baseXpFactor * (safeLevel - 1) * safeLevel) / 2;
}

export interface LevelProgressState {
    level: number;
    totalXp: number;
    xpIntoLevel: number;
    xpForNextLevel: number;
}

export function calculateLevelState(totalXpInput: number): LevelProgressState {
    const totalXp = Math.max(0, Math.floor(totalXpInput));
    let level = 1;

    while (level < PROGRESSION_CONFIG.maxLevel && totalXp >= xpRequiredForLevel(level + 1)) {
        level += 1;
    }

    const currentFloor = xpRequiredForLevel(level);
    const nextFloor = xpRequiredForLevel(level + 1);
    const xpIntoLevel = Math.max(0, totalXp - currentFloor);
    const xpForNextLevel = Math.max(100, nextFloor - currentFloor);

    return {
        level,
        totalXp,
        xpIntoLevel,
        xpForNextLevel,
    };
}

export interface XpGainResolution extends LevelProgressState {
    previousLevel: number;
    levelsGained: number;
    skillPointsAwarded: number;
}

export function applyTotalXpGain(currentTotalXp: number, xpDelta: number): XpGainResolution {
    const before = calculateLevelState(currentTotalXp);
    const nextTotalXp = Math.max(0, before.totalXp + Math.max(0, Math.floor(xpDelta)));
    const after = calculateLevelState(nextTotalXp);
    const levelsGained = Math.max(0, after.level - before.level);

    return {
        ...after,
        previousLevel: before.level,
        levelsGained,
        skillPointsAwarded: levelsGained * PROGRESSION_CONFIG.skillPointsPerLevel,
    };
}

export type RankEvaluationStatus = 'unlocked' | 'level_eligible_missing_reqs' | 'locked';

export interface EvaluatedCareerRank {
    rank: CareerRankDefinition;
    status: RankEvaluationStatus;
    levelMet: boolean;
    missionsMet: boolean;
    skillsMet: boolean;
    missingMissions: string[];
    missingSkills: string[];
}

export function evaluateCareerRanks(
    career: CareerId,
    level: number,
    completedMissions: string[],
    unlockedSkills: string[],
): EvaluatedCareerRank[] {
    const ladder = CAREER_RANKS[career];
    const missionSet = new Set(completedMissions);
    const skillSet = new Set(unlockedSkills);

    return ladder.map((rank) => {
        const levelMet = level >= rank.minLevel;
        const missingMissions = rank.requiredMissionIds.filter((id) => !missionSet.has(id));
        const missingSkills = rank.requiredSkillIds.filter((id) => !skillSet.has(id));
        const missionsMet = missingMissions.length === 0;
        const skillsMet = missingSkills.length === 0;

        let status: RankEvaluationStatus = 'locked';
        if (levelMet && missionsMet && skillsMet) {
            status = 'unlocked';
        } else if (levelMet) {
            status = 'level_eligible_missing_reqs';
        }

        return {
            rank,
            status,
            levelMet,
            missionsMet,
            skillsMet,
            missingMissions,
            missingSkills,
        };
    });
}

export function resolveCurrentCareerRankTitle(
    career: CareerId,
    level: number,
    completedMissions: string[],
    unlockedSkills: string[],
): string {
    const evaluated = evaluateCareerRanks(career, level, completedMissions, unlockedSkills);
    let current = CAREER_RANKS[career][0].title;
    for (const entry of evaluated) {
        if (entry.status === 'unlocked') {
            current = entry.rank.title;
        }
    }
    return current;
}
