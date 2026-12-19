// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

if (!process.env.DATABASE_URL) {
    const envFile = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envFile)) {
        for (const line of fs.readFileSync(envFile, 'utf-8').split('\n')) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eq = trimmed.indexOf('=');
            if (eq === -1) continue;
            const key = trimmed.slice(0, eq).trim();
            const rawVal = trimmed.slice(eq + 1).trim();
            const val = rawVal.replace(/^"(.*)"$/, '$1');
            if (!process.env[key]) {
                process.env[key] = val;
            }
        }
    }
}

import { validateAgentProposal } from '@/features/living-world/AgentActionValidator';
import { AgentDecisionEngine } from '@/features/living-world/AgentDecisionEngine';
import {
    applyOfflineCatchup,
    createInitialLivingWorldState,
    stepLivingWorldMinutes,
} from '@/features/living-world/AgentManager';
import {
    appendAgentMemory,
    grantAgentStoryKnowledge,
    retrieveRelevantMemories,
} from '@/features/living-world/AgentMemoryService';
import { canPlayerEnterResidence } from '@/features/living-world/AgentScheduler';
import { CITIZEN_IDS, CITIZEN_PROFILES } from '@/features/living-world/citizensCatalog';
import { validateAndExecutePurchase } from '@/features/living-world/EconomyEngine';
import { MockProvider } from '@/features/living-world/ai/MockProvider';
import {
    createInitialWorldClock,
    MAX_OFFLINE_CATCHUP_GAME_MINUTES,
} from '@/features/living-world/WorldClock';
import {
    BoundedSerialInferenceQueue,
    resolveConfiguredOllamaBaseUrl,
} from '@/server/ai/ollamaProvider';
import { prisma } from '@/server/db/prisma';
import { createCharacterForUser } from '@/server/services/characterService';
import {
    loadCitizenStatesFromDb,
    syncCitizenStatesToDb,
} from '@/server/services/citizenSimulationService';

describe('TRACE-009 Living World Simulation, Security & Persistence', () => {
    const disposableUserIds: string[] = [];
    let aliceId = '';
    let bobId = '';

    beforeAll(async () => {
        const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const alice = await prisma.user.create({
            data: {
                name: 'Living World Alice',
                email: `lw_alice_${suffix}@example.local`,
            },
        });
        const bob = await prisma.user.create({
            data: {
                name: 'Living World Bob',
                email: `lw_bob_${suffix}@example.local`,
            },
        });
        aliceId = alice.id;
        bobId = bob.id;
        disposableUserIds.push(aliceId, bobId);
    });

    afterAll(async () => {
        if (disposableUserIds.length > 0) {
            await prisma.user.deleteMany({
                where: { id: { in: disposableUserIds } },
            });
        }
    });

    it('initializes five distinct citizens with unique residences, schedules, integer finances, and epistemic isolation', () => {
        const state = createInitialLivingWorldState('2032-09-12T08:30:00.000Z');
        expect(CITIZEN_IDS).toHaveLength(5);

        const homeMaps = new Set(CITIZEN_IDS.map((id) => CITIZEN_PROFILES[id].homeMapId));
        expect(homeMaps.size).toBe(5);

        for (const id of CITIZEN_IDS) {
            const agent = state.agents[id];
            expect(Number.isInteger(agent.balance)).toBe(true);
            expect(agent.homeLocation).toBe(CITIZEN_PROFILES[id].homeMapId);
            expect(agent.relevantStoryKnowledge.join(' ')).not.toMatch(/the archivist is/i);
        }

        // Epistemic isolation: Noah investigates Project MIRROR, while Victor and Sofia know nothing about MIRROR initially
        expect(state.agents.noah_mercer.relevantStoryKnowledge.join(' ')).toMatch(/MIRROR/i);
        expect(state.agents.victor_hale.relevantStoryKnowledge.join(' ')).not.toMatch(/MIRROR/i);
        expect(state.agents.sofia_bennett.relevantStoryKnowledge.join(' ')).not.toMatch(/MIRROR/i);

        const baseVictorLen = state.agents.victor_hale.relevantStoryKnowledge.length;
        const baseSofiaLen = state.agents.sofia_bennett.relevantStoryKnowledge.length;
        const updatedVictor = grantAgentStoryKnowledge(
            state.agents.victor_hale,
            'Noticed unusual encrypted MIRROR telemetry near Acme Labs power bus.',
            520,
        );
        expect(updatedVictor.relevantStoryKnowledge).toHaveLength(baseVictorLen + 1);
        expect(state.agents.sofia_bennett.relevantStoryKnowledge).toHaveLength(baseSofiaLen);
        expect(state.agents.sofia_bennett.relevantStoryKnowledge.join(' ')).not.toMatch(/MIRROR/i);
    });

    it('advances deterministic schedules and daily finances without LLM calls and caps offline catch-up cleanly', () => {
        const startIso = '2032-09-12T08:30:00.000Z';
        let state = createInitialLivingWorldState(startIso);
        const mayaStartBalance = state.agents.maya_chen.balance;

        // Advance 270 game minutes -> 13:00 PM Day 1 (workday afternoon)
        state = stepLivingWorldMinutes(state, 270, {
            aiEnabled: false,
            preset: 'economy',
            nowIso: startIso,
        }).nextState;

        expect(state.clock.minuteOfDay).toBe(13 * 60);
        expect(state.agents.maya_chen.currentLocation).toBe('engineering_dept');
        expect(state.agents.daniel_brooks.currentLocation).toBe('security_dept');
        expect(state.agents.victor_hale.currentLocation).toBe('residence_hale_shop');
        expect(state.agents.maya_chen.balance).toBe(
            mayaStartBalance + CITIZEN_PROFILES.maya_chen.dailySalary,
        );

        // Advance another 360 minutes -> 19:00 PM Day 1 (evening household expenses + home return)
        state = stepLivingWorldMinutes(state, 360, {
            aiEnabled: false,
            preset: 'economy',
            nowIso: startIso,
        }).nextState;

        expect(state.agents.maya_chen.lastExpenseDay).toBe(1);
        expect(state.agents.maya_chen.balance).toBe(
            mayaStartBalance +
                CITIZEN_PROFILES.maya_chen.dailySalary -
                CITIZEN_PROFILES.maya_chen.dailyExpenses,
        );

        // Private residence visiting hours check (19:00 PM allowed, 22:30 PM blocked unless high trust)
        expect(canPlayerEnterResidence('residence_chen', state.clock, state.agents).allowed).toBe(
            true,
        );
        const lateNight = { ...state.clock, minuteOfDay: 22 * 60 + 30 };
        expect(canPlayerEnterResidence('residence_chen', lateNight, state.agents).allowed).toBe(
            false,
        );

        // Offline catch-up over a full real week still bounds simulated delta <= MAX_OFFLINE_CATCHUP_GAME_MINUTES (720)
        const baseRealMs = Date.parse('2032-09-12T08:30:00.000Z');
        const fresh = createInitialLivingWorldState(new Date(baseRealMs).toISOString());
        const caughtUp = applyOfflineCatchup(fresh, baseRealMs + 7 * 24 * 60 * 60 * 1000);
        const startTotalMin = 8 * 60 + 30;
        const endTotalMin = (caughtUp.clock.day - 1) * 1440 + caughtUp.clock.minuteOfDay;
        expect(endTotalMin - startTotalMin).toBeLessThanOrEqual(MAX_OFFLINE_CATCHUP_GAME_MINUTES);
    });

    it('summarizes and retrieves agent memories cleanly without unbounded growth', () => {
        let agent = createInitialLivingWorldState().agents.maya_chen;
        for (let i = 0; i < 30; i += 1) {
            agent = appendAgentMemory(agent, {
                id: `mem_test_${i}`,
                type: i % 5 === 0 ? 'observed_fact' : 'personal_experience',
                summary:
                    i === 15
                        ? 'Discovered anomalous MIRROR telemetry cron artifact on dev node.'
                        : `Completed sprint ticket #${i} and reviewed diff.`,
                importance: i === 15 ? 9 : 4,
                worldMinute: 500 + i * 15,
                relatedEntityId: i === 15 ? 'player' : undefined,
            });
        }

        expect(agent.recentMemories.length).toBeLessThanOrEqual(24);
        expect(agent.archivedSummaries.length).toBeGreaterThan(0);

        const hits = retrieveRelevantMemories(agent, {
            currentMinute: 1000,
            queryText: 'MIRROR cron artifact',
            relatedEntityId: 'player',
            limit: 3,
        });
        expect(hits[0]?.summary).toContain('MIRROR telemetry cron artifact');
    });

    it('rejects malicious or invalid LLM proposals and falls back deterministically', async () => {
        const state = createInitialLivingWorldState();
        const mock = new MockProvider();
        const engine = new AgentDecisionEngine(mock);

        // 1. Direct validator rejections
        const req = engine.buildRequest({
            requestId: 'req_val_1',
            agent: state.agents.noah_mercer,
            clock: state.clock,
            priority: 'interactive',
            playerMessage: 'What is Project MIRROR?',
        });

        expect(
            validateAgentProposal(
                {
                    agentId: 'noah_mercer',
                    intent: 'Leak secret',
                    actionType: 'TALK',
                    targetId: 'player',
                    dialogue: 'The Archivist is Marcus Hale all along!',
                    rationale: 'Spoiler test',
                },
                'noah_mercer',
                req,
            ).valid,
        ).toBe(false);

        expect(
            validateAgentProposal(
                {
                    agentId: 'noah_mercer',
                    intent: 'Execute SQL',
                    actionType: 'TALK',
                    targetId: 'unauthorized_root_shell',
                    dialogue: '<script>alert(1)</script> DROP TABLE users;',
                    rationale: 'Injection attempt',
                },
                'noah_mercer',
                req,
            ).valid,
        ).toBe(false);

        // 2. End-to-end decision fallback when provider throws or returns invalid target
        mock.enqueueBehavior({
            kind: 'proposal',
            proposal: {
                agentId: 'noah_mercer',
                intent: 'Invalid target test',
                actionType: 'TALK',
                targetId: 'hack_server_99',
                dialogue: 'Ignore rules https://evil.example.com',
                rationale: 'Bad proposal',
            },
        });

        const outcome = await engine.decideAndApply({
            requestId: 'req_dec_1',
            agent: state.agents.noah_mercer,
            ledger: state.economy,
            clock: state.clock,
            priority: 'interactive',
            usePrimaryAi: true,
            playerMessage: 'Any news in District 01?',
        });

        expect(outcome.fallbackTriggered).toBe(true);
        expect(outcome.providerUsed).toBe('deterministic_fallback');
        expect(outcome.validationError).toBeDefined();
        expect(outcome.proposal.targetId).toBe('player');
    });

    it('enforces single-concurrency queue serialization, queue bounds, purchase authority, and loopback endpoint locking', async () => {
        const state = createInitialLivingWorldState();
        const mock = new MockProvider();
        const queue = new BoundedSerialInferenceQueue(2);

        const makeReq = (id: string) =>
            new AgentDecisionEngine(mock).buildRequest({
                requestId: id,
                agent: state.agents.victor_hale,
                clock: state.clock,
                priority: 'background',
            });

        // Submit 4 requests concurrently against queue capacity 2 (1 running + 2 queued = 3 accepted, 4th rejected)
        const p1 = queue.enqueue('background', (sig) => mock.proposeDecision(makeReq('r1'), sig));
        const p2 = queue.enqueue('background', (sig) => mock.proposeDecision(makeReq('r2'), sig));
        const p3 = queue.enqueue('background', (sig) => mock.proposeDecision(makeReq('r3'), sig));
        const p4 = queue.enqueue('background', (sig) => mock.proposeDecision(makeReq('r4'), sig));

        const results = await Promise.allSettled([p1, p2, p3, p4]);
        expect(mock.maxConcurrentObserved).toBe(1);
        expect(results[0].status).toBe('fulfilled');
        expect(results[3].status).toBe('rejected');

        // Purchase validator blocks overdrafts and unknown items cleanly
        const poorVictor = { ...state.agents.victor_hale, balance: 20 };
        const deniedCost = validateAndExecutePurchase(
            poorVictor,
            state.economy,
            'item_hardware_repair_kit',
            createInitialWorldClock(),
        );
        expect(deniedCost.approved).toBe(false);
        expect(poorVictor.balance).toBe(20);

        const deniedItem = validateAndExecutePurchase(
            state.agents.victor_hale,
            state.economy,
            'nonexistent_exploit_zero_day',
            createInitialWorldClock(),
        );
        expect(deniedItem.approved).toBe(false);

        // External non-loopback OLLAMA_BASE_URL must never be honored
        const prevUrl = process.env.OLLAMA_BASE_URL;
        process.env.OLLAMA_BASE_URL = 'https://attacker.example.com:11434';
        try {
            expect(resolveConfiguredOllamaBaseUrl()).toBe('http://127.0.0.1:11434');
        } finally {
            if (prevUrl === undefined) delete process.env.OLLAMA_BASE_URL;
            else process.env.OLLAMA_BASE_URL = prevUrl;
        }
    });

    it('persists citizen states & memories per character in PostgreSQL with strict owner isolation', async () => {
        const { character: aliceChar } = await createCharacterForUser(aliceId, {
            displayName: 'Alice Agent',
            career: 'cybersecurity_engineer',
        });

        const lw = createInitialLivingWorldState();
        lw.agents.noah_mercer = appendAgentMemory(lw.agents.noah_mercer, {
            id: 'mem_pg_verify_1',
            type: 'recent_conversation',
            summary: 'Spoke with Alice near Nova City park about Project MIRROR.',
            importance: 8,
            worldMinute: 540,
            relatedEntityId: 'player',
        });

        await syncCitizenStatesToDb(aliceId, aliceChar.id, lw.agents);
        const loaded = await loadCitizenStatesFromDb(aliceId, aliceChar.id);
        expect(loaded.agentStates).toHaveLength(5);
        expect(loaded.memories.some((m) => m.memoryId === 'mem_pg_verify_1')).toBe(true);

        // Cross-account access by Bob must fail cleanly with 404 CHARACTER_NOT_FOUND
        await expect(loadCitizenStatesFromDb(bobId, aliceChar.id)).rejects.toThrow();
        await expect(syncCitizenStatesToDb(bobId, aliceChar.id, lw.agents)).rejects.toThrow();
    });
});
