import { NextResponse } from 'next/server';
import { MAX_SAVE_BYTES } from '@/lib/validation/saveValidation';
import { requireAuthenticatedUser } from '@/server/auth/session';
import { getRequestCorrelationId, logServerEvent } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import { importGuestSaveForUser } from '@/server/services/cloudSaveService';

export async function POST(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const sessionUser = await requireAuthenticatedUser();
        checkRateLimit(`write:import:${sessionUser.userId}`, 20, 60_000);
        const body = await readJsonBodyBounded(request, MAX_SAVE_BYTES + 16_384);
        const imported = await importGuestSaveForUser(sessionUser.userId, body);
        logServerEvent('info', 'guest_save_imported', {
            requestId,
            characterId: imported.characterId,
        });
        return NextResponse.json(
            { ok: true, requestId, ...imported },
            { status: 201, headers: { 'x-request-id': requestId } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
