import { NextResponse } from 'next/server';
import { ollamaProvider } from '@/server/ai/ollamaProvider';
import { getRequestCorrelationId } from '@/server/observability/logger';

export async function GET(request: Request) {
    const requestId = getRequestCorrelationId(request);
    if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
            { ok: false, error: 'Not available in production' },
            { status: 404, headers: { 'x-request-id': requestId } },
        );
    }

    const diagnostics = ollamaProvider.getDiagnostics();
    return NextResponse.json(
        {
            ok: true,
            diagnostics,
        },
        { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } },
    );
}
