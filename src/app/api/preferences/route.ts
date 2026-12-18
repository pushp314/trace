import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/server/auth/session';
import { getRequestCorrelationId } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import {
    getPreferencesForUser,
    updatePreferencesForUser,
} from '@/server/services/preferencesService';

export async function GET(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const sessionUser = await requireAuthenticatedUser();
        const preferences = await getPreferencesForUser(sessionUser.userId);
        return NextResponse.json(
            { ok: true, preferences },
            { headers: { 'x-request-id': requestId } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}

export async function PUT(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const sessionUser = await requireAuthenticatedUser();
        checkRateLimit(`write:prefs:${sessionUser.userId}`, 40, 60_000);
        const body = await readJsonBodyBounded(request, 8192);
        const preferences = await updatePreferencesForUser(sessionUser.userId, body);
        return NextResponse.json(
            { ok: true, preferences },
            { headers: { 'x-request-id': requestId } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
