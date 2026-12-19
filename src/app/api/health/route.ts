import { NextResponse } from 'next/server';
import { TRACE_VERSION } from '@/lib/version';
import { prisma } from '@/server/db/prisma';
import { getRequestCorrelationId, logServerEvent } from '@/server/observability/logger';

export async function GET(request: Request) {
    const requestId = getRequestCorrelationId(request);
    const headers = {
        'x-request-id': requestId,
        'Cache-Control': 'no-store',
    };

    try {
        await prisma.$queryRaw`SELECT 1`;
        return NextResponse.json(
            {
                ok: true,
                status: 'ready',
                version: TRACE_VERSION,
                database: 'connected',
                uptimeSeconds: Math.round(process.uptime()),
                requestId,
                timestamp: new Date().toISOString(),
            },
            { status: 200, headers },
        );
    } catch {
        logServerEvent('error', 'health_check_db_unavailable', { requestId });
        return NextResponse.json(
            {
                ok: false,
                status: 'degraded',
                version: TRACE_VERSION,
                database: 'unavailable',
                requestId,
                timestamp: new Date().toISOString(),
            },
            { status: 503, headers },
        );
    }
}
