import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/server/auth/session';
import { ApiError, toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import {
    deleteOwnedCharacter,
    getOwnedCharacterWithSave,
    updateOwnedCharacter,
} from '@/server/services/characterService';

type RouteContext = { params: Promise<{ characterId: string }> };

function validateId(characterId: string): string {
    const clean = characterId?.trim();
    if (!clean || clean.length > 64) {
        throw new ApiError(400, 'INVALID_ID', 'Invalid character identifier.');
    }
    return clean;
}

export async function GET(_request: Request, context: RouteContext) {
    try {
        const sessionUser = await requireAuthenticatedUser();
        const { characterId } = await context.params;
        const result = await getOwnedCharacterWithSave(sessionUser.userId, validateId(characterId));
        return NextResponse.json({ ok: true, ...result });
    } catch (err) {
        return toSafeErrorResponse(err);
    }
}

export async function PATCH(request: Request, context: RouteContext) {
    try {
        const sessionUser = await requireAuthenticatedUser();
        checkRateLimit(`write:char_update:${sessionUser.userId}`, 40, 60_000);
        const { characterId } = await context.params;
        const body = await readJsonBodyBounded(request, 4096);
        const character = await updateOwnedCharacter(
            sessionUser.userId,
            validateId(characterId),
            body,
        );
        return NextResponse.json({ ok: true, character });
    } catch (err) {
        return toSafeErrorResponse(err);
    }
}

export async function DELETE(_request: Request, context: RouteContext) {
    try {
        const sessionUser = await requireAuthenticatedUser();
        checkRateLimit(`write:char_delete:${sessionUser.userId}`, 20, 60_000);
        const { characterId } = await context.params;
        await deleteOwnedCharacter(sessionUser.userId, validateId(characterId));
        return NextResponse.json({ ok: true, deleted: true });
    } catch (err) {
        return toSafeErrorResponse(err);
    }
}
