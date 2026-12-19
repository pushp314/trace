#!/usr/bin/env node
import { execSync } from 'node:child_process';

const BASE_URL = 'http://127.0.0.1:11434';
const MODEL = 'qwen2.5-coder:7b';

const SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['agentId', 'intent', 'actionType', 'targetId', 'dialogue', 'rationale'],
    properties: {
        agentId: {
            type: 'string',
            enum: ['maya_chen', 'daniel_brooks', 'victor_hale', 'sofia_bennett', 'noah_mercer'],
        },
        intent: { type: 'string' },
        actionType: {
            type: 'string',
            enum: [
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
            ],
        },
        targetId: { type: 'string' },
        dialogue: { type: 'string' },
        rationale: { type: 'string' },
    },
};

async function runCase(label, system, user) {
    const t0 = Date.now();
    const res = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: MODEL,
            stream: false,
            format: SCHEMA,
            keep_alive: '60s',
            options: { num_ctx: 2048, num_predict: 256, temperature: 0.4 },
            messages: [
                { role: 'system', content: system },
                { role: 'user', content: user },
            ],
        }),
    });
    const durationMs = Date.now() - t0;
    const json = await res.json();
    const parsed = JSON.parse(json.message.content);
    console.log(`\n=== ${label} ===`);
    console.log(`HTTP: ${res.status} | Duration: ${durationMs} ms`);
    console.log(
        `Tokens: prompt=${json.prompt_eval_count ?? '?'} eval=${json.eval_count ?? '?'} load_ms=${Math.round((json.load_duration ?? 0) / 1e6)}`,
    );
    console.log('Parsed Proposal:', parsed);
}

try {
    await runCase(
        'Case 1 (Cold/Warm Load): Maya Chen Structured Dialogue',
        'You roleplay Maya Chen (Backend Engineer) in Nova City for TRACE. Return ONLY JSON matching the schema. Pick targetId from allowedTargets and actionType from allowedActions.',
        'Time: Day 1 (Mon 10:15 AM) | Location: engineering_dept | Player says: "Maya, did you see anything unusual in the legacy build logs?" | allowedActions: TALK, OFFER_HELP, REPORT_OBSERVATION | allowedTargets: player, engineering_dept',
    );
    await runCase(
        'Case 2 (Warm Cache): Noah Mercer Investigation Query',
        'You roleplay Noah Mercer (Freelance Journalist) in Nova City for TRACE. Traits: Observant, Skeptical, Persistent. Return ONLY JSON matching the schema.',
        'Time: Day 1 (Mon 02:20 PM) | Location: nova_city | Player says: "Have you heard rumors about Project MIRROR?" | allowedActions: TALK, REPORT_OBSERVATION, REQUEST_MEETING | allowedTargets: player, nova_city',
    );
    console.log('\n=== Ollama Resident Memory (`ollama ps`) ===');
    console.log(execSync('ollama ps', { encoding: 'utf8' }));
} catch (err) {
    console.error('Ollama test failed (is Ollama running?):', err.message);
    process.exit(1);
}
