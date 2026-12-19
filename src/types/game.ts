import type {
    TraceOsAppId,
    WorkstationId,
    WorkstationNotification,
} from '@/features/trace-os/types/traceOs';
import type { EconomySimulationState } from '@/features/economy/types';
import type { CitizenId, LivingWorldPreset, LivingWorldState } from '@/features/living-world/types';

export type CareerId = 'python_engineer' | 'cybersecurity_engineer';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type MapId =
    | 'apartment'
    | 'nova_city'
    | 'acme_reception'
    | 'engineering_dept'
    | 'security_dept'
    | 'forensics_lab'
    | 'residence_chen'
    | 'residence_brooks'
    | 'residence_hale_shop'
    | 'residence_bennett'
    | 'residence_mercer'
    | 'novabank'
    | 'novamart';

export type ObjectiveId =
    | 'collect_employee_id'
    | 'read_welcome_message'
    | 'read_n_message'
    | 'speak_to_caretaker'
    | 'leave_apartment'
    | 'explore_nova_city'
    | 'find_acme_labs'
    | 'speak_to_evelyn'
    | 'enter_assigned_department'
    | 'meet_assigned_mentor'
    | 'speak_to_colleague'
    | 'locate_assigned_workstation'
    | string;

export type ItemId =
    | 'acme_employee_id'
    | 'personal_laptop'
    | 'smartphone'
    | 'engineering_notebook'
    | 'acme_welcome_letter'
    | 'office_access_card'
    | 'starter_python_toolkit'
    | 'starter_security_notebook'
    | 'tool_csv_reader'
    | 'tool_transaction_validator'
    | 'tool_log_summarizer'
    | 'tool_data_comparator'
    | 'tool_report_generator'
    | 'tool_evidence_organizer'
    | 'tool_auth_log_analyzer'
    | 'tool_timeline_builder'
    | 'tool_security_config_reviewer'
    | 'tool_transaction_calculator'
    | 'tool_data_validator'
    | 'tool_record_comparator'
    | 'tool_permission_auditor'
    | 'tool_architecture_reviewer'
    | 'novamart_bento_meal'
    | 'sparkling_cold_brew'
    | 'fresh_groceries_basket'
    | 'household_essentials_pack'
    | 'archival_stationery_pad'
    | 'external_mechanical_keyboard'
    | 'auxiliary_monitor_24'
    | 'portable_nvme_drive'
    | 'engineering_notebook_pro'
    | 'laptop_ram_thermal_kit'
    | 'networking_study_kit';

export type MissionId = 'py_001' | 'py_002' | 'py_003' | 'sec_001' | 'sec_002' | 'sec_003';

export type AmbienceKind = 'apartment' | 'city' | 'office' | 'security';

export type SecurityIncidentState =
    | 'reported'
    | 'assigned'
    | 'investigation_in_progress'
    | 'awaiting_evidence'
    | 'ready_for_review'
    | 'contained'
    | 'resolved';

export type ExtendedEvidenceType =
    | 'authentication_record'
    | 'application_log'
    | 'employee_statement'
    | 'device_record'
    | 'access_control_record'
    | 'configuration_file'
    | 'historical_document'
    | 'incident_report'
    | 'system_health_record'
    | 'observation';

export type InformationOriginClass = 'observed' | 'reported' | 'inferred';

export type ActiveOverlay =
    | 'none'
    | 'dialogue'
    | 'messages'
    | 'journal'
    | 'inventory'
    | 'objectives'
    | 'profile'
    | 'skills'
    | 'evidence'
    | 'settings'
    | 'workstation_brief'
    | 'trace_os'
    | 'chapter_complete'
    | 'citizen_chat'
    | 'dev_diagnostics'
    | 'shop'
    | 'help'
    | 'feedback';

export type AppScreen = 'menu' | 'character_select' | 'playing';

export interface PlayerPosition {
    x: number;
    y: number;
    facing: Direction;
}

export interface StoryFlags {
    wokeUp: boolean;
    collectedId: boolean;
    readWelcomeMessage: boolean;
    readNMessage: boolean;
    talkedToCaretaker: boolean;
    leftApartment: boolean;
    exploredNovaCity: boolean;
    enteredAcmeLabs: boolean;
    spokeToEvelyn: boolean;
    enteredDepartment: boolean;
    metMentor: boolean;
    spokeToColleague: boolean;
    locatedWorkstation: boolean;
    [key: string]: boolean;
}

export interface GameSettings {
    sfxEnabled: boolean;
    sfxVolume: number;
    musicVolume: number;
    ambienceEnabled: boolean;
    voiceNarrationEnabled?: boolean;
    voiceVolume?: number;
    voiceRate?: number;
    preferredVoiceUri?: string;
    livingWorldPreset?: LivingWorldPreset;
    aiInferenceEnabled?: boolean;
    simulationSpeed?: 0.5 | 1 | 2;
    backgroundDecisionBudget?: number;
    lowResourceMode?: boolean;
    textSpeed: 'normal' | 'fast';
    typewriterEnabled: boolean;
    reducedMotion: boolean;
    scalingMode: 'integer' | 'fit';
    editorFontSize: number;
    terminalFontSize: number;
    interfaceScale: 'compact' | 'standard' | 'large';
    theme: 'trace_midnight' | 'trace_slate';
    notificationsEnabled: boolean;
    metricsEnabled?: boolean;
}

export type QuestCategory =
    'main_story' | 'career_assignment' | 'side_investigation' | 'learning' | 'personal';

export type QuestState =
    'locked' | 'available' | 'active' | 'ready_to_submit' | 'completed' | 'failed';

export type QuestObjectiveType =
    | 'talk_to_npc'
    | 'visit_location'
    | 'collect_item'
    | 'inspect_object'
    | 'read_message'
    | 'collect_evidence'
    | 'complete_technical_assignment'
    | 'submit_findings'
    | 'dialogue_decision'
    | 'use_ability'
    | 'complete_quest';

export type InventoryCategory =
    | 'identification'
    | 'equipment'
    | 'software_tool'
    | 'personal'
    | 'mission_item'
    | 'evidence'
    | 'learning_material'
    | 'access_permission';

export type ItemRarity = 'common' | 'uncommon' | 'key';

export interface InventorySlot {
    itemId: ItemId;
    quantity: number;
    acquiredAt: string;
}

export type SkillBranchId =
    | 'py_fundamentals'
    | 'py_software_eng'
    | 'py_backend'
    | 'py_data_automation'
    | 'sec_foundations'
    | 'sec_investigation'
    | 'sec_appsec'
    | 'sec_defensive';

export interface SkillDefinition {
    id: string;
    name: string;
    description: string;
    career: CareerId;
    branch: SkillBranchId;
    branchLabel: string;
    prerequisites: string[];
    minLevel: number;
    requiredMissionIds: string[];
    cost: number;
    unlockableAbilities: string[];
    learningResources: string[];
    iconIndex: number;
    tier: number;
}

export interface SoftwareToolAbility {
    id: string;
    name: string;
    career: CareerId;
    category: 'python_tool' | 'security_tool';
    description: string;
    itemId: ItemId;
    unlockedBySkillId?: string;
    plannedMilestone: string;
    iconIndex: number;
}

export type EvidenceCategory =
    | 'document'
    | 'message'
    | 'technical_record'
    | 'witness_statement'
    | 'observation'
    | 'photograph'
    | 'system_event';

export type EvidenceReliability = 'direct_observation' | 'npc_statement' | 'inference';

export interface EvidenceDefinition {
    id: string;
    title: string;
    description: string;
    category: EvidenceCategory;
    evidenceType?: ExtendedEvidenceType;
    informationClass?: InformationOriginClass;
    relatedEventId?: string;
    associatedIncidentId?: string;
    relatedCase: string;
    sourceNpcOrLocation: string;
    sourceLocationId: MapId;
    sourceNpcId?: string;
    discoveryConditionHint: string;
    relatedCharacters: string[];
    relatedLocations: MapId[];
    reliability: EvidenceReliability;
    storyFlags?: string[];
    iconIndex: number;
}

export interface CollectedEvidenceRecord {
    evidenceId: string;
    discoveredAt: string;
}

export interface EvidenceConnection {
    id: string;
    fromEvidenceId: string;
    toEvidenceId: string;
    hypothesisNote: string;
    createdAt: string;
}

export interface InvestigationNote {
    id: string;
    caseId: string;
    title: string;
    body: string;
    createdAt: string;
}

export interface ReputationState {
    acmeReputation: number;
    mentorTrust: number;
    colleagueTrust: number;
    npcRelationships: Record<string, number>;
}

export interface RewardBundle {
    xp?: number;
    credits?: number;
    skillPoints?: number;
    items?: Array<{ itemId: ItemId; quantity?: number }>;
    evidenceIds?: string[];
    reputation?: {
        acmeReputation?: number;
        mentorTrust?: number;
        colleagueTrust?: number;
        npcRelationships?: Record<string, number>;
    };
    unlockQuestIds?: string[];
    unlockAbilityIds?: string[];
    setFlags?: string[];
}

export interface RewardTransaction {
    txId: string;
    source: string;
    grantedAt: string;
    summary: string;
}

export interface CareerRankDefinition {
    id: string;
    title: string;
    minLevel: number;
    requiredMissionIds: string[];
    requiredSkillIds: string[];
    description: string;
}

export interface ExerciseTestCaseSummary {
    id: string;
    title: string;
    passed: boolean;
    expectedSummary: string;
    actualSummary: string;
    errorMessage?: string;
}

export interface ExerciseTestSummary {
    passedCount: number;
    totalCount: number;
    allPassed: boolean;
    codeHash: string;
    testedAt: string;
    results: ExerciseTestCaseSummary[];
}

export interface PythonExerciseProgressRecord {
    exerciseId: string;
    missionId: MissionId;
    validationStatus: 'untested' | 'failed' | 'passed' | 'stale';
    validatedCodeHash: string | null;
    validatedSourceSnapshot: string | null;
    lastTestSummary: ExerciseTestSummary | null;
    submittedAt: string | null;
    unlockedHintLevel: number;
}

export interface UnlockedSoftwareToolRecord {
    toolId: string;
    itemId: ItemId;
    name: string;
    description: string;
    sourceMissionId: MissionId;
    version: string;
    capabilityId: string;
    inputSchema: string;
    outputSchema: string;
    entryFunctionName: string;
    sourceSnapshot: string;
    validationStatus: 'validated' | 'needs_revalidation';
    unlockedAt: string;
    lastRunSummary?: string;
}

export interface PlayerProfile {
    characterId: string;
    employeeId: string;
    displayName: string;
    career: CareerId;
    appearance: {
        spriteKey: 'player-python' | 'player-security';
        portraitPath: string;
        accentColor: string;
    };
    level: number;
    totalXp: number;
    xpIntoLevel: number;
    xpForNextLevel: number;
    availableSkillPoints: number;
    careerRank: string;
    credits: number;
    reputation: ReputationState;
    currentMap: MapId;
    completedMissions: string[];
    unlockedAbilities: string[];
    storyProgress: StoryFlags;
}

export interface TimelineAnnotationRecord {
    eventId: string;
    note: string;
    updatedAt: string;
}

export interface IncidentReportRecord {
    incidentId: string;
    missionId: MissionId;
    classification:
        'suspicious_unconfirmed' | 'confirmed_compromise' | 'policy_defect' | 'misconfiguration';
    summary: string;
    observedFacts: string;
    attachedEvidenceIds: string[];
    potentialImpact: string;
    limitations: string;
    conclusion: string;
    recommendedActions: string[];
    remediationVerified: boolean;
    submittedAt: string;
}

export interface SecurityIncidentProgressRecord {
    incidentId: string;
    missionId: MissionId;
    state: SecurityIncidentState;
    selectedHypothesisId: string | null;
    supportingEvidenceIds: string[];
    contradictoryEvidenceIds: string[];
    deductionPassed: boolean;
    deductionFeedback: string | null;
    remediationPassed: boolean;
    recommendedControls: string[];
    timelineAnnotations: Record<string, TimelineAnnotationRecord>;
    report: IncidentReportRecord | null;
    unlockedHintLevel: number;
    submittedAt: string | null;
}

export interface RbacPolicyRuleOverride {
    ruleId: string;
    enforceOwnership: boolean;
    allowedRoles: string[];
}

export interface FirewallRuleOverride {
    ruleId: string;
    action: 'ALLOW' | 'DENY';
}

export interface DetectionExerciseProgressRecord {
    exerciseId: string;
    passed: boolean;
    truePositives: number;
    falsePositives: number;
    falseNegatives: number;
    lastEvaluatedAt: string;
}

export interface SaveGameData {
    version: 6 | 7 | 8;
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
    livingWorld?: LivingWorldState;
    economy?: EconomySimulationState;
    updatedAt: string;
}

export interface CareerDefinition {
    id: CareerId;
    title: string;
    startingRank: string;
    department: string;
    departmentMapId: MapId;
    mentorNpcId: string;
    mentorName: string;
    mentorTitle: string;
    colleagueNpcId: string;
    colleagueName: string;
    description: string;
    progressionPath: string[];
    spriteKey: 'player-python' | 'player-security';
    portraitPath: string;
    accentColor: string;
}

export interface MissionDefinition {
    id: MissionId;
    code: string;
    title: string;
    career: CareerId;
    summary: string;
    context: string;
    assignedBy: string;
    workstationLocation: string;
}

export interface QuestObjectiveDefinition {
    id: ObjectiveId;
    type: QuestObjectiveType;
    label: string;
    hint: string;
    xpReward: number;
    optional?: boolean;
    supportedInMilestone?: boolean;
    targetId?: string;
    careerSpecific?: CareerId;
}

export interface QuestDefinition {
    id: string;
    code?: string;
    title: string;
    summary: string;
    category: QuestCategory;
    careerRequirement?: CareerId;
    chapter: number;
    difficulty: 'Introductory' | 'Standard' | 'Investigation' | 'Advanced';
    prerequisites: string[];
    objectives: QuestObjectiveDefinition[];
    completionXp: number;
    rewards: RewardBundle;
    relatedCharacters: string[];
    relatedLocations: MapId[];
    storyFlags?: string[];
    unlockableMissionIds?: string[];
    repeatable?: boolean;
}

export interface ItemDefinition {
    id: ItemId;
    name: string;
    category: InventoryCategory;
    description: string;
    iconIndex: number;
    stackable: boolean;
    rarity: ItemRarity;
    storyEssential: boolean;
    questId?: string;
    usable?: boolean;
    useLabel?: string;
    useSummary?: string;
    unlocksAbilityId?: string;
    metadata?: Record<string, string>;
}

export interface ObservationDefinition {
    id: string;
    title: string;
    locationId: MapId;
    locationName: string;
    summary: string;
}

export interface TraceMessage {
    id: string;
    senderName: string;
    senderAddress: string;
    timestamp: string;
    subject: string;
    body: string;
    tag: 'work' | 'encrypted';
}

export interface DialogueCondition {
    career?: CareerId;
    completedObjectives?: ObjectiveId[];
    missingObjectives?: ObjectiveId[];
    collectedItems?: ItemId[];
    discoveredLocations?: MapId[];
    requiredFlags?: string[];
    forbiddenFlags?: string[];
    selectedChoices?: string[];
}

export interface DialogueEffects {
    completeObjectives?: ObjectiveId[];
    grantItems?: ItemId[];
    grantEvidence?: string[];
    setFlags?: string[];
    unlockMissions?: MissionId[];
    unlockQuests?: string[];
    addObservations?: string[];
    discoverNpcs?: string[];
    recordChoiceId?: string;
    rewardBundle?: RewardBundle;
    rewardTxId?: string;
    openCitizenChat?: CitizenId;
    sleepToMorning?: boolean;
    openShop?: 'shop_victor' | 'shop_novamart';
    openNovaBank?: boolean;
    resolveEco003?: boolean;
}

export interface DialogueChoice {
    id?: string;
    label: string;
    nextNodeId?: string;
    condition?: DialogueCondition;
    effects?: DialogueEffects;
}

export interface DialogueNode {
    id: string;
    speaker: string;
    speakerRole?: string;
    portrait?: string;
    text: string;
    condition?: DialogueCondition;
    choices?: DialogueChoice[];
    nextNodeId?: string;
    effects?: DialogueEffects;
}

export interface DialogueSequence {
    id: string;
    startNodeId: string;
    conditionalStartNodes?: Array<{
        condition: DialogueCondition;
        nodeId: string;
    }>;
    nodes: Record<string, DialogueNode>;
}

export interface NpcWaypoint {
    tileX: number;
    tileY: number;
    pauseMs?: number;
}

export interface NpcDefinition {
    id: string;
    name: string;
    role: string;
    personality: string;
    spriteKey: string;
    portrait: string;
    interactionRadius?: number;
    defaultDialogueId: string;
    conditionalDialogues?: Array<{
        condition: DialogueCondition;
        dialogueId: string;
    }>;
}

export interface NpcPlacement {
    npcId: string;
    tileX: number;
    tileY: number;
    facing: Direction;
    waypoints?: NpcWaypoint[];
    condition?: DialogueCondition;
}

export interface WorldInteractable {
    id: string;
    kind: 'item' | 'computer' | 'workstation' | 'inspect' | 'sign' | 'observation';
    label: string;
    tileX: number;
    tileY: number;
    widthTiles?: number;
    heightTiles?: number;
    dialogueId?: string;
    observationId?: string;
    careerOnly?: CareerId;
}

export interface TransitionZone {
    id: string;
    label: string;
    tileX: number;
    tileY: number;
    widthTiles: number;
    heightTiles: number;
    triggerMode: 'step' | 'interact';
    targetMapId: MapId;
    targetSpawnId: string;
    requiredObjectives?: ObjectiveId[];
    requiredCareer?: CareerId;
    blockedDialogueId?: string;
    wrongCareerDialogueText?: string;
}

export interface TiledLayerData {
    id: number;
    name: 'ground' | 'terrain' | 'structures' | 'decorations' | 'collision' | 'foreground';
    type: 'tilelayer';
    width: number;
    height: number;
    opacity: number;
    visible: boolean;
    x: number;
    y: number;
    data: number[];
}

export interface TiledTilesetRef {
    firstgid: number;
    image: string;
    imagewidth: number;
    imageheight: number;
    name: string;
    tilewidth: number;
    tileheight: number;
    tilecount: number;
    columns: number;
    margin: number;
    spacing: number;
}

export interface TiledMapDefinition {
    compressionlevel: -1;
    height: number;
    width: number;
    infinite: false;
    orientation: 'orthogonal';
    renderorder: 'right-down';
    tiledversion: '1.10.2';
    tileheight: 16;
    tilewidth: 16;
    type: 'map';
    version: '1.10';
    tilesets: TiledTilesetRef[];
    layers: TiledLayerData[];
}

export interface WorldMapDefinition {
    id: MapId;
    displayName: string;
    subtitle: string;
    width: number;
    height: number;
    tileSize: 16;
    ambience: AmbienceKind;
    tiledMap: TiledMapDefinition;
    spawns: Record<string, PlayerPosition>;
    npcs: NpcPlacement[];
    interactables: WorldInteractable[];
    transitions: TransitionZone[];
}

export interface InteractionPromptPayload {
    targetId: string;
    label: string;
    worldX: number;
    worldY: number;
}
