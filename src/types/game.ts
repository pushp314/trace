export type CareerId = 'python_engineer' | 'cybersecurity_engineer';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type ObjectiveId =
    'collect_employee_id' | 'inspect_messages' | 'speak_to_caretaker' | 'leave_apartment';

export type ItemId = 'acme_employee_id';

export type ActiveOverlay =
    | 'none'
    | 'dialogue'
    | 'messages'
    | 'journal'
    | 'inventory'
    | 'objectives'
    | 'settings'
    | 'chapter_complete';

export type AppScreen = 'menu' | 'character_select' | 'playing';

export interface PlayerPosition {
    x: number;
    y: number;
    facing: Direction;
}

export interface StoryFlags {
    wokeUp: boolean;
    collectedId: boolean;
    readMessages: boolean;
    talkedToCaretaker: boolean;
    leftApartment: boolean;
}

export interface GameSettings {
    sfxEnabled: boolean;
    sfxVolume: number;
    textSpeed: 'normal' | 'fast';
    scalingMode: 'integer' | 'fit';
}

export interface SaveGameData {
    version: 1;
    playerName: string;
    career: CareerId;
    rank: string;
    level: number;
    xp: number;
    xpToNext: number;
    currentScene: 'ApartmentScene';
    playerPosition: PlayerPosition;
    completedObjectives: ObjectiveId[];
    collectedItems: ItemId[];
    storyProgress: StoryFlags;
    readMessageIds: string[];
    updatedAt: string;
}

export interface CareerDefinition {
    id: CareerId;
    title: string;
    startingRank: string;
    department: string;
    mentorName: string;
    mentorTitle: string;
    description: string;
    progressionPath: string[];
    spriteKey: 'player-python' | 'player-security';
    accentColor: string;
}

export interface QuestObjectiveDefinition {
    id: ObjectiveId;
    label: string;
    hint: string;
    xpReward: number;
}

export interface QuestDefinition {
    id: string;
    title: string;
    summary: string;
    objectives: QuestObjectiveDefinition[];
    completionXp: number;
}

export interface ItemDefinition {
    id: ItemId;
    name: string;
    category: 'key_item' | 'evidence' | 'document';
    description: string;
    iconTileIndex: number;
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

export interface DialogueChoice {
    label: string;
    nextNodeId?: string;
}

export interface DialogueNode {
    id: string;
    speaker: string;
    speakerRole?: string;
    text: string;
    choices?: DialogueChoice[];
    nextNodeId?: string;
}

export interface DialogueSequence {
    id: string;
    startNodeId: string;
    nodes: Record<string, DialogueNode>;
}

export interface NpcDefinition {
    id: string;
    name: string;
    role: string;
    spriteKey: string;
    tileX: number;
    tileY: number;
    facing: Direction;
}

export interface InteractionPromptPayload {
    targetId: string;
    label: string;
    worldX: number;
    worldY: number;
}
