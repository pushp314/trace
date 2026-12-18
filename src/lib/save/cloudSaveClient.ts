import type { CareerId, GameSettings, SaveGameData } from '@/types/game';

export type CloudSyncStatus =
    'local_only' | 'syncing' | 'synced' | 'offline' | 'conflict' | 'error';

export interface CloudProfileSummary {
    id: string;
    displayName: string | null;
    email: string | null;
    image: string | null;
    characterCount: number;
    maxCharacters: number;
}

export interface CloudCharacterSummary {
    id: string;
    displayName: string;
    career: CareerId;
    appearance: string;
    fictionalEmployeeId: string;
    rank: string;
    level: number;
    currentMap: string;
    createdAt: string;
    lastPlayedAt: string;
    revision: number;
    saveUpdatedAt: string | null;
    completedCasesCount: number;
    completedEngineeringCount: number;
}

export interface CloudSaveRecord {
    saveId: string;
    characterId: string;
    slot: string;
    schemaVersion: number;
    revision: number;
    snapshot: SaveGameData;
    updatedAt: string;
}

export interface CloudConflictPayload {
    characterId: string;
    expectedRevision: number;
    localSnapshot: SaveGameData;
    serverSave: CloudSaveRecord;
    message: string;
}

export interface ConfiguredAuthProviders {
    github: boolean;
    google: boolean;
}

interface ApiErrorPayload {
    ok?: boolean;
    error?: {
        code?: string;
        message?: string;
        details?: {
            conflict?: boolean;
            serverSave?: CloudSaveRecord;
        };
    };
}

export async function fetchConfiguredProviders(): Promise<ConfiguredAuthProviders> {
    try {
        const res = await fetch('/api/auth/providers-status', { cache: 'no-store' });
        if (!res.ok) return { github: false, google: false };
        const json = (await res.json()) as { providers?: ConfiguredAuthProviders };
        return json.providers ?? { github: false, google: false };
    } catch {
        return { github: false, google: false };
    }
}

export async function fetchAuthenticatedProfile(): Promise<{
    authenticated: boolean;
    offline?: boolean;
    profile?: CloudProfileSummary;
    characters?: CloudCharacterSummary[];
    preferences?: GameSettings;
}> {
    try {
        // Check Auth.js session endpoint first (returns 200 null cleanly for guests without 401 console errors)
        const sessionRes = await fetch('/api/auth/session', { cache: 'no-store' });
        if (!sessionRes.ok) {
            return { authenticated: false, offline: sessionRes.status >= 500 };
        }
        const sessionJson = (await sessionRes.json()) as { user?: { id?: string } } | null;
        if (!sessionJson?.user) {
            return { authenticated: false };
        }

        const res = await fetch('/api/profile', { cache: 'no-store' });
        if (res.status === 401) {
            return { authenticated: false };
        }
        if (!res.ok) {
            return { authenticated: false, offline: true };
        }
        const json = (await res.json()) as {
            profile: CloudProfileSummary;
            characters: CloudCharacterSummary[];
            preferences: GameSettings;
        };
        return {
            authenticated: true,
            profile: json.profile,
            characters: json.characters,
            preferences: json.preferences,
        };
    } catch {
        return { authenticated: false, offline: true };
    }
}

export async function createCloudCharacter(input: {
    displayName: string;
    career: CareerId;
}): Promise<
    | {
          ok: true;
          character: CloudCharacterSummary;
          save: { revision: number; snapshot: SaveGameData; updatedAt: string };
      }
    | { ok: false; message: string; code?: string }
> {
    try {
        const res = await fetch('/api/characters', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input),
        });
        const json = (await res.json()) as ApiErrorPayload & {
            character?: CloudCharacterSummary;
            save?: { revision: number; snapshot: SaveGameData; updatedAt: string };
        };
        if (!res.ok || !json.character || !json.save) {
            return {
                ok: false,
                code: json.error?.code,
                message: json.error?.message ?? 'Could not create character.',
            };
        }
        return { ok: true, character: json.character, save: json.save };
    } catch {
        return {
            ok: false,
            code: 'OFFLINE',
            message: 'Backend unreachable while creating character.',
        };
    }
}

export async function renameCloudCharacter(
    characterId: string,
    displayName: string,
): Promise<{ ok: true; character: CloudCharacterSummary } | { ok: false; message: string }> {
    try {
        const res = await fetch(`/api/characters/${encodeURIComponent(characterId)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ displayName }),
        });
        const json = (await res.json()) as ApiErrorPayload & {
            character?: CloudCharacterSummary;
        };
        if (!res.ok || !json.character) {
            return { ok: false, message: json.error?.message ?? 'Failed to rename character.' };
        }
        return { ok: true, character: json.character };
    } catch {
        return { ok: false, message: 'Backend unreachable while renaming character.' };
    }
}

export async function deleteCloudCharacter(
    characterId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
    try {
        const res = await fetch(`/api/characters/${encodeURIComponent(characterId)}`, {
            method: 'DELETE',
        });
        const json = (await res.json()) as ApiErrorPayload;
        if (!res.ok) {
            return { ok: false, message: json.error?.message ?? 'Failed to delete character.' };
        }
        return { ok: true };
    } catch {
        return { ok: false, message: 'Backend unreachable while deleting character.' };
    }
}

export async function loadCloudCharacterSave(
    characterId: string,
): Promise<
    | { ok: true; character: CloudCharacterSummary; save: CloudSaveRecord }
    | { ok: false; message: string; offline?: boolean }
> {
    try {
        const res = await fetch(`/api/characters/${encodeURIComponent(characterId)}`, {
            cache: 'no-store',
        });
        const json = (await res.json()) as ApiErrorPayload & {
            character?: CloudCharacterSummary;
            save?: CloudSaveRecord | null;
        };
        if (!res.ok || !json.character || !json.save) {
            return {
                ok: false,
                message: json.error?.message ?? 'Failed to load cloud character save.',
            };
        }
        return { ok: true, character: json.character, save: json.save };
    } catch {
        return {
            ok: false,
            offline: true,
            message: 'Offline: could not reach server to fetch cloud save.',
        };
    }
}

export async function pushCloudSave(
    characterId: string,
    expectedRevision: number,
    snapshot: SaveGameData,
): Promise<
    | { status: 'synced'; save: CloudSaveRecord }
    | { status: 'conflict'; conflict: CloudConflictPayload }
    | { status: 'offline'; message: string }
    | { status: 'error'; message: string }
> {
    try {
        const res = await fetch(`/api/saves/${encodeURIComponent(characterId)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                slot: 'primary',
                expectedRevision,
                snapshot,
            }),
        });

        const json = (await res.json()) as ApiErrorPayload & {
            save?: CloudSaveRecord;
        };

        if (res.status === 409 && json.error?.details?.conflict && json.error.details.serverSave) {
            return {
                status: 'conflict',
                conflict: {
                    characterId,
                    expectedRevision,
                    localSnapshot: snapshot,
                    serverSave: json.error.details.serverSave,
                    message:
                        json.error.message ??
                        'Cloud save revision differs from your local revision.',
                },
            };
        }

        if (!res.ok || !json.save) {
            if (res.status >= 500) {
                return {
                    status: 'offline',
                    message: json.error?.message ?? 'Cloud save temporarily unavailable.',
                };
            }
            return {
                status: 'error',
                message: json.error?.message ?? 'Cloud save validation failed.',
            };
        }

        return { status: 'synced', save: json.save };
    } catch {
        return {
            status: 'offline',
            message: 'Offline: progress saved locally and queued for retry.',
        };
    }
}

export async function importGuestSaveToCloud(
    rawSave: unknown,
    overrideDisplayName?: string,
): Promise<
    | { ok: true; characterId: string; save: CloudSaveRecord }
    | { ok: false; message: string; code?: string }
> {
    try {
        const res = await fetch('/api/saves/import-guest', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                slot: 'primary',
                overrideDisplayName: overrideDisplayName?.trim() || undefined,
                rawSave,
            }),
        });
        const json = (await res.json()) as ApiErrorPayload & {
            characterId?: string;
            save?: CloudSaveRecord;
        };
        if (!res.ok || !json.characterId || !json.save) {
            return {
                ok: false,
                code: json.error?.code,
                message: json.error?.message ?? 'Guest save import failed.',
            };
        }
        return { ok: true, characterId: json.characterId, save: json.save };
    } catch {
        return {
            ok: false,
            code: 'OFFLINE',
            message: 'Offline: local guest save remains safe and can be imported later.',
        };
    }
}

export async function syncPreferencesToCloud(settings: GameSettings): Promise<boolean> {
    try {
        const res = await fetch('/api/preferences', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(settings),
        });
        return res.ok;
    } catch {
        return false;
    }
}
