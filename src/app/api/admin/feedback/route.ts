import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/server/auth/session';
import { getRequestCorrelationId } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';
import {
    exportAdminFeedbackCsv,
    listAdminFeedback,
    updateAdminFeedbackStatus,
} from '@/server/services/feedbackService';
import { summarizeMvpMetrics } from '@/server/services/metricsService';

export async function GET(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        await requireAdminUser();
        const url = new URL(request.url);
        const format = url.searchParams.get('format');
        if (format === 'csv') {
            const csv = await exportAdminFeedbackCsv();
            return new NextResponse(csv, {
                status: 200,
                headers: {
                    'Content-Type': 'text/csv; charset=utf-8',
                    'Content-Disposition': 'attachment; filename="trace-beta-feedback.csv"',
                    'Cache-Control': 'no-store',
                    'x-request-id': requestId,
                },
            });
        }

        const [feedback, metrics] = await Promise.all([
            listAdminFeedback({
                category: url.searchParams.get('category') ?? undefined,
                status: url.searchParams.get('status') ?? undefined,
                search: url.searchParams.get('search') ?? undefined,
            }),
            summarizeMvpMetrics(),
        ]);

        return NextResponse.json(
            { ok: true, ...feedback, metrics },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}

export async function PATCH(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const admin = await requireAdminUser();
        checkRateLimit(`admin:feedback:${admin.userId}`, 60, 60_000);
        const body = await readJsonBodyBounded(request, 8_000);
        const updated = await updateAdminFeedbackStatus(body);
        return NextResponse.json(
            { ok: true, item: updated },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
