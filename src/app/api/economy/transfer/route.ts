import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/server/auth/session';
import { getRequestCorrelationId } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import { executeAuthoritativeBankTransferInDb } from '@/server/services/economyPersistenceService';

export async function POST(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const user = await requireAuthenticatedUser();
        checkRateLimit(`write:economy-transfer:${user.userId}`, 20, 60_000);
        const body = await readJsonBodyBounded(request, 16_000);
        const result = await executeAuthoritativeBankTransferInDb(user.userId, body);
        return NextResponse.json(
            { ok: true, ...result },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
