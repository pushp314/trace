import type { MapId } from '@/types/game';

export type CitizenId =
    'maya_chen' | 'daniel_brooks' | 'victor_hale' | 'sofia_bennett' | 'noah_mercer';

export type AgentActionType =
    | 'TALK'
    | 'GO_TO_LOCATION'
    | 'ATTEND_WORK'
    | 'STUDY'
    | 'REST'
    | 'VISIT_FAMILY'
    | 'BUY_ITEM'
    | 'OFFER_HELP'
    | 'DECLINE_REQUEST'
    | 'REQUEST_MEETING'
    | 'REPORT_OBSERVATION'
    | 'CHANGE_GOAL'
    | 'WAIT';

export const ALLOWED_AGENT_ACTIONS: readonly AgentActionType[] = [
    'TALK',
    'GO_TO_LOCATION',
    'ATTEND_WORK',
    'STUDY',
    'REST',
    'VISIT_FAMILY',
    'BUY_ITEM',
    'OFFER_HELP',
    'DECLINE_REQUEST',
    'REQUEST_MEETING',
    'REPORT_OBSERVATION',
    'CHANGE_GOAL',
    'WAIT',
] as const;

export type MemoryType =
    | 'recent_conversation'
    | 'personal_experience'
    | 'world_event'
    | 'relationship_change'
    | 'observed_fact'
    | 'unverified_belief'
    | 'goal_update';

export type LivingWorldPreset = 'economy' | 'balanced' | 'immersive';

export interface CitizenMemoryEntry {
    id: string;
    type: MemoryType;
    summary: string;
    importance: number; // 1..10
    worldMinute: number;
    relatedEntityId?: string;
    verified: boolean;
    archived?: boolean;
}

export interface HouseholdMemberProfile {
    id: string;
    npcId?: string;
    name: string;
    relation: string;
    occupation: string;
    personality: string;
}

export interface ScheduleSlot {
    startHour: number; // 0..23
    endHour: number; // 1..24
    mapId: MapId;
    tileX: number;
    tileY: number;
    activity: string;
    purpose: 'sleep' | 'home' | 'work' | 'study' | 'errand' | 'social';
    weekendOnly?: boolean;
    weekdayOnly?: boolean;
}

export interface CitizenProfileSpec {
    id: CitizenId;
    npcId: string;
    name: string;
    occupation: string;
    traits: string[];
    familySummary: string;
    primaryGoal: string;
    homeMapId: MapId;
    homeLabel: string;
    workMapId: MapId;
    workLabel: string;
    dailySalary: number;
    dailyExpenses: number;
    startingBalance: number;
    householdMembers: HouseholdMemberProfile[];
    schedule: ScheduleSlot[];
    initialKnowledge: string[];
}

export interface PendingAgentDecision {
    id: string;
    agentId: CitizenId;
    trigger: string;
    createdAtMinute: number;
    priority: 'interactive' | 'background';
}

export interface CitizenAgentState {
    id: CitizenId;
    npcId: string;
    name: string;
    traits: string[];
    occupation: string;
    homeLocation: MapId;
    workplace: MapId;
    householdMembers: string[];
    currentLocation: MapId;
    currentTile: { x: number; y: number };
    dailySchedule: ScheduleSlot[];
    energy: number; // 0..100
    socialNeeds: number; // 0..100
    stress: number; // 0..100
    personalGoals: string[];
    relationships: Record<string, number>; // entityId -> -100..100
    reputation: number; // 0..100
    balance: number; // integer fictional credits
    currentActivity: string;
    recentMemories: CitizenMemoryEntry[];
    archivedSummaries: string[];
    pendingDecisions: PendingAgentDecision[];
    relevantStoryKnowledge: string[];
    missedWorkStreak: number;
    lastPaidDay: number;
    lastExpenseDay: number;
    lastInteractionMinute: number;
}

export interface WorldClockState {
    day: number; // starts at 1
    minuteOfDay: number; // 0..1439 (default 08:30 = 510)
    weekdayIndex: number; // 0 Mon .. 6 Sun
    paused: boolean;
    secondsPerGameMinute: number; // default 2
    isHoliday: boolean;
    lastSimulatedAtIso: string;
}

export interface EconomyTransactionRecord {
    id: string;
    agentId: string;
    kind: 'salary' | 'expense' | 'purchase' | 'grant';
    amount: number; // positive or negative integer credits
    description: string;
    day: number;
    worldMinute: number;
}

export interface EconomyLedgerState {
    transactions: EconomyTransactionRecord[];
    shopCatalogIds: string[];
}

export type WorldEventKind =
    | 'employee_missed_work'
    | 'internship_opportunity'
    | 'shop_new_customer'
    | 'agent_visited_friend'
    | 'household_unexpected_expense'
    | 'fictional_observation_discovered'
    | 'colleague_requested_assistance'
    | 'ai_decision_applied'
    | 'ai_fallback_used'
    | 'time_advanced';

export interface LivingWorldEventRecord {
    id: string;
    kind: WorldEventKind;
    agentId?: CitizenId;
    title: string;
    summary: string;
    worldMinute: number;
    day: number;
    isStorySensitive?: boolean;
}

export interface AgentProposal {
    agentId: CitizenId;
    intent: string;
    actionType: AgentActionType;
    targetId: string;
    dialogue?: string;
    rationale: string;
}

export interface AgentInferenceRequest {
    requestId: string;
    priority: 'interactive' | 'background';
    agent: {
        id: CitizenId;
        name: string;
        occupation: string;
        traits: string[];
        currentLocation: MapId;
        homeLocation: MapId;
        workplace: MapId;
        energy: number;
        socialNeeds: number;
        stress: number;
        balance: number;
        currentActivity: string;
        personalGoals: string[];
        relevantStoryKnowledge: string[];
        playerTrust?: number;
    };
    worldContext: {
        day: number;
        timeLabel: string;
        weekday: string;
        isWorkingHours: boolean;
        isHoliday: boolean;
    };
    memories: Array<{
        type: MemoryType;
        summary: string;
        importance: number;
        verified: boolean;
    }>;
    allowedTargets: string[];
    allowedActions: AgentActionType[];
    playerMessage?: string;
    playerName?: string;
    playerCareerTitle?: string;
}

export interface AgentInferenceResult {
    requestId: string;
    provider: 'ollama' | 'deterministic_fallback' | 'mock';
    proposal: AgentProposal;
    durationMs: number;
    promptTokens?: number;
    evalTokens?: number;
    error?: string;
}

export interface CitizenConversationMessage {
    id: string;
    speaker: 'player' | 'citizen' | 'system';
    speakerName: string;
    text: string;
    actionSummary?: string;
    provider?: 'ollama' | 'deterministic_fallback' | 'mock';
    createdAtIso: string;
}

export interface LivingWorldDiagnosticsSnapshot {
    queueLength: number;
    inFlight: boolean;
    lastDurationMs: number;
    totalRequests: number;
    modelFailures: number;
    fallbackCount: number;
    rejectedProposals: number;
    lastPromptTokens: number;
    lastEvalTokens: number;
    lastError?: string;
    lastProvider: 'ollama' | 'deterministic_fallback' | 'mock' | 'idle';
    ollamaReachable: boolean;
    configuredModel: string;
    backgroundRequestsLastMinute: number;
}

export interface LivingWorldState {
    clock: WorldClockState;
    agents: Record<CitizenId, CitizenAgentState>;
    economy: EconomyLedgerState;
    events: LivingWorldEventRecord[];
    conversationsByAgent: Partial<Record<CitizenId, CitizenConversationMessage[]>>;
    lastBackgroundInferenceAtMs: number;
    recentBackgroundTimestampsMs: number[];
    nextEventDayTrigger: number;
}
