import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';
import Google from 'next-auth/providers/google';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/server/db/prisma';

export interface ConfiguredAuthProviders {
    github: boolean;
    google: boolean;
}

export function getConfiguredAuthProviders(): ConfiguredAuthProviders {
    return {
        github: Boolean(
            process.env.AUTH_GITHUB_ID?.trim() && process.env.AUTH_GITHUB_SECRET?.trim(),
        ),
        google: Boolean(
            process.env.AUTH_GOOGLE_ID?.trim() && process.env.AUTH_GOOGLE_SECRET?.trim(),
        ),
    };
}

function buildProviders() {
    const providers = [];
    const configured = getConfiguredAuthProviders();

    if (configured.github) {
        providers.push(
            GitHub({
                clientId: process.env.AUTH_GITHUB_ID!,
                clientSecret: process.env.AUTH_GITHUB_SECRET!,
            }),
        );
    }

    if (configured.google) {
        providers.push(
            Google({
                clientId: process.env.AUTH_GOOGLE_ID!,
                clientSecret: process.env.AUTH_GOOGLE_SECRET!,
            }),
        );
    }

    return providers;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
    adapter: PrismaAdapter(prisma),
    session: {
        strategy: 'database',
    },
    trustHost: process.env.AUTH_TRUST_HOST === 'true' || process.env.NODE_ENV !== 'production',
    providers: buildProviders(),
    pages: {
        signIn: '/',
        error: '/',
    },
    callbacks: {
        session({ session, user }) {
            if (session.user && user?.id) {
                session.user.id = user.id;
            }
            return session;
        },
    },
});
