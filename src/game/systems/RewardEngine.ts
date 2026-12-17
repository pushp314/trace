import { applyTotalXpGain, resolveCurrentCareerRankTitle } from '@/game/systems/ProgressionEngine';
import type {
    CareerId,
    CollectedEvidenceRecord,
    InventorySlot,
    MissionId,
    QuestState,
    ReputationState,
    RewardBundle,
    RewardTransaction,
    StoryFlags,
} from '@/types/game';

export interface RewardTargetState {
    career: CareerId;
    level: number;
    xp: number;
    xpToNext: number;
    totalXp: number;
    rank: string;
    skillPoints: number;
    credits: number;
    unlockedSkills: string[];
    unlockedAbilities: string[];
    completedMissions: string[];
    unlockedMissions: MissionId[];
    questStates: Record<string, QuestState>;
    inventory: InventorySlot[];
    collectedItems: InventorySlot['itemId'][];
    collectedEvidence: CollectedEvidenceRecord[];
    reputation: ReputationState;
    storyProgress: StoryFlags;
    rewardTransactions: RewardTransaction[];
}

export interface RewardApplicationResult {
    applied: boolean;
    nextState: RewardTargetState;
    transaction?: RewardTransaction;
    levelsGained: number;
    previousLevel: number;
    newLevel: number;
    skillPointsAwarded: number;
    rankPromoted: boolean;
    notifications: string[];
}

export function grantRewardBundle(
    state: RewardTargetState,
    txId: string,
    source: string,
    bundle: RewardBundle,
    nowIso = new Date().toISOString(),
): RewardApplicationResult {
    // Strictly idempotent: never apply the same transaction ID twice
    if (state.rewardTransactions.some((t) => t.txId === txId)) {
        return {
            applied: false,
            nextState: state,
            levelsGained: 0,
            previousLevel: state.level,
            newLevel: state.level,
            skillPointsAwarded: 0,
            rankPromoted: false,
            notifications: [],
        };
    }

    const notifications: string[] = [];
    const summaryParts: string[] = [];

    const xpResolution = applyTotalXpGain(state.totalXp, bundle.xp ?? 0);
    if ((bundle.xp ?? 0) > 0) {
        summaryParts.push(`+${bundle.xp} XP`);
    }

    const extraSkillPoints = Math.max(0, Math.floor(bundle.skillPoints ?? 0));
    const totalSpAdded = xpResolution.skillPointsAwarded + extraSkillPoints;
    const nextSkillPoints = state.skillPoints + totalSpAdded;
    if (xpResolution.levelsGained > 0) {
        notifications.push(
            `Level Up! Reached Lv. ${xpResolution.level} (+${xpResolution.skillPointsAwarded} SP)`,
        );
    } else if (extraSkillPoints > 0) {
        summaryParts.push(`+${extraSkillPoints} SP`);
    }

    const creditsDelta = Math.max(0, Math.floor(bundle.credits ?? 0));
    const nextCredits = state.credits + creditsDelta;
    if (creditsDelta > 0) {
        summaryParts.push(`+${creditsDelta} Cr`);
    }

    // Inventory items
    const nextInventory = state.inventory.map((slot) => ({ ...slot }));
    const nextCollectedItems = [...state.collectedItems];
    if (bundle.items) {
        for (const grant of bundle.items) {
            const qty = Math.max(1, grant.quantity ?? 1);
            const existing = nextInventory.find((s) => s.itemId === grant.itemId);
            if (existing) {
                existing.quantity += qty;
            } else {
                nextInventory.push({
                    itemId: grant.itemId,
                    quantity: qty,
                    acquiredAt: nowIso,
                });
            }
            if (!nextCollectedItems.includes(grant.itemId)) {
                nextCollectedItems.push(grant.itemId);
            }
        }
    }

    // Evidence records (prevent duplicates)
    const nextEvidence = [...state.collectedEvidence];
    if (bundle.evidenceIds) {
        for (const evId of bundle.evidenceIds) {
            if (!nextEvidence.some((e) => e.evidenceId === evId)) {
                nextEvidence.push({ evidenceId: evId, discoveredAt: nowIso });
            }
        }
    }

    // Reputation
    const nextReputation: ReputationState = {
        acmeReputation: state.reputation.acmeReputation + (bundle.reputation?.acmeReputation ?? 0),
        mentorTrust: state.reputation.mentorTrust + (bundle.reputation?.mentorTrust ?? 0),
        colleagueTrust: state.reputation.colleagueTrust + (bundle.reputation?.colleagueTrust ?? 0),
        npcRelationships: { ...state.reputation.npcRelationships },
    };
    if (bundle.reputation?.npcRelationships) {
        for (const [npcId, delta] of Object.entries(bundle.reputation.npcRelationships)) {
            nextReputation.npcRelationships[npcId] =
                (nextReputation.npcRelationships[npcId] ?? 0) + delta;
        }
    }

    // Abilities
    const nextAbilities = [...state.unlockedAbilities];
    if (bundle.unlockAbilityIds) {
        for (const abilityId of bundle.unlockAbilityIds) {
            if (!nextAbilities.includes(abilityId)) {
                nextAbilities.push(abilityId);
            }
        }
    }

    // Quests & Missions
    const MISSION_IDS = new Set<string>(['py_001', 'py_002', 'sec_001', 'sec_002', 'sec_003']);
    const nextQuestStates = { ...state.questStates };
    const nextUnlockedMissions = [...state.unlockedMissions];
    if (bundle.unlockQuestIds) {
        for (const qId of bundle.unlockQuestIds) {
            if (!nextQuestStates[qId] || nextQuestStates[qId] === 'locked') {
                nextQuestStates[qId] = 'available';
            }
            if (MISSION_IDS.has(qId) && !nextUnlockedMissions.includes(qId as MissionId)) {
                nextUnlockedMissions.push(qId as MissionId);
            }
        }
    }

    // Story flags
    const nextFlags: StoryFlags = { ...state.storyProgress };
    if (bundle.setFlags) {
        for (const flag of bundle.setFlags) {
            nextFlags[flag] = true;
        }
    }

    // Recompute rank promotion eligibility automatically
    const nextRank = resolveCurrentCareerRankTitle(
        state.career,
        xpResolution.level,
        state.completedMissions,
        state.unlockedSkills,
    );
    const rankPromoted = nextRank !== state.rank;
    if (rankPromoted) {
        notifications.push(`Promoted to ${nextRank}!`);
    }

    const tx: RewardTransaction = {
        txId,
        source,
        grantedAt: nowIso,
        summary: summaryParts.length > 0 ? summaryParts.join(', ') : source,
    };

    return {
        applied: true,
        nextState: {
            ...state,
            level: xpResolution.level,
            xp: xpResolution.xpIntoLevel,
            xpToNext: xpResolution.xpForNextLevel,
            totalXp: xpResolution.totalXp,
            rank: nextRank,
            skillPoints: nextSkillPoints,
            credits: nextCredits,
            unlockedAbilities: nextAbilities,
            unlockedMissions: nextUnlockedMissions,
            questStates: nextQuestStates,
            inventory: nextInventory,
            collectedItems: nextCollectedItems,
            collectedEvidence: nextEvidence,
            reputation: nextReputation,
            storyProgress: nextFlags,
            rewardTransactions: [...state.rewardTransactions, tx],
        },
        transaction: tx,
        levelsGained: xpResolution.levelsGained,
        previousLevel: xpResolution.previousLevel,
        newLevel: xpResolution.level,
        skillPointsAwarded: totalSpAdded,
        rankPromoted,
        notifications,
    };
}
