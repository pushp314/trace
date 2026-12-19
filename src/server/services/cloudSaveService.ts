import { Prisma } from '@prisma/client';
import { CAREERS } from '@/content/careers';
import { DEFAULT_EMPLOYEE_ID, migrateSaveData } from '@/lib/save/localSave';
import {
    MAX_CHARACTERS_PER_USER,
    guestImportInputSchema,
    saveUpdateInputSchema,
    validateSaveSnapshotStrict,
} from '@/lib/validation/saveValidation';
import { prisma } from '@/server/db/prisma';
import { ApiError } from '@/server/security/errors';
import { syncEconomyStateToDb } from '@/server/services/economyPersistenceService';
import type { SaveGameData } from '@/types/game';

export interface CloudSaveDto {
    saveId: string;
    characterId: string;
    slot: string;
    schemaVersion: number;
    revision: number;
    snapshot: SaveGameData;
    updatedAt: string;
}

export async function getPrimarySaveForUser(
    userId: string,
    characterId: string,
): Promise<CloudSaveDto> {
    const character = await prisma.character.findFirst({
        where: { id: characterId, ownerId: userId },
        include: {
            saves: {
                where: { slot: 'primary' },
                take: 1,
            },
        },
    });
    if (!character) {
        throw new ApiError(404, 'CHARACTER_NOT_FOUND', 'Character not found.');
    }
    const save = character.saves[0];
    if (!save) {
        throw new ApiError(404, 'SAVE_NOT_FOUND', 'Primary cloud save not found for character.');
    }

    return {
        saveId: save.id,
        characterId: character.id,
        slot: save.slot,
        schemaVersion: save.schemaVersion,
        revision: save.revision,
        snapshot: save.snapshot as unknown as SaveGameData,
        updatedAt: save.updatedAt.toISOString(),
    };
}

export async function updateSaveWithOptimisticConcurrency(
    userId: string,
    characterId: string,
    rawInput: unknown,
): Promise<CloudSaveDto> {
    const input = saveUpdateInputSchema.parse(rawInput);

    const result = await prisma.$transaction(
        async (tx) => {
            const character = await tx.character.findFirst({
                where: { id: characterId, ownerId: userId },
            });
            if (!character) {
                throw new ApiError(404, 'CHARACTER_NOT_FOUND', 'Character not found.');
            }

            const serverTimestamp = new Date().toISOString();
            const normalizedSnapshot: SaveGameData = {
                ...(input.snapshot as SaveGameData),
                characterId: character.id,
                updatedAt: serverTimestamp,
            };

            const existing = await tx.gameSave.findUnique({
                where: {
                    characterId_slot: {
                        characterId: character.id,
                        slot: input.slot,
                    },
                },
            });

            if (!existing) {
                if (input.expectedRevision !== 0) {
                    throw new ApiError(
                        409,
                        'SAVE_CONFLICT',
                        'Save slot does not match expected baseline revision.',
                    );
                }

                const created = await tx.gameSave.create({
                    data: {
                        characterId: character.id,
                        slot: input.slot,
                        schemaVersion: normalizedSnapshot.version,
                        snapshot: normalizedSnapshot as unknown as object,
                        revision: 1,
                    },
                });

                await tx.character.update({
                    where: { id: character.id },
                    data: {
                        displayName: normalizedSnapshot.playerName,
                        rank: normalizedSnapshot.rank,
                        level: normalizedSnapshot.level,
                        currentMap: normalizedSnapshot.currentMap,
                        lastPlayedAt: new Date(),
                    },
                });

                return {
                    saveId: created.id,
                    characterId: character.id,
                    slot: created.slot,
                    schemaVersion: created.schemaVersion,
                    revision: created.revision,
                    snapshot: normalizedSnapshot,
                    updatedAt: created.updatedAt.toISOString(),
                };
            }

            if (existing.revision !== input.expectedRevision) {
                throw new ApiError(
                    409,
                    'SAVE_CONFLICT',
                    `Cloud save is at revision ${existing.revision}, while this client attempted to save from revision ${input.expectedRevision}.`,
                    {
                        conflict: true,
                        serverSave: {
                            saveId: existing.id,
                            characterId: character.id,
                            slot: existing.slot,
                            schemaVersion: existing.schemaVersion,
                            revision: existing.revision,
                            snapshot: existing.snapshot as unknown as SaveGameData,
                            updatedAt: existing.updatedAt.toISOString(),
                        },
                    },
                );
            }

            const updated = await tx.gameSave.updateMany({
                where: {
                    id: existing.id,
                    revision: input.expectedRevision,
                },
                data: {
                    schemaVersion: normalizedSnapshot.version,
                    snapshot: normalizedSnapshot as unknown as object,
                    revision: existing.revision + 1,
                },
            });

            if (updated.count === 0) {
                const latest = await tx.gameSave.findUniqueOrThrow({
                    where: { id: existing.id },
                });
                throw new ApiError(
                    409,
                    'SAVE_CONFLICT',
                    'Another save occurred concurrently on this character.',
                    {
                        conflict: true,
                        serverSave: {
                            saveId: latest.id,
                            characterId: character.id,
                            slot: latest.slot,
                            schemaVersion: latest.schemaVersion,
                            revision: latest.revision,
                            snapshot: latest.snapshot as unknown as SaveGameData,
                            updatedAt: latest.updatedAt.toISOString(),
                        },
                    },
                );
            }

            const fresh = await tx.gameSave.findUniqueOrThrow({
                where: { id: existing.id },
            });

            await tx.character.update({
                where: { id: character.id },
                data: {
                    displayName: normalizedSnapshot.playerName,
                    rank: normalizedSnapshot.rank,
                    level: normalizedSnapshot.level,
                    currentMap: normalizedSnapshot.currentMap,
                    lastPlayedAt: new Date(),
                },
            });

            return {
                saveId: fresh.id,
                characterId: character.id,
                slot: fresh.slot,
                schemaVersion: fresh.schemaVersion,
                revision: fresh.revision,
                snapshot: fresh.snapshot as unknown as SaveGameData,
                updatedAt: fresh.updatedAt.toISOString(),
            };
        },
        {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
    );
    if (result.snapshot.economy) {
        await syncEconomyStateToDb(userId, characterId, result.snapshot.economy);
    }
    return result;
}

export async function importGuestSaveForUser(userId: string, rawInput: unknown) {
    const parsedInput = guestImportInputSchema.parse(rawInput);

    const migrated = migrateSaveData(parsedInput.rawSave);
    if (!migrated) {
        throw new ApiError(
            400,
            'INVALID_GUEST_SAVE',
            'Local guest save could not be migrated into a valid v6 save.',
        );
    }

    const displayName = parsedInput.overrideDisplayName?.trim() || migrated.playerName;
    const candidateSave: SaveGameData = {
        ...migrated,
        playerName: displayName,
        updatedAt: new Date().toISOString(),
    };

    const strictCheck = validateSaveSnapshotStrict(candidateSave);
    if (!strictCheck.ok) {
        throw new ApiError(400, 'INVALID_GUEST_SAVE', strictCheck.error);
    }

    const validSave = strictCheck.data;
    const careerDef = CAREERS[validSave.career];

    const imported = await prisma.$transaction(async (tx) => {
        const count = await tx.character.count({ where: { ownerId: userId } });
        if (count >= MAX_CHARACTERS_PER_USER) {
            throw new ApiError(
                409,
                'CHARACTER_LIMIT_REACHED',
                `Cannot import guest character: account already has the maximum of ${MAX_CHARACTERS_PER_USER} characters.`,
            );
        }

        const character = await tx.character.create({
            data: {
                ownerId: userId,
                displayName: validSave.playerName,
                career: validSave.career,
                appearance: careerDef.spriteKey,
                fictionalEmployeeId: validSave.employeeId || DEFAULT_EMPLOYEE_ID,
                rank: validSave.rank,
                level: validSave.level,
                currentMap: validSave.currentMap,
            },
        });

        const finalSnapshot: SaveGameData = {
            ...validSave,
            characterId: character.id,
        };

        const save = await tx.gameSave.create({
            data: {
                characterId: character.id,
                slot: parsedInput.slot,
                schemaVersion: finalSnapshot.version,
                snapshot: finalSnapshot as unknown as object,
                revision: 1,
            },
        });

        return {
            characterId: character.id,
            save: {
                saveId: save.id,
                characterId: character.id,
                slot: save.slot,
                schemaVersion: save.schemaVersion,
                revision: save.revision,
                snapshot: finalSnapshot,
                updatedAt: save.updatedAt.toISOString(),
            },
        };
    });

    if (imported.save.snapshot.economy) {
        await syncEconomyStateToDb(userId, imported.characterId, imported.save.snapshot.economy);
    }
    return imported;
}
