import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sanitizeLivingWorldState } from '@/features/living-world/SimulationPersistenceService';
import { requireAuthenticatedUser } from '@/server/auth/session';
import { getRequestCorrelationId } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import {
    loadCitizenStatesFromDb,
    syncCitizenStatesToDb,
} from '@/server/services/citizenSimulationService';

const syncMemoriesSchema = z.object({
    characterId: z.string().trim().min(1).max(64),
    livingWorld: z.unknown(),
});

export async function GET(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const user = await requireAuthenticatedUser();
        const url = new URL(request.url);
        const characterId = url.searchParams.get('characterId') ?? '';
        if (!characterId) {
            return NextResponse.json(
                { ok: false, error: 'Missing characterId' },
                { status: 400, headers: { 'x-request-id': requestId } },
            );
        }
        const data = await loadCitizenStatesFromDb(user.userId, characterId);
        return NextResponse.json(
            { ok: true, ...data },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}

export async function PUT(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const user = await requireAuthenticatedUser();
        checkRateLimit(`write:living-world:${user.userId}`, 30, 60_000);
        const body = await readJsonBodyBounded(request, 128_000);
        const parsed = syncMemoriesSchema.parse(body);
        const cleanWorld = sanitizeLivingWorldState(parsed.livingWorld);
        await syncCitizenStatesToDb(user.userId, parsed.characterId, cleanWorld.agents);
        return NextResponse.json(
            { ok: true },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
