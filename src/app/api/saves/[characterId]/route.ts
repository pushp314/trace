import { NextResponse } from 'next/server';
import { MAX_SAVE_BYTES } from '@/lib/validation/saveValidation';
import { requireAuthenticatedUser } from '@/server/auth/session';
import { getRequestCorrelationId, logServerEvent } from '@/server/observability/logger';
import { ApiError, toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import {
    getPrimarySaveForUser,
    updateSaveWithOptimisticConcurrency,
} from '@/server/services/cloudSaveService';

type RouteContext = { params: Promise<{ characterId: string }> };

function validateId(characterId: string): string {
    const clean = characterId?.trim();
    if (!clean || clean.length > 64) {
        throw new ApiError(400, 'INVALID_ID', 'Invalid character identifier.');
    }
    return clean;
}

export async function GET(request: Request, context: RouteContext) {
    const requestId = getRequestCorrelationId(request);
    try {
        const sessionUser = await requireAuthenticatedUser();
        const { characterId } = await context.params;
        const save = await getPrimarySaveForUser(sessionUser.userId, validateId(characterId));
        return NextResponse.json(
            { ok: true, requestId, save },
            { headers: { 'x-request-id': requestId } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}

export async function PUT(request: Request, context: RouteContext) {
    const requestId = getRequestCorrelationId(request);
    try {
        const sessionUser = await requireAuthenticatedUser();
        checkRateLimit(`write:save:${sessionUser.userId}`, 90, 60_000);
        const { characterId } = await context.params;
        const safeCharId = validateId(characterId);
        const body = await readJsonBodyBounded(request, MAX_SAVE_BYTES + 16_384);
        const save = await updateSaveWithOptimisticConcurrency(
            sessionUser.userId,
            safeCharId,
            body,
        );
        logServerEvent('info', 'cloud_save_synced', {
            requestId,
            characterId: safeCharId,
            revision: save.revision,
        });
        return NextResponse.json(
            { ok: true, requestId, save },
            { headers: { 'x-request-id': requestId } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
