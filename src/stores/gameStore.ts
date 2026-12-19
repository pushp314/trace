import { create } from 'zustand';
import { CAREERS } from '@/content/careers';
import { WORLD_DIALOGUES } from '@/content/dialogues/worldDialogues';
import { EVIDENCE_CATALOG, OBSERVATION_TO_EVIDENCE_MAP } from '@/content/evidence/evidenceCatalog';
import { INITIAL_PLAYER_ITEMS, ITEMS } from '@/content/items/itemCatalog';
import { WORLD_MAPS } from '@/content/maps/worldMaps';
import { OPENING_MESSAGES } from '@/content/messages/openingMessages';
import { WORLD_NPCS } from '@/content/npcs/worldNpcs';
import {
    OBSERVATIONS,
    OPENING_QUEST,
    QUESTS_BY_ID,
    QUESTS_CATALOG,
} from '@/content/quests/openingQuest';
import {
    PYTHON_EXERCISES,
    PYTHON_EXERCISE_BY_MISSION,
    SOFTWARE_TOOL_DEFINITIONS,
    getPythonExerciseByFilePath,
} from '@/content/python/exercises/pythonExercises';
import {
    SEC_002_INITIAL_RBAC_RULES,
    SEC_002_REGRESSION_TESTS,
    SEC_003_INITIAL_FIREWALL_RULES,
    SEC_003_TOPOLOGY_NODES,
    SECURITY_INCIDENT_SPECS,
} from '@/content/security/incidentsCatalog';
import { SECURITY_TOOL_DEFINITIONS } from '@/content/security/securityToolsCatalog';
import { SKILLS, SOFTWARE_TOOL_ABILITIES } from '@/content/skills/skillCatalog';
import {
    applyAndAcceptCareerHubOffer,
    requestApprovedLeaveDay,
    resignCurrentEmployment,
} from '@/features/economy/EmploymentEngine';
import {
    claimNovaCityEmergencyAssistance,
    payScheduledExpenseManually,
} from '@/features/economy/ExpenseScheduler';
import { executeShopPurchase } from '@/features/economy/ShopEngine';
import { transferBetweenOwnedPlayerAccounts } from '@/features/economy/BankingService';
import {
    createInitialEconomyState,
    getAuthoritativePlayerCreditsNc,
    recordMissionRewardCredit,
    resolveAuthoritativeBalanceOrRepair,
    stepEconomySimulation,
} from '@/features/economy/EconomyEngine';
import type { EconomySimulationState, ShopId } from '@/features/economy/types';
import {
    createInitialLivingWorldState,
    applyOfflineCatchup,
    stepLivingWorldMinutes,
} from '@/features/living-world/AgentManager';
import {
    AgentDecisionEngine,
    applyValidatedProposal,
} from '@/features/living-world/AgentDecisionEngine';
import { CITIZEN_PROFILES } from '@/features/living-world/citizensCatalog';
import { sanitizeLivingWorldState } from '@/features/living-world/SimulationPersistenceService';
import type {
    CitizenConversationMessage,
    CitizenId,
    LivingWorldState,
} from '@/features/living-world/types';
import { appendWorldEvent } from '@/features/living-world/WorldEventBus';
import {
    computeMinutesUntilMorning,
    formatWorldClock,
    getTotalWorldMinutes,
} from '@/features/living-world/WorldClock';
import { hashPythonSource } from '@/features/python-runtime/protocol/messageProtocol';
import { DeductionEngine } from '@/features/security-sim/engine/DeductionEngine';
import { IncidentManager } from '@/features/security-sim/engine/IncidentManager';
import { SecuritySimulationEngine } from '@/features/security-sim/engine/SecuritySimulationEngine';
import type { DeductionValidationResult } from '@/features/security-sim/types/securitySim';
import { VirtualFileSystem } from '@/features/trace-os/filesystem/VirtualFileSystem';
import type {
    TraceOsAppId,
    TraceOsMessageReplyOption,
    WorkstationId,
    WorkstationNotification,
} from '@/features/trace-os/types/traceOs';
import { WORKSTATIONS, WorkstationManager } from '@/game/systems/WorkstationManager';
import {
    resolveNextNodeId,
    resolveNodeChoices,
    resolveStartNodeId,
    type DialogueEvalContext,
} from '@/game/systems/DialogueEngine';
import {
    addEvidenceHypothesisConnection,
    addPersonalInvestigationNote,
    collectEvidenceRecord,
    removeEvidenceHypothesisConnection,
} from '@/game/systems/EvidenceEngine';
import { removeItemFromInventory } from '@/game/systems/InventoryEngine';
import { resolveCurrentCareerRankTitle } from '@/game/systems/ProgressionEngine';
import { grantRewardBundle, type RewardTargetState } from '@/game/systems/RewardEngine';
import { evaluateSkillNode } from '@/game/systems/SkillTreeEngine';
import { playSfx, startAmbience, stopAmbience, syncAmbienceSettings } from '@/lib/audio/sfx';
import { gameEvents } from '@/lib/events/gameEvents';
import { emitMvpMetric } from '@/lib/telemetry/mvpMetrics';
import {
    clearLocalSave,
    createInitialReputation,
    createInitialSave,
    createInitialStoryFlags,
    DEFAULT_EMPLOYEE_ID,
    DEFAULT_PLAYER_SPAWN,
    DEFAULT_SETTINGS,
    loadAccountCacheSave,
    loadLocalSave,
    loadSettings,
    peekGuestLocalSave,
    writeAccountCacheSave,
    writeLocalSave,
    writeSettings,
} from '@/lib/save/localSave';
import {
    createCloudCharacter,
    deleteCloudCharacter,
    fetchAuthenticatedProfile,
    fetchConfiguredProviders,
    importGuestSaveToCloud,
    loadCloudCharacterSave,
    pushCloudSave,
    renameCloudCharacter,
    syncPreferencesToCloud,
    type CloudCharacterSummary,
    type CloudConflictPayload,
    type CloudProfileSummary,
    type CloudSyncStatus,
    type ConfiguredAuthProviders,
} from '@/lib/save/cloudSaveClient';
import type {
    ActiveOverlay,
    AppScreen,
    CareerId,
    CollectedEvidenceRecord,
    DetectionExerciseProgressRecord,
    DialogueChoice,
    DialogueEffects,
    DialogueSequence,
    EvidenceConnection,
    ExerciseTestSummary,
    FirewallRuleOverride,
    GameSettings,
    IncidentReportRecord,
    InteractionPromptPayload,
    InventorySlot,
    InvestigationNote,
    ItemId,
    MapId,
    MissionId,
    ObjectiveId,
    PlayerPosition,
    PythonExerciseProgressRecord,
    QuestState,
    RbacPolicyRuleOverride,
    ReputationState,
    RewardBundle,
    RewardTransaction,
    SaveGameData,
    SecurityIncidentProgressRecord,
    StoryFlags,
    UnlockedSoftwareToolRecord,
} from '@/types/game';

export interface GameState {
    initialized: boolean;
    screen: AppScreen;
    savedPreview: SaveGameData | null;

    characterId: string;
    employeeId: string;
    playerName: string;
    career: CareerId;
    rank: string;
    level: number;
    xp: number;
    xpToNext: number;
    totalXp: number;
    skillPoints: number;
    unlockedSkills: string[];
    unlockedAbilities: string[];
    credits: number;
    reputation: ReputationState;
    currentMap: MapId;
    playerPosition: PlayerPosition;
    discoveredLocations: MapId[];
    questStates: Record<string, QuestState>;
    trackedQuestId: string;
    completedObjectives: ObjectiveId[];
    completedMissions: string[];
    collectedItems: ItemId[];
    inventory: InventorySlot[];
    collectedEvidence: CollectedEvidenceRecord[];
    evidenceConnections: EvidenceConnection[];
    investigationNotes: InvestigationNote[];
    rewardTransactions: RewardTransaction[];
    storyProgress: StoryFlags;
    readMessageIds: string[];
    repliedMessageIds: string[];
    knownNpcIds: string[];
    collectedObservations: string[];
    unlockedMissions: MissionId[];
    selectedChoices: string[];
    virtualFileEdits: Record<string, string>;
    discoveredVirtualFiles: string[];
    terminalHistoryByWorkstation: Record<string, string[]>;
    workstationNotes: Record<string, string>;
    notifications: WorkstationNotification[];
    activeWorkstationId: WorkstationId | null;
    lastOpenAppsByWorkstation: Partial<Record<WorkstationId, TraceOsAppId[]>>;
    pythonExercises: Record<string, PythonExerciseProgressRecord>;
    softwareTools: Record<string, UnlockedSoftwareToolRecord>;
    submittedMissions: MissionId[];
    securityIncidents: Record<string, SecurityIncidentProgressRecord>;
    rbacPolicyOverrides: Record<string, RbacPolicyRuleOverride>;
    firewallRuleOverrides: Record<string, FirewallRuleOverride>;
    detectionProgress: Record<string, DetectionExerciseProgressRecord>;
    livingWorld: LivingWorldState;
    economy: EconomySimulationState;
    activeShopId: ShopId | null;
    activeCitizenChatId: CitizenId | null;
    citizenChatBusy: boolean;
    ollamaStatus: {
        aiMode: 'LOCAL_AI' | 'PUBLIC_SIMULATION';
        reachable: boolean;
        model: string;
        serverAiEnabled: boolean;
        latencyMs: number;
    };

    activeOverlay: ActiveOverlay;
    activeDialogue: DialogueSequence | null;
    currentDialogueNodeId: string | null;
    dialogueOnCompleteCallback: (() => void) | null;
    interactionPrompt: InteractionPromptPayload | null;
    toastMessage: string | null;
    isTransitioning: boolean;
    settings: GameSettings;

    // TRACE-007 Auth & Cloud Sync State
    authLoaded: boolean;
    authUser: CloudProfileSummary | null;
    configuredProviders: ConfiguredAuthProviders;
    cloudCharacters: CloudCharacterSummary[];
    activeCloudCharacterId: string | null;
    cloudRevision: number;
    syncStatus: CloudSyncStatus;
    syncErrorMessage: string | null;
    pendingConflict: CloudConflictPayload | null;
    pendingGuestImportPreview: SaveGameData | null;
    guestImportDismissed: boolean;

    initFromStorage: () => void;
    refreshAuthSession: () => Promise<void>;
    createAndPlayCloudCharacter: (
        playerName: string,
        career: CareerId,
    ) => Promise<{ ok: boolean; message?: string }>;
    loadAndPlayCloudCharacter: (characterId: string) => Promise<{ ok: boolean; message?: string }>;
    renameAccountCharacter: (
        characterId: string,
        displayName: string,
    ) => Promise<{ ok: boolean; message?: string }>;
    deleteAccountCharacter: (characterId: string) => Promise<{ ok: boolean; message?: string }>;
    importGuestProgressToAccount: (
        overrideName?: string,
    ) => Promise<{ ok: boolean; message?: string }>;
    dismissGuestImportPrompt: () => void;
    resolveCloudConflict: (
        choice: 'keep_local' | 'use_cloud',
    ) => Promise<{ ok: boolean; message?: string }>;
    retryCloudSync: () => Promise<void>;
    signOutAccount: () => Promise<void>;
    goToCharacterSelect: () => void;
    returnToMenu: () => void;
    startNewGame: (playerName: string, career: CareerId) => void;
    continueSavedGame: () => boolean;
    updatePlayerPosition: (pos: PlayerPosition, persist?: boolean) => void;
    setTransitioning: (active: boolean) => void;
    transitionToMap: (targetMapId: MapId, targetSpawnId: string) => void;
    markWokeUp: () => void;
    collectItem: (itemId: ItemId, quantity?: number) => void;
    activateInventoryItem: (itemId: ItemId) => void;
    discardInventoryItem: (itemId: ItemId) => { removed: boolean; reason?: string };
    markMessageRead: (messageId: string) => void;
    completeObjective: (objectiveId: ObjectiveId) => void;
    addObservation: (observationId: string) => void;
    collectEvidence: (evidenceId: string) => void;
    connectEvidence: (
        fromEvidenceId: string,
        toEvidenceId: string,
        hypothesisNote: string,
    ) => { added: boolean; reason?: string };
    removeEvidenceConnection: (connectionId: string) => void;
    addInvestigationNote: (caseId: string, title: string, body: string) => boolean;
    unlockSkill: (skillId: string) => { unlocked: boolean; reason?: string };
    setTrackedQuest: (questId: string) => void;
    grantReward: (txId: string, source: string, bundle: RewardBundle) => boolean;
    discoverNpc: (npcId: string) => void;
    interactWithNpc: (npcId: string) => void;
    interactWithWorkstation: (mapId: MapId) => void;
    openWorkstation: (workstationId: WorkstationId) => boolean;
    closeWorkstation: (workstationId: WorkstationId, openApps: TraceOsAppId[]) => void;
    openVirtualFile: (path: string, workstationId: WorkstationId) => void;
    saveVirtualFileEdit: (
        path: string,
        content: string,
        workstationId: WorkstationId,
        quiet?: boolean,
    ) => void;
    resetVirtualFileEdit: (path: string) => void;
    recordPythonRunResult: (exerciseId: string, hadError: boolean) => void;
    setExerciseTestResult: (
        exerciseId: string,
        sourceCode: string,
        summary: ExerciseTestSummary,
    ) => void;
    invalidateExerciseValidation: (filePath: string, nextCode: string) => void;
    unlockMentorHint: (exerciseId: string, level: number) => void;
    submitPythonExercise: (missionId: MissionId) => {
        submitted: boolean;
        reason?: string;
        rewardsSummary?: string;
        storyRevealTitle?: string;
    };
    recordToolExecution: (toolId: string, summary: string) => void;
    saveTimelineAnnotation: (incidentId: string, eventId: string, note: string) => void;
    validateIncidentDeduction: (
        incidentId: string,
        selectedHypothesisId: string | null,
        supportingEvidenceIds: string[],
        contradictoryEvidenceIds: string[],
    ) => DeductionValidationResult;
    updateRbacPolicyRule: (
        ruleId: string,
        enforceOwnership: boolean,
        allowedRoles: string[],
    ) => void;
    verifySec002RegressionTests: () => ReturnType<
        typeof SecuritySimulationEngine.runRbacRegressionTests
    >;
    updateFirewallRule: (ruleId: string, action: 'ALLOW' | 'DENY') => void;
    verifySec003Segmentation: () => ReturnType<
        typeof SecuritySimulationEngine.evaluateNetworkSegmentation
    >;
    recordDetectionExerciseResult: (
        exerciseId: string,
        result: {
            passed: boolean;
            truePositives: number;
            falsePositives: number;
            falseNegatives: number;
        },
    ) => void;
    unlockSecurityHint: (incidentId: string, level: number) => void;
    submitSecurityIncidentReport: (
        incidentId: string,
        reportDraft: Omit<IncidentReportRecord, 'submittedAt' | 'incidentId' | 'missionId'>,
    ) => {
        submitted: boolean;
        reason?: string;
        rewardsSummary?: string;
        storyRevealTitle?: string;
    };
    recordTerminalCommand: (workstationId: WorkstationId, command: string) => void;
    replyToTraceOsMessage: (messageId: string, replyOpt: TraceOsMessageReplyOption) => void;
    saveWorkstationNote: (key: string, content: string) => void;
    pushNotification: (notif: Omit<WorkstationNotification, 'id' | 'createdAt' | 'read'>) => void;
    markNotificationsRead: () => void;
    applyEffects: (effects?: DialogueEffects) => void;
    startDialogue: (sequence: DialogueSequence, onComplete?: () => void) => void;
    advanceDialogue: () => void;
    selectDialogueChoice: (choice: DialogueChoice) => void;
    setOverlay: (overlay: ActiveOverlay) => void;
    toggleOverlay: (
        overlay: Exclude<ActiveOverlay, 'none' | 'dialogue' | 'chapter_complete' | 'citizen_chat'>,
    ) => void;
    closeOverlay: () => void;
    setInteractionPrompt: (prompt: InteractionPromptPayload | null) => void;
    showToast: (message: string) => void;
    clearToast: () => void;
    updateSettings: (partial: Partial<GameSettings>) => void;
    saveNow: () => boolean;
    tickLivingWorld: (deltaMinutes?: number) => void;
    toggleWorldClockPaused: () => void;
    sleepUntilMorning: () => void;
    openCitizenChat: (citizenId: CitizenId) => void;
    closeCitizenChat: () => void;
    sendCitizenChatMessage: (citizenId: CitizenId, text: string) => Promise<void>;
    refreshOllamaStatus: () => Promise<void>;

    // TRACE-010 Economy, Banking, Employment & Commerce Actions
    transferBankFunds: (
        fromAccountId: string,
        toAccountId: string,
        amount: number,
        memo?: string,
    ) => { ok: boolean; message: string };
    payBillNow: (expenseId: string) => { ok: boolean; message: string };
    claimReliefAssistance: () => { ok: boolean; message: string };
    purchaseProductInShop: (
        productId: string,
        quantity?: number,
    ) => { ok: boolean; message: string };
    applyForJobOffer: (offerId: string) => { ok: boolean; message: string };
    requestLeaveDay: () => { ok: boolean; message: string };
    resignJobContract: () => { ok: boolean; message: string };
    openShopModal: (shopId: ShopId) => void;
    openNovaBankWorkstation: () => void;
}

function toSavePayload(state: GameState): SaveGameData {
    const authoritativeNc = getAuthoritativePlayerCreditsNc(state.economy);
    return {
        version: 8,
        characterId: state.characterId,
        employeeId: state.employeeId || DEFAULT_EMPLOYEE_ID,
        playerName: state.playerName,
        career: state.career,
        rank: state.rank,
        level: state.level,
        xp: state.xp,
        xpToNext: state.xpToNext,
        totalXp: state.totalXp,
        skillPoints: state.skillPoints,
        unlockedSkills: state.unlockedSkills,
        unlockedAbilities: state.unlockedAbilities,
        credits: authoritativeNc,
        reputation: state.reputation,
        currentMap: state.currentMap,
        playerPosition: state.playerPosition,
        discoveredLocations: state.discoveredLocations,
        questStates: state.questStates,
        trackedQuestId: state.trackedQuestId,
        completedObjectives: state.completedObjectives,
        completedMissions: state.completedMissions,
        collectedItems: state.collectedItems,
        inventory: state.inventory,
        collectedEvidence: state.collectedEvidence,
        evidenceConnections: state.evidenceConnections,
        investigationNotes: state.investigationNotes,
        rewardTransactions: state.rewardTransactions,
        storyProgress: state.storyProgress,
        readMessageIds: state.readMessageIds,
        repliedMessageIds: state.repliedMessageIds,
        knownNpcIds: state.knownNpcIds,
        collectedObservations: state.collectedObservations,
        unlockedMissions: state.unlockedMissions,
        selectedChoices: state.selectedChoices,
        virtualFileEdits: state.virtualFileEdits,
        discoveredVirtualFiles: state.discoveredVirtualFiles,
        terminalHistoryByWorkstation: state.terminalHistoryByWorkstation,
        workstationNotes: state.workstationNotes,
        notifications: state.notifications,
        activeWorkstationId: state.activeWorkstationId,
        lastOpenAppsByWorkstation: state.lastOpenAppsByWorkstation,
        pythonExercises: state.pythonExercises,
        softwareTools: state.softwareTools,
        submittedMissions: state.submittedMissions,
        securityIncidents: state.securityIncidents,
        rbacPolicyOverrides: state.rbacPolicyOverrides,
        firewallRuleOverrides: state.firewallRuleOverrides,
        detectionProgress: state.detectionProgress,
        livingWorld: state.livingWorld,
        economy: state.economy,
        updatedAt: new Date().toISOString(),
    };
}

function toRewardTargetState(state: GameState): RewardTargetState {
    return {
        career: state.career,
        level: state.level,
        xp: state.xp,
        xpToNext: state.xpToNext,
        totalXp: state.totalXp,
        rank: state.rank,
        skillPoints: state.skillPoints,
        credits: state.credits,
        unlockedSkills: state.unlockedSkills,
        unlockedAbilities: state.unlockedAbilities,
        completedMissions: state.completedMissions,
        unlockedMissions: state.unlockedMissions,
        questStates: state.questStates,
        inventory: state.inventory,
        collectedItems: state.collectedItems,
        collectedEvidence: state.collectedEvidence,
        reputation: state.reputation,
        storyProgress: state.storyProgress,
        rewardTransactions: state.rewardTransactions,
    };
}

function buildEvalContext(state: GameState): DialogueEvalContext {
    return {
        career: state.career,
        completedObjectives: state.completedObjectives,
        collectedItems: state.collectedItems,
        discoveredLocations: state.discoveredLocations,
        storyProgress: state.storyProgress,
        selectedChoices: state.selectedChoices,
    };
}

const SKILLS_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

function writeScopedCache(state: GameState, saved: SaveGameData): boolean {
    if (state.authUser && state.activeCloudCharacterId) {
        return writeAccountCacheSave(saved, {
            userId: state.authUser.id,
            characterId: state.activeCloudCharacterId,
        });
    }
    return writeLocalSave(saved);
}

let cloudSyncTimer: ReturnType<typeof setTimeout> | null = null;
let cloudSyncInFlight: Promise<void> | null = null;
let cloudResyncRequested = false;

async function executeCloudSync(
    get: () => GameState,
    set: (partial: Partial<GameState>) => void,
): Promise<void> {
    if (cloudSyncInFlight) {
        cloudResyncRequested = true;
        return cloudSyncInFlight;
    }

    const state = get();
    const userId = state.authUser?.id;
    const charId = state.activeCloudCharacterId;
    if (!userId || !charId || state.pendingConflict) {
        return;
    }

    const expectedRevision = state.cloudRevision;
    const snapshot = toSavePayload(state);
    snapshot.characterId = charId;

    set({ syncStatus: 'syncing', syncErrorMessage: null });

    const run = (async () => {
        const res = await pushCloudSave(charId, expectedRevision, snapshot);
        const latestState = get();
        // Guard against user signing out or switching character while request was in flight
        if (latestState.authUser?.id !== userId || latestState.activeCloudCharacterId !== charId) {
            return;
        }

        if (res.status === 'synced') {
            writeAccountCacheSave(res.save.snapshot, { userId, characterId: charId });
            set({
                cloudRevision: res.save.revision,
                syncStatus: 'synced',
                syncErrorMessage: null,
                pendingConflict: null,
                savedPreview: res.save.snapshot,
                cloudCharacters: latestState.cloudCharacters.map((c) =>
                    c.id === charId
                        ? {
                              ...c,
                              displayName: res.save.snapshot.playerName,
                              level: res.save.snapshot.level,
                              rank: res.save.snapshot.rank,
                              currentMap: res.save.snapshot.currentMap,
                              revision: res.save.revision,
                              saveUpdatedAt: res.save.updatedAt,
                              lastPlayedAt: res.save.updatedAt,
                          }
                        : c,
                ),
            });
            return;
        }

        if (res.status === 'conflict') {
            cloudResyncRequested = false;
            set({
                syncStatus: 'conflict',
                pendingConflict: res.conflict,
                syncErrorMessage: res.conflict.message,
            });
            return;
        }

        if (res.status === 'offline') {
            set({
                syncStatus: 'offline',
                syncErrorMessage: res.message,
            });
            return;
        }

        set({
            syncStatus: 'error',
            syncErrorMessage: res.message,
        });
    })();

    cloudSyncInFlight = run;
    try {
        await run;
    } finally {
        cloudSyncInFlight = null;
        if (cloudResyncRequested && !get().pendingConflict) {
            cloudResyncRequested = false;
            void executeCloudSync(get, set);
        }
    }
}

function scheduleCloudCheckpointSync(
    get: () => GameState,
    set: (partial: Partial<GameState>) => void,
    immediate = false,
): void {
    const state = get();
    if (!state.authUser || !state.activeCloudCharacterId || state.pendingConflict) {
        return;
    }
    if (cloudSyncTimer) {
        clearTimeout(cloudSyncTimer);
        cloudSyncTimer = null;
    }
    if (immediate) {
        void executeCloudSync(get, set);
        return;
    }
    cloudSyncTimer = setTimeout(() => {
        cloudSyncTimer = null;
        void executeCloudSync(get, set);
    }, 850);
}

function mapSavedToPlayingState(saved: SaveGameData): Partial<GameState> {
    const caughtUpWorld = applyOfflineCatchup(sanitizeLivingWorldState(saved.livingWorld));
    const baseEco = resolveAuthoritativeBalanceOrRepair(
        saved.economy as EconomySimulationState,
        saved.credits,
        saved.career,
        saved.rank,
        saved.employeeId || DEFAULT_EMPLOYEE_ID,
    );
    const ecoStep = stepEconomySimulation(baseEco, caughtUpWorld.clock, {
        career: saved.career,
        rankTitle: saved.rank,
        currentMap: saved.currentMap,
        agents: caughtUpWorld.agents,
    });
    const authoritativeCredits = getAuthoritativePlayerCreditsNc(ecoStep.economy);

    return {
        screen: 'playing',
        savedPreview: saved,
        characterId: saved.characterId,
        employeeId: saved.employeeId || DEFAULT_EMPLOYEE_ID,
        playerName: saved.playerName,
        career: saved.career,
        rank: saved.rank,
        level: saved.level,
        xp: saved.xp,
        xpToNext: saved.xpToNext,
        totalXp: saved.totalXp,
        skillPoints: saved.skillPoints,
        unlockedSkills: [...saved.unlockedSkills],
        unlockedAbilities: [...saved.unlockedAbilities],
        credits: authoritativeCredits,
        reputation: {
            ...saved.reputation,
            npcRelationships: { ...saved.reputation.npcRelationships },
        },
        currentMap: saved.currentMap,
        playerPosition: { ...saved.playerPosition },
        discoveredLocations: [...saved.discoveredLocations],
        questStates: { ...saved.questStates },
        trackedQuestId: saved.trackedQuestId,
        completedObjectives: [...saved.completedObjectives],
        completedMissions: [...saved.completedMissions],
        collectedItems: [...saved.collectedItems],
        inventory: saved.inventory.map((s) => ({ ...s })),
        collectedEvidence: saved.collectedEvidence.map((e) => ({ ...e })),
        evidenceConnections: saved.evidenceConnections.map((c) => ({ ...c })),
        investigationNotes: saved.investigationNotes.map((n) => ({ ...n })),
        rewardTransactions: saved.rewardTransactions.map((t) => ({ ...t })),
        storyProgress: { ...saved.storyProgress },
        readMessageIds: [...saved.readMessageIds],
        repliedMessageIds: [...saved.repliedMessageIds],
        knownNpcIds: [...saved.knownNpcIds],
        collectedObservations: [...saved.collectedObservations],
        unlockedMissions: [...saved.unlockedMissions],
        selectedChoices: [...saved.selectedChoices],
        virtualFileEdits: { ...saved.virtualFileEdits },
        discoveredVirtualFiles: [...saved.discoveredVirtualFiles],
        terminalHistoryByWorkstation: { ...saved.terminalHistoryByWorkstation },
        workstationNotes: { ...saved.workstationNotes },
        notifications: saved.notifications.map((n) => ({ ...n })),
        livingWorld: {
            ...caughtUpWorld,
            agents: ecoStep.agents,
        },
        economy: ecoStep.economy,
        activeShopId: null,
        activeWorkstationId: null,
        lastOpenAppsByWorkstation: { ...saved.lastOpenAppsByWorkstation },
        pythonExercises: { ...saved.pythonExercises },
        softwareTools: { ...saved.softwareTools },
        submittedMissions: [...saved.submittedMissions],
        securityIncidents: { ...saved.securityIncidents },
        rbacPolicyOverrides: { ...saved.rbacPolicyOverrides },
        firewallRuleOverrides: { ...saved.firewallRuleOverrides },
        detectionProgress: { ...saved.detectionProgress },
        activeOverlay: 'none',
        activeDialogue: null,
        currentDialogueNodeId: null,
        dialogueOnCompleteCallback: null,
        interactionPrompt: null,
        isTransitioning: false,
    };
}

export const useGameStore = create<GameState>((set, get) => ({
    initialized: false,
    screen: 'menu',
    savedPreview: null,

    characterId: '',
    employeeId: DEFAULT_EMPLOYEE_ID,
    playerName: '',
    career: 'python_engineer',
    rank: CAREERS.python_engineer.startingRank,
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
    questStates: {},
    trackedQuestId: 'quest_a_new_beginning',
    completedObjectives: [],
    completedMissions: [],
    collectedItems: [...INITIAL_PLAYER_ITEMS],
    inventory: [],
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
    livingWorld: createInitialLivingWorldState(),
    economy: createInitialEconomyState(),
    activeShopId: null,
    activeCitizenChatId: null,
    citizenChatBusy: false,
    ollamaStatus: {
        aiMode: 'PUBLIC_SIMULATION',
        reachable: false,
        model: 'qwen2.5-coder:7b',
        serverAiEnabled: false,
        latencyMs: 0,
    },

    activeOverlay: 'none',
    activeDialogue: null,
    currentDialogueNodeId: null,
    dialogueOnCompleteCallback: null,
    interactionPrompt: null,
    toastMessage: null,
    isTransitioning: false,
    settings: { ...DEFAULT_SETTINGS },

    authLoaded: false,
    authUser: null,
    configuredProviders: { github: false, google: false },
    cloudCharacters: [],
    activeCloudCharacterId: null,
    cloudRevision: 1,
    syncStatus: 'local_only',
    syncErrorMessage: null,
    pendingConflict: null,
    pendingGuestImportPreview: null,
    guestImportDismissed: false,

    initFromStorage: () => {
        const saved = loadLocalSave();
        const settings = loadSettings();
        set({
            initialized: true,
            savedPreview: saved,
            settings,
        });
        void get().refreshAuthSession();
    },

    refreshAuthSession: async () => {
        const [providers, authRes] = await Promise.all([
            fetchConfiguredProviders(),
            fetchAuthenticatedProfile(),
        ]);

        if (!authRes.authenticated || !authRes.profile) {
            set({
                authLoaded: true,
                configuredProviders: providers,
                authUser: null,
                cloudCharacters: [],
                activeCloudCharacterId: null,
                pendingGuestImportPreview: null,
                syncStatus: authRes.offline ? 'offline' : 'local_only',
            });
            return;
        }

        const chars = authRes.characters ?? [];
        const guestCandidate = !get().guestImportDismissed ? peekGuestLocalSave() : null;
        const nextSettings = authRes.preferences ?? get().settings;
        writeSettings(nextSettings);
        syncAmbienceSettings();

        // If not currently playing, preview the active/most recent cloud character if available
        let nextPreview = get().savedPreview;
        let nextActiveCharId = get().activeCloudCharacterId;
        let nextRev = get().cloudRevision;
        if (get().screen !== 'playing') {
            if (chars.length > 0) {
                const topChar = chars[0];
                nextActiveCharId = topChar.id;
                nextRev = topChar.revision;
                const cached = loadAccountCacheSave({
                    userId: authRes.profile.id,
                    characterId: topChar.id,
                });
                if (cached) {
                    nextPreview = cached;
                }
            } else {
                nextActiveCharId = null;
                nextPreview = null;
            }
        }

        set({
            authLoaded: true,
            configuredProviders: providers,
            authUser: authRes.profile,
            cloudCharacters: chars,
            activeCloudCharacterId: nextActiveCharId,
            cloudRevision: nextRev,
            savedPreview: nextPreview,
            settings: nextSettings,
            pendingGuestImportPreview: guestCandidate,
            syncStatus: nextActiveCharId ? 'synced' : 'local_only',
        });
    },

    createAndPlayCloudCharacter: async (playerName, career) => {
        const cleanName = playerName.trim();
        if (!cleanName) return { ok: false, message: 'Character name is required.' };
        const res = await createCloudCharacter({ displayName: cleanName, career });
        if (!res.ok) {
            return { ok: false, message: res.message };
        }
        const userId = get().authUser?.id;
        if (userId) {
            writeAccountCacheSave(res.save.snapshot, {
                userId,
                characterId: res.character.id,
            });
        }
        playSfx('quest_step');
        startAmbience(WORLD_MAPS.apartment.ambience);
        set({
            ...mapSavedToPlayingState(res.save.snapshot),
            activeCloudCharacterId: res.character.id,
            cloudRevision: res.save.revision,
            cloudCharacters: [res.character, ...get().cloudCharacters],
            syncStatus: 'synced',
            syncErrorMessage: null,
            pendingConflict: null,
            toastMessage: `Created Cloud Agent: ${res.character.displayName}`,
        });
        return { ok: true };
    },

    loadAndPlayCloudCharacter: async (characterId) => {
        const userId = get().authUser?.id;
        if (!userId) return { ok: false, message: 'Sign in required.' };

        const cached = loadAccountCacheSave({ userId, characterId });
        const res = await loadCloudCharacterSave(characterId);
        if (!res.ok) {
            if (res.offline && cached) {
                playSfx('ui_click');
                startAmbience(WORLD_MAPS[cached.currentMap].ambience);
                set({
                    ...mapSavedToPlayingState(cached),
                    activeCloudCharacterId: characterId,
                    syncStatus: 'offline',
                    syncErrorMessage: res.message,
                    toastMessage: `Loaded offline cache for ${cached.playerName}`,
                });
                return { ok: true };
            }
            return { ok: false, message: res.message };
        }

        const saveSnapshot = res.save.snapshot;
        // Detect offline local edits that diverged cleanly before overwriting cache
        if (
            cached &&
            cached.updatedAt > saveSnapshot.updatedAt &&
            (cached.totalXp !== saveSnapshot.totalXp ||
                cached.completedObjectives.length !== saveSnapshot.completedObjectives.length)
        ) {
            playSfx('ui_click');
            startAmbience(WORLD_MAPS[cached.currentMap].ambience);
            set({
                ...mapSavedToPlayingState(cached),
                activeCloudCharacterId: characterId,
                cloudRevision: res.save.revision,
                syncStatus: 'conflict',
                pendingConflict: {
                    characterId,
                    expectedRevision: res.save.revision,
                    localSnapshot: cached,
                    serverSave: res.save,
                    message:
                        'Offline browser cache has newer unsynced progress than the server copy.',
                },
                toastMessage: 'Save conflict detected — choose local or cloud version',
            });
            return { ok: true };
        }

        writeAccountCacheSave(saveSnapshot, { userId, characterId });
        playSfx('ui_click');
        startAmbience(WORLD_MAPS[saveSnapshot.currentMap].ambience);
        set({
            ...mapSavedToPlayingState(saveSnapshot),
            activeCloudCharacterId: characterId,
            cloudRevision: res.save.revision,
            syncStatus: 'synced',
            syncErrorMessage: null,
            pendingConflict: null,
            toastMessage: `Welcome back, ${saveSnapshot.playerName}`,
        });
        return { ok: true };
    },

    renameAccountCharacter: async (characterId, displayName) => {
        const res = await renameCloudCharacter(characterId, displayName);
        if (!res.ok) return { ok: false, message: res.message };
        set({
            cloudCharacters: get().cloudCharacters.map((c) =>
                c.id === characterId ? res.character : c,
            ),
            ...(get().activeCloudCharacterId === characterId
                ? { playerName: res.character.displayName }
                : {}),
        });
        return { ok: true };
    },

    deleteAccountCharacter: async (characterId) => {
        const res = await deleteCloudCharacter(characterId);
        if (!res.ok) return { ok: false, message: res.message };
        const remaining = get().cloudCharacters.filter((c) => c.id !== characterId);
        set({
            cloudCharacters: remaining,
            ...(get().activeCloudCharacterId === characterId
                ? { activeCloudCharacterId: null, savedPreview: null }
                : {}),
        });
        return { ok: true };
    },

    importGuestProgressToAccount: async (overrideName) => {
        const guest = get().pendingGuestImportPreview ?? peekGuestLocalSave();
        if (!guest) {
            return { ok: false, message: 'No local guest save available to import.' };
        }
        const res = await importGuestSaveToCloud(guest, overrideName);
        if (!res.ok) {
            return { ok: false, message: res.message };
        }
        const userId = get().authUser?.id;
        if (userId) {
            writeAccountCacheSave(res.save.snapshot, {
                userId,
                characterId: res.characterId,
            });
        }
        // Only clear guest local save AFTER verified PostgreSQL persistence succeeds!
        clearLocalSave();
        await get().refreshAuthSession();
        set({
            pendingGuestImportPreview: null,
            guestImportDismissed: true,
            activeCloudCharacterId: res.characterId,
            cloudRevision: res.save.revision,
            syncStatus: 'synced',
            toastMessage: `Imported "${res.save.snapshot.playerName}" to your account`,
        });
        return { ok: true };
    },

    dismissGuestImportPrompt: () => {
        set({ pendingGuestImportPreview: null, guestImportDismissed: true });
    },

    resolveCloudConflict: async (choice) => {
        const conflict = get().pendingConflict;
        const userId = get().authUser?.id;
        if (!conflict || !userId) {
            return { ok: false, message: 'No active conflict to resolve.' };
        }

        if (choice === 'use_cloud') {
            const cloudSnap = conflict.serverSave.snapshot;
            writeAccountCacheSave(cloudSnap, { userId, characterId: conflict.characterId });
            set({
                ...mapSavedToPlayingState(cloudSnap),
                activeCloudCharacterId: conflict.characterId,
                cloudRevision: conflict.serverSave.revision,
                syncStatus: 'synced',
                pendingConflict: null,
                syncErrorMessage: null,
                toastMessage: 'Restored cloud save cleanly',
            });
            return { ok: true };
        }

        // keep_local: push localSnapshot using server's authoritative revision
        set({ syncStatus: 'syncing' });
        const pushed = await pushCloudSave(
            conflict.characterId,
            conflict.serverSave.revision,
            conflict.localSnapshot,
        );
        if (pushed.status === 'synced') {
            writeAccountCacheSave(pushed.save.snapshot, {
                userId,
                characterId: conflict.characterId,
            });
            set({
                cloudRevision: pushed.save.revision,
                syncStatus: 'synced',
                pendingConflict: null,
                syncErrorMessage: null,
                savedPreview: pushed.save.snapshot,
                toastMessage: `Kept local progress cleanly (Rev. ${pushed.save.revision})`,
            });
            return { ok: true };
        }
        if (pushed.status === 'conflict') {
            set({
                syncStatus: 'conflict',
                pendingConflict: pushed.conflict,
                syncErrorMessage: pushed.conflict.message,
            });
            return { ok: false, message: pushed.conflict.message };
        }
        set({
            syncStatus: pushed.status === 'offline' ? 'offline' : 'error',
            syncErrorMessage: pushed.message,
        });
        return { ok: false, message: pushed.message };
    },

    retryCloudSync: async () => {
        await executeCloudSync(get, set);
    },

    signOutAccount: async () => {
        if (cloudSyncTimer) {
            clearTimeout(cloudSyncTimer);
            cloudSyncTimer = null;
        }
        try {
            const csrfRes = await fetch('/api/auth/csrf');
            const csrfData = (await csrfRes.json()) as { csrfToken?: string };
            if (csrfData.csrfToken) {
                await fetch('/api/auth/signout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({
                        csrfToken: csrfData.csrfToken,
                        json: 'true',
                    }),
                });
            }
        } catch {
            // Fall through to resetting local client session view cleanly
        }
        stopAmbience();
        const guestPreview = loadLocalSave();
        set({
            screen: 'menu',
            activeOverlay: 'none',
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
            interactionPrompt: null,
            authUser: null,
            cloudCharacters: [],
            activeCloudCharacterId: null,
            cloudRevision: 1,
            syncStatus: 'local_only',
            syncErrorMessage: null,
            pendingConflict: null,
            pendingGuestImportPreview: null,
            savedPreview: guestPreview,
            toastMessage: 'Signed out cleanly',
        });
    },

    goToCharacterSelect: () => {
        playSfx('ui_click');
        set({ screen: 'character_select' });
    },

    returnToMenu: () => {
        const state = get();
        stopAmbience();
        if (state.screen === 'playing') {
            const saved = toSavePayload(state);
            writeScopedCache(state, saved);
            scheduleCloudCheckpointSync(get, set, true);
            set({
                screen: 'menu',
                activeOverlay: 'none',
                activeDialogue: null,
                currentDialogueNodeId: null,
                dialogueOnCompleteCallback: null,
                interactionPrompt: null,
                isTransitioning: false,
                savedPreview: saved,
            });
            return;
        }
        set({
            screen: 'menu',
            activeOverlay: 'none',
            savedPreview:
                state.authUser && state.activeCloudCharacterId
                    ? loadAccountCacheSave({
                          userId: state.authUser.id,
                          characterId: state.activeCloudCharacterId,
                      })
                    : loadLocalSave(),
        });
    },

    startNewGame: (playerName, career) => {
        const initial = createInitialSave(playerName, career);
        writeLocalSave(initial);
        playSfx('quest_step');
        startAmbience(WORLD_MAPS.apartment.ambience);
        set({
            ...mapSavedToPlayingState(initial),
            activeCloudCharacterId: null,
            syncStatus: 'local_only',
            pendingConflict: null,
            syncErrorMessage: null,
            toastMessage: 'Quest Started: A New Beginning',
        });
        emitMvpMetric('game_started', {
            metricsEnabled: get().settings.metricsEnabled,
            career,
            mapId: 'apartment',
        });
        emitMvpMetric('career_selected', {
            metricsEnabled: get().settings.metricsEnabled,
            career,
            mapId: 'apartment',
        });
    },

    continueSavedGame: () => {
        const state = get();
        if (state.authUser && state.activeCloudCharacterId) {
            const cached = loadAccountCacheSave({
                userId: state.authUser.id,
                characterId: state.activeCloudCharacterId,
            });
            if (cached) {
                playSfx('ui_click');
                startAmbience(WORLD_MAPS[cached.currentMap].ambience);
                set({
                    ...mapSavedToPlayingState(cached),
                    toastMessage: `Welcome back, ${cached.playerName}`,
                });
                return true;
            }
            void get().loadAndPlayCloudCharacter(state.activeCloudCharacterId);
            return true;
        }

        const saved = loadLocalSave();
        if (!saved) return false;
        writeLocalSave(saved);
        playSfx('ui_click');
        startAmbience(WORLD_MAPS[saved.currentMap].ambience);
        set({
            ...mapSavedToPlayingState(saved),
            activeCloudCharacterId: null,
            syncStatus: 'local_only',
            toastMessage: `Welcome back, ${saved.playerName}`,
        });
        return true;
    },

    updatePlayerPosition: (pos, persist = false) => {
        set({ playerPosition: pos });
        if (persist) {
            const state = get();
            const saved = toSavePayload(state);
            writeScopedCache(state, saved);
            set({ savedPreview: saved });
        }
    },

    setTransitioning: (active) => {
        set({ isTransitioning: active });
    },

    transitionToMap: (targetMapId, targetSpawnId) => {
        const prev = get();
        const targetMap = WORLD_MAPS[targetMapId];
        const spawn = targetMap.spawns[targetSpawnId] ?? Object.values(targetMap.spawns)[0];
        const isNewLocation = !prev.discoveredLocations.includes(targetMapId);
        const nextDiscovered = isNewLocation
            ? [...prev.discoveredLocations, targetMapId]
            : prev.discoveredLocations;

        playSfx('door_open');
        startAmbience(targetMap.ambience);

        set({
            currentMap: targetMapId,
            playerPosition: { ...spawn },
            discoveredLocations: nextDiscovered,
            interactionPrompt: null,
            toastMessage: isNewLocation
                ? `Discovered: ${targetMap.displayName}`
                : targetMap.displayName,
        });

        gameEvents.emit('SCENE_CHANGED', {
            fromMapId: prev.currentMap,
            toMapId: targetMapId,
            spawnId: targetSpawnId,
        });

        if (isNewLocation) {
            gameEvents.emit('LOCATION_DISCOVERED', {
                mapId: targetMapId,
                displayName: targetMap.displayName,
            });
        }

        if (prev.currentMap === 'apartment' && targetMapId === 'nova_city') {
            get().completeObjective('leave_apartment');
        }
        if (targetMapId === 'acme_reception') {
            get().completeObjective('explore_nova_city');
            get().completeObjective('find_acme_labs');
        }
        const careerDef = CAREERS[get().career];
        if (targetMapId === careerDef.departmentMapId) {
            get().completeObjective('enter_assigned_department');
        }

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    markWokeUp: () => {
        const state = get();
        if (state.storyProgress.wokeUp) return;
        const nextFlags: StoryFlags = { ...state.storyProgress, wokeUp: true };
        set({ storyProgress: nextFlags });
        gameEvents.emit('STORY_FLAG_CHANGED', { flag: 'wokeUp', value: true });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    collectItem: (itemId, quantity = 1) => {
        const itemDef = ITEMS[itemId];
        if (!itemDef) return;

        const state = get();
        if (!itemDef.stackable && state.collectedItems.includes(itemId)) return;

        const txId = `item_${itemId}_${itemDef.stackable ? Date.now() : 'unique'}`;
        get().grantReward(txId, itemDef.name, {
            items: [{ itemId, quantity }],
            setFlags: itemId === 'acme_employee_id' ? ['collectedId'] : undefined,
        });

        playSfx('pickup');
        gameEvents.emit('ITEM_COLLECTED', { itemId });
        set({ toastMessage: `Collected: ${itemDef.name}` });

        if (itemId === 'acme_employee_id') {
            get().completeObjective('collect_employee_id');
        }
    },

    activateInventoryItem: (itemId) => {
        const item = ITEMS[itemId];
        if (!item || !item.usable) return;

        playSfx('ui_click');

        if (itemId === 'personal_laptop') {
            get().openWorkstation('ws_apartment_pc');
            return;
        }

        if (itemId === 'engineering_notebook') {
            get().completeObjective('learn_inspect_notebook');
        } else if (itemId === 'smartphone') {
            get().completeObjective('learn_inspect_phone');
        }

        set({
            toastMessage: item.useSummary ?? `Inspected ${item.name}`,
        });
    },

    discardInventoryItem: (itemId) => {
        const res = removeItemFromInventory(get().inventory, ITEMS, itemId);
        if (!res.removed) {
            return { removed: false, reason: res.reason };
        }
        const remainingIds = Array.from(new Set(res.inventory.map((s) => s.itemId)));
        set({
            inventory: res.inventory,
            collectedItems: remainingIds,
            toastMessage: `Removed ${ITEMS[itemId]?.name ?? itemId}`,
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return { removed: true };
    },

    markMessageRead: (messageId) => {
        const state = get();
        const nextRead = state.readMessageIds.includes(messageId)
            ? state.readMessageIds
            : [...state.readMessageIds, messageId];

        const nextFlags: StoryFlags = { ...state.storyProgress };
        if (messageId === 'msg_acme_onboarding') nextFlags.readWelcomeMessage = true;
        if (messageId === 'msg_informant_n') nextFlags.readNMessage = true;

        set({
            readMessageIds: nextRead,
            storyProgress: nextFlags,
        });

        if (messageId === 'msg_acme_onboarding') {
            get().collectItem('acme_welcome_letter');
            if (!get().completedObjectives.includes('read_welcome_message')) {
                get().completeObjective('read_welcome_message');
            }
        } else if (messageId === 'msg_informant_n') {
            get().collectEvidence('ev_n_message');
            if (!get().completedObjectives.includes('read_n_message')) {
                get().completeObjective('read_n_message');
            }
        }

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    completeObjective: (objectiveId) => {
        const state = get();
        if (state.completedObjectives.includes(objectiveId)) return;

        // Look up objective reward across quests
        let objectiveLabel = objectiveId;
        let xpReward = 0;
        for (const quest of QUESTS_CATALOG) {
            const match = quest.objectives.find((o) => o.id === objectiveId);
            if (match) {
                objectiveLabel = match.label;
                if (match.xpReward > xpReward) {
                    xpReward = match.xpReward;
                }
            }
        }

        const nextObjectives = [...state.completedObjectives, objectiveId];
        const nextFlags: StoryFlags = { ...state.storyProgress };
        if (objectiveId === 'collect_employee_id') nextFlags.collectedId = true;
        if (objectiveId === 'read_welcome_message') nextFlags.readWelcomeMessage = true;
        if (objectiveId === 'read_n_message') nextFlags.readNMessage = true;
        if (objectiveId === 'speak_to_caretaker') nextFlags.talkedToCaretaker = true;
        if (objectiveId === 'leave_apartment') nextFlags.leftApartment = true;
        if (objectiveId === 'explore_nova_city') nextFlags.exploredNovaCity = true;
        if (objectiveId === 'find_acme_labs') nextFlags.enteredAcmeLabs = true;
        if (objectiveId === 'speak_to_evelyn') nextFlags.spokeToEvelyn = true;
        if (objectiveId === 'enter_assigned_department') nextFlags.enteredDepartment = true;
        if (objectiveId === 'meet_assigned_mentor') nextFlags.metMentor = true;
        if (objectiveId === 'speak_to_colleague') nextFlags.spokeToColleague = true;
        if (objectiveId === 'locate_assigned_workstation') {
            nextFlags.locatedWorkstation = true;
            emitMvpMetric('intro_completed', {
                metricsEnabled: state.settings.metricsEnabled,
                career: state.career,
                mapId: state.currentMap,
            });
        }

        set({
            completedObjectives: nextObjectives,
            storyProgress: nextFlags,
        });

        // Grant objective XP idempotently via RewardEngine
        if (xpReward > 0) {
            get().grantReward(`obj_${objectiveId}`, objectiveLabel, { xp: xpReward });
        }

        // Update quest states & detect newly completed quests
        const nextQuestStates = { ...get().questStates };
        let completedQuestToast: string | null = null;

        for (const quest of QUESTS_CATALOG) {
            if (quest.careerRequirement && quest.careerRequirement !== get().career) continue;
            const prevQuestState = nextQuestStates[quest.id];
            if (prevQuestState === 'completed') continue;

            const touchesQuest = quest.objectives.some((o) => o.id === objectiveId);
            if (touchesQuest && (!prevQuestState || prevQuestState === 'available')) {
                nextQuestStates[quest.id] = 'active';
            }

            const requiredObjs = quest.objectives.filter((o) => !o.optional);
            const allDone =
                requiredObjs.length > 0 && requiredObjs.every((o) => nextObjectives.includes(o.id));

            if (allDone) {
                nextQuestStates[quest.id] = 'completed';
                get().grantReward(`quest_complete_${quest.id}`, `Quest Complete: ${quest.title}`, {
                    ...quest.rewards,
                });
                if (quest.id === OPENING_QUEST.id) {
                    const careerMission: MissionId =
                        get().career === 'python_engineer' ? 'py_001' : 'sec_001';
                    nextQuestStates[careerMission] = 'active';
                }
                completedQuestToast = `Quest Completed: ${quest.title}`;
                gameEvents.emit('QUEST_UPDATED', {
                    questId: quest.id,
                    completedCount: requiredObjs.length,
                    totalCount: requiredObjs.length,
                });
            }
        }

        set({ questStates: nextQuestStates });
        playSfx('quest_step');

        gameEvents.emit('OBJECTIVE_COMPLETED', { objectiveId, xpGain: xpReward });

        const openingDoneCount = OPENING_QUEST.objectives.filter((o) =>
            nextObjectives.includes(o.id),
        ).length;
        gameEvents.emit('QUEST_UPDATED', {
            questId: OPENING_QUEST.id,
            completedCount: openingDoneCount,
            totalCount: OPENING_QUEST.objectives.length,
        });

        set({
            toastMessage:
                completedQuestToast ??
                `Objective Complete: ${objectiveLabel}${xpReward > 0 ? ` (+${xpReward} XP)` : ''}`,
        });

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    addObservation: (observationId) => {
        const state = get();
        if (!OBSERVATIONS[observationId]) return;

        if (!state.collectedObservations.includes(observationId)) {
            set({
                collectedObservations: [...state.collectedObservations, observationId],
                toastMessage: `Observation Logged: ${OBSERVATIONS[observationId].title}`,
            });
        }

        const mappedEvidence = OBSERVATION_TO_EVIDENCE_MAP[observationId];
        if (mappedEvidence) {
            get().collectEvidence(mappedEvidence);
        }

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    collectEvidence: (evidenceId) => {
        const state = get();
        const res = collectEvidenceRecord(state.collectedEvidence, EVIDENCE_CATALOG, evidenceId);
        if (!res.added) return;

        const ev = EVIDENCE_CATALOG[evidenceId];
        playSfx('evidence_found');
        set({
            collectedEvidence: res.records,
            toastMessage: `Evidence Logged: ${ev.title}`,
        });
        gameEvents.emit('EVIDENCE_COLLECTED', {
            evidenceId,
            caseId: ev.relatedCase,
        });
        get().pushNotification({
            dedupeKey: `ev_${evidenceId}`,
            category: 'evidence',
            title: 'Evidence Discovered',
            body: `${ev.title} (${ev.relatedCase})`,
        });

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    connectEvidence: (fromEvidenceId, toEvidenceId, hypothesisNote) => {
        const state = get();
        const res = addEvidenceHypothesisConnection(
            state.evidenceConnections,
            fromEvidenceId,
            toEvidenceId,
            hypothesisNote,
        );
        if (!res.added) {
            return { added: false, reason: res.reason };
        }
        playSfx('ui_click');
        set({
            evidenceConnections: res.connections,
            toastMessage: 'Hypothesis link pinned on Evidence Board',
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return { added: true };
    },

    removeEvidenceConnection: (connectionId) => {
        const next = removeEvidenceHypothesisConnection(get().evidenceConnections, connectionId);
        set({ evidenceConnections: next });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    addInvestigationNote: (caseId, title, body) => {
        const res = addPersonalInvestigationNote(get().investigationNotes, caseId, title, body);
        if (!res.added) return false;
        playSfx('ui_click');
        set({
            investigationNotes: res.notes,
            toastMessage: 'Investigation note saved',
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return true;
    },

    unlockSkill: (skillId) => {
        const state = get();
        const skill = SKILLS_BY_ID[skillId];
        if (!skill) return { unlocked: false, reason: 'Unknown skill.' };

        const evaluation = evaluateSkillNode(
            skill,
            state.career,
            state.level,
            state.skillPoints,
            state.unlockedSkills,
            state.completedMissions,
        );

        if (!evaluation.canUnlock) {
            return {
                unlocked: false,
                reason:
                    evaluation.status === 'unlocked'
                        ? 'Skill already unlocked.'
                        : evaluation.missingSkillPoints > 0
                          ? `Requires ${skill.cost} SP.`
                          : 'Prerequisites not yet met.',
            };
        }

        const nextSkills = [...state.unlockedSkills, skillId];
        const nextSkillPoints = Math.max(0, state.skillPoints - skill.cost);
        const unlockedToolItems = skill.unlockableAbilities
            .map((abId) => SOFTWARE_TOOL_ABILITIES[abId]?.itemId)
            .filter((item): item is ItemId => Boolean(item))
            .map((itemId) => ({ itemId, quantity: 1 }));

        const nextRank = resolveCurrentCareerRankTitle(
            state.career,
            state.level,
            state.completedMissions,
            nextSkills,
        );

        set({
            unlockedSkills: nextSkills,
            skillPoints: nextSkillPoints,
            rank: nextRank,
            toastMessage: `Skill Unlocked: ${skill.name}`,
        });

        if (skill.unlockableAbilities.length > 0 || unlockedToolItems.length > 0) {
            get().grantReward(`skill_${skillId}`, `Skill Unlock: ${skill.name}`, {
                unlockAbilityIds: skill.unlockableAbilities,
                items: unlockedToolItems,
            });
        }

        playSfx('quest_step');
        gameEvents.emit('SKILL_UNLOCKED', {
            skillId,
            abilitiesUnlocked: skill.unlockableAbilities,
        });
        if (nextRank !== state.rank) {
            gameEvents.emit('RANK_PROMOTED', { career: state.career, newRank: nextRank });
        }

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return { unlocked: true };
    },

    setTrackedQuest: (questId) => {
        if (!QUESTS_BY_ID[questId]) return;
        playSfx('ui_click');
        set({
            trackedQuestId: questId,
            toastMessage: `Tracking: ${QUESTS_BY_ID[questId].title}`,
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    grantReward: (txId, source, bundle) => {
        const current = get();
        // Purchased Victor's Electronics workstation peripherals grant real XP bonuses on missions
        const isAssignment =
            txId.startsWith('py_') ||
            txId.startsWith('sec_') ||
            source.toLowerCase().includes('mission') ||
            source.toLowerCase().includes('eco_');
        let bonusXp = 0;
        if (isAssignment && (bundle.xp ?? 0) > 0) {
            if (current.collectedItems.includes('external_mechanical_keyboard')) bonusXp += 10;
            if (current.collectedItems.includes('laptop_ram_thermal_kit')) bonusXp += 15;
            if (
                current.career === 'cybersecurity_engineer' &&
                current.collectedItems.includes('networking_study_kit')
            ) {
                bonusXp += 15;
            }
        }
        const effectiveBundle =
            bonusXp > 0 ? { ...bundle, xp: (bundle.xp ?? 0) + bonusXp } : bundle;

        const res = grantRewardBundle(toRewardTargetState(current), txId, source, effectiveBundle);
        if (!res.applied) return false;

        const creditDelta = Math.max(0, Math.round(effectiveBundle.credits ?? 0));
        const nextEconomy =
            creditDelta > 0
                ? recordMissionRewardCredit(current.economy, {
                      txId,
                      amount: creditDelta,
                      description: `Mission / Quest Reward: ${source}`,
                      day: current.livingWorld.clock.day,
                      worldMinute: getTotalWorldMinutes(current.livingWorld.clock),
                  })
                : current.economy;
        const authoritativeCredits = getAuthoritativePlayerCreditsNc(nextEconomy);

        set({
            level: res.nextState.level,
            xp: res.nextState.xp,
            xpToNext: res.nextState.xpToNext,
            totalXp: res.nextState.totalXp,
            rank: res.nextState.rank,
            skillPoints: res.nextState.skillPoints,
            credits: authoritativeCredits,
            economy: nextEconomy,
            unlockedAbilities: res.nextState.unlockedAbilities,
            unlockedMissions: res.nextState.unlockedMissions,
            questStates: res.nextState.questStates,
            inventory: res.nextState.inventory,
            collectedItems: res.nextState.collectedItems,
            collectedEvidence: res.nextState.collectedEvidence,
            reputation: res.nextState.reputation,
            storyProgress: res.nextState.storyProgress,
            rewardTransactions: res.nextState.rewardTransactions,
            toastMessage: res.notifications[0] ?? current.toastMessage,
        });

        gameEvents.emit('REWARD_GRANTED', {
            txId,
            xp: bundle.xp ?? 0,
            credits: bundle.credits ?? 0,
            skillPoints: res.skillPointsAwarded,
        });

        if (res.levelsGained > 0) {
            playSfx('level_up');
            gameEvents.emit('LEVEL_UP', {
                previousLevel: res.previousLevel,
                newLevel: res.newLevel,
                skillPointsAwarded: res.skillPointsAwarded,
            });
        }
        if (res.rankPromoted) {
            gameEvents.emit('RANK_PROMOTED', {
                career: current.career,
                newRank: res.nextState.rank,
            });
        }

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return true;
    },

    discoverNpc: (npcId) => {
        const state = get();
        if (!WORLD_NPCS[npcId] || state.knownNpcIds.includes(npcId)) return;
        set({ knownNpcIds: [...state.knownNpcIds, npcId] });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    interactWithNpc: (npcId) => {
        const npc = WORLD_NPCS[npcId];
        if (!npc) return;

        get().discoverNpc(npcId);
        gameEvents.emit('NPC_INTERACTED', { npcId, mapId: get().currentMap });

        const ctx = buildEvalContext(get());
        let chosenDialogueId = npc.defaultDialogueId;

        if (npc.conditionalDialogues) {
            for (const branch of npc.conditionalDialogues) {
                const {
                    career,
                    completedObjectives,
                    missingObjectives,
                    collectedItems,
                    discoveredLocations,
                    requiredFlags,
                    forbiddenFlags,
                    selectedChoices,
                } = branch.condition;
                let matches = true;
                if (career && career !== ctx.career) matches = false;
                if (completedObjectives?.some((o) => !ctx.completedObjectives.includes(o)))
                    matches = false;
                if (missingObjectives?.some((o) => ctx.completedObjectives.includes(o)))
                    matches = false;
                if (collectedItems?.some((i) => !ctx.collectedItems.includes(i))) matches = false;
                if (discoveredLocations?.some((m) => !ctx.discoveredLocations.includes(m)))
                    matches = false;
                if (requiredFlags?.some((f) => !ctx.storyProgress[f])) matches = false;
                if (forbiddenFlags?.some((f) => ctx.storyProgress[f])) matches = false;
                if (selectedChoices?.some((c) => !ctx.selectedChoices.includes(c))) matches = false;

                if (matches) {
                    chosenDialogueId = branch.dialogueId;
                    break;
                }
            }
        }

        const sequence = WORLD_DIALOGUES[chosenDialogueId];
        if (sequence) {
            get().startDialogue(sequence);
        }
    },

    interactWithWorkstation: (mapId) => {
        const state = get();
        if (mapId === 'novabank') {
            get().completeObjective('eco001_visit_novabank');
            get().openWorkstation('ws_novabank_kiosk');
            return;
        }
        const careerDef = CAREERS[state.career];

        if (!state.completedObjectives.includes('speak_to_colleague')) {
            get().startDialogue(WORLD_DIALOGUES.workstation_wait_colleague);
            return;
        }

        const missionId: MissionId | null =
            mapId === 'engineering_dept'
                ? 'py_001'
                : mapId === 'security_dept' || mapId === 'forensics_lab'
                  ? 'sec_001'
                  : null;
        const workstationId: WorkstationId =
            mapId === 'security_dept' || mapId === 'forensics_lab'
                ? 'ws_security_a2'
                : 'ws_engineering_b2';

        if (missionId && !state.unlockedMissions.includes(missionId)) {
            set({ unlockedMissions: [...state.unlockedMissions, missionId] });
            if (missionId === 'py_001' || missionId === 'sec_001') {
                emitMvpMetric('first_mission_started', {
                    metricsEnabled: state.settings.metricsEnabled,
                    career: state.career,
                    mapId,
                });
            }
        }

        if (mapId === careerDef.departmentMapId) {
            get().completeObjective('locate_assigned_workstation');
            if (missionId === 'py_001') {
                get().collectEvidence('ev_py001_ticket');
                get().completeObjective('py_001_read_ticket');
            } else if (missionId === 'sec_001') {
                get().collectEvidence('ev_sec001_brief');
                get().completeObjective('sec_001_read_assignment');
            }
        }

        gameEvents.emit('WORKSTATION_INTERACTED', {
            mapId,
            career: state.career,
            missionId,
        });

        get().openWorkstation(workstationId);
    },

    openWorkstation: (workstationId) => {
        const state = get();
        const access = WorkstationManager.checkAccess(
            workstationId,
            state.career,
            state.completedObjectives,
        );
        if (!access.allowed) {
            if (access.blockedDialogueId && WORLD_DIALOGUES[access.blockedDialogueId]) {
                get().startDialogue(WORLD_DIALOGUES[access.blockedDialogueId]);
            } else if (access.reason) {
                set({ toastMessage: access.reason });
            }
            return false;
        }

        const ws = WORKSTATIONS[workstationId];
        const restoredApps = state.lastOpenAppsByWorkstation[workstationId] ?? ws.defaultOpenApps;

        playSfx('ui_click');
        set({
            activeWorkstationId: workstationId,
            activeOverlay: 'trace_os',
        });

        if (workstationId === 'ws_engineering_b2') {
            get().pushNotification({
                dedupeKey: 'ws_assign_py001',
                category: 'assignment',
                title: 'New Ticket: PY-001 — The Broken Routine',
                body: 'Adrian Cole & Maya Chen assigned report.py and transactions.csv.',
            });
        } else if (workstationId === 'ws_security_a2') {
            get().pushNotification({
                dedupeKey: 'ws_assign_sec001',
                category: 'assignment',
                title: 'New Incident: SEC-001 — The Midnight Login',
                body: 'Elena Ward assigned synthetic authentication telemetry for triage.',
            });
        }

        gameEvents.emit('WORKSTATION_OPENED', {
            workstationId,
            restoredApps,
        });
        return true;
    },

    closeWorkstation: (workstationId, openApps) => {
        const prev = get();
        const nextMap = {
            ...prev.lastOpenAppsByWorkstation,
            [workstationId]: openApps,
        };
        playSfx('ui_click');
        set({
            activeWorkstationId: null,
            activeOverlay: 'none',
            lastOpenAppsByWorkstation: nextMap,
        });
        gameEvents.emit('WORKSTATION_CLOSED', {
            workstationId,
            openApps,
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    openVirtualFile: (path, workstationId) => {
        const state = get();
        const node = VirtualFileSystem.getNode(path, {
            workstationId,
            storyProgress: state.storyProgress,
            fileEdits: state.virtualFileEdits,
        });
        if (!node || node.kind !== 'file') return;

        if (!state.discoveredVirtualFiles.includes(node.path)) {
            set({ discoveredVirtualFiles: [...state.discoveredVirtualFiles, node.path] });
        }

        if (node.evidenceId) {
            get().collectEvidence(node.evidenceId);
        }

        gameEvents.emit('VIRTUAL_FILE_OPENED', {
            path: node.path,
            workstationId,
            evidenceId: node.evidenceId,
        });

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    saveVirtualFileEdit: (path, content, workstationId, quiet = false) => {
        const state = get();
        const node = VirtualFileSystem.getNode(path, {
            workstationId,
            storyProgress: state.storyProgress,
            fileEdits: state.virtualFileEdits,
        });
        if (!node || node.kind !== 'file' || node.readOnly) return;

        // Immediately invalidate stale test results if player changed code since last passing test.
        const matchingExercise = getPythonExerciseByFilePath(node.path);
        const nextExercises = { ...state.pythonExercises };
        if (matchingExercise) {
            const prevEx = nextExercises[matchingExercise.exerciseId];
            if (prevEx && prevEx.validationStatus === 'passed') {
                const codeHash = hashPythonSource(content);
                if (prevEx.validatedCodeHash !== codeHash) {
                    nextExercises[matchingExercise.exerciseId] = {
                        ...prevEx,
                        validationStatus: 'stale',
                    };
                }
            }
        }

        set({
            virtualFileEdits: {
                ...state.virtualFileEdits,
                [node.path]: content,
            },
            pythonExercises: nextExercises,
            toastMessage: quiet ? state.toastMessage : `Saved ${node.name}`,
        });
        if (!quiet) {
            get().pushNotification({
                dedupeKey: `file_saved_${node.path}_${content.length}`,
                category: 'file',
                title: 'Virtual File Saved',
                body: `Saved edits to ${node.path} in local workspace.`,
            });
        }
        gameEvents.emit('VIRTUAL_FILE_SAVED', { path: node.path, workstationId });

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    resetVirtualFileEdit: (path) => {
        const nextEdits = { ...get().virtualFileEdits };
        delete nextEdits[path];
        const matchingExercise = getPythonExerciseByFilePath(path);
        const nextExercises = { ...get().pythonExercises };
        if (matchingExercise && nextExercises[matchingExercise.exerciseId]) {
            const prevEx = nextExercises[matchingExercise.exerciseId];
            nextExercises[matchingExercise.exerciseId] = {
                ...prevEx,
                validationStatus: 'untested',
                validatedCodeHash: null,
                validatedSourceSnapshot: null,
            };
        }
        set({
            virtualFileEdits: nextEdits,
            pythonExercises: nextExercises,
            toastMessage: 'Restored original starter code',
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    recordPythonRunResult: (exerciseId, hadError) => {
        const ex = PYTHON_EXERCISES[exerciseId];
        if (!ex) return;
        const state = get();
        if (!state.completedObjectives.includes('py_001_read_ticket')) {
            get().completeObjective('py_001_read_ticket');
        }
        if (hadError) {
            playSfx('ui_click');
        }
    },

    setExerciseTestResult: (exerciseId, sourceCode, summary) => {
        const ex = PYTHON_EXERCISES[exerciseId];
        if (!ex) return;
        const state = get();
        const existing = state.pythonExercises[exerciseId];
        const nextRecord: PythonExerciseProgressRecord = {
            exerciseId,
            missionId: ex.missionId,
            validationStatus: summary.allPassed ? 'passed' : 'failed',
            validatedCodeHash: summary.allPassed ? summary.codeHash : null,
            validatedSourceSnapshot: summary.allPassed ? sourceCode : null,
            lastTestSummary: summary,
            submittedAt: existing?.submittedAt ?? null,
            unlockedHintLevel: existing?.unlockedHintLevel ?? 0,
        };

        set({
            pythonExercises: {
                ...state.pythonExercises,
                [exerciseId]: nextRecord,
            },
            virtualFileEdits: {
                ...state.virtualFileEdits,
                [ex.entryFilePath]: sourceCode,
            },
        });

        if (summary.allPassed) {
            playSfx('quest_step');
            if (ex.missionId === 'py_001') {
                get().completeObjective('py_001_repair_script');
                get().completeObjective('py_001_validate_report');
            } else if (ex.missionId === 'py_002') {
                get().completeObjective('py_002_build_validator');
                get().completeObjective('py_002_validate_tests');
            } else if (ex.missionId === 'py_003') {
                get().completeObjective('py_003_build_comparator');
                get().completeObjective('py_003_validate_tests');
            }
            gameEvents.emit('PYTHON_TESTS_PASSED', {
                exerciseId,
                missionId: ex.missionId,
                codeHash: summary.codeHash,
            });
            get().pushNotification({
                dedupeKey: `tests_passed_${exerciseId}_${summary.codeHash}`,
                category: 'assignment',
                title: `${ex.code} Tests Passed`,
                body: 'All behavioural assertions succeeded. Submit your verified assignment in Work Portal.',
            });
        }

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    invalidateExerciseValidation: (filePath, nextCode) => {
        const ex = getPythonExerciseByFilePath(filePath);
        if (!ex) return;
        const state = get();
        const existing = state.pythonExercises[ex.exerciseId];
        if (!existing || existing.validationStatus !== 'passed') return;
        const nextHash = hashPythonSource(nextCode);
        if (existing.validatedCodeHash === nextHash) return;

        set({
            pythonExercises: {
                ...state.pythonExercises,
                [ex.exerciseId]: {
                    ...existing,
                    validationStatus: 'stale',
                },
            },
        });
    },

    unlockMentorHint: (exerciseId, level) => {
        const ex = PYTHON_EXERCISES[exerciseId];
        if (!ex) return;
        const state = get();
        const existing = state.pythonExercises[exerciseId] ?? {
            exerciseId,
            missionId: ex.missionId,
            validationStatus: 'untested' as const,
            validatedCodeHash: null,
            validatedSourceSnapshot: null,
            lastTestSummary: null,
            submittedAt: null,
            unlockedHintLevel: 0,
        };
        const clamped = Math.max(existing.unlockedHintLevel, Math.min(5, level));
        set({
            pythonExercises: {
                ...state.pythonExercises,
                [exerciseId]: {
                    ...existing,
                    unlockedHintLevel: clamped,
                },
            },
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    submitPythonExercise: (missionId) => {
        const ex = PYTHON_EXERCISE_BY_MISSION[missionId];
        if (!ex) {
            return {
                submitted: false,
                reason: 'No executable Python exercise found for this mission.',
            };
        }
        const state = get();
        if (state.submittedMissions.includes(missionId)) {
            return { submitted: false, reason: `${ex.code} has already been submitted.` };
        }

        const currentCode =
            state.virtualFileEdits[ex.entryFilePath] ?? ex.starterFiles[ex.entryFilePath] ?? '';
        const currentHash = hashPythonSource(currentCode);
        const progress = state.pythonExercises[ex.exerciseId];
        if (!progress || progress.validationStatus !== 'passed') {
            return {
                submitted: false,
                reason:
                    progress?.validationStatus === 'stale'
                        ? 'Code changed after tests passed. Re-run Code Studio behavioural tests before submitting.'
                        : 'Run and pass all Code Studio behavioural tests before submitting this assignment.',
            };
        }
        if (progress.validatedCodeHash !== currentHash) {
            set({
                pythonExercises: {
                    ...state.pythonExercises,
                    [ex.exerciseId]: {
                        ...progress,
                        validationStatus: 'stale',
                    },
                },
            });
            return {
                submitted: false,
                reason: 'Code snapshot differs from tested implementation. Re-run tests in Code Studio.',
            };
        }

        const nowIso = new Date().toISOString();
        const toolDef = SOFTWARE_TOOL_DEFINITIONS[ex.softwareToolId];
        const nextTools = { ...state.softwareTools };
        if (toolDef) {
            const toolRecord: UnlockedSoftwareToolRecord = {
                toolId: toolDef.toolId,
                itemId: toolDef.itemId,
                name: toolDef.name,
                description: toolDef.description,
                sourceMissionId: missionId,
                version: toolDef.version,
                capabilityId: toolDef.capabilityId,
                inputSchema: toolDef.inputSchema,
                outputSchema: toolDef.outputSchema,
                entryFunctionName: toolDef.entryFunctionName,
                sourceSnapshot: progress.validatedSourceSnapshot ?? currentCode,
                validationStatus: 'validated',
                unlockedAt: nowIso,
            };
            nextTools[toolDef.toolId] = toolRecord;
        }

        set({
            submittedMissions: [...state.submittedMissions, missionId],
            completedMissions: state.completedMissions.includes(missionId)
                ? state.completedMissions
                : [...state.completedMissions, missionId],
            questStates: {
                ...state.questStates,
                [missionId]: 'completed',
            },
            softwareTools: nextTools,
            pythonExercises: {
                ...state.pythonExercises,
                [ex.exerciseId]: {
                    ...progress,
                    submittedAt: nowIso,
                },
            },
        });

        for (const objId of ex.submitObjectivesToComplete) {
            get().completeObjective(objId);
        }

        get().grantReward(`tx_submit_${missionId}`, `${ex.code}: ${ex.title}`, ex.rewards);

        // Keep legacy-style clean archive edit aligned with player employeeId if needed.
        if (
            missionId === 'py_001' &&
            state.employeeId &&
            state.employeeId !== DEFAULT_EMPLOYEE_ID
        ) {
            set({
                virtualFileEdits: {
                    ...get().virtualFileEdits,
                    '/home/intern/archive/mirror_0172.json': JSON.stringify(
                        {
                            subject: state.employeeId,
                            status: 'ACTIVE',
                            observation: 'INITIALIZED',
                            project: 'MIRROR',
                            created_at: '2029-04-17',
                        },
                        null,
                        2,
                    ),
                },
            });
        }

        // Track next unlocked career assignment automatically so HUD updates smoothly.
        const unlockedNext = ex.rewards.unlockQuestIds?.[0];
        if (unlockedNext) {
            set({
                trackedQuestId: unlockedNext,
                questStates: {
                    ...get().questStates,
                    [unlockedNext]: 'active',
                },
            });
        }

        if (missionId === 'py_001') {
            emitMvpMetric('first_mission_completed', {
                metricsEnabled: get().settings.metricsEnabled,
                career: get().career,
                mapId: get().currentMap,
            });
        }
        if (missionId === 'py_003') {
            set({
                storyProgress: {
                    ...get().storyProgress,
                    completedAlphaCampaign: true,
                },
            });
            emitMvpMetric('campaign_completed', {
                metricsEnabled: get().settings.metricsEnabled,
                career: get().career,
                mapId: get().currentMap,
            });
            get().pushNotification({
                dedupeKey: 'alpha_cliffhanger_n',
                category: 'message',
                title: 'Encrypted Transmission from N',
                body: 'Convergence detected across 2029-04-17 Building B logs. Open Alpha Debrief or Messages.',
            });
        }

        playSfx('pickup');
        if (toolDef) {
            gameEvents.emit('TOOL_UNLOCKED', { toolId: toolDef.toolId, itemId: toolDef.itemId });
            get().pushNotification({
                dedupeKey: `tool_unlocked_${toolDef.toolId}`,
                category: 'assignment',
                title: `Software Unlocked: ${toolDef.name}`,
                body: `Available now inside TRACE OS Toolbox & Inventory.`,
            });
        }
        gameEvents.emit('EXERCISE_SUBMITTED', {
            missionId,
            toolId: toolDef?.toolId ?? '',
        });
        set({ toastMessage: `${ex.code} Submitted • +${ex.rewards.xp ?? 0} XP` });

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set, missionId === 'py_003');

        return {
            submitted: true,
            rewardsSummary: `+${ex.rewards.xp ?? 0} XP • +${ex.rewards.credits ?? 0} Credits • Unlocked ${toolDef?.name ?? 'Software Tool'}`,
            storyRevealTitle: ex.storyRevealTitle,
        };
    },

    recordToolExecution: (toolId, summary) => {
        const existing = get().softwareTools[toolId];
        if (!existing) return;
        set({
            softwareTools: {
                ...get().softwareTools,
                [toolId]: {
                    ...existing,
                    lastRunSummary: summary,
                },
            },
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    saveTimelineAnnotation: (incidentId, eventId, note) => {
        const spec = SECURITY_INCIDENT_SPECS[incidentId];
        if (!spec) return;
        const state = get();
        const prev = state.securityIncidents[incidentId] ?? {
            incidentId,
            missionId: spec.missionId,
            state: spec.initialState,
            selectedHypothesisId: null,
            supportingEvidenceIds: [],
            contradictoryEvidenceIds: [],
            deductionPassed: false,
            deductionFeedback: null,
            remediationPassed: false,
            recommendedControls: [],
            timelineAnnotations: {},
            report: null,
            unlockedHintLevel: 0,
            submittedAt: null,
        };
        const updated: SecurityIncidentProgressRecord = {
            ...prev,
            timelineAnnotations: {
                ...prev.timelineAnnotations,
                [eventId]: {
                    eventId,
                    note: note.trim(),
                    updatedAt: new Date().toISOString(),
                },
            },
        };
        set({
            securityIncidents: {
                ...state.securityIncidents,
                [incidentId]: updated,
            },
            toastMessage: 'Timeline annotation saved',
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    validateIncidentDeduction: (
        incidentId,
        selectedHypothesisId,
        supportingEvidenceIds,
        contradictoryEvidenceIds,
    ) => {
        const spec = SECURITY_INCIDENT_SPECS[incidentId];
        if (!spec) {
            return {
                valid: false,
                status: 'incomplete',
                feedback: 'Unknown security incident.',
                missingEvidenceIds: [],
            };
        }

        const state = get();
        const collectedIds = state.collectedEvidence.map((e) => e.evidenceId);
        const result = DeductionEngine.validateHypothesis(spec.hypotheses, {
            selectedHypothesisId,
            supportingEvidenceIds,
            contradictoryEvidenceIds,
            collectedEvidenceIds: collectedIds,
            evidenceLinksCount: state.evidenceConnections.length,
        });

        const prev = state.securityIncidents[incidentId] ?? {
            incidentId,
            missionId: spec.missionId,
            state: spec.initialState,
            selectedHypothesisId: null,
            supportingEvidenceIds: [],
            contradictoryEvidenceIds: [],
            deductionPassed: false,
            deductionFeedback: null,
            remediationPassed: false,
            recommendedControls: [],
            timelineAnnotations: {},
            report: null,
            unlockedHintLevel: 0,
            submittedAt: null,
        };

        const needsRem = Boolean(
            spec.requiresPolicyRemediation || spec.requiresNetworkSegmentation,
        );
        const nextIncState = IncidentManager.deriveIncidentState({
            hasOpenedIncident: true,
            collectedEvidenceCount: spec.requiredEvidenceIds.filter((id) =>
                collectedIds.includes(id),
            ).length,
            requiredEvidenceCount: spec.requiredEvidenceIds.length,
            deductionPassed: result.valid,
            remediationPassed: prev.remediationPassed,
            needsRemediation: needsRem,
            submittedAt: prev.submittedAt,
        });

        set({
            securityIncidents: {
                ...state.securityIncidents,
                [incidentId]: {
                    ...prev,
                    state: nextIncState,
                    selectedHypothesisId,
                    supportingEvidenceIds,
                    contradictoryEvidenceIds,
                    deductionPassed: result.valid,
                    deductionFeedback: result.feedback,
                },
            },
        });

        if (result.valid) {
            playSfx('quest_step');
            if (spec.missionId === 'sec_001') {
                get().completeObjective('sec_001_inspect_evidence');
                get().completeObjective('sec_001_establish_conclusion');
            } else if (spec.missionId === 'sec_002') {
                get().completeObjective('sec_002_inspect_policy');
            } else if (spec.missionId === 'sec_003') {
                get().completeObjective('sec_003_inspect_topology');
            }
        } else {
            playSfx('ui_click');
        }

        gameEvents.emit('SECURITY_DEDUCTION_VALIDATED', {
            incidentId,
            missionId: spec.missionId,
            valid: result.valid,
        });

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return result;
    },

    updateRbacPolicyRule: (ruleId, enforceOwnership, allowedRoles) => {
        const state = get();
        const nextOverrides = {
            ...state.rbacPolicyOverrides,
            [ruleId]: { ruleId, enforceOwnership, allowedRoles },
        };
        set({ rbacPolicyOverrides: nextOverrides });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    verifySec002RegressionTests: () => {
        const state = get();
        const effectiveRules = SEC_002_INITIAL_RBAC_RULES.map((rule) => {
            const ov = state.rbacPolicyOverrides[rule.ruleId];
            return ov
                ? {
                      ...rule,
                      enforceOwnership: ov.enforceOwnership,
                      allowedRoles: ov.allowedRoles,
                  }
                : rule;
        });

        const regResult = SecuritySimulationEngine.runRbacRegressionTests(
            effectiveRules,
            SEC_002_REGRESSION_TESTS,
        );

        const prev = state.securityIncidents.inc_sec_002 ?? {
            incidentId: 'inc_sec_002',
            missionId: 'sec_002' as const,
            state: 'investigation_in_progress' as const,
            selectedHypothesisId: null,
            supportingEvidenceIds: [],
            contradictoryEvidenceIds: [],
            deductionPassed: false,
            deductionFeedback: null,
            remediationPassed: false,
            recommendedControls: [],
            timelineAnnotations: {},
            report: null,
            unlockedHintLevel: 0,
            submittedAt: null,
        };

        set({
            securityIncidents: {
                ...state.securityIncidents,
                inc_sec_002: {
                    ...prev,
                    remediationPassed: regResult.allPassed,
                },
            },
        });

        if (regResult.allPassed) {
            playSfx('quest_step');
            get().completeObjective('sec_002_fix_rbac');
            gameEvents.emit('SECURITY_REMEDIATION_VERIFIED', {
                incidentId: 'inc_sec_002',
                missionId: 'sec_002',
            });
        }

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return regResult;
    },

    updateFirewallRule: (ruleId, action) => {
        const state = get();
        set({
            firewallRuleOverrides: {
                ...state.firewallRuleOverrides,
                [ruleId]: { ruleId, action },
            },
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    verifySec003Segmentation: () => {
        const state = get();
        const effectiveRules = SEC_003_INITIAL_FIREWALL_RULES.map((rule) => {
            const ov = state.firewallRuleOverrides[rule.id];
            return ov ? { ...rule, action: ov.action } : rule;
        });

        const simResult = SecuritySimulationEngine.evaluateNetworkSegmentation(
            SEC_003_TOPOLOGY_NODES,
            effectiveRules,
        );

        const prev = state.securityIncidents.inc_sec_003 ?? {
            incidentId: 'inc_sec_003',
            missionId: 'sec_003' as const,
            state: 'investigation_in_progress' as const,
            selectedHypothesisId: null,
            supportingEvidenceIds: [],
            contradictoryEvidenceIds: [],
            deductionPassed: false,
            deductionFeedback: null,
            remediationPassed: false,
            recommendedControls: [],
            timelineAnnotations: {},
            report: null,
            unlockedHintLevel: 0,
            submittedAt: null,
        };

        set({
            securityIncidents: {
                ...state.securityIncidents,
                inc_sec_003: {
                    ...prev,
                    remediationPassed: simResult.allPassed,
                },
            },
        });

        if (simResult.allPassed) {
            playSfx('quest_step');
            get().completeObjective('sec_003_segment_firewall');
            gameEvents.emit('SECURITY_REMEDIATION_VERIFIED', {
                incidentId: 'inc_sec_003',
                missionId: 'sec_003',
            });
        }

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return simResult;
    },

    recordDetectionExerciseResult: (exerciseId, result) => {
        const state = get();
        set({
            detectionProgress: {
                ...state.detectionProgress,
                [exerciseId]: {
                    exerciseId,
                    passed: result.passed,
                    truePositives: result.truePositives,
                    falsePositives: result.falsePositives,
                    falseNegatives: result.falseNegatives,
                    lastEvaluatedAt: new Date().toISOString(),
                },
            },
        });
        if (result.passed) playSfx('quest_step');
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    unlockSecurityHint: (incidentId, level) => {
        const spec = SECURITY_INCIDENT_SPECS[incidentId];
        if (!spec) return;
        const state = get();
        const prev = state.securityIncidents[incidentId] ?? {
            incidentId,
            missionId: spec.missionId,
            state: spec.initialState,
            selectedHypothesisId: null,
            supportingEvidenceIds: [],
            contradictoryEvidenceIds: [],
            deductionPassed: false,
            deductionFeedback: null,
            remediationPassed: false,
            recommendedControls: [],
            timelineAnnotations: {},
            report: null,
            unlockedHintLevel: 0,
            submittedAt: null,
        };
        set({
            securityIncidents: {
                ...state.securityIncidents,
                [incidentId]: {
                    ...prev,
                    unlockedHintLevel: Math.max(prev.unlockedHintLevel, Math.min(5, level)),
                },
            },
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    submitSecurityIncidentReport: (incidentId, reportDraft) => {
        const spec = SECURITY_INCIDENT_SPECS[incidentId];
        if (!spec) {
            return { submitted: false, reason: 'Unknown incident definition.' };
        }
        const state = get();
        if (state.submittedMissions.includes(spec.missionId)) {
            return { submitted: false, reason: `${spec.code} report has already been submitted.` };
        }

        const progress = state.securityIncidents[incidentId];
        const validation = IncidentManager.validateIncidentReport(
            spec,
            reportDraft,
            Boolean(progress?.deductionPassed),
            Boolean(progress?.remediationPassed),
        );
        if (!validation.readyToSubmit) {
            return { submitted: false, reason: validation.reasons[0] };
        }

        const nowIso = new Date().toISOString();
        const fullReport: IncidentReportRecord = {
            ...reportDraft,
            incidentId,
            missionId: spec.missionId,
            submittedAt: nowIso,
        };

        const toolDef = SECURITY_TOOL_DEFINITIONS[spec.softwareToolId];
        const nextTools = { ...state.softwareTools };
        if (toolDef) {
            nextTools[toolDef.toolId] = {
                toolId: toolDef.toolId,
                itemId: toolDef.itemId,
                name: toolDef.name,
                description: toolDef.description,
                sourceMissionId: spec.missionId,
                version: toolDef.version,
                capabilityId: toolDef.toolId,
                inputSchema: toolDef.inputSchema,
                outputSchema: toolDef.outputSchema,
                entryFunctionName: 'security_simulation',
                sourceSnapshot: `# Deterministic Security Tool: ${toolDef.name} (v${toolDef.version})\n# Source Mission: ${spec.code}\n`,
                validationStatus: 'validated',
                unlockedAt: nowIso,
            };
        }

        set({
            submittedMissions: [...state.submittedMissions, spec.missionId],
            completedMissions: state.completedMissions.includes(spec.missionId)
                ? state.completedMissions
                : [...state.completedMissions, spec.missionId],
            questStates: {
                ...state.questStates,
                [spec.missionId]: 'completed',
            },
            softwareTools: nextTools,
            securityIncidents: {
                ...state.securityIncidents,
                [incidentId]: {
                    ...(progress ?? {
                        incidentId,
                        missionId: spec.missionId,
                        selectedHypothesisId: null,
                        supportingEvidenceIds: [],
                        contradictoryEvidenceIds: [],
                        deductionPassed: true,
                        deductionFeedback: null,
                        remediationPassed: true,
                        recommendedControls: reportDraft.recommendedActions,
                        timelineAnnotations: {},
                        unlockedHintLevel: 0,
                    }),
                    state: 'resolved',
                    recommendedControls: reportDraft.recommendedActions,
                    report: fullReport,
                    submittedAt: nowIso,
                },
            },
        });

        for (const objId of spec.submitObjectivesToComplete) {
            get().completeObjective(objId);
        }

        get().grantReward(
            `tx_submit_${spec.missionId}`,
            `${spec.code}: ${spec.title}`,
            spec.rewards,
        );

        const unlockedNext = spec.rewards.unlockQuestIds?.[0];
        if (unlockedNext) {
            set({
                trackedQuestId: unlockedNext,
                questStates: {
                    ...get().questStates,
                    [unlockedNext]: 'active',
                },
            });
        }

        if (spec.missionId === 'sec_001') {
            emitMvpMetric('first_mission_completed', {
                metricsEnabled: get().settings.metricsEnabled,
                career: get().career,
                mapId: get().currentMap,
            });
        }
        if (spec.missionId === 'sec_003') {
            set({
                storyProgress: {
                    ...get().storyProgress,
                    completedAlphaCampaign: true,
                },
            });
            emitMvpMetric('campaign_completed', {
                metricsEnabled: get().settings.metricsEnabled,
                career: get().career,
                mapId: get().currentMap,
            });
            get().pushNotification({
                dedupeKey: 'alpha_cliffhanger_n',
                category: 'message',
                title: 'Encrypted Transmission from N',
                body: 'Convergence detected across 2029-04-17 Building B logs. Open Alpha Debrief or Messages.',
            });
        }

        playSfx('pickup');
        if (toolDef) {
            gameEvents.emit('TOOL_UNLOCKED', { toolId: toolDef.toolId, itemId: toolDef.itemId });
            get().pushNotification({
                dedupeKey: `sec_tool_unlocked_${toolDef.toolId}`,
                category: 'assignment',
                title: `Security Tool Unlocked: ${toolDef.name}`,
                body: 'Available now in TRACE OS Toolbox & Inventory.',
            });
        }
        gameEvents.emit('INCIDENT_SUBMITTED', {
            incidentId,
            missionId: spec.missionId,
            toolId: toolDef?.toolId ?? '',
        });
        set({ toastMessage: `${spec.code} Submitted • +${spec.rewards.xp ?? 0} XP` });

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set, spec.missionId === 'sec_003');

        return {
            submitted: true,
            rewardsSummary: `+${spec.rewards.xp ?? 0} XP • +${spec.rewards.credits ?? 0} Credits • Unlocked ${toolDef?.name ?? 'Security Tool'}`,
            storyRevealTitle: spec.storyRevealTitle,
        };
    },

    recordTerminalCommand: (workstationId, command) => {
        const prev = get().terminalHistoryByWorkstation[workstationId] ?? [];
        const trimmed = command.trim();
        if (!trimmed) return;
        const nextHistory = [...prev, trimmed].slice(-50);
        set({
            terminalHistoryByWorkstation: {
                ...get().terminalHistoryByWorkstation,
                [workstationId]: nextHistory,
            },
        });
        gameEvents.emit('TERMINAL_COMMAND_EXECUTED', { workstationId, command: trimmed });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    replyToTraceOsMessage: (_messageId, replyOpt) => {
        const state = get();
        if (state.repliedMessageIds.includes(replyOpt.id)) return;
        set({ repliedMessageIds: [...state.repliedMessageIds, replyOpt.id] });
        if (replyOpt.setsFlag) {
            set({
                storyProgress: {
                    ...get().storyProgress,
                    [replyOpt.setsFlag]: true,
                },
            });
        }
        if (replyOpt.evidenceId) {
            get().collectEvidence(replyOpt.evidenceId);
        }
        playSfx('dialogue_blip');
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    saveWorkstationNote: (key, content) => {
        set({
            workstationNotes: {
                ...get().workstationNotes,
                [key]: content,
            },
            toastMessage: 'Analyst note saved',
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    pushNotification: (notif) => {
        const state = get();
        if (!state.settings.notificationsEnabled) return;
        if (state.notifications.some((n) => n.dedupeKey === notif.dedupeKey)) return;
        const entry: WorkstationNotification = {
            ...notif,
            id: `notif_${Date.now()}_${state.notifications.length + 1}`,
            createdAt: new Date().toISOString(),
            read: false,
        };
        set({
            notifications: [entry, ...state.notifications].slice(0, 40),
        });
    },

    markNotificationsRead: () => {
        set({
            notifications: get().notifications.map((n) => ({ ...n, read: true })),
        });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    applyEffects: (effects) => {
        if (!effects) return;

        if (effects.setFlags) {
            const nextFlags = { ...get().storyProgress };
            for (const flag of effects.setFlags) {
                if (!nextFlags[flag]) {
                    nextFlags[flag] = true;
                    gameEvents.emit('STORY_FLAG_CHANGED', { flag, value: true });
                }
            }
            set({ storyProgress: nextFlags });
        }

        if (effects.recordChoiceId) {
            const curChoices = get().selectedChoices;
            if (!curChoices.includes(effects.recordChoiceId)) {
                set({ selectedChoices: [...curChoices, effects.recordChoiceId] });
            }
        }

        if (effects.discoverNpcs) {
            for (const npcId of effects.discoverNpcs) {
                get().discoverNpc(npcId);
            }
        }

        if (effects.addObservations) {
            for (const obsId of effects.addObservations) {
                get().addObservation(obsId);
            }
        }

        if (effects.grantEvidence) {
            for (const evId of effects.grantEvidence) {
                get().collectEvidence(evId);
            }
        }

        if (effects.grantItems) {
            for (const itemId of effects.grantItems) {
                get().collectItem(itemId);
            }
        }

        if (effects.unlockMissions) {
            const curMissions = get().unlockedMissions;
            const nextStates = { ...get().questStates };
            const toAdd = effects.unlockMissions.filter((m) => !curMissions.includes(m));
            for (const mId of effects.unlockMissions) {
                if (!nextStates[mId] || nextStates[mId] === 'locked') {
                    nextStates[mId] = 'active';
                }
            }
            set({
                unlockedMissions: toAdd.length > 0 ? [...curMissions, ...toAdd] : curMissions,
                questStates: nextStates,
            });
        }

        if (effects.unlockQuests) {
            const nextStates = { ...get().questStates };
            for (const qId of effects.unlockQuests) {
                if (!nextStates[qId] || nextStates[qId] === 'locked') {
                    nextStates[qId] = 'available';
                }
            }
            set({ questStates: nextStates });
        }

        if (effects.rewardBundle && effects.rewardTxId) {
            get().grantReward(effects.rewardTxId, effects.rewardTxId, effects.rewardBundle);
        }

        if (effects.completeObjectives) {
            for (const objId of effects.completeObjectives) {
                get().completeObjective(objId);
            }
        }

        if (effects.sleepToMorning) {
            get().sleepUntilMorning();
        }

        if (effects.openCitizenChat) {
            const targetCitizen = effects.openCitizenChat;
            queueMicrotask(() => {
                get().openCitizenChat(targetCitizen);
            });
        }

        if (effects.openShop) {
            const targetShop = effects.openShop;
            queueMicrotask(() => {
                get().openShopModal(targetShop);
            });
        }

        if (effects.openNovaBank) {
            queueMicrotask(() => {
                get().openNovaBankWorkstation();
            });
        }

        if (effects.resolveEco003) {
            set({
                economy: {
                    ...get().economy,
                    eco003DiscrepancyResolved: true,
                },
            });
        }

        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
    },

    startDialogue: (sequence, onComplete) => {
        const ctx = buildEvalContext(get());
        const startId = resolveStartNodeId(sequence, ctx);
        const startNode = sequence.nodes[startId];
        if (!startNode) return;

        playSfx('dialogue_blip');
        set({
            activeOverlay: 'dialogue',
            activeDialogue: sequence,
            currentDialogueNodeId: startId,
            dialogueOnCompleteCallback: onComplete ?? null,
        });
        gameEvents.emit('DIALOGUE_STARTED', {
            dialogueId: sequence.id,
            speaker: startNode.speaker,
        });
        get().applyEffects(startNode.effects);
    },

    advanceDialogue: () => {
        const state = get();
        if (!state.activeDialogue || !state.currentDialogueNodeId) return;
        const node = state.activeDialogue.nodes[state.currentDialogueNodeId];
        if (!node) {
            get().closeOverlay();
            return;
        }

        const ctx = buildEvalContext(state);
        const availableChoices = resolveNodeChoices(node, ctx);
        if (availableChoices.length > 0) {
            return;
        }

        const nextId = resolveNextNodeId(state.activeDialogue, node, ctx);
        if (nextId) {
            const nextNode = state.activeDialogue.nodes[nextId];
            playSfx('dialogue_blip');
            set({ currentDialogueNodeId: nextId });
            get().applyEffects(nextNode.effects);
            return;
        }

        const finishedId = state.activeDialogue.id;
        const cb = state.dialogueOnCompleteCallback;
        set({
            activeOverlay: 'none',
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
        });
        gameEvents.emit('DIALOGUE_COMPLETED', { dialogueId: finishedId });
        cb?.();
    },

    selectDialogueChoice: (choice) => {
        const state = get();
        if (!state.activeDialogue) return;
        playSfx('dialogue_blip');

        if (choice.effects) {
            get().applyEffects(choice.effects);
        }

        if (choice.nextNodeId && state.activeDialogue.nodes[choice.nextNodeId]) {
            const nextNode = state.activeDialogue.nodes[choice.nextNodeId];
            set({ currentDialogueNodeId: choice.nextNodeId });
            get().applyEffects(nextNode.effects);
            return;
        }

        const finishedId = state.activeDialogue.id;
        const cb = state.dialogueOnCompleteCallback;
        set({
            activeOverlay: 'none',
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
        });
        gameEvents.emit('DIALOGUE_COMPLETED', { dialogueId: finishedId });
        cb?.();
    },

    setOverlay: (overlay) => {
        playSfx('ui_click');
        set({ activeOverlay: overlay });
        if (overlay === 'settings' && get().screen === 'playing') {
            const saved = toSavePayload(get());
            writeScopedCache(get(), saved);
            scheduleCloudCheckpointSync(get, set, true);
        }
    },

    toggleOverlay: (overlay) => {
        const current = get().activeOverlay;
        if (
            current === 'dialogue' ||
            current === 'messages' ||
            current === 'workstation_brief' ||
            current === 'chapter_complete'
        ) {
            return;
        }
        playSfx('ui_click');
        const nextOverlay = current === overlay ? 'none' : overlay;
        set({ activeOverlay: nextOverlay });
        if (nextOverlay === 'settings' && get().screen === 'playing') {
            const saved = toSavePayload(get());
            writeScopedCache(get(), saved);
            scheduleCloudCheckpointSync(get, set, true);
        }
    },

    closeOverlay: () => {
        const state = get();
        const cb = state.activeOverlay === 'dialogue' ? state.dialogueOnCompleteCallback : null;
        const finishedId = state.activeOverlay === 'dialogue' ? state.activeDialogue?.id : null;
        playSfx('ui_click');
        set({
            activeOverlay: 'none',
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
        });
        if (finishedId) {
            gameEvents.emit('DIALOGUE_COMPLETED', { dialogueId: finishedId });
        }
        cb?.();
    },

    setInteractionPrompt: (prompt) => {
        const prev = get().interactionPrompt;
        if (
            prev?.targetId === prompt?.targetId &&
            prev?.label === prompt?.label &&
            prev?.worldX === prompt?.worldX &&
            prev?.worldY === prompt?.worldY
        ) {
            return;
        }
        set({ interactionPrompt: prompt });
    },

    showToast: (message) => set({ toastMessage: message }),
    clearToast: () => set({ toastMessage: null }),

    updateSettings: (partial) => {
        const next = { ...get().settings, ...partial };
        writeSettings(next);
        set({ settings: next });
        syncAmbienceSettings();
        if (get().authUser) {
            void syncPreferencesToCloud(next);
        }
    },

    saveNow: () => {
        const state = get();
        const saved = toSavePayload(state);
        const ok = writeScopedCache(state, saved);
        if (ok) {
            playSfx('ui_click');
            set({
                savedPreview: saved,
                toastMessage:
                    state.authUser && state.activeCloudCharacterId
                        ? 'Synchronizing save to cloud...'
                        : 'Progress saved locally',
            });
            scheduleCloudCheckpointSync(get, set, true);
        }
        return ok;
    },

    tickLivingWorld: (deltaMinutes = 1) => {
        const state = get();
        if (state.screen !== 'playing' || state.livingWorld.clock.paused) return;

        const preset = state.settings.livingWorldPreset ?? 'balanced';
        const aiEnabled = state.settings.aiInferenceEnabled !== false;
        const budget = state.settings.lowResourceMode
            ? 0
            : (state.settings.backgroundDecisionBudget ?? 2);

        const { nextState, queuedDecisionCitizenId } = stepLivingWorldMinutes(
            state.livingWorld,
            deltaMinutes,
            {
                preset,
                aiEnabled,
                backgroundBudgetPerMin: budget,
            },
        );
        const ecoStep = stepEconomySimulation(state.economy, nextState.clock, {
            career: state.career,
            rankTitle: state.rank,
            currentMap: state.currentMap,
            agents: nextState.agents,
        });
        const authoritativeCredits = getAuthoritativePlayerCreditsNc(ecoStep.economy);
        set({
            livingWorld: {
                ...nextState,
                agents: ecoStep.agents,
            },
            economy: ecoStep.economy,
            credits: authoritativeCredits,
            toastMessage: ecoStep.notifications[0] ?? state.toastMessage,
        });
        if (ecoStep.economy.payrollRecords.length > 0) {
            get().completeObjective('eco001_receive_salary');
        }

        if (queuedDecisionCitizenId && aiEnabled && preset !== 'economy') {
            const nowMs = Date.now();
            const agent = nextState.agents[queuedDecisionCitizenId];
            const engine = new AgentDecisionEngine();
            const reqPayload = engine.buildRequest({
                requestId: `bg_${queuedDecisionCitizenId}_${nowMs}`,
                agent,
                clock: nextState.clock,
                priority: 'background',
            });

            // Mark throttle window immediately so concurrent ticks never burst
            set({
                livingWorld: {
                    ...get().livingWorld,
                    lastBackgroundInferenceAtMs: nowMs,
                    recentBackgroundTimestampsMs: [
                        ...get().livingWorld.recentBackgroundTimestampsMs.filter(
                            (t) => nowMs - t < 60_000,
                        ),
                        nowMs,
                    ],
                },
            });

            void fetch('/api/living-world/decide', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    enableAi: true,
                    ...reqPayload,
                }),
            })
                .then((r) => (r.ok ? r.json() : null))
                .then((data) => {
                    if (!data?.proposal) return;
                    const cur = get();
                    const curAgent = cur.livingWorld.agents[queuedDecisionCitizenId];
                    const applied = applyValidatedProposal(
                        curAgent,
                        cur.livingWorld.economy,
                        cur.livingWorld.clock,
                        data.proposal,
                    );
                    const totalMin = getTotalWorldMinutes(cur.livingWorld.clock);
                    const evRes = appendWorldEvent(cur.livingWorld.events, {
                        kind: data.fallbackTriggered ? 'ai_fallback_used' : 'ai_decision_applied',
                        agentId: queuedDecisionCitizenId,
                        title: `${curAgent.name}: ${data.proposal.actionType}`,
                        summary: data.proposal.intent,
                        worldMinute: totalMin,
                        day: cur.livingWorld.clock.day,
                    });
                    set({
                        livingWorld: {
                            ...cur.livingWorld,
                            agents: {
                                ...cur.livingWorld.agents,
                                [queuedDecisionCitizenId]: applied.agent,
                            },
                            economy: applied.ledger,
                            events: evRes.events,
                        },
                    });
                })
                .catch(() => {
                    // Fail silently; simulation continues deterministically
                });
        }
    },

    toggleWorldClockPaused: () => {
        const cur = get().livingWorld;
        const paused = !cur.clock.paused;
        set({
            livingWorld: {
                ...cur,
                clock: {
                    ...cur.clock,
                    paused,
                    lastSimulatedAtIso: new Date().toISOString(),
                },
            },
            toastMessage: paused ? 'World Clock Paused' : 'World Clock Running',
        });
    },

    sleepUntilMorning: () => {
        const state = get();
        const wasPaused = state.livingWorld.clock.paused;
        const deltaMins = computeMinutesUntilMorning(state.livingWorld.clock, 7);
        const workingWorld = wasPaused
            ? {
                  ...state.livingWorld,
                  clock: { ...state.livingWorld.clock, paused: false },
              }
            : state.livingWorld;

        const stepped = stepLivingWorldMinutes(workingWorld, deltaMins, {
            preset: 'economy',
            aiEnabled: false,
        }).nextState;

        const totalMin = getTotalWorldMinutes(stepped.clock);
        const evRes = appendWorldEvent(stepped.events, {
            kind: 'time_advanced',
            title: 'Rested Until Morning',
            summary: `Rested through the night. Now ${formatWorldClock(stepped.clock)}.`,
            worldMinute: totalMin,
            day: stepped.clock.day,
        });

        const ecoStep = stepEconomySimulation(state.economy, stepped.clock, {
            career: state.career,
            rankTitle: state.rank,
            currentMap: state.currentMap,
            agents: stepped.agents,
        });
        const authoritativeCredits = getAuthoritativePlayerCreditsNc(ecoStep.economy);

        set({
            livingWorld: {
                ...stepped,
                agents: ecoStep.agents,
                clock: { ...stepped.clock, paused: wasPaused },
                events: evRes.events,
            },
            economy: ecoStep.economy,
            credits: authoritativeCredits,
            toastMessage:
                ecoStep.notifications[0] ?? `Woke up rested: ${formatWorldClock(stepped.clock)}`,
        });
        if (ecoStep.economy.payrollRecords.length > 0) {
            get().completeObjective('eco001_receive_salary');
        }
        playSfx('pickup');
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set, true);
    },

    openCitizenChat: (citizenId) => {
        const profile = CITIZEN_PROFILES[citizenId];
        if (!profile) return;
        playSfx('ui_click');
        set({
            activeOverlay: 'citizen_chat',
            activeCitizenChatId: citizenId,
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
        });
        get().discoverNpc(profile.npcId);
    },

    closeCitizenChat: () => {
        playSfx('ui_click');
        set({
            activeOverlay: 'none',
            activeCitizenChatId: null,
            citizenChatBusy: false,
        });
    },

    sendCitizenChatMessage: async (citizenId, text) => {
        const cleanText = text.trim().slice(0, 260);
        if (!cleanText) return;
        const state = get();
        const agent = state.livingWorld.agents[citizenId];
        if (!agent) return;

        const userMsg: CitizenConversationMessage = {
            id: `msg_p_${Date.now()}`,
            speaker: 'player',
            speakerName: state.playerName || 'You',
            text: cleanText,
            createdAtIso: new Date().toISOString(),
        };

        const existingHistory = state.livingWorld.conversationsByAgent[citizenId] ?? [];
        set({
            citizenChatBusy: true,
            livingWorld: {
                ...state.livingWorld,
                conversationsByAgent: {
                    ...state.livingWorld.conversationsByAgent,
                    [citizenId]: [...existingHistory, userMsg].slice(-16),
                },
            },
        });

        const engine = new AgentDecisionEngine();
        const reqPayload = engine.buildRequest({
            requestId: `chat_${citizenId}_${Date.now()}`,
            agent,
            clock: state.livingWorld.clock,
            priority: 'interactive',
            playerMessage: cleanText,
            playerName: state.playerName,
            playerCareerTitle: CAREERS[state.career].title,
        });

        let proposal = null;
        let providerUsed: CitizenConversationMessage['provider'] = 'deterministic_fallback';

        const aiEnabled = state.settings.aiInferenceEnabled !== false;
        try {
            const res = await fetch('/api/living-world/decide', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    enableAi: aiEnabled,
                    ...reqPayload,
                }),
            });
            if (res.ok) {
                const json = (await res.json()) as {
                    proposal?: typeof reqPayload extends never
                        ? never
                        : import('@/features/living-world/types').AgentProposal;
                    provider?: CitizenConversationMessage['provider'];
                };
                if (json.proposal) {
                    proposal = json.proposal;
                    providerUsed = json.provider ?? 'deterministic_fallback';
                }
            }
        } catch {
            // Fall through cleanly to local fallback engine
        }

        if (!proposal) {
            const fallbackOutcome = await engine.decideAndApply({
                requestId: reqPayload.requestId,
                agent,
                ledger: state.livingWorld.economy,
                clock: state.livingWorld.clock,
                priority: 'interactive',
                usePrimaryAi: false,
                playerMessage: cleanText,
                playerName: state.playerName,
                playerCareerTitle: CAREERS[state.career].title,
            });
            proposal = fallbackOutcome.proposal;
            providerUsed = 'deterministic_fallback';
        }

        const latest = get();
        const latestAgent = latest.livingWorld.agents[citizenId];
        const applied = applyValidatedProposal(
            latestAgent,
            latest.livingWorld.economy,
            latest.livingWorld.clock,
            proposal,
            cleanText,
        );

        const replyMsg: CitizenConversationMessage = {
            id: `msg_c_${Date.now()}`,
            speaker: 'citizen',
            speakerName: agent.name,
            text: proposal.dialogue || proposal.intent,
            actionSummary: `${proposal.actionType}: ${proposal.intent}`,
            provider: providerUsed,
            createdAtIso: new Date().toISOString(),
        };

        const curHistory = latest.livingWorld.conversationsByAgent[citizenId] ?? [];
        set({
            citizenChatBusy: false,
            livingWorld: {
                ...latest.livingWorld,
                agents: {
                    ...latest.livingWorld.agents,
                    [citizenId]: applied.agent,
                },
                economy: applied.ledger,
                conversationsByAgent: {
                    ...latest.livingWorld.conversationsByAgent,
                    [citizenId]: [...curHistory, replyMsg].slice(-16),
                },
            },
        });

        playSfx('dialogue_blip');
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);

        if (latest.authUser && latest.activeCloudCharacterId) {
            void fetch('/api/living-world/memories', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    characterId: latest.activeCloudCharacterId,
                    livingWorld: get().livingWorld,
                }),
            }).catch(() => {});
        }
    },

    refreshOllamaStatus: async () => {
        try {
            const res = await fetch('/api/living-world/status', { cache: 'no-store' });
            if (!res.ok) return;
            const json = (await res.json()) as {
                aiMode?: 'LOCAL_AI' | 'PUBLIC_SIMULATION';
                ollamaReachable?: boolean;
                configuredModel?: string;
                serverAiEnabled?: boolean;
                latencyMs?: number;
            };
            set({
                ollamaStatus: {
                    aiMode: json.aiMode === 'LOCAL_AI' ? 'LOCAL_AI' : 'PUBLIC_SIMULATION',
                    reachable: Boolean(json.ollamaReachable),
                    model: json.configuredModel ?? 'qwen2.5-coder:7b',
                    serverAiEnabled: Boolean(json.serverAiEnabled),
                    latencyMs: json.latencyMs ?? 0,
                },
            });
        } catch {
            // Keep offline indicator cleanly
        }
    },

    transferBankFunds: (fromAccountId, toAccountId, amount, memo) => {
        const state = get();
        const res = transferBetweenOwnedPlayerAccounts(state.economy, {
            fromAccountId,
            toAccountId,
            amount,
            day: state.livingWorld.clock.day,
            worldMinute: getTotalWorldMinutes(state.livingWorld.clock),
            memo,
        });
        if (!res.applied) {
            return { ok: false, message: res.reason ?? 'Transfer declined.' };
        }
        const nextCredits = getAuthoritativePlayerCreditsNc(res.state);
        set({
            economy: res.state,
            credits: nextCredits,
            toastMessage: `Transferred ${amount.toLocaleString()} NC`,
        });
        playSfx('pickup');
        if (toAccountId === 'acct_player_savings') {
            get().completeObjective('eco001_transfer_savings');
        }
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return { ok: true, message: `Transferred ${amount.toLocaleString()} NC.` };
    },

    payBillNow: (expenseId) => {
        const state = get();
        const res = payScheduledExpenseManually(
            state.economy,
            expenseId,
            state.livingWorld.clock.day,
            getTotalWorldMinutes(state.livingWorld.clock),
        );
        if (!res.applied) {
            return { ok: false, message: res.reason ?? 'Unable to pay scheduled bill.' };
        }
        const nextCredits = getAuthoritativePlayerCreditsNc(res.state);
        set({ economy: res.state, credits: nextCredits });
        playSfx('ui_click');
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return { ok: true, message: 'Bill settled cleanly in Nova Credits (NC).' };
    },

    claimReliefAssistance: () => {
        const state = get();
        const res = claimNovaCityEmergencyAssistance(
            state.economy,
            state.livingWorld.clock.day,
            getTotalWorldMinutes(state.livingWorld.clock),
        );
        if (!res.applied) {
            return { ok: false, message: res.reason ?? 'Not eligible for assistance.' };
        }
        const nextCredits = getAuthoritativePlayerCreditsNc(res.state);
        set({ economy: res.state, credits: nextCredits });
        playSfx('pickup');
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return { ok: true, message: 'Granted +500 NC Nova City Civic Assistance stipend.' };
    },

    purchaseProductInShop: (productId, quantity = 1) => {
        const state = get();
        const res = executeShopPurchase(state.economy, {
            buyerAccountId: 'acct_player_checking',
            productId,
            quantity,
            day: state.livingWorld.clock.day,
            worldMinute: getTotalWorldMinutes(state.livingWorld.clock),
        });
        if (!res.applied || !res.product) {
            return { ok: false, message: res.reason };
        }
        const nextCredits = getAuthoritativePlayerCreditsNc(res.state);
        const syncedAgents = { ...state.livingWorld.agents };
        if (syncedAgents.victor_hale) {
            syncedAgents.victor_hale = {
                ...syncedAgents.victor_hale,
                balance:
                    res.state.accounts[
                        state.economy.citizenProfiles.victor_hale?.checkingAccountId ?? ''
                    ]?.balance ?? syncedAgents.victor_hale.balance,
            };
        }
        set({
            economy: res.state,
            credits: nextCredits,
            livingWorld: {
                ...state.livingWorld,
                agents: syncedAgents,
            },
            toastMessage: res.reason,
        });
        get().collectItem(res.product.itemId, quantity);
        if (
            res.product.productId === 'prod_ve_monitor' ||
            res.product.productId === 'prod_ve_keyboard'
        ) {
            get().completeObjective('eco002_buy_upgrade');
        }
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set, true);
        return { ok: true, message: res.reason };
    },

    applyForJobOffer: (offerId) => {
        const state = get();
        const res = applyAndAcceptCareerHubOffer(
            state.economy,
            offerId,
            state.level,
            state.unlockedSkills,
            state.livingWorld.clock.day,
        );
        if (!res.applied) {
            return { ok: false, message: res.reason };
        }
        set({ economy: res.state, toastMessage: res.reason });
        playSfx('quest_step');
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        scheduleCloudCheckpointSync(get, set);
        return { ok: true, message: res.reason };
    },

    requestLeaveDay: () => {
        const state = get();
        const res = requestApprovedLeaveDay(state.economy);
        if (!res.applied) {
            return { ok: false, message: res.reason };
        }
        set({ economy: res.state });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        return { ok: true, message: res.reason };
    },

    resignJobContract: () => {
        const state = get();
        const res = resignCurrentEmployment(state.economy);
        if (!res.applied) {
            return { ok: false, message: res.reason };
        }
        set({ economy: res.state });
        const saved = toSavePayload(get());
        writeScopedCache(get(), saved);
        set({ savedPreview: saved });
        return { ok: true, message: res.reason };
    },

    openShopModal: (shopId) => {
        playSfx('ui_click');
        set({
            activeOverlay: 'shop',
            activeShopId: shopId,
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
        });
    },

    openNovaBankWorkstation: () => {
        get().completeObjective('eco001_visit_novabank');
        get().openWorkstation('ws_novabank_kiosk');
    },
}));

export { OPENING_MESSAGES };
