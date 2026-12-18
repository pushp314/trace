import { ApiError } from './errors';

interface Bucket {
    timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export function checkRateLimit(
    key: string,
    maxRequests = 90,
    windowMs = 60_000,
): { remaining: number } {
    const now = Date.now();
    const cutoff = now - windowMs;
    const entry = buckets.get(key) ?? { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

    if (entry.timestamps.length >= maxRequests) {
        buckets.set(key, entry);
        throw new ApiError(
            429,
            'RATE_LIMITED',
            'Too many write requests. Please wait a moment before saving again.',
        );
    }

    entry.timestamps.push(now);
    buckets.set(key, entry);

    // Prevent unbounded growth on long-lived servers
    if (buckets.size > 2000) {
        for (const [k, v] of buckets.entries()) {
            if (v.timestamps.length === 0 || v.timestamps[v.timestamps.length - 1] <= cutoff) {
                buckets.delete(k);
            }
        }
    }

    return { remaining: maxRequests - entry.timestamps.length };
}

export function resetRateLimiterForTests(): void {
    buckets.clear();
}
