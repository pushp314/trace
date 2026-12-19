import type { AgentInferenceProvider } from '@/features/living-world/ai/AgentInferenceProvider';
import type {
    AgentInferenceRequest,
    AgentInferenceResult,
    AgentProposal,
    CitizenId,
} from '@/features/living-world/types';

function pickTopicReply(agentId: CitizenId, req: AgentInferenceRequest): AgentProposal {
    const q = (req.playerMessage ?? '').toLowerCase();
    const firstMem = req.memories[0]?.summary;
    const isTired = req.agent.energy < 35;

    if (q.includes('bye') || q.includes('later') || q.includes('goodbye')) {
        return {
            agentId,
            intent: 'End conversation politely',
            actionType: 'WAIT',
            targetId: req.agent.currentLocation,
            dialogue: `Catch you later${req.playerName ? `, ${req.playerName}` : ''}. I need to stay on top of ${req.agent.currentActivity.toLowerCase()}.`,
            rationale: 'Player signaled end of conversation.',
        };
    }

    switch (agentId) {
        case 'maya_chen':
            if (q.includes('mirror') || q.includes('brother') || q.includes('log')) {
                return {
                    agentId,
                    intent: 'Share technical observation safely',
                    actionType: 'REPORT_OBSERVATION',
                    targetId: 'player',
                    dialogue:
                        'All I have seen firsthand are legacy MIRROR-SYNC batch hooks running under an old service tag. Check the virtual codebase logs in Engineering if you want hard evidence.',
                    rationale: 'Responded using only verified epistemic knowledge.',
                };
            }
            if (
                q.includes('startup') ||
                q.includes('goal') ||
                q.includes('family') ||
                q.includes('liam')
            ) {
                return {
                    agentId,
                    intent: 'Discuss startup goals and family',
                    actionType: 'TALK',
                    targetId: 'player',
                    dialogue:
                        `Between backend sprints here and making sure Liam gets through robotics finals at Apt 2A, I spend my evenings sketching developer tooling ideas. ${firstMem ? `Lately: ${firstMem}` : ''}`.trim(),
                    rationale: 'Referenced family and personal goal.',
                };
            }
            return {
                agentId,
                intent: isTired ? 'Rest after backend sprint' : 'Collaborate on engineering tasks',
                actionType: req.playerMessage ? 'OFFER_HELP' : isTired ? 'REST' : 'ATTEND_WORK',
                targetId: req.playerMessage ? 'player' : req.agent.homeLocation,
                dialogue: isTired
                    ? 'Long day tracing data pipelines. Grabbing tea soon, but let me know if an endpoint acts up.'
                    : `Good timing! Currently ${req.agent.currentActivity.toLowerCase()}. Let me know what you are building or debugging.`,
                rationale: 'Contextual deterministic response based on schedule & energy.',
            };

        case 'daniel_brooks':
            if (
                q.includes('mirror') ||
                q.includes('alert') ||
                q.includes('badge') ||
                q.includes('security')
            ) {
                return {
                    agentId,
                    intent: 'Share cautious SOC perspective',
                    actionType: 'REPORT_OBSERVATION',
                    targetId: 'player',
                    dialogue:
                        'Elena and I separate verified badge logs from rumors. Legacy exemptions like MIRROR-WATCH have popped up in old configs, so document timestamps carefully.',
                    rationale: 'Responded cautiously using security knowledge.',
                };
            }
            if (
                q.includes('family') ||
                q.includes('claire') ||
                q.includes('sam') ||
                q.includes('promotion')
            ) {
                return {
                    agentId,
                    intent: 'Talk about family stability and promotion',
                    actionType: 'VISIT_FAMILY',
                    targetId: req.agent.homeLocation,
                    dialogue:
                        'Claire and Sam mean everything to me over on Maple Row #4. Earning Senior Analyst is how I keep our mortgage and Sam’s school fund steady.',
                    rationale: 'Shared personal family motivation.',
                };
            }
            return {
                agentId,
                intent:
                    req.agent.stress > 65
                        ? 'Manage workload cautiously'
                        : 'Continue SOC monitoring',
                actionType: req.playerMessage ? 'TALK' : 'ATTEND_WORK',
                targetId: req.playerMessage ? 'player' : req.agent.workplace,
                dialogue:
                    req.agent.stress > 65
                        ? 'Alert queues have been heavy today and household bills never wait. Keep incident notes clean—I cannot afford sloppy escalations.'
                        : `Keeping an eye on ${req.worldContext.timeLabel} telemetry. Always verify device ownership before calling an anomaly a breach.`,
                rationale: 'Analytical cautious security response.',
            };

        case 'victor_hale':
            if (
                q.includes('buy') ||
                q.includes('shop') ||
                q.includes('probe') ||
                q.includes('hardware') ||
                q.includes('sell')
            ) {
                return {
                    agentId,
                    intent: 'Pitch Hale Electronics hardware',
                    actionType: 'BUY_ITEM',
                    targetId: 'item_usb_logic_probe',
                    dialogue:
                        'Hale Electronics stocks tested USB serial logic probes (85 Cr) and repair kits (110 Cr). Expansion takes steady margins, so Jules and I check every unit.',
                    rationale: 'Commercial response proposing catalog hardware.',
                };
            }
            if (q.includes('jules') || q.includes('family') || q.includes('expand')) {
                return {
                    agentId,
                    intent: 'Discuss business growth and partner',
                    actionType: 'TALK',
                    targetId: 'player',
                    dialogue:
                        'Jules and I want Hale Electronics to become Acme’s official neighborhood hardware vendor. Smart engineers always remember who kept them supplied.',
                    rationale: 'Ambitious commercial dialogue.',
                };
            }
            return {
                agentId,
                intent: 'Engage customer or network',
                actionType: req.playerMessage ? 'TALK' : 'ATTEND_WORK',
                targetId: req.playerMessage ? 'player' : 'residence_hale_shop',
                dialogue: `Welcome! Right now I am ${req.agent.currentActivity.toLowerCase()}. If your workstation needs probes, cables, or interview workbooks, let me know.`,
                rationale: 'Store owner proactive pitch.',
            };

        case 'sofia_bennett':
            if (
                q.includes('intern') ||
                q.includes('python') ||
                q.includes('study') ||
                q.includes('help') ||
                q.includes('maya')
            ) {
                return {
                    agentId,
                    intent: 'Ask or share internship preparation notes',
                    actionType: q.includes('help') ? 'REQUEST_MEETING' : 'STUDY',
                    targetId: req.playerMessage ? 'player' : req.agent.homeLocation,
                    dialogue:
                        'I get nervous walking into Acme Plaza alone, honestly... Maya Chen inspired me to polish my Python portfolio. Any tips for debugging under interview pressure?',
                    rationale: 'Student anxiety paired with determination.',
                };
            }
            if (q.includes('family') || q.includes('parents') || q.includes('hannah')) {
                return {
                    agentId,
                    intent: 'Mention supportive parents',
                    actionType: 'VISIT_FAMILY',
                    targetId: req.agent.homeLocation,
                    dialogue:
                        'My mom Hannah always leaves tea beside my desk at Maple Row #8 when I study late. I want to make my parents proud by landing this internship.',
                    rationale: 'Family context response.',
                };
            }
            return {
                agentId,
                intent: 'Study quietly and manage anxiety',
                actionType: req.playerMessage ? 'TALK' : 'STUDY',
                targetId: req.playerMessage ? 'player' : req.agent.homeLocation,
                dialogue: `Oh—hi! Sorry if I seemed zoned out, I am ${req.agent.currentActivity.toLowerCase()}. Working hard toward graduation this term.`,
                rationale: 'Socially anxious hardworking student response.',
            };

        case 'noah_mercer':
            if (
                q.includes('mirror') ||
                q.includes('brother') ||
                q.includes('2029') ||
                q.includes('archivist')
            ) {
                return {
                    agentId,
                    intent: 'Compare verified civic leads cautiously',
                    actionType: 'REPORT_OBSERVATION',
                    targetId: 'player',
                    dialogue:
                        'Careful where you ask that aloud. City vendor waivers from April 2029 keep overlapping with Acme Building B paperwork labeled MIRROR—still connecting the paper trail without guessing names.',
                    rationale:
                        'Investigative journalist grounded response without breaking story bounds.',
                };
            }
            if (q.includes('trust') || q.includes('deal') || q.includes('coffee')) {
                return {
                    agentId,
                    intent: 'Keep skeptical journalistic distance',
                    actionType:
                        (req.agent.playerTrust ?? 0) >= 25 ? 'REQUEST_MEETING' : 'DECLINE_REQUEST',
                    targetId: 'player',
                    dialogue:
                        (req.agent.playerTrust ?? 0) >= 25
                            ? 'You actually verify logs instead of repeating PR talking points. Keep notes sharp and check back near Byte & Bean.'
                            : 'Nothing personal, kid, but Acme PR tells neat stories. Bring verified evidence, not rumors, and we can talk.',
                    rationale: 'Skeptical journalist trust gate.',
                };
            }
            return {
                agentId,
                intent: 'Observe neighborhood patterns',
                actionType: req.playerMessage ? 'TALK' : 'ATTEND_WORK',
                targetId: req.playerMessage ? 'player' : 'nova_city',
                dialogue: `Eyes open in District 01. Currently ${req.agent.currentActivity.toLowerCase()}. Public records rarely lie—even when institutions wish they did.`,
                rationale: 'Observant journalist default line.',
            };
    }
}

export class DeterministicFallbackProvider implements AgentInferenceProvider {
    public readonly name = 'deterministic_fallback' as const;

    async proposeDecision(request: AgentInferenceRequest): Promise<AgentInferenceResult> {
        const started = Date.now();
        const proposal = pickTopicReply(request.agent.id, request);
        return {
            requestId: request.requestId,
            provider: 'deterministic_fallback',
            proposal,
            durationMs: Math.max(1, Date.now() - started),
        };
    }
}

export const deterministicFallbackProvider = new DeterministicFallbackProvider();
