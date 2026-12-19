// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

if (!process.env.DATABASE_URL) {
    const envFile = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envFile)) {
        for (const line of fs.readFileSync(envFile, 'utf-8').split('\n')) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eq = trimmed.indexOf('=');
            if (eq === -1) continue;
            const key = trimmed.slice(0, eq).trim();
            const val = trimmed
                .slice(eq + 1)
                .trim()
                .replace(/^"(.*)"$/, '$1');
            if (!process.env[key]) {
                process.env[key] = val;
            }
        }
    }
}

const { mockAuth } = vi.hoisted(() => ({
    mockAuth: vi.fn<() => Promise<{ user: { id: string; email?: string | null } } | null>>(
        async () => null,
    ),
}));

vi.mock('@/auth', () => ({
    auth: mockAuth,
    getConfiguredAuthProviders: vi.fn(() => ({ github: false, google: false })),
}));

import { TRACE_VERSION } from '@/lib/version';
import { resolveAiOperatingMode } from '@/server/ai/ollamaProvider';
import { isConfiguredAdminEmail, requireAdminUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { ApiError } from '@/server/security/errors';
import {
    exportAdminFeedbackCsv,
    listAdminFeedback,
    submitPlayerFeedback,
    updateAdminFeedbackStatus,
} from '@/server/services/feedbackService';
import { recordMvpMetricEvent, summarizeMvpMetrics } from '@/server/services/metricsService';

describe('TRACE-011 Beta Feedback, Metrics, AI Mode & Maintainer Triage', () => {
    const runTag = `beta_unit_${Date.now()}`;
    const createdFeedbackIds: string[] = [];
    const createdMetricIds: string[] = [];
    const originalEnv = { ...process.env };

    beforeAll(() => {
        mockAuth.mockResolvedValue(null);
    });

    afterAll(async () => {
        process.env = originalEnv;
        if (createdFeedbackIds.length > 0) {
            await prisma.feedbackSubmission.deleteMany({
                where: { id: { in: createdFeedbackIds } },
            });
        }
        if (createdMetricIds.length > 0) {
            await prisma.mvpMetricEvent.deleteMany({
                where: { id: { in: createdMetricIds } },
            });
        }
    });

    it('resolves PUBLIC_SIMULATION safely in production by default and LOCAL_AI when configured', () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('AI_MODE', '');
        vi.stubEnv('ENABLE_LOCAL_OLLAMA', '');
        expect(resolveAiOperatingMode()).toBe('PUBLIC_SIMULATION');

        vi.stubEnv('NODE_ENV', 'development');
        vi.stubEnv('AI_MODE', '');
        expect(resolveAiOperatingMode()).toBe('LOCAL_AI');

        vi.stubEnv('AI_MODE', 'PUBLIC_SIMULATION');
        expect(resolveAiOperatingMode()).toBe('PUBLIC_SIMULATION');
        vi.unstubAllEnvs();
    });

    it('enforces fail-closed maintainer allowlist for requireAdminUser', async () => {
        vi.stubEnv('TRACE_ADMIN_EMAILS', 'maintainer@trace.local,lead@trace.local');
        expect(isConfiguredAdminEmail('Maintainer@trace.local')).toBe(true);
        expect(isConfiguredAdminEmail('player@trace.local')).toBe(false);

        mockAuth.mockResolvedValueOnce(null);
        await expect(requireAdminUser()).rejects.toMatchObject({ status: 401 });

        mockAuth.mockResolvedValueOnce({
            user: { id: 'usr-nonadmin', email: 'player@trace.local' },
        });
        await expect(requireAdminUser()).rejects.toMatchObject({ status: 403 });

        mockAuth.mockResolvedValueOnce({
            user: { id: 'usr-admin', email: 'lead@trace.local' },
        });
        const admin = await requireAdminUser();
        expect(admin.userId).toBe('usr-admin');

        vi.stubEnv('TRACE_ADMIN_EMAILS', '');
        expect(isConfiguredAdminEmail('lead@trace.local')).toBe(false);
        mockAuth.mockResolvedValueOnce({
            user: { id: 'usr-admin', email: 'lead@trace.local' },
        });
        await expect(requireAdminUser()).rejects.toBeInstanceOf(ApiError);
        vi.unstubAllEnvs();
    });

    it('validates feedback, blocks spam honeypot, persists diagnostics, updates triage, and escapes CSV formulas', async () => {
        await expect(
            submitPlayerFeedback(
                {
                    rating: 5,
                    category: 'Bug',
                    message: '=HYPERLINK("http://evil.invalid","click") spam bot test payload',
                    consentDiagnostics: false,
                    website: 'https://spam-bot.example',
                },
                { userId: null },
            ),
        ).rejects.toMatchObject({ code: 'SPAM_REJECTED' });

        const formulaMsg = `=SUM(1,2) ${runTag} helpful beta note on HUD contrast`;
        const created = await submitPlayerFeedback(
            {
                rating: 4,
                category: 'Graphics and UI',
                career: 'python_engineer',
                message: formulaMsg,
                contactEmail: 'tester@example.com',
                consentDiagnostics: true,
                diagnostics: {
                    viewport: '1280x720',
                    currentMap: 'nova_city',
                    aiMode: 'PUBLIC_SIMULATION',
                    appVersion: TRACE_VERSION,
                },
                website: '',
            },
            { userId: null },
        );
        createdFeedbackIds.push(created.id);
        expect(created.appVersion).toBe('1.0.0-beta.1');
        expect(created.rating).toBe(4);

        const listed = await listAdminFeedback({ search: runTag });
        expect(listed.items.some((i) => i.id === created.id)).toBe(true);
        expect(listed.summary.totalSubmissions).toBeGreaterThanOrEqual(1);

        const updated = await updateAdminFeedbackStatus({
            id: created.id,
            status: 'planned',
            severity: 'low',
            adminNotes: '+cmd|reviewed',
        });
        expect(updated.status).toBe('planned');
        expect(updated.severity).toBe('low');

        const csv = await exportAdminFeedbackCsv();
        expect(csv).toContain(`"'=SUM(1,2) ${runTag}`);
        expect(csv).toContain(`"'+cmd|reviewed"`);
    });

    it('records and summarizes allowed MVP funnel metrics while rejecting unknown event names', async () => {
        const rec = await recordMvpMetricEvent({
            eventName: 'game_started',
            career: 'cybersecurity_engineer',
            mapId: 'apartment',
            sessionTag: runTag,
        });
        createdMetricIds.push(rec.id);
        expect(rec.eventName).toBe('game_started');

        await expect(
            recordMvpMetricEvent({
                eventName: 'arbitrary_unapproved_event',
            }),
        ).rejects.toThrow();

        const summary = await summarizeMvpMetrics();
        expect(summary.game_started).toBeGreaterThanOrEqual(1);
    });
});
