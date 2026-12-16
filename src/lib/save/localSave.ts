import { CAREERS } from '@/content/careers';
import type {
    CareerId,
    Direction,
    GameSettings,
    ItemId,
    ObjectiveId,
    PlayerPosition,
    SaveGameData,
    StoryFlags,
} from '@/types/game';

export const SAVE_STORAGE_KEY = 'trace_save_v1';
export const SETTINGS_STORAGE_KEY = 'trace_settings_v1';

export const DEFAULT_PLAYER_SPAWN: PlayerPosition = {
    x: 4 * 16 + 8, // Bedroom beside the bed (tile 4, 5)
    y: 5 * 16 + 8,
    facing: 'down',
};

export const DEFAULT_SETTINGS: GameSettings = {
    sfxEnabled: true,
    sfxVolume: 0.5,
    textSpeed: 'normal',
    scalingMode: 'integer',
};

const VALID_CAREERS: ReadonlySet<CareerId> = new Set(['python_engineer', 'cybersecurity_engineer']);
const VALID_DIRECTIONS: ReadonlySet<Direction> = new Set(['down', 'up', 'left', 'right']);
const VALID_OBJECTIVES: ReadonlySet<ObjectiveId> = new Set([
    'collect_employee_id',
    'inspect_messages',
    'speak_to_caretaker',
    'leave_apartment',
]);
const VALID_ITEMS: ReadonlySet<ItemId> = new Set(['acme_employee_id']);

export function createInitialSave(playerName: string, career: CareerId): SaveGameData {
    const careerDef = CAREERS[career];
    return {
        version: 1,
        playerName: playerName.trim(),
        career,
        rank: careerDef.startingRank,
        level: 1,
        xp: 0,
        xpToNext: 100,
        currentScene: 'ApartmentScene',
        playerPosition: { ...DEFAULT_PLAYER_SPAWN },
        completedObjectives: [],
        collectedItems: [],
        storyProgress: {
            wokeUp: false,
            collectedId: false,
            readMessages: false,
            talkedToCaretaker: false,
            leftApartment: false,
        },
        readMessageIds: [],
        updatedAt: new Date().toISOString(),
    };
}

export function isValidSaveData(value: unknown): value is SaveGameData {
    if (!value || typeof value !== 'object') return false;
    const candidate = value as Record<string, unknown>;
    if (candidate.version !== 1) return false;
    if (typeof candidate.playerName !== 'string' || candidate.playerName.trim().length === 0) {
        return false;
    }
    if (!VALID_CAREERS.has(candidate.career as CareerId)) return false;
    if (candidate.currentScene !== 'ApartmentScene') return false;
    if (typeof candidate.level !== 'number' || candidate.level < 1) return false;
    if (typeof candidate.xp !== 'number' || candidate.xp < 0) return false;
    if (typeof candidate.xpToNext !== 'number' || candidate.xpToNext <= 0) return false;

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

    if (!Array.isArray(candidate.completedObjectives) || !Array.isArray(candidate.collectedItems)) {
        return false;
    }
    if (!candidate.completedObjectives.every((id) => VALID_OBJECTIVES.has(id as ObjectiveId))) {
        return false;
    }
    if (!candidate.collectedItems.every((id) => VALID_ITEMS.has(id as ItemId))) {
        return false;
    }

    const flags = candidate.storyProgress as Partial<StoryFlags> | undefined;
    if (
        !flags ||
        typeof flags.wokeUp !== 'boolean' ||
        typeof flags.collectedId !== 'boolean' ||
        typeof flags.readMessages !== 'boolean' ||
        typeof flags.talkedToCaretaker !== 'boolean' ||
        typeof flags.leftApartment !== 'boolean'
    ) {
        return false;
    }

    return true;
}

export function loadLocalSave(storage?: Pick<Storage, 'getItem'>): SaveGameData | null {
    const targetStorage =
        storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!targetStorage) return null;

    try {
        const raw = targetStorage.getItem(SAVE_STORAGE_KEY);
        if (!raw) return null;
        const parsed: unknown = JSON.parse(raw);
        return isValidSaveData(parsed) ? parsed : null;
    } catch {
        return null;
    }
}

export function writeLocalSave(save: SaveGameData, storage?: Pick<Storage, 'setItem'>): boolean {
    const targetStorage =
        storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!targetStorage) return false;

    try {
        const payload: SaveGameData = {
            ...save,
            updatedAt: new Date().toISOString(),
        };
        targetStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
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
            textSpeed: parsed.textSpeed === 'fast' ? 'fast' : 'normal',
            scalingMode: parsed.scalingMode === 'fit' ? 'fit' : 'integer',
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
