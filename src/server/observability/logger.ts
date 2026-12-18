import crypto from 'node:crypto';

export type LogLevel = 'info' | 'warn' | 'error';

const REDACTED_KEYS = new Set([
    'password',
    'secret',
    'token',
    'cookie',
    'authorization',
    'access_token',
    'refresh_token',
    'id_token',
    'snapshot',
    'rawsave',
    'sourcecode',
    'virtualfileedits',
    'code',
]);

function sanitizeMeta(
    input: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
    if (!input) return undefined;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input)) {
        if (REDACTED_KEYS.has(k.toLowerCase())) {
            out[k] = '[REDACTED]';
        } else if (typeof v === 'string' && v.length > 256) {
            out[k] = `${v.slice(0, 256)}...`;
        } else {
            out[k] = v;
        }
    }
    return out;
}

export function getRequestCorrelationId(request?: Request): string {
    const raw = request?.headers.get('x-request-id')?.trim();
    if (raw && /^[a-zA-Z0-9_-]{4,64}$/.test(raw)) {
        return raw;
    }
    return crypto.randomUUID();
}

export function logServerEvent(
    level: LogLevel,
    event: string,
    meta?: Record<string, unknown>,
): void {
    const record = {
        ts: new Date().toISOString(),
        level,
        event,
        ...sanitizeMeta(meta),
    };
    const line = JSON.stringify(record);
    if (level === 'error') {
        console.error(line);
    } else if (level === 'warn') {
        console.warn(line);
    } else if (process.env.NODE_ENV !== 'test') {
        console.info(line);
    }
}
