import { NextResponse } from 'next/server';
import {
    isServerOllamaEnabled,
    ollamaProvider,
    resolveAiOperatingMode,
    resolveConfiguredOllamaModel,
} from '@/server/ai/ollamaProvider';
import { getRequestCorrelationId } from '@/server/observability/logger';

export async function GET(request: Request) {
    const requestId = getRequestCorrelationId(request);
    const health = await ollamaProvider.healthCheck();
    const diag = ollamaProvider.getDiagnostics();

    return NextResponse.json(
        {
            ok: true,
            aiMode: resolveAiOperatingMode(),
            ollamaReachable: health.ok,
            serverAiEnabled: isServerOllamaEnabled(),
            configuredModel: resolveConfiguredOllamaModel(),
            latencyMs: health.latencyMs ?? 0,
            queueLength: diag.queueLength,
            inFlight: diag.inFlight,
            fallbackCount: diag.fallbackCount,
            lastError: health.error,
        },
        {
            headers: {
                'x-request-id': requestId,
                'Cache-Control': 'no-store',
            },
        },
    );
}
