import { NextResponse } from 'next/server';
import { getRequestCorrelationId } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import { recordMvpMetricEvent } from '@/server/services/metricsService';

export async function POST(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const forwardedFor =
            request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
        checkRateLimit(`metrics:${forwardedFor}`, 40, 60_000);
        const body = await readJsonBodyBounded(request, 4_000);
        const recorded = await recordMvpMetricEvent(body);
        return NextResponse.json(
            { ok: true, recorded },
            { status: 201, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
