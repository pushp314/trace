import { CAREERS } from '@/content/careers';
import { createInitialSave, DEFAULT_EMPLOYEE_ID } from '@/lib/save/localSave';
import {
    MAX_CHARACTERS_PER_USER,
    createCharacterInputSchema,
    updateCharacterInputSchema,
} from '@/lib/validation/saveValidation';
import { prisma } from '@/server/db/prisma';
import { ApiError } from '@/server/security/errors';
import type { CareerId, SaveGameData } from '@/types/game';

export interface CharacterSummaryDto {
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

function summarizeCharacter(row: {
    id: string;
    displayName: string;
    career: string;
    appearance: string;
    fictionalEmployeeId: string;
    rank: string;
    level: number;
    currentMap: string;
    createdAt: Date;
    lastPlayedAt: Date;
    saves: Array<{
        revision: number;
        updatedAt: Date;
        snapshot: unknown;
    }>;
}): CharacterSummaryDto {
    const primary = row.saves[0];
    const snap = primary?.snapshot as Partial<SaveGameData> | undefined;
    const completed = Array.isArray(snap?.completedMissions) ? snap.completedMissions : [];
    const completedCasesCount = completed.filter((m) => m.startsWith('sec_')).length;
    const completedEngineeringCount = completed.filter((m) => m.startsWith('py_')).length;

    return {
        id: row.id,
        displayName: row.displayName,
        career:
            row.career === 'cybersecurity_engineer' ? 'cybersecurity_engineer' : 'python_engineer',
        appearance: row.appearance,
        fictionalEmployeeId: row.fictionalEmployeeId,
        rank: row.rank,
        level: row.level,
        currentMap: row.currentMap,
        createdAt: row.createdAt.toISOString(),
        lastPlayedAt: row.lastPlayedAt.toISOString(),
        revision: primary?.revision ?? 1,
        saveUpdatedAt: primary ? primary.updatedAt.toISOString() : null,
        completedCasesCount,
        completedEngineeringCount,
    };
}

export async function listCharactersForUser(userId: string): Promise<CharacterSummaryDto[]> {
    const rows = await prisma.character.findMany({
        where: { ownerId: userId },
        orderBy: { lastPlayedAt: 'desc' },
        include: {
            saves: {
                where: { slot: 'primary' },
                take: 1,
                select: {
                    revision: true,
                    updatedAt: true,
                    snapshot: true,
                },
            },
        },
    });
    return rows.map(summarizeCharacter);
}

export async function createCharacterForUser(
    userId: string,
    rawInput: unknown,
): Promise<{
    character: CharacterSummaryDto;
    save: { revision: number; snapshot: SaveGameData; updatedAt: string };
}> {
    const input = createCharacterInputSchema.parse(rawInput);
    const careerDef = CAREERS[input.career];
    const appearance = input.appearance ?? careerDef.spriteKey;

    return prisma.$transaction(async (tx) => {
        const count = await tx.character.count({ where: { ownerId: userId } });
        if (count >= MAX_CHARACTERS_PER_USER) {
            throw new ApiError(
                409,
                'CHARACTER_LIMIT_REACHED',
                `Accounts are limited to ${MAX_CHARACTERS_PER_USER} characters initially. Delete an unused character to create another.`,
            );
        }

        const character = await tx.character.create({
            data: {
                ownerId: userId,
                displayName: input.displayName,
                career: input.career,
                appearance,
                fictionalEmployeeId: DEFAULT_EMPLOYEE_ID,
                rank: careerDef.startingRank,
                level: 1,
                currentMap: 'apartment',
            },
        });

        const initialSave = createInitialSave(input.displayName, input.career);
        initialSave.characterId = character.id;
        initialSave.employeeId = character.fictionalEmployeeId;

        const save = await tx.gameSave.create({
            data: {
                characterId: character.id,
                slot: 'primary',
                schemaVersion: initialSave.version,
                snapshot: initialSave as unknown as object,
                revision: 1,
            },
        });

        return {
            character: summarizeCharacter({ ...character, saves: [save] }),
            save: {
                revision: save.revision,
                snapshot: initialSave,
                updatedAt: save.updatedAt.toISOString(),
            },
        };
    });
}

export async function getOwnedCharacterWithSave(userId: string, characterId: string) {
    const row = await prisma.character.findFirst({
        where: { id: characterId, ownerId: userId },
        include: {
            saves: {
                where: { slot: 'primary' },
                take: 1,
            },
        },
    });
    if (!row) {
        throw new ApiError(404, 'CHARACTER_NOT_FOUND', 'Character not found.');
    }
    const primarySave = row.saves[0] ?? null;
    return {
        character: summarizeCharacter({ ...row, saves: primarySave ? [primarySave] : [] }),
        save: primarySave
            ? {
                  saveId: primarySave.id,
                  characterId: row.id,
                  slot: primarySave.slot,
                  schemaVersion: primarySave.schemaVersion,
                  revision: primarySave.revision,
                  snapshot: primarySave.snapshot as unknown as SaveGameData,
                  updatedAt: primarySave.updatedAt.toISOString(),
              }
            : null,
    };
}

export async function updateOwnedCharacter(
    userId: string,
    characterId: string,
    rawInput: unknown,
): Promise<CharacterSummaryDto> {
    const input = updateCharacterInputSchema.parse(rawInput);
    if (!input.displayName && !input.appearance) {
        throw new ApiError(400, 'EMPTY_UPDATE', 'Provide displayName or appearance to update.');
    }

    return prisma.$transaction(async (tx) => {
        const existing = await tx.character.findFirst({
            where: { id: characterId, ownerId: userId },
            include: { saves: { where: { slot: 'primary' }, take: 1 } },
        });
        if (!existing) {
            throw new ApiError(404, 'CHARACTER_NOT_FOUND', 'Character not found.');
        }

        const updatedChar = await tx.character.update({
            where: { id: characterId },
            data: {
                ...(input.displayName ? { displayName: input.displayName } : {}),
                ...(input.appearance ? { appearance: input.appearance } : {}),
            },
        });

        const primarySave = existing.saves[0];
        if (primarySave && input.displayName) {
            const snap = primarySave.snapshot as unknown as SaveGameData;
            const nextSnap: SaveGameData = {
                ...snap,
                playerName: input.displayName,
                updatedAt: new Date().toISOString(),
            };
            const updatedSave = await tx.gameSave.update({
                where: { id: primarySave.id },
                data: {
                    snapshot: nextSnap as unknown as object,
                    revision: primarySave.revision + 1,
                },
            });
            return summarizeCharacter({ ...updatedChar, saves: [updatedSave] });
        }

        return summarizeCharacter({ ...updatedChar, saves: primarySave ? [primarySave] : [] });
    });
}

export async function deleteOwnedCharacter(userId: string, characterId: string): Promise<void> {
    const deleted = await prisma.character.deleteMany({
        where: { id: characterId, ownerId: userId },
    });
    if (deleted.count === 0) {
        throw new ApiError(404, 'CHARACTER_NOT_FOUND', 'Character not found.');
    }
}
