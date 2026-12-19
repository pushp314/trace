import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ALLOWED_AGENT_ACTIONS, type AgentInferenceRequest } from '@/features/living-world/types';
import { ollamaProvider } from '@/server/ai/ollamaProvider';
import { getRequestCorrelationId } from '@/server/observability/logger';
import { toSafeErrorResponse } from '@/server/security/errors';
import { readJsonBodyBounded } from '@/server/security/http';
import { checkRateLimit } from '@/server/security/rateLimit';

const decideRequestSchema = z.object({
    enableAi: z.boolean().default(true),
    requestId: z.string().trim().min(1).max(64),
    priority: z.enum(['interactive', 'background']).default('interactive'),
    agent: z.object({
        id: z.enum(['maya_chen', 'daniel_brooks', 'victor_hale', 'sofia_bennett', 'noah_mercer']),
        name: z.string().trim().min(1).max(60),
        occupation: z.string().trim().min(1).max(80),
        traits: z.array(z.string().trim().max(40)).max(6),
        currentLocation: z.string().trim().min(1).max(40),
        homeLocation: z.string().trim().min(1).max(40),
        workplace: z.string().trim().min(1).max(40),
        energy: z.number().finite().min(0).max(100),
        socialNeeds: z.number().finite().min(0).max(100),
        stress: z.number().finite().min(0).max(100),
        balance: z.number().int().min(0).max(1_000_000),
        currentActivity: z.string().trim().max(160),
        personalGoals: z.array(z.string().trim().max(160)).max(4),
        relevantStoryKnowledge: z.array(z.string().trim().max(180)).max(8),
        playerTrust: z.number().int().min(-100).max(100).optional(),
    }),
    worldContext: z.object({
        day: z.number().int().min(1).max(10_000),
        timeLabel: z.string().trim().max(60),
        weekday: z.string().trim().max(12),
        isWorkingHours: z.boolean(),
        isHoliday: z.boolean(),
    }),
    memories: z
        .array(
            z.object({
                type: z.enum([
                    'recent_conversation',
                    'personal_experience',
                    'world_event',
                    'relationship_change',
                    'observed_fact',
                    'unverified_belief',
                    'goal_update',
                ]),
                summary: z.string().trim().max(200),
                importance: z.number().int().min(1).max(10),
                verified: z.boolean(),
            }),
        )
        .max(6),
    allowedTargets: z.array(z.string().trim().min(1).max(64)).min(1).max(24),
    allowedActions: z
        .array(
            z.enum([
                'TALK',
                'GO_TO_LOCATION',
                'ATTEND_WORK',
                'STUDY',
                'REST',
                'VISIT_FAMILY',
                'BUY_ITEM',
                'OFFER_HELP',
                'DECLINE_REQUEST',
                'REQUEST_MEETING',
                'REPORT_OBSERVATION',
                'CHANGE_GOAL',
                'WAIT',
            ]),
        )
        .min(1)
        .max(ALLOWED_AGENT_ACTIONS.length),
    playerMessage: z.string().trim().max(260).optional(),
    playerName: z.string().trim().max(40).optional(),
    playerCareerTitle: z.string().trim().max(40).optional(),
});

export async function POST(request: Request) {
    const requestId = getRequestCorrelationId(request);
    try {
        const ip = request.headers.get('x-forwarded-for') ?? 'local';
        checkRateLimit(`ai:decide:${ip}`, 25, 60_000);

        const body = await readJsonBodyBounded(request, 16_384);
        const parsed = decideRequestSchema.parse(body);

        const reqPayload: AgentInferenceRequest = {
            requestId: parsed.requestId,
            priority: parsed.priority,
            agent: parsed.agent as AgentInferenceRequest['agent'],
            worldContext: parsed.worldContext,
            memories: parsed.memories,
            allowedTargets: parsed.allowedTargets,
            allowedActions: parsed.allowedActions,
            playerMessage: parsed.playerMessage,
            playerName: parsed.playerName,
            playerCareerTitle: parsed.playerCareerTitle,
        };

        const outcome = await ollamaProvider.proposeValidatedWithFallback(
            reqPayload,
            parsed.enableAi,
        );

        return NextResponse.json(
            {
                ok: true,
                proposal: outcome.result.proposal,
                provider: outcome.result.provider,
                fallbackTriggered: outcome.fallbackTriggered,
                validationError: outcome.validationError,
                durationMs: outcome.result.durationMs,
                promptTokens: outcome.result.promptTokens ?? 0,
                evalTokens: outcome.result.evalTokens ?? 0,
            },
            { headers: { 'x-request-id': requestId, 'Cache-Control': 'no-store' } },
        );
    } catch (err) {
        return toSafeErrorResponse(err, request);
    }
}
