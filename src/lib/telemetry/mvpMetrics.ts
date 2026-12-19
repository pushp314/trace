'use client';

import type { MvpMetricEventName } from '@/server/services/metricsService';
import type { CareerId, MapId } from '@/types/game';

/**
 * Privacy-respecting, non-blocking MVP telemetry client.
 * Never logs conversations, player-authored code, device fingerprints, or save payloads.
 * Strictly honors `metricsEnabled` opt-out inside Settings.
 */
export function emitMvpMetric(
    eventName: MvpMetricEventName,
    options?: {
        metricsEnabled?: boolean;
        career?: CareerId;
        mapId?: MapId;
    },
): void {
    if (typeof window === 'undefined') return;
    if (options?.metricsEnabled === false) return;

    void fetch('/api/metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
            eventName,
            career: options?.career,
            mapId: options?.mapId,
        }),
    }).catch(() => {
        // Non-blocking best-effort metric; never interrupts gameplay
    });
}
