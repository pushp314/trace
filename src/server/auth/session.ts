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

export function isConfiguredAdminEmail(email: string | null | undefined): boolean {
    if (!email) return false;
    const raw = process.env.TRACE_ADMIN_EMAILS?.trim();
    if (!raw) return false;
    const normalized = email.trim().toLowerCase();
    const allowlist = raw
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter((e) => e.length > 0);
    return allowlist.includes(normalized);
}

/**
 * Enforces administrator authorization strictly server-side using TRACE_ADMIN_EMAILS.
 * Fails closed (403) when TRACE_ADMIN_EMAILS is unset or does not match the signed-in user.
 */
export async function requireAdminUser(): Promise<AuthenticatedSessionUser> {
    const user = await requireAuthenticatedUser();
    if (!isConfiguredAdminEmail(user.email)) {
        throw new ApiError(403, 'FORBIDDEN', 'Administrator access is required.');
    }
    return user;
}
