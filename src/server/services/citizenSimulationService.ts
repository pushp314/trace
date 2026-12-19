import type { Prisma } from '@prisma/client';
import type {
    CitizenAgentState,
    CitizenId,
    CitizenMemoryEntry,
} from '@/features/living-world/types';
import { prisma } from '@/server/db/prisma';
import { ApiError } from '@/server/security/errors';

async function assertCharacterOwnership(userId: string, characterId: string): Promise<void> {
    const owned = await prisma.character.findFirst({
        where: { id: characterId, ownerId: userId },
        select: { id: true },
    });
    if (!owned) {
        throw new ApiError(404, 'CHARACTER_NOT_FOUND', 'Character does not exist.');
    }
}

export async function loadCitizenStatesFromDb(userId: string, characterId: string) {
    await assertCharacterOwnership(userId, characterId);
    const [agentRows, memoryRows] = await Promise.all([
        prisma.citizenAgentState.findMany({
            where: { characterId },
            orderBy: { agentId: 'asc' },
        }),
        prisma.citizenMemory.findMany({
            where: { characterId, archived: false },
            orderBy: [{ importance: 'desc' }, { worldMinute: 'desc' }],
            take: 120,
        }),
    ]);

    return {
        agentStates: agentRows,
        memories: memoryRows,
    };
}

export async function syncCitizenStatesToDb(
    userId: string,
    characterId: string,
    agents: Record<CitizenId, CitizenAgentState>,
): Promise<void> {
    await assertCharacterOwnership(userId, characterId);

    await prisma.$transaction(async (tx) => {
        for (const agent of Object.values(agents)) {
            await tx.citizenAgentState.upsert({
                where: {
                    characterId_agentId: {
                        characterId,
                        agentId: agent.id,
                    },
                },
                create: {
                    characterId,
                    agentId: agent.id,
                    stateJson: agent as unknown as Prisma.InputJsonValue,
                },
                update: {
                    stateJson: agent as unknown as Prisma.InputJsonValue,
                },
            });

            const entries: CitizenMemoryEntry[] = agent.recentMemories.slice(0, 24);
            for (const mem of entries) {
                await tx.citizenMemory.upsert({
                    where: {
                        characterId_agentId_memoryId: {
                            characterId,
                            agentId: agent.id,
                            memoryId: mem.id,
                        },
                    },
                    create: {
                        characterId,
                        agentId: agent.id,
                        memoryId: mem.id,
                        memoryType: mem.type,
                        summary: mem.summary,
                        importance: mem.importance,
                        worldMinute: mem.worldMinute,
                        relatedEntityId: mem.relatedEntityId ?? null,
                        verified: mem.verified,
                        archived: Boolean(mem.archived),
                    },
                    update: {
                        summary: mem.summary,
                        importance: mem.importance,
                        archived: Boolean(mem.archived),
                    },
                });
            }
        }
    });
}
