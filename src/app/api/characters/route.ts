import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/server/auth/session';
import { getRequestCorrelationId } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import { createCharacterForUser, listCharactersForUser } from '@/server/services/characterService';

export async function GET(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const sessionUser = await requireAuthenticatedUser();
        const characters = await listCharactersForUser(sessionUser.userId);
        return NextResponse.json(
            { ok: true, characters },
            { headers: { 'x-request-id': requestId } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}

export async function POST(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const sessionUser = await requireAuthenticatedUser();
        checkRateLimit(`write:char:${sessionUser.userId}`, 30, 60_000);
        const body = await readJsonBodyBounded(request, 8192);
        const created = await createCharacterForUser(sessionUser.userId, body);
        return NextResponse.json(
            { ok: true, ...created },
            { status: 201, headers: { 'x-request-id': requestId } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
