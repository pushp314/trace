import { NextResponse } from 'next/server';
import { getConfiguredAuthProviders } from '@/auth';

export async function GET() {
    return NextResponse.json({
        ok: true,
        providers: getConfiguredAuthProviders(),
    });
}
