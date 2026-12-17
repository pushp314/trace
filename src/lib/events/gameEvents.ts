import type { TraceOsAppId, WorkstationId } from '@/features/trace-os/types/traceOs';
import type { CareerId, ItemId, MapId, MissionId, ObjectiveId } from '@/types/game';

export interface GameEventPayloads {
    NPC_INTERACTED: { npcId: string; mapId: MapId };
    DIALOGUE_STARTED: { dialogueId: string; speaker: string };
    DIALOGUE_COMPLETED: { dialogueId: string };
    ITEM_COLLECTED: { itemId: ItemId };
    OBJECTIVE_COMPLETED: { objectiveId: ObjectiveId; xpGain: number };
    QUEST_UPDATED: { questId: string; completedCount: number; totalCount: number };
    SCENE_CHANGED: { fromMapId: MapId | null; toMapId: MapId; spawnId: string };
    LOCATION_DISCOVERED: { mapId: MapId; displayName: string };
    STORY_FLAG_CHANGED: { flag: string; value: boolean };
    WORKSTATION_INTERACTED: { mapId: MapId; career: CareerId; missionId: MissionId | null };
    WORKSTATION_OPENED: { workstationId: WorkstationId; restoredApps: TraceOsAppId[] };
    WORKSTATION_CLOSED: { workstationId: WorkstationId; openApps: TraceOsAppId[] };
    VIRTUAL_FILE_SAVED: { path: string; workstationId: WorkstationId };
    VIRTUAL_FILE_OPENED: { path: string; workstationId: WorkstationId; evidenceId?: string };
    TERMINAL_COMMAND_EXECUTED: { workstationId: WorkstationId; command: string };
    SAVE_UPDATED: { version: number; mapId: MapId; updatedAt: string };
    EVIDENCE_COLLECTED: { evidenceId: string; caseId: string };
    REWARD_GRANTED: { txId: string; xp: number; credits: number; skillPoints: number };
    LEVEL_UP: { previousLevel: number; newLevel: number; skillPointsAwarded: number };
    SKILL_UNLOCKED: { skillId: string; abilitiesUnlocked: string[] };
    RANK_PROMOTED: { career: CareerId; newRank: string };
    PYTHON_TESTS_PASSED: { exerciseId: string; missionId: MissionId; codeHash: string };
    EXERCISE_SUBMITTED: { missionId: MissionId; toolId: string };
    TOOL_UNLOCKED: { toolId: string; itemId: ItemId };
    SECURITY_DEDUCTION_VALIDATED: { incidentId: string; missionId: MissionId; valid: boolean };
    SECURITY_REMEDIATION_VERIFIED: { incidentId: string; missionId: MissionId };
    INCIDENT_SUBMITTED: { incidentId: string; missionId: MissionId; toolId: string };
}

export type GameEventType = keyof GameEventPayloads;
export type GameEventListener<K extends GameEventType> = (payload: GameEventPayloads[K]) => void;

class TypedGameEventBus {
    private listeners = new Map<GameEventType, Set<GameEventListener<never>>>();

    on<K extends GameEventType>(event: K, listener: GameEventListener<K>): () => void {
        let bucket = this.listeners.get(event);
        if (!bucket) {
            bucket = new Set();
            this.listeners.set(event, bucket);
        }
        const typedListener = listener as GameEventListener<never>;
        // Prevent duplicate subscriptions for the exact same callback reference
        bucket.add(typedListener);

        return () => {
            this.off(event, listener);
        };
    }

    off<K extends GameEventType>(event: K, listener: GameEventListener<K>): void {
        const bucket = this.listeners.get(event);
        if (!bucket) return;
        bucket.delete(listener as GameEventListener<never>);
    }

    emit<K extends GameEventType>(event: K, payload: GameEventPayloads[K]): void {
        const bucket = this.listeners.get(event);
        if (!bucket) return;
        for (const listener of Array.from(bucket)) {
            (listener as GameEventListener<K>)(payload);
        }
    }

    listenerCount(event: GameEventType): number {
        return this.listeners.get(event)?.size ?? 0;
    }

    clearAll(): void {
        this.listeners.clear();
    }
}

export const gameEvents = new TypedGameEventBus();
