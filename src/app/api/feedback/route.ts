import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { getRequestCorrelationId, logServerEvent } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import { submitPlayerFeedback } from '@/server/services/feedbackService';
import { recordMvpMetricEvent } from '@/server/services/metricsService';

export async function POST(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const session = await auth();
        const userId = session?.user?.id ?? null;
        const forwardedFor =
            request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
        const rateKey = userId ? `feedback:user:${userId}` : `feedback:ip:${forwardedFor}`;
        checkRateLimit(rateKey, 6, 60_000);

        const body = await readJsonBodyBounded(request, 16_000);
        const created = await submitPlayerFeedback(body, { userId });

        void recordMvpMetricEvent({ eventName: 'feedback_submitted' }).catch(() => {});
        logServerEvent('info', 'feedback_submitted', {
            requestId,
            category: created.category,
            rating: created.rating,
        });

        return NextResponse.json(
            { ok: true, submission: created },
            { status: 201, headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
