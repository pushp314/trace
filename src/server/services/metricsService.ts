import { z } from 'zod';
import { TRACE_VERSION } from '@/lib/version';
import { prisma } from '@/server/db/prisma';

export const ALLOWED_MVP_METRIC_EVENTS = [
    'game_started',
    'career_selected',
    'intro_completed',
    'first_mission_started',
    'first_mission_completed',
    'campaign_completed',
    'feedback_submitted',
    'recoverable_error',
] as const;

export type MvpMetricEventName = (typeof ALLOWED_MVP_METRIC_EVENTS)[number];

export const mvpMetricInputSchema = z.object({
    eventName: z.enum(ALLOWED_MVP_METRIC_EVENTS),
    career: z.enum(['python_engineer', 'cybersecurity_engineer']).optional(),
    mapId: z.string().trim().max(64).optional(),
    sessionTag: z.string().trim().max(48).optional(),
});

export async function recordMvpMetricEvent(rawInput: unknown) {
    const input = mvpMetricInputSchema.parse(rawInput);
    return prisma.mvpMetricEvent.create({
        data: {
            eventName: input.eventName,
            career: input.career ?? null,
            mapId: input.mapId ?? null,
            sessionTag: input.sessionTag ?? null,
            appVersion: TRACE_VERSION,
        },
        select: {
            id: true,
            eventName: true,
        },
    });
}

export async function summarizeMvpMetrics() {
    const grouped = await prisma.mvpMetricEvent.groupBy({
        by: ['eventName'],
        _count: { _all: true },
    });
    return Object.fromEntries(grouped.map((g) => [g.eventName, g._count._all]));
}
