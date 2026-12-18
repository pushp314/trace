import { auth } from '@/auth';
import { ApiError } from '@/server/security/errors';

export interface AuthenticatedSessionUser {
    userId: string;
    name: string | null;
    email: string | null;
    image: string | null;
}

/**
 * Derives the current authenticated user exclusively from the verified server session.
 * Rejects unauthenticated requests with 401 and never trusts client-supplied owner IDs.
 */
export async function requireAuthenticatedUser(): Promise<AuthenticatedSessionUser> {
    const session = await auth();
    const user = session?.user;
    const userId = user?.id;
    if (!user || !userId || typeof userId !== 'string') {
        throw new ApiError(401, 'UNAUTHORIZED', 'Authentication is required for this operation.');
    }

    return {
        userId,
        name: user.name ?? null,
        email: user.email ?? null,
        image: user.image ?? null,
    };
}
