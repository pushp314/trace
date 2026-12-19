import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveAuthoritativeBalanceOrRepair } from '@/features/economy/EconomyEngine';
import type { EconomySimulationState } from '@/features/economy/types';
import { requireAuthenticatedUser } from '@/server/auth/session';
import { getRequestCorrelationId } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import {
    loadEconomyStateFromDb,
    syncEconomyStateToDb,
} from '@/server/services/economyPersistenceService';

const syncEconomySchema = z.object({
    characterId: z.string().trim().min(1).max(64),
    economy: z.record(z.string(), z.unknown()),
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
        const data = await loadEconomyStateFromDb(user.userId, characterId);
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
        checkRateLimit(`write:economy:${user.userId}`, 30, 60_000);
        const body = await readJsonBodyBounded(request, 128_000);
        const parsed = syncEconomySchema.parse(body);
        const safeEco = resolveAuthoritativeBalanceOrRepair(
            parsed.economy as unknown as EconomySimulationState,
            50,
            'python_engineer',
            'Engineering Intern',
            'ACM-0172',
        );
        await syncEconomyStateToDb(user.userId, parsed.characterId, safeEco);
        return NextResponse.json(
            { ok: true },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
