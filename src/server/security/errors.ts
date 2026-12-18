import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getRequestCorrelationId, logServerEvent } from '@/server/observability/logger';

export class ApiError extends Error {
    public readonly status: number;
    public readonly code: string;
    public readonly details?: unknown;

    constructor(status: number, code: string, message: string, details?: unknown) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

export function toSafeErrorResponse(err: unknown, request?: Request): NextResponse {
    const requestId = getRequestCorrelationId(request);
    const headers = { 'x-request-id': requestId };

    if (err instanceof ApiError) {
        if (err.status >= 500) {
            logServerEvent('error', 'api_error', {
                requestId,
                errorCode: err.code,
                status: err.status,
            });
        } else if (err.status !== 401) {
            logServerEvent('warn', 'api_rejected', {
                requestId,
                errorCode: err.code,
                status: err.status,
            });
        }
        return NextResponse.json(
            {
                ok: false,
                requestId,
                error: {
                    code: err.code,
                    message: err.message,
                    ...(err.details !== undefined ? { details: err.details } : {}),
                },
            },
            { status: err.status, headers },
        );
    }

    if (err instanceof ZodError) {
        const first = err.issues[0];
        logServerEvent('warn', 'api_validation_failed', {
            requestId,
            path: first?.path.join('.') || 'payload',
        });
        return NextResponse.json(
            {
                ok: false,
                requestId,
                error: {
                    code: 'VALIDATION_ERROR',
                    message: first
                        ? `${first.path.join('.') || 'payload'}: ${first.message}`
                        : 'Invalid request payload',
                },
            },
            { status: 400, headers },
        );
    }

    if (err instanceof SyntaxError) {
        logServerEvent('warn', 'api_invalid_json', { requestId });
        return NextResponse.json(
            {
                ok: false,
                requestId,
                error: {
                    code: 'INVALID_JSON',
                    message: 'Malformed JSON request body',
                },
            },
            { status: 400, headers },
        );
    }

    logServerEvent('error', 'api_unhandled_error', {
        requestId,
        errorName: err instanceof Error ? err.name : 'UnknownError',
    });

    // Never leak internal database schema, queries, or stack traces to clients
    return NextResponse.json(
        {
            ok: false,
            requestId,
            error: {
                code: 'INTERNAL_ERROR',
                message: 'A server error occurred while processing the request.',
            },
        },
        { status: 500, headers },
    );
}
