import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/server/auth/session';
import { getRequestCorrelationId } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { listCharactersForUser } from '@/server/services/characterService';
import { getPreferencesForUser } from '@/server/services/preferencesService';

export async function GET(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const sessionUser = await requireAuthenticatedUser();
        const [characters, preferences] = await Promise.all([
            listCharactersForUser(sessionUser.userId),
            getPreferencesForUser(sessionUser.userId),
        ]);

        return NextResponse.json(
            {
                ok: true,
                requestId,
                profile: {
                    id: sessionUser.userId,
                    displayName: sessionUser.name,
                    email: sessionUser.email,
                    image: sessionUser.image,
                    characterCount: characters.length,
                    maxCharacters: 3,
                },
                characters,
                preferences,
            },
            { headers: { 'x-request-id': requestId } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
