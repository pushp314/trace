import type { AgentInferenceProvider } from '@/features/living-world/ai/AgentInferenceProvider';
import type {
    AgentInferenceRequest,
    AgentInferenceResult,
    AgentProposal,
} from '@/features/living-world/types';

export type MockInferenceBehavior =
    | { kind: 'proposal'; proposal: Partial<AgentProposal>; delayMs?: number }
    | { kind: 'error'; message: string; delayMs?: number }
    | { kind: 'timeout'; delayMs: number };

export class MockProvider implements AgentInferenceProvider {
    public readonly name = 'mock' as const;
    public calls: AgentInferenceRequest[] = [];
    public maxConcurrentObserved = 0;
    private activeCount = 0;
    private behaviorQueue: MockInferenceBehavior[] = [];
    private defaultProposalFactory?: (req: AgentInferenceRequest) => AgentProposal;

    constructor(defaultFactory?: (req: AgentInferenceRequest) => AgentProposal) {
        this.defaultProposalFactory = defaultFactory;
    }

    enqueueBehavior(behavior: MockInferenceBehavior): void {
        this.behaviorQueue.push(behavior);
    }

    async proposeDecision(
        request: AgentInferenceRequest,
        signal?: AbortSignal,
    ): Promise<AgentInferenceResult> {
        const started = Date.now();
        this.calls.push(request);
        this.activeCount += 1;
        if (this.activeCount > this.maxConcurrentObserved) {
            this.maxConcurrentObserved = this.activeCount;
        }

        try {
            const next = this.behaviorQueue.shift();
            const delayMs = next?.delayMs ?? 2;

            if (delayMs > 0) {
                await new Promise<void>((resolve, reject) => {
                    const timer = setTimeout(resolve, delayMs);
                    signal?.addEventListener(
                        'abort',
                        () => {
                            clearTimeout(timer);
                            reject(new Error('Inference aborted'));
                        },
                        { once: true },
                    );
                });
            }

            if (next?.kind === 'error') {
                throw new Error(next.message);
            }
            if (next?.kind === 'timeout') {
                throw new Error('Request timed out');
            }

            const proposal = (
                next?.kind === 'proposal'
                    ? next.proposal
                    : this.defaultProposalFactory
                      ? this.defaultProposalFactory(request)
                      : {
                            agentId: request.agent.id,
                            intent: 'Mock deterministic action',
                            actionType: 'TALK',
                            targetId: 'player',
                            dialogue: `Mock reply from ${request.agent.name}.`,
                            rationale: 'Mock provider response.',
                        }
            ) as AgentProposal;

            return {
                requestId: request.requestId,
                provider: 'mock',
                proposal,
                durationMs: Date.now() - started,
                promptTokens: 180,
                evalTokens: 42,
            };
        } finally {
            this.activeCount -= 1;
        }
    }

    async healthCheck() {
        return { ok: true, model: 'mock-qwen2.5-coder:7b', latencyMs: 1 };
    }
}
