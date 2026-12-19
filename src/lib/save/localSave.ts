import { CAREERS } from '@/content/careers';
import { EVIDENCE_CATALOG, OBSERVATION_TO_EVIDENCE_MAP } from '@/content/evidence/evidenceCatalog';
import { INITIAL_PLAYER_ITEMS, ITEMS } from '@/content/items/itemCatalog';
import { OPENING_QUEST, QUESTS_BY_ID } from '@/content/quests/openingQuest';
import {
    LEGACY_TRACE004_PY_001_CODE,
    PY_001_STARTER_CODE,
} from '@/content/python/exercises/pythonExercises';
import {
    createInitialEconomyState,
    getAuthoritativePlayerCreditsNc,
    resolveAuthoritativeBalanceOrRepair,
} from '@/features/economy/EconomyEngine';
import { createInitialLivingWorldState } from '@/features/living-world/AgentManager';
import { sanitizeLivingWorldState } from '@/features/living-world/SimulationPersistenceService';
import {
    calculateLevelState,
    resolveCurrentCareerRankTitle,
} from '@/game/systems/ProgressionEngine';
import { gameEvents } from '@/lib/events/gameEvents';
import type {
    CareerId,
    CollectedEvidenceRecord,
    Direction,
    GameSettings,
    InventorySlot,
    ItemId,
    MapId,
    MissionId,
    ObjectiveId,
    PlayerPosition,
    QuestState,
    ReputationState,
    RewardTransaction,
    SaveGameData,
    StoryFlags,
} from '@/types/game';

export const SAVE_STORAGE_KEY = 'trace_save_v6';
export const ACCOUNT_SAVE_KEY_PREFIX = 'trace_save_v6_acct_';
export const V5_SAVE_STORAGE_KEY = 'trace_save_v5';
export const V4_SAVE_STORAGE_KEY = 'trace_save_v4';
export const V3_SAVE_STORAGE_KEY = 'trace_save_v3';
export const V2_SAVE_STORAGE_KEY = 'trace_save_v2';
export const LEGACY_SAVE_STORAGE_KEY = 'trace_save_v1';
export const SETTINGS_STORAGE_KEY = 'trace_settings_v1';
export const DEFAULT_EMPLOYEE_ID = 'ACM-0172';

export const DEFAULT_PLAYER_SPAWN: PlayerPosition = {
    x: 4 * 16 + 8,
    y: 5 * 16 + 8,
    facing: 'down',
};

export const DEFAULT_SETTINGS: GameSettings = {
    sfxEnabled: true,
    sfxVolume: 0.5,
    musicVolume: 0.4,
    ambienceEnabled: true,
    voiceNarrationEnabled: true,
    voiceVolume: 0.9,
    voiceRate: 1.0,
    preferredVoiceUri: '',
    livingWorldPreset: 'balanced',
    aiInferenceEnabled: true,
    simulationSpeed: 1,
    backgroundDecisionBudget: 2,
    lowResourceMode: false,
    textSpeed: 'normal',
    typewriterEnabled: true,
    reducedMotion: false,
    scalingMode: 'integer',
    editorFontSize: 13,
    terminalFontSize: 12,
    interfaceScale: 'standard',
    theme: 'trace_midnight',
    notificationsEnabled: true,
    metricsEnabled: true,
};

const VALID_CAREERS: ReadonlySet<CareerId> = new Set(['python_engineer', 'cybersecurity_engineer']);
const VALID_DIRECTIONS: ReadonlySet<Direction> = new Set(['down', 'up', 'left', 'right']);
const VALID_MAPS: ReadonlySet<MapId> = new Set([
    'apartment',
    'nova_city',
    'acme_reception',
    'engineering_dept',
    'security_dept',
    'forensics_lab',
    'residence_chen',
    'residence_brooks',
    'residence_hale_shop',
    'residence_bennett',
    'residence_mercer',
    'novabank',
    'novamart',
]);
const VALID_MISSIONS: ReadonlySet<MissionId> = new Set([
    'py_001',
    'py_002',
    'py_003',
    'sec_001',
    'sec_002',
    'sec_003',
]);
const VALID_ITEMS: ReadonlySet<ItemId> = new Set(Object.keys(ITEMS) as ItemId[]);

export function createInitialStoryFlags(): StoryFlags {
    return {
        wokeUp: false,
        collectedId: false,
        readWelcomeMessage: false,
        readNMessage: false,
        talkedToCaretaker: false,
        leftApartment: false,
        exploredNovaCity: false,
        enteredAcmeLabs: false,
        spokeToEvelyn: false,
        enteredDepartment: false,
        metMentor: false,
        spokeToColleague: false,
        locatedWorkstation: false,
    };
}

export function createInitialReputation(): ReputationState {
    return {
        acmeReputation: 0,
        mentorTrust: 0,
        colleagueTrust: 0,
        npcRelationships: {},
    };
}

function makeCharacterId(playerName: string): string {
    const slug =
        playerName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 12) || 'investigator';
    return `trc-${slug}-2032`;
}

export function createInitialSave(playerName: string, career: CareerId): SaveGameData {
    const cleanName = playerName.trim();
    const careerDef = CAREERS[career];
    const nowIso = new Date().toISOString();
    const starterInventory: InventorySlot[] = INITIAL_PLAYER_ITEMS.map((itemId) => ({
        itemId,
        quantity: 1,
        acquiredAt: nowIso,
    }));

    return {
        version: 8,
        characterId: makeCharacterId(cleanName),
        employeeId: DEFAULT_EMPLOYEE_ID,
        playerName: cleanName,
        career,
        rank: careerDef.startingRank,
        level: 1,
        xp: 0,
        xpToNext: 100,
        totalXp: 0,
        skillPoints: 0,
        unlockedSkills: [],
        unlockedAbilities: [],
        credits: 50,
        reputation: createInitialReputation(),
        currentMap: 'apartment',
        playerPosition: { ...DEFAULT_PLAYER_SPAWN },
        discoveredLocations: ['apartment'],
        questStates: {
            quest_a_new_beginning: 'active',
            side_mirror_whispers: 'available',
            learning_first_day_kit: 'available',
            personal_settling_in: 'available',
            eco_001: 'available',
            eco_002: 'available',
            eco_003: 'available',
            eco_004: 'available',
            py_001: 'locked',
            py_002: 'locked',
            py_003: 'locked',
            sec_001: 'locked',
            sec_002: 'locked',
            sec_003: 'locked',
        },
        trackedQuestId: 'quest_a_new_beginning',
        completedObjectives: [],
        completedMissions: [],
        collectedItems: [...INITIAL_PLAYER_ITEMS],
        inventory: starterInventory,
        collectedEvidence: [],
        evidenceConnections: [],
        investigationNotes: [],
        rewardTransactions: [],
        storyProgress: createInitialStoryFlags(),
        readMessageIds: [],
        repliedMessageIds: [],
        knownNpcIds: [],
        collectedObservations: [],
        unlockedMissions: [],
        selectedChoices: [],
        virtualFileEdits: {},
        discoveredVirtualFiles: [],
        terminalHistoryByWorkstation: {},
        workstationNotes: {},
        notifications: [],
        activeWorkstationId: null,
        lastOpenAppsByWorkstation: {},
        pythonExercises: {},
        softwareTools: {},
        submittedMissions: [],
        securityIncidents: {},
        rbacPolicyOverrides: {},
        firewallRuleOverrides: {},
        detectionProgress: {},
        livingWorld: createInitialLivingWorldState(nowIso),
        economy: createInitialEconomyState({
            initialCredits: 50,
            career,
            rankTitle: careerDef.startingRank,
            employeeId: DEFAULT_EMPLOYEE_ID,
        }),
        updatedAt: nowIso,
    };
}

export function isValidSaveData(value: unknown): value is SaveGameData {
    if (!value || typeof value !== 'object') return false;
    const candidate = value as Record<string, unknown>;
    if (candidate.version !== 6 && candidate.version !== 7 && candidate.version !== 8) return false;
    if (typeof candidate.employeeId !== 'string' || candidate.employeeId.trim().length === 0) {
        return false;
    }
    if (typeof candidate.characterId !== 'string' || candidate.characterId.trim().length === 0) {
        return false;
    }
    if (typeof candidate.playerName !== 'string' || candidate.playerName.trim().length === 0) {
        return false;
    }
    if (!VALID_CAREERS.has(candidate.career as CareerId)) return false;
    if (!VALID_MAPS.has(candidate.currentMap as MapId)) return false;
    if (typeof candidate.level !== 'number' || candidate.level < 1) return false;
    if (typeof candidate.xp !== 'number' || candidate.xp < 0) return false;
    if (typeof candidate.xpToNext !== 'number' || candidate.xpToNext <= 0) return false;
    if (typeof candidate.totalXp !== 'number' || candidate.totalXp < 0) return false;
    if (typeof candidate.skillPoints !== 'number' || candidate.skillPoints < 0) return false;
    if (typeof candidate.credits !== 'number' || candidate.credits < 0) return false;

    const pos = candidate.playerPosition as Record<string, unknown> | undefined;
    if (
        !pos ||
        typeof pos.x !== 'number' ||
        !Number.isFinite(pos.x) ||
        typeof pos.y !== 'number' ||
        !Number.isFinite(pos.y) ||
        !VALID_DIRECTIONS.has(pos.facing as Direction)
    ) {
        return false;
    }

    if (
        !Array.isArray(candidate.discoveredLocations) ||
        !Array.isArray(candidate.completedObjectives) ||
        !Array.isArray(candidate.completedMissions) ||
        !Array.isArray(candidate.collectedItems) ||
        !Array.isArray(candidate.inventory) ||
        !Array.isArray(candidate.collectedEvidence) ||
        !Array.isArray(candidate.evidenceConnections) ||
        !Array.isArray(candidate.investigationNotes) ||
        !Array.isArray(candidate.rewardTransactions) ||
        !Array.isArray(candidate.unlockedSkills) ||
        !Array.isArray(candidate.unlockedAbilities) ||
        !Array.isArray(candidate.knownNpcIds) ||
        !Array.isArray(candidate.collectedObservations) ||
        !Array.isArray(candidate.unlockedMissions)
    ) {
        return false;
    }

    if (!candidate.discoveredLocations.every((m) => VALID_MAPS.has(m as MapId))) return false;
    if (!candidate.collectedItems.every((id) => VALID_ITEMS.has(id as ItemId))) return false;
    if (!candidate.unlockedMissions.every((id) => VALID_MISSIONS.has(id as MissionId))) {
        return false;
    }

    if (
        !candidate.storyProgress ||
        typeof candidate.storyProgress !== 'object' ||
        !candidate.questStates ||
        typeof candidate.questStates !== 'object' ||
        !candidate.reputation ||
        typeof candidate.reputation !== 'object' ||
        !candidate.pythonExercises ||
        typeof candidate.pythonExercises !== 'object' ||
        !candidate.softwareTools ||
        typeof candidate.softwareTools !== 'object' ||
        !Array.isArray(candidate.submittedMissions) ||
        !candidate.securityIncidents ||
        typeof candidate.securityIncidents !== 'object' ||
        !candidate.rbacPolicyOverrides ||
        typeof candidate.rbacPolicyOverrides !== 'object' ||
        !candidate.firewallRuleOverrides ||
        typeof candidate.firewallRuleOverrides !== 'object' ||
        !candidate.detectionProgress ||
        typeof candidate.detectionProgress !== 'object'
    ) {
        return false;
    }

    return true;
}

function estimateTotalXpFromObjectives(completedObjectives: string[], fallbackXp: number): number {
    let fromObjectives = 0;
    for (const obj of OPENING_QUEST.objectives) {
        if (completedObjectives.includes(obj.id)) {
            fromObjectives += obj.xpReward;
        }
    }
    if (OPENING_QUEST.objectives.every((o) => completedObjectives.includes(o.id))) {
        fromObjectives += OPENING_QUEST.completionXp;
    }
    return Math.max(fromObjectives, fallbackXp);
}

function upgradeToV3FromCommon(fields: {
    playerName: string;
    career: CareerId;
    currentMap: MapId;
    playerPosition: PlayerPosition;
    discoveredLocations: MapId[];
    completedObjectives: ObjectiveId[];
    collectedItems: ItemId[];
    storyProgress: StoryFlags;
    readMessageIds: string[];
    knownNpcIds: string[];
    collectedObservations: string[];
    unlockedMissions: MissionId[];
    selectedChoices: string[];
    legacyTotalXp: number;
    updatedAt: string;
}): SaveGameData {
    const career = fields.career;
    const careerDef = CAREERS[career];
    const nowIso = fields.updatedAt || new Date().toISOString();
    const totalXp = estimateTotalXpFromObjectives(fields.completedObjectives, fields.legacyTotalXp);
    const levelState = calculateLevelState(totalXp);

    const itemSet = new Set<ItemId>([...INITIAL_PLAYER_ITEMS, ...fields.collectedItems]);
    if (fields.completedObjectives.includes('read_welcome_message')) {
        itemSet.add('acme_welcome_letter');
    }
    if (fields.completedObjectives.includes('speak_to_evelyn')) {
        itemSet.add('office_access_card');
        itemSet.add(
            career === 'python_engineer' ? 'starter_python_toolkit' : 'starter_security_notebook',
        );
    }

    const collectedItems = Array.from(itemSet);
    const inventory: InventorySlot[] = collectedItems.map((itemId) => ({
        itemId,
        quantity: 1,
        acquiredAt: nowIso,
    }));

    const evidenceMap = new Map<string, CollectedEvidenceRecord>();
    if (
        fields.completedObjectives.includes('read_n_message') ||
        fields.readMessageIds.includes('msg_informant_n')
    ) {
        evidenceMap.set('ev_n_message', { evidenceId: 'ev_n_message', discoveredAt: nowIso });
    }
    for (const obsId of fields.collectedObservations) {
        const mappedEvId = OBSERVATION_TO_EVIDENCE_MAP[obsId];
        if (mappedEvId && EVIDENCE_CATALOG[mappedEvId]) {
            evidenceMap.set(mappedEvId, { evidenceId: mappedEvId, discoveredAt: nowIso });
        }
    }
    if (fields.completedObjectives.includes('locate_assigned_workstation')) {
        const ticketEv = career === 'python_engineer' ? 'ev_py001_ticket' : 'ev_sec001_brief';
        evidenceMap.set(ticketEv, { evidenceId: ticketEv, discoveredAt: nowIso });
    }

    const rewardTransactions: RewardTransaction[] = fields.completedObjectives.map((objId) => ({
        txId: `obj_${objId}`,
        source: `Migrated objective: ${objId}`,
        grantedAt: nowIso,
        summary: 'Migrated from prior save',
    }));

    const openingDone = OPENING_QUEST.objectives.every((o) =>
        fields.completedObjectives.includes(o.id),
    );
    if (openingDone) {
        rewardTransactions.push({
            txId: `quest_complete_${OPENING_QUEST.id}`,
            source: OPENING_QUEST.title,
            grantedAt: nowIso,
            summary: 'Migrated quest completion',
        });
    }

    const missionKey = career === 'python_engineer' ? 'py_001' : 'sec_001';
    const otherMission = career === 'python_engineer' ? 'sec_001' : 'py_001';
    const trackedQuestId =
        openingDone && fields.unlockedMissions.includes(missionKey)
            ? missionKey
            : 'quest_a_new_beginning';

    const questStates: Record<string, QuestState> = {
        quest_a_new_beginning: openingDone ? 'completed' : 'active',
        side_mirror_whispers: fields.collectedObservations.some((o) =>
            [
                'obs_nora_reaction',
                'obs_noticeboard',
                'obs_old_photo',
                'obs_restricted_door',
            ].includes(o),
        )
            ? 'active'
            : 'available',
        learning_first_day_kit: 'available',
        personal_settling_in:
            fields.completedObjectives.includes('speak_to_caretaker') ||
            fields.completedObjectives.includes('explore_nova_city')
                ? 'active'
                : 'available',
        [missionKey]: fields.unlockedMissions.includes(missionKey) ? 'active' : 'locked',
        [otherMission]: 'locked',
    };

    const completedObjectives = [...fields.completedObjectives];
    if (openingDone) {
        const readTicketObj =
            career === 'python_engineer' ? 'py_001_read_ticket' : 'sec_001_read_assignment';
        if (!completedObjectives.includes(readTicketObj)) {
            completedObjectives.push(readTicketObj);
        }
    }

    const reputation = createInitialReputation();
    if (openingDone) {
        reputation.acmeReputation = 25;
        reputation.mentorTrust = 10;
        reputation.colleagueTrust = 10;
    }

    const rank = resolveCurrentCareerRankTitle(career, levelState.level, [], []);

    const upgraded = {
        version: 4 as const,
        characterId: makeCharacterId(fields.playerName),
        playerName: fields.playerName.trim(),
        career,
        rank: rank || careerDef.startingRank,
        level: levelState.level,
        xp: levelState.xpIntoLevel,
        xpToNext: levelState.xpForNextLevel,
        totalXp: levelState.totalXp,
        skillPoints: Math.max(0, levelState.level - 1),
        unlockedSkills: [],
        unlockedAbilities: [],
        credits: 50 + (openingDone ? 150 : fields.completedObjectives.length * 10),
        reputation,
        currentMap: fields.currentMap,
        playerPosition: fields.playerPosition,
        discoveredLocations: fields.discoveredLocations,
        questStates,
        trackedQuestId: QUESTS_BY_ID[trackedQuestId] ? trackedQuestId : 'quest_a_new_beginning',
        completedObjectives,
        completedMissions: [],
        collectedItems,
        inventory,
        collectedEvidence: Array.from(evidenceMap.values()),
        evidenceConnections: [],
        investigationNotes: [],
        rewardTransactions,
        storyProgress: fields.storyProgress,
        readMessageIds: fields.readMessageIds,
        repliedMessageIds: [],
        knownNpcIds: fields.knownNpcIds,
        collectedObservations: fields.collectedObservations,
        unlockedMissions: fields.unlockedMissions,
        selectedChoices: fields.selectedChoices,
        virtualFileEdits: {},
        discoveredVirtualFiles: [],
        terminalHistoryByWorkstation: {},
        workstationNotes: {},
        notifications: [],
        activeWorkstationId: null,
        lastOpenAppsByWorkstation: {},
        updatedAt: nowIso,
    };
    return upgradeV4ToV5(upgraded);
}

function upgradeV4ToV5(v4: Record<string, unknown>): SaveGameData {
    const rawEdits =
        v4.virtualFileEdits && typeof v4.virtualFileEdits === 'object'
            ? { ...(v4.virtualFileEdits as Record<string, string>) }
            : {};

    // Upgrade unmodified TRACE-004 report.py starter to PY-001 function starter while preserving player edits.
    if (rawEdits['/home/intern/engineering/report.py'] === LEGACY_TRACE004_PY_001_CODE) {
        rawEdits['/home/intern/engineering/report.py'] = PY_001_STARTER_CODE;
    }

    const rawQuestStates =
        v4.questStates && typeof v4.questStates === 'object'
            ? { ...(v4.questStates as Record<string, QuestState>) }
            : {};
    if (!rawQuestStates.py_002) rawQuestStates.py_002 = 'locked';
    if (!rawQuestStates.py_003) rawQuestStates.py_003 = 'locked';

    const completedMissions = Array.isArray(v4.completedMissions)
        ? (v4.completedMissions as string[])
        : [];
    const submittedMissions = Array.isArray(v4.submittedMissions)
        ? (v4.submittedMissions.filter((m) => VALID_MISSIONS.has(m as MissionId)) as MissionId[])
        : (completedMissions.filter((m) => VALID_MISSIONS.has(m as MissionId)) as MissionId[]);

    const v5 = {
        ...(v4 as Record<string, unknown>),
        version: 5,
        employeeId:
            typeof v4.employeeId === 'string' && v4.employeeId.trim().length > 0
                ? v4.employeeId
                : DEFAULT_EMPLOYEE_ID,
        questStates: rawQuestStates,
        virtualFileEdits: rawEdits,
        pythonExercises:
            v4.pythonExercises && typeof v4.pythonExercises === 'object' ? v4.pythonExercises : {},
        softwareTools:
            v4.softwareTools && typeof v4.softwareTools === 'object' ? v4.softwareTools : {},
        submittedMissions,
        updatedAt: typeof v4.updatedAt === 'string' ? v4.updatedAt : new Date().toISOString(),
    };
    return upgradeV5ToV6(v5);
}

function upgradeV5ToV6(v5: Record<string, unknown>): SaveGameData {
    const rawQuestStates =
        v5.questStates && typeof v5.questStates === 'object'
            ? { ...(v5.questStates as Record<string, QuestState>) }
            : {};
    if (!rawQuestStates.sec_002) rawQuestStates.sec_002 = 'locked';
    if (!rawQuestStates.sec_003) rawQuestStates.sec_003 = 'locked';

    const ecoState = resolveAuthoritativeBalanceOrRepair(
        v5.economy as NonNullable<SaveGameData['economy']>,
        typeof v5.credits === 'number' ? v5.credits : 50,
        (v5.career as CareerId) ?? 'python_engineer',
        typeof v5.rank === 'string' ? v5.rank : 'Engineering Intern',
        typeof v5.employeeId === 'string' ? v5.employeeId : DEFAULT_EMPLOYEE_ID,
    );
    if (!rawQuestStates.eco_001) rawQuestStates.eco_001 = 'available';
    if (!rawQuestStates.eco_002) rawQuestStates.eco_002 = 'available';
    if (!rawQuestStates.eco_003) rawQuestStates.eco_003 = 'available';
    if (!rawQuestStates.eco_004) rawQuestStates.eco_004 = 'available';

    return {
        ...(v5 as unknown as Omit<
            SaveGameData,
            | 'version'
            | 'securityIncidents'
            | 'rbacPolicyOverrides'
            | 'firewallRuleOverrides'
            | 'detectionProgress'
            | 'livingWorld'
            | 'economy'
        >),
        version: 8,
        credits: getAuthoritativePlayerCreditsNc(ecoState),
        questStates: rawQuestStates,
        securityIncidents:
            v5.securityIncidents && typeof v5.securityIncidents === 'object'
                ? (v5.securityIncidents as SaveGameData['securityIncidents'])
                : {},
        rbacPolicyOverrides:
            v5.rbacPolicyOverrides && typeof v5.rbacPolicyOverrides === 'object'
                ? (v5.rbacPolicyOverrides as SaveGameData['rbacPolicyOverrides'])
                : {},
        firewallRuleOverrides:
            v5.firewallRuleOverrides && typeof v5.firewallRuleOverrides === 'object'
                ? (v5.firewallRuleOverrides as SaveGameData['firewallRuleOverrides'])
                : {},
        detectionProgress:
            v5.detectionProgress && typeof v5.detectionProgress === 'object'
                ? (v5.detectionProgress as SaveGameData['detectionProgress'])
                : {},
        livingWorld: sanitizeLivingWorldState(v5.livingWorld),
        economy: ecoState,
        updatedAt: typeof v5.updatedAt === 'string' ? v5.updatedAt : new Date().toISOString(),
    };
}

/**
 * Migrates valid TRACE-001 (v1) through TRACE-009 (v7) saves into TRACE-010 (v8)
 * preserving player identity, position, items, observations, progression, quest progress, and Nova Credits (NC).
 */
export function migrateSaveData(raw: unknown): SaveGameData | null {
    if (isValidSaveData(raw)) {
        const lw = sanitizeLivingWorldState(raw.livingWorld);
        const eco = resolveAuthoritativeBalanceOrRepair(
            raw.economy as NonNullable<SaveGameData['economy']>,
            raw.credits,
            raw.career,
            raw.rank,
            raw.employeeId,
        );
        const nextQuests = { ...raw.questStates };
        if (!nextQuests.eco_001) nextQuests.eco_001 = 'available';
        if (!nextQuests.eco_002) nextQuests.eco_002 = 'available';
        if (!nextQuests.eco_003) nextQuests.eco_003 = 'available';
        if (!nextQuests.eco_004) nextQuests.eco_004 = 'available';
        return {
            ...raw,
            version: 8,
            credits: getAuthoritativePlayerCreditsNc(eco),
            questStates: nextQuests,
            livingWorld: lw,
            economy: eco,
        };
    }
    if (!raw || typeof raw !== 'object') return null;

    const candidate = raw as Record<string, unknown>;
    if (typeof candidate.playerName !== 'string' || candidate.playerName.trim().length === 0) {
        return null;
    }
    if (!VALID_CAREERS.has(candidate.career as CareerId)) return null;

    if (candidate.version === 5) {
        const migrated = upgradeV5ToV6(candidate);
        return isValidSaveData(migrated) ? migrated : null;
    }

    if (candidate.version === 4) {
        const migrated = upgradeV4ToV5(candidate);
        return isValidSaveData(migrated) ? migrated : null;
    }

    if (candidate.version === 3) {
        const migratedV4 = {
            ...(candidate as Record<string, unknown>),
            version: 4,
            repliedMessageIds: Array.isArray(candidate.repliedMessageIds)
                ? (candidate.repliedMessageIds as string[])
                : [],
            virtualFileEdits:
                candidate.virtualFileEdits && typeof candidate.virtualFileEdits === 'object'
                    ? (candidate.virtualFileEdits as Record<string, string>)
                    : {},
            discoveredVirtualFiles: Array.isArray(candidate.discoveredVirtualFiles)
                ? (candidate.discoveredVirtualFiles as string[])
                : [],
            terminalHistoryByWorkstation:
                candidate.terminalHistoryByWorkstation &&
                typeof candidate.terminalHistoryByWorkstation === 'object'
                    ? (candidate.terminalHistoryByWorkstation as Record<string, string[]>)
                    : {},
            workstationNotes:
                candidate.workstationNotes && typeof candidate.workstationNotes === 'object'
                    ? (candidate.workstationNotes as Record<string, string>)
                    : {},
            notifications: Array.isArray(candidate.notifications)
                ? (candidate.notifications as SaveGameData['notifications'])
                : [],
            activeWorkstationId: null,
            lastOpenAppsByWorkstation:
                candidate.lastOpenAppsByWorkstation &&
                typeof candidate.lastOpenAppsByWorkstation === 'object'
                    ? (candidate.lastOpenAppsByWorkstation as SaveGameData['lastOpenAppsByWorkstation'])
                    : {},
        };
        const migratedV5 = upgradeV4ToV5(migratedV4);
        return isValidSaveData(migratedV5) ? migratedV5 : null;
    }

    const posRaw = candidate.playerPosition as Record<string, unknown> | undefined;
    const playerPosition: PlayerPosition =
        posRaw &&
        typeof posRaw.x === 'number' &&
        Number.isFinite(posRaw.x) &&
        typeof posRaw.y === 'number' &&
        Number.isFinite(posRaw.y) &&
        VALID_DIRECTIONS.has(posRaw.facing as Direction)
            ? { x: posRaw.x, y: posRaw.y, facing: posRaw.facing as Direction }
            : { ...DEFAULT_PLAYER_SPAWN };

    if (candidate.version === 2) {
        const currentMap = VALID_MAPS.has(candidate.currentMap as MapId)
            ? (candidate.currentMap as MapId)
            : 'apartment';
        const discoveredLocations = Array.isArray(candidate.discoveredLocations)
            ? (candidate.discoveredLocations.filter((m) => VALID_MAPS.has(m as MapId)) as MapId[])
            : [currentMap];
        const completedObjectives = Array.isArray(candidate.completedObjectives)
            ? candidate.completedObjectives.filter((o): o is ObjectiveId => typeof o === 'string')
            : [];
        const collectedItems = Array.isArray(candidate.collectedItems)
            ? (candidate.collectedItems.filter((i) => VALID_ITEMS.has(i as ItemId)) as ItemId[])
            : [];
        const flags: StoryFlags = {
            ...createInitialStoryFlags(),
            ...((candidate.storyProgress as Record<string, boolean>) ?? {}),
        };
        const legacyXp = typeof candidate.xp === 'number' && candidate.xp >= 0 ? candidate.xp : 0;

        const upgraded = upgradeToV3FromCommon({
            playerName: candidate.playerName,
            career: candidate.career as CareerId,
            currentMap,
            playerPosition,
            discoveredLocations:
                discoveredLocations.length > 0 ? discoveredLocations : [currentMap],
            completedObjectives,
            collectedItems,
            storyProgress: flags,
            readMessageIds: Array.isArray(candidate.readMessageIds)
                ? candidate.readMessageIds.filter((s): s is string => typeof s === 'string')
                : [],
            knownNpcIds: Array.isArray(candidate.knownNpcIds)
                ? candidate.knownNpcIds.filter((s): s is string => typeof s === 'string')
                : [],
            collectedObservations: Array.isArray(candidate.collectedObservations)
                ? candidate.collectedObservations.filter((s): s is string => typeof s === 'string')
                : [],
            unlockedMissions: Array.isArray(candidate.unlockedMissions)
                ? (candidate.unlockedMissions.filter((m) =>
                      VALID_MISSIONS.has(m as MissionId),
                  ) as MissionId[])
                : [],
            selectedChoices: Array.isArray(candidate.selectedChoices)
                ? candidate.selectedChoices.filter((s): s is string => typeof s === 'string')
                : [],
            legacyTotalXp: legacyXp,
            updatedAt:
                typeof candidate.updatedAt === 'string'
                    ? candidate.updatedAt
                    : new Date().toISOString(),
        });
        return isValidSaveData(upgraded) ? upgraded : null;
    }

    if (candidate.version === 1) {
        const legacyObjectives = Array.isArray(candidate.completedObjectives)
            ? (candidate.completedObjectives as string[])
            : [];
        const mappedObjectives: ObjectiveId[] = [];
        if (legacyObjectives.includes('collect_employee_id')) {
            mappedObjectives.push('collect_employee_id');
        }
        if (legacyObjectives.includes('inspect_messages')) {
            mappedObjectives.push('read_welcome_message', 'read_n_message');
        }
        if (legacyObjectives.includes('speak_to_caretaker')) {
            mappedObjectives.push('speak_to_caretaker');
        }
        if (legacyObjectives.includes('leave_apartment')) {
            mappedObjectives.push('leave_apartment');
        }

        const v1Flags = (candidate.storyProgress ?? {}) as Record<string, unknown>;
        const flags = createInitialStoryFlags();
        flags.wokeUp = Boolean(v1Flags.wokeUp);
        flags.collectedId = Boolean(v1Flags.collectedId);
        flags.readWelcomeMessage =
            Boolean(v1Flags.readMessages) || mappedObjectives.includes('read_welcome_message');
        flags.readNMessage =
            Boolean(v1Flags.readMessages) || mappedObjectives.includes('read_n_message');
        flags.talkedToCaretaker = Boolean(v1Flags.talkedToCaretaker);
        flags.leftApartment = Boolean(v1Flags.leftApartment);

        const collectedItems = Array.isArray(candidate.collectedItems)
            ? (candidate.collectedItems.filter((id) => VALID_ITEMS.has(id as ItemId)) as ItemId[])
            : [];
        const readMessageIds = Array.isArray(candidate.readMessageIds)
            ? candidate.readMessageIds.filter((id): id is string => typeof id === 'string')
            : [];
        const knownNpcIds = flags.talkedToCaretaker ? ['npc_caretaker'] : [];
        const legacyXp = typeof candidate.xp === 'number' && candidate.xp >= 0 ? candidate.xp : 0;

        const upgraded = upgradeToV3FromCommon({
            playerName: candidate.playerName,
            career: candidate.career as CareerId,
            currentMap: 'apartment',
            playerPosition,
            discoveredLocations: ['apartment'],
            completedObjectives: mappedObjectives,
            collectedItems,
            storyProgress: flags,
            readMessageIds,
            knownNpcIds,
            collectedObservations: [],
            unlockedMissions: [],
            selectedChoices: [],
            legacyTotalXp: legacyXp,
            updatedAt:
                typeof candidate.updatedAt === 'string'
                    ? candidate.updatedAt
                    : new Date().toISOString(),
        });

        return isValidSaveData(upgraded) ? upgraded : null;
    }

    return null;
}

export interface AccountSaveScope {
    userId: string;
    characterId: string;
}

export function getAccountCacheKey(scope: AccountSaveScope): string {
    return `${ACCOUNT_SAVE_KEY_PREFIX}${scope.userId}_${scope.characterId}`;
}

export function loadAccountCacheSave(
    scope: AccountSaveScope,
    storage?: Pick<Storage, 'getItem'>,
): SaveGameData | null {
    const targetStorage =
        storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!targetStorage) return null;
    try {
        const raw = targetStorage.getItem(getAccountCacheKey(scope));
        if (!raw) return null;
        return migrateSaveData(JSON.parse(raw) as unknown);
    } catch {
        return null;
    }
}

export function writeAccountCacheSave(
    save: SaveGameData,
    scope: AccountSaveScope,
    storage?: Pick<Storage, 'setItem'>,
): boolean {
    const targetStorage =
        storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!targetStorage) return false;
    try {
        const safeEco = resolveAuthoritativeBalanceOrRepair(
            save.economy as NonNullable<SaveGameData['economy']>,
            save.credits,
            save.career,
            save.rank,
            save.employeeId,
        );
        const payload: SaveGameData = {
            ...save,
            characterId: scope.characterId,
            version: 8,
            credits: getAuthoritativePlayerCreditsNc(safeEco),
            livingWorld: sanitizeLivingWorldState(save.livingWorld),
            economy: safeEco,
            updatedAt: new Date().toISOString(),
        };
        targetStorage.setItem(getAccountCacheKey(scope), JSON.stringify(payload));
        return true;
    } catch {
        return false;
    }
}

export function clearAccountCacheSave(
    scope: AccountSaveScope,
    storage?: Pick<Storage, 'removeItem'>,
): void {
    const targetStorage =
        storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!targetStorage) return;
    try {
        targetStorage.removeItem(getAccountCacheKey(scope));
    } catch {
        // Ignore storage errors
    }
}

export function peekGuestLocalSave(storage?: Pick<Storage, 'getItem'>): SaveGameData | null {
    return loadLocalSave(storage);
}

export function loadLocalSave(storage?: Pick<Storage, 'getItem'>): SaveGameData | null {
    const targetStorage =
        storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!targetStorage) return null;

    for (const key of [
        SAVE_STORAGE_KEY,
        V5_SAVE_STORAGE_KEY,
        V4_SAVE_STORAGE_KEY,
        V3_SAVE_STORAGE_KEY,
        V2_SAVE_STORAGE_KEY,
        LEGACY_SAVE_STORAGE_KEY,
    ]) {
        try {
            const raw = targetStorage.getItem(key);
            if (!raw) continue;
            const parsed: unknown = JSON.parse(raw);
            const migrated = migrateSaveData(parsed);
            if (migrated) return migrated;
        } catch {
            // Gracefully skip corrupted storage slots and fall back
        }
    }

    return null;
}

export function writeLocalSave(save: SaveGameData, storage?: Pick<Storage, 'setItem'>): boolean {
    const targetStorage =
        storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!targetStorage) return false;

    try {
        const updatedAt = new Date().toISOString();
        const safeEco = resolveAuthoritativeBalanceOrRepair(
            save.economy as NonNullable<SaveGameData['economy']>,
            save.credits,
            save.career,
            save.rank,
            save.employeeId,
        );
        const payload: SaveGameData = {
            ...save,
            version: 8,
            credits: getAuthoritativePlayerCreditsNc(safeEco),
            livingWorld: sanitizeLivingWorldState(save.livingWorld),
            economy: safeEco,
            updatedAt,
        };
        targetStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
        gameEvents.emit('SAVE_UPDATED', {
            version: 8,
            mapId: payload.currentMap,
            updatedAt,
        });
        return true;
    } catch {
        return false;
    }
}

export function clearLocalSave(storage?: Pick<Storage, 'removeItem'>): void {
    const targetStorage =
        storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!targetStorage) return;
    try {
        targetStorage.removeItem(SAVE_STORAGE_KEY);
        targetStorage.removeItem(V5_SAVE_STORAGE_KEY);
        targetStorage.removeItem(V4_SAVE_STORAGE_KEY);
        targetStorage.removeItem(V3_SAVE_STORAGE_KEY);
        targetStorage.removeItem(V2_SAVE_STORAGE_KEY);
        targetStorage.removeItem(LEGACY_SAVE_STORAGE_KEY);
    } catch {
        // Ignore storage errors
    }
}

export function loadSettings(storage?: Pick<Storage, 'getItem'>): GameSettings {
    const targetStorage =
        storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!targetStorage) return { ...DEFAULT_SETTINGS };

    try {
        const raw = targetStorage.getItem(SETTINGS_STORAGE_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };
        const parsed = JSON.parse(raw) as Partial<GameSettings>;
        return {
            sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
            sfxVolume:
                typeof parsed.sfxVolume === 'number' &&
                parsed.sfxVolume >= 0 &&
                parsed.sfxVolume <= 1
                    ? parsed.sfxVolume
                    : 0.5,
            musicVolume:
                typeof parsed.musicVolume === 'number' &&
                parsed.musicVolume >= 0 &&
                parsed.musicVolume <= 1
                    ? parsed.musicVolume
                    : 0.4,
            ambienceEnabled:
                typeof parsed.ambienceEnabled === 'boolean' ? parsed.ambienceEnabled : true,
            voiceNarrationEnabled:
                typeof parsed.voiceNarrationEnabled === 'boolean'
                    ? parsed.voiceNarrationEnabled
                    : true,
            voiceVolume:
                typeof parsed.voiceVolume === 'number' &&
                parsed.voiceVolume >= 0 &&
                parsed.voiceVolume <= 1
                    ? parsed.voiceVolume
                    : 0.9,
            voiceRate:
                typeof parsed.voiceRate === 'number' &&
                parsed.voiceRate >= 0.7 &&
                parsed.voiceRate <= 1.5
                    ? parsed.voiceRate
                    : 1.0,
            preferredVoiceUri:
                typeof parsed.preferredVoiceUri === 'string'
                    ? parsed.preferredVoiceUri.slice(0, 160)
                    : '',
            livingWorldPreset:
                parsed.livingWorldPreset === 'economy' || parsed.livingWorldPreset === 'immersive'
                    ? parsed.livingWorldPreset
                    : 'balanced',
            aiInferenceEnabled:
                typeof parsed.aiInferenceEnabled === 'boolean' ? parsed.aiInferenceEnabled : true,
            simulationSpeed:
                parsed.simulationSpeed === 0.5 || parsed.simulationSpeed === 2
                    ? parsed.simulationSpeed
                    : 1,
            backgroundDecisionBudget:
                typeof parsed.backgroundDecisionBudget === 'number' &&
                parsed.backgroundDecisionBudget >= 0 &&
                parsed.backgroundDecisionBudget <= 2
                    ? Math.round(parsed.backgroundDecisionBudget)
                    : 2,
            lowResourceMode:
                typeof parsed.lowResourceMode === 'boolean' ? parsed.lowResourceMode : false,
            textSpeed: parsed.textSpeed === 'fast' ? 'fast' : 'normal',
            typewriterEnabled:
                typeof parsed.typewriterEnabled === 'boolean' ? parsed.typewriterEnabled : true,
            reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : false,
            scalingMode: parsed.scalingMode === 'fit' ? 'fit' : 'integer',
            editorFontSize:
                typeof parsed.editorFontSize === 'number' &&
                parsed.editorFontSize >= 10 &&
                parsed.editorFontSize <= 22
                    ? parsed.editorFontSize
                    : 13,
            terminalFontSize:
                typeof parsed.terminalFontSize === 'number' &&
                parsed.terminalFontSize >= 10 &&
                parsed.terminalFontSize <= 20
                    ? parsed.terminalFontSize
                    : 12,
            interfaceScale:
                parsed.interfaceScale === 'compact' || parsed.interfaceScale === 'large'
                    ? parsed.interfaceScale
                    : 'standard',
            theme: parsed.theme === 'trace_slate' ? 'trace_slate' : 'trace_midnight',
            notificationsEnabled:
                typeof parsed.notificationsEnabled === 'boolean'
                    ? parsed.notificationsEnabled
                    : true,
        };
    } catch {
        return { ...DEFAULT_SETTINGS };
    }
}

export function writeSettings(settings: GameSettings, storage?: Pick<Storage, 'setItem'>): void {
    const targetStorage =
        storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!targetStorage) return;
    try {
        targetStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
        // Ignore storage errors
    }
}
