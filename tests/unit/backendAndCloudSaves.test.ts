// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// Ensure .env DATABASE_URL is populated when running Vitest directly in Node
if (!process.env.DATABASE_URL) {
    const envFile = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envFile)) {
        for (const line of fs.readFileSync(envFile, 'utf-8').split('\n')) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eq = trimmed.indexOf('=');
            if (eq === -1) continue;
            const key = trimmed.slice(0, eq).trim();
            const rawVal = trimmed.slice(eq + 1).trim();
            const val = rawVal.replace(/^"(.*)"$/, '$1');
            if (!process.env[key]) {
                process.env[key] = val;
            }
        }
    }
}

vi.mock('@/auth', () => ({
    auth: vi.fn(async () => null),
    getConfiguredAuthProviders: vi.fn(() => ({ github: false, google: false })),
}));

import { auth } from '@/auth';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import {
    loadAccountCacheSave,
    loadLocalSave,
    writeAccountCacheSave,
    writeLocalSave,
    createInitialSave,
} from '@/lib/save/localSave';
import {
    MAX_CODE_CHARS,
    MAX_SAVE_BYTES,
    validateSaveSnapshotStrict,
} from '@/lib/validation/saveValidation';
import { requireAuthenticatedUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { ApiError } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit, resetRateLimiterForTests } from '@/server/security/rateLimit';
import {
    createCharacterForUser,
    deleteOwnedCharacter,
    getOwnedCharacterWithSave,
    listCharactersForUser,
    updateOwnedCharacter,
} from '@/server/services/characterService';
import {
    getPrimarySaveForUser,
    importGuestSaveForUser,
    updateSaveWithOptimisticConcurrency,
} from '@/server/services/cloudSaveService';
import {
    getPreferencesForUser,
    updatePreferencesForUser,
} from '@/server/services/preferencesService';

function createMemoryStorage(): Storage {
    const map = new Map<string, string>();
    return {
        get length() {
            return map.size;
        },
        clear() {
            map.clear();
        },
        getItem(k: string) {
            return map.get(k) ?? null;
        },
        key(i: number) {
            return Array.from(map.keys())[i] ?? null;
        },
        removeItem(k: string) {
            map.delete(k);
        },
        setItem(k: string, v: string) {
            map.set(k, v);
        },
    };
}

describe('TRACE-007 Backend Schema, Validation, Auth Ownership, Cloud Sync & R2 Pipeline', () => {
    let aliceId = '';
    let bobId = '';
    const testRunTag = `vitest_${Date.now()}`;

    beforeAll(async () => {
        const alice = await prisma.user.create({
            data: {
                name: 'Alice E2E',
                email: `${testRunTag}_alice@trace.local`,
            },
        });
        const bob = await prisma.user.create({
            data: {
                name: 'Bob E2E',
                email: `${testRunTag}_bob@trace.local`,
            },
        });
        aliceId = alice.id;
        bobId = bob.id;
    });

    afterAll(async () => {
        await prisma.user.deleteMany({
            where: { id: { in: [aliceId, bobId].filter(Boolean) } },
        });
        await prisma.$disconnect();
    });

    it('strictly validates untrusted SaveGameData snapshots and rejects malformed/oversized payloads', () => {
        const valid = createInitialSave('Ariana', 'python_engineer');
        expect(validateSaveSnapshotStrict(valid).ok).toBe(true);

        // Unknown map
        expect(validateSaveSnapshotStrict({ ...valid, currentMap: 'secret_admin_room' }).ok).toBe(
            false,
        );

        // Out-of-bounds world coordinate
        expect(
            validateSaveSnapshotStrict({
                ...valid,
                playerPosition: { x: 99999, y: 100, facing: 'down' },
            }).ok,
        ).toBe(false);

        // Invalid item identifier
        expect(
            validateSaveSnapshotStrict({
                ...valid,
                collectedItems: ['invalid_hacked_item'],
            }).ok,
        ).toBe(false);

        // Oversized user code file (> 32 KB)
        expect(
            validateSaveSnapshotStrict({
                ...valid,
                virtualFileEdits: {
                    '/home/intern/engineering/report.py': 'x'.repeat(MAX_CODE_CHARS + 5),
                },
            }).ok,
        ).toBe(false);

        // Oversized total save payload (> 256 KB across multiple edits)
        const bigEdits: Record<string, string> = {};
        for (let i = 0; i < 12; i++) {
            bigEdits[`/home/intern/engineering/file_${i}.py`] = 'a'.repeat(30_000);
        }
        const oversizedRes = validateSaveSnapshotStrict({
            ...valid,
            virtualFileEdits: bigEdits,
        });
        expect(oversizedRes.ok).toBe(false);
    });

    it('resolves asset URLs cleanly, blocks embedded credentials, and isolates /pyodide/', () => {
        expect(resolveAssetUrl('/assets/sprites/player-python.png', { baseUrlOverride: '' })).toBe(
            '/assets/sprites/player-python.png',
        );
        expect(
            resolveAssetUrl('/assets/sprites/player-python.png', {
                baseUrlOverride: 'https://assets.trace-game.example/',
                versionPrefix: 'v3',
            }),
        ).toBe('https://assets.trace-game.example/v3/assets/sprites/player-python.png');

        // Rejects credentialed base URLs
        expect(
            resolveAssetUrl('/assets/ui/trace-item-icons.png', {
                baseUrlOverride: 'https://secret:token@assets.trace-game.example',
            }),
        ).toBe('/assets/ui/trace-item-icons.png');

        // Never redirects Pyodide WebAssembly files off same-origin
        expect(
            resolveAssetUrl('/pyodide/pyodide.mjs', {
                baseUrlOverride: 'https://assets.trace-game.example',
            }),
        ).toBe('/pyodide/pyodide.mjs');
    });

    it('isolates local caches per account scope and rejects unauthenticated server calls', async () => {
        const memStorage = createMemoryStorage();
        const guestSave = createInitialSave('GuestUser', 'python_engineer');
        writeLocalSave(guestSave, memStorage);

        const aliceSave = createInitialSave('AliceChar', 'cybersecurity_engineer');
        writeAccountCacheSave(aliceSave, { userId: aliceId, characterId: 'char_a1' }, memStorage);

        expect(loadLocalSave(memStorage)?.playerName).toBe('GuestUser');
        expect(
            loadAccountCacheSave({ userId: aliceId, characterId: 'char_a1' }, memStorage)
                ?.playerName,
        ).toBe('AliceChar');
        // Bob cannot read Alice's account cache on shared browser storage
        expect(
            loadAccountCacheSave({ userId: bobId, characterId: 'char_a1' }, memStorage),
        ).toBeNull();

        vi.mocked(auth).mockResolvedValueOnce(null as never);
        await expect(requireAuthenticatedUser()).rejects.toMatchObject({
            status: 401,
            code: 'UNAUTHORIZED',
        });
    });

    it('enforces 3-character cap, cross-account ownership isolation, optimistic concurrency conflicts, and guest v1 import in PostgreSQL', async () => {
        // 1. Alice creates 2 characters
        const c1 = await createCharacterForUser(aliceId, {
            displayName: 'Alice Python',
            career: 'python_engineer',
        });
        const c2 = await createCharacterForUser(aliceId, {
            displayName: 'Alice Sec',
            career: 'cybersecurity_engineer',
        });
        expect(c1.character.career).toBe('python_engineer');
        expect(c2.character.career).toBe('cybersecurity_engineer');

        // 2. Import legacy TRACE-001 v1 guest save as Alice's 3rd character
        const legacyV1Save = {
            version: 1,
            playerName: 'Samira Guest',
            career: 'python_engineer',
            rank: 'Intern',
            level: 1,
            xp: 60,
            xpToNext: 100,
            currentScene: 'ApartmentScene',
            playerPosition: { x: 160, y: 160, facing: 'down' },
            completedObjectives: ['collect_employee_id', 'inspect_messages'],
            collectedItems: ['acme_employee_id'],
            storyProgress: {
                wokeUp: true,
                collectedId: true,
                readMessages: true,
                talkedToCaretaker: false,
                leftApartment: false,
            },
            readMessageIds: ['msg_acme_onboarding'],
            updatedAt: '2026-12-17T00:00:00.000Z',
        };
        const imported = await importGuestSaveForUser(aliceId, {
            slot: 'primary',
            rawSave: legacyV1Save,
        });
        expect(imported.save.revision).toBe(1);
        expect(imported.save.snapshot.version).toBe(6);
        expect(imported.save.snapshot.playerName).toBe('Samira Guest');

        const aliceChars = await listCharactersForUser(aliceId);
        expect(aliceChars.length).toBe(3);

        // 3. 4th character for Alice is rejected cleanly at server limit
        await expect(
            createCharacterForUser(aliceId, {
                displayName: 'Fourth Char',
                career: 'python_engineer',
            }),
        ).rejects.toMatchObject({ status: 409, code: 'CHARACTER_LIMIT_REACHED' });

        // 4. Cross-account ownership enforcement: Bob cannot read, modify, save, or delete Alice's character
        await expect(getOwnedCharacterWithSave(bobId, c1.character.id)).rejects.toMatchObject({
            status: 404,
            code: 'CHARACTER_NOT_FOUND',
        });
        await expect(
            updateOwnedCharacter(bobId, c1.character.id, { displayName: 'Hijacked' }),
        ).rejects.toMatchObject({ status: 404 });
        await expect(deleteOwnedCharacter(bobId, c1.character.id)).rejects.toMatchObject({
            status: 404,
        });
        await expect(getPrimarySaveForUser(bobId, c1.character.id)).rejects.toMatchObject({
            status: 404,
        });
        await expect(
            updateSaveWithOptimisticConcurrency(bobId, c1.character.id, {
                slot: 'primary',
                expectedRevision: 1,
                snapshot: c1.save.snapshot,
            }),
        ).rejects.toMatchObject({ status: 404 });

        // 5. Optimistic concurrency: Device A saves rev 1 -> rev 2; stale Device B (rev 1) triggers 409 SAVE_CONFLICT
        const updatedSnap: typeof c1.save.snapshot = {
            ...c1.save.snapshot,
            level: 2,
            totalXp: 150,
            credits: 300,
        };
        const rev2 = await updateSaveWithOptimisticConcurrency(aliceId, c1.character.id, {
            slot: 'primary',
            expectedRevision: 1,
            snapshot: updatedSnap,
        });
        expect(rev2.revision).toBe(2);

        let caughtConflict: ApiError | null = null;
        try {
            await updateSaveWithOptimisticConcurrency(aliceId, c1.character.id, {
                slot: 'primary',
                expectedRevision: 1,
                snapshot: { ...c1.save.snapshot, credits: 999 },
            });
        } catch (e) {
            caughtConflict = e as ApiError;
        }
        expect(caughtConflict?.status).toBe(409);
        expect(caughtConflict?.code).toBe('SAVE_CONFLICT');
        expect(
            (caughtConflict?.details as { serverSave?: { revision?: number } })?.serverSave
                ?.revision,
        ).toBe(2);

        // Verify cloud save still preserves rev2 intact
        const persisted = await getPrimarySaveForUser(aliceId, c1.character.id);
        expect(persisted.revision).toBe(2);
        expect(persisted.snapshot.credits).toBe(300);

        // 6. Preferences & Character rename/delete work cleanly for owner
        const renamed = await updateOwnedCharacter(aliceId, c2.character.id, {
            displayName: 'Alice Cyber Ops',
        });
        expect(renamed.displayName).toBe('Alice Cyber Ops');

        const updatedPrefs = await updatePreferencesForUser(aliceId, {
            sfxEnabled: false,
            sfxVolume: 0.25,
            musicVolume: 0.4,
            ambienceEnabled: false,
            textSpeed: 'fast',
            typewriterEnabled: false,
            reducedMotion: true,
            scalingMode: 'fit',
            editorFontSize: 14,
            terminalFontSize: 13,
            interfaceScale: 'compact',
            theme: 'trace_slate',
            notificationsEnabled: false,
        });
        expect(updatedPrefs.sfxEnabled).toBe(false);
        expect((await getPreferencesForUser(aliceId)).theme).toBe('trace_slate');

        await deleteOwnedCharacter(aliceId, imported.characterId);
        expect((await listCharactersForUser(aliceId)).length).toBe(2);
    });

    it('enforces bounded request sizes and rate limiting', async () => {
        resetRateLimiterForTests();
        const hugeReq = new Request('http://localhost/api/saves/1', {
            method: 'POST',
            body: 'x'.repeat(MAX_SAVE_BYTES + 20_000),
        });
        await expect(readJsonBodyBounded(hugeReq, MAX_SAVE_BYTES + 1000)).rejects.toMatchObject({
            status: 413,
            code: 'PAYLOAD_TOO_LARGE',
        });

        for (let i = 0; i < 3; i++) {
            checkRateLimit('test_bucket', 3, 60_000);
        }
        expect(() => checkRateLimit('test_bucket', 3, 60_000)).toThrowError(
            /Too many write requests/,
        );
        resetRateLimiterForTests();
    });
});
