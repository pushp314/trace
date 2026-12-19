import {
    buildCompactInferencePrompt,
    extractJsonProposalFromText,
    OLLAMA_PROPOSAL_JSON_SCHEMA,
    type AgentInferenceProvider,
} from '@/features/living-world/ai/AgentInferenceProvider';
import { deterministicFallbackProvider } from '@/features/living-world/ai/DeterministicFallbackProvider';
import { validateAgentProposal } from '@/features/living-world/AgentActionValidator';
import type {
    AgentInferenceRequest,
    AgentInferenceResult,
    LivingWorldDiagnosticsSnapshot,
} from '@/features/living-world/types';
import { logServerEvent } from '@/server/observability/logger';

export const DEFAULT_OLLAMA_BASE_URL = 'http://127.0.0.1:11434';
export const DEFAULT_OLLAMA_MODEL = 'qwen2.5-coder:7b';
export const OLLAMA_NUM_CTX = 2048;
export const OLLAMA_NUM_PREDICT = 256;
export const OLLAMA_KEEP_ALIVE = '60s';
export const MAX_CONCURRENT_INFERENCES = 1;
export const MAX_QUEUE_SIZE = 4;

interface QueuedInferenceTask<T> {
    priority: 'interactive' | 'background';
    execute: (signal: AbortSignal) => Promise<T>;
    resolve: (value: T) => void;
    reject: (reason?: unknown) => void;
    controller: AbortController;
}

/**
 * Resolves a safe local-only Ollama endpoint. Never accepts arbitrary external URLs from client requests.
 */
export function resolveConfiguredOllamaBaseUrl(): string {
    const raw = process.env.OLLAMA_BASE_URL?.trim();
    if (!raw) return DEFAULT_OLLAMA_BASE_URL;
    try {
        const parsed = new URL(raw);
        if (
            parsed.protocol !== 'http:' ||
            !['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)
        ) {
            return DEFAULT_OLLAMA_BASE_URL;
        }
        return parsed.origin;
    } catch {
        return DEFAULT_OLLAMA_BASE_URL;
    }
}

export function resolveConfiguredOllamaModel(): string {
    const raw = process.env.OLLAMA_MODEL?.trim();
    return raw && raw.length > 0 ? raw : DEFAULT_OLLAMA_MODEL;
}

export type AiOperatingMode = 'LOCAL_AI' | 'PUBLIC_SIMULATION';

/**
 * Explicit operating mode selector:
 * - Public/production deployments default to PUBLIC_SIMULATION (no Ollama dependency or MacBook bridge).
 * - Local development defaults to LOCAL_AI unless AI_MODE=PUBLIC_SIMULATION or OLLAMA_DISABLED=true.
 */
export function resolveAiOperatingMode(): AiOperatingMode {
    if (process.env.OLLAMA_DISABLED === 'true') return 'PUBLIC_SIMULATION';
    const explicit = process.env.AI_MODE?.trim().toUpperCase();
    if (explicit === 'PUBLIC_SIMULATION') return 'PUBLIC_SIMULATION';
    if (explicit === 'LOCAL_AI') {
        if (process.env.NODE_ENV === 'production' && process.env.ENABLE_LOCAL_OLLAMA !== 'true') {
            return 'PUBLIC_SIMULATION';
        }
        return 'LOCAL_AI';
    }
    if (process.env.NODE_ENV === 'production') {
        return process.env.ENABLE_LOCAL_OLLAMA === 'true' ? 'LOCAL_AI' : 'PUBLIC_SIMULATION';
    }
    return 'LOCAL_AI';
}

export function isServerOllamaEnabled(): boolean {
    return resolveAiOperatingMode() === 'LOCAL_AI';
}

/**
 * Bounded single-concurrency queue protecting M4 16GB RAM from parallel LLM loads or queue floods.
 */
export class BoundedSerialInferenceQueue {
    private inFlight = false;
    private queue: Array<QueuedInferenceTask<unknown>> = [];
    private activeController: AbortController | null = null;

    constructor(private readonly maxQueueSize = MAX_QUEUE_SIZE) {}

    getQueueLength(): number {
        return this.queue.length;
    }

    isInFlight(): boolean {
        return this.inFlight;
    }

    cancelAllPending(): void {
        if (this.activeController) {
            this.activeController.abort();
        }
        while (this.queue.length > 0) {
            const task = this.queue.shift();
            if (task) {
                task.controller.abort();
                task.reject(new Error('Inference queue cancelled'));
            }
        }
    }

    enqueue<T>(
        priority: 'interactive' | 'background',
        execute: (signal: AbortSignal) => Promise<T>,
    ): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            if (this.queue.length >= this.maxQueueSize) {
                // Evict oldest background task when full; reject additional background floods cleanly
                const bgIdx = this.queue.findIndex((t) => t.priority === 'background');
                if (priority === 'interactive' && bgIdx !== -1) {
                    const [dropped] = this.queue.splice(bgIdx, 1);
                    dropped?.controller.abort();
                    dropped?.reject(new Error('Preempted by player dialogue priority'));
                } else {
                    reject(new Error('Inference queue full (bounded capacity reached)'));
                    return;
                }
            }

            const task: QueuedInferenceTask<T> = {
                priority,
                execute,
                resolve,
                reject,
                controller: new AbortController(),
            };

            if (priority === 'interactive') {
                const firstBg = this.queue.findIndex((t) => t.priority === 'background');
                if (firstBg === -1) {
                    this.queue.push(task as QueuedInferenceTask<unknown>);
                } else {
                    this.queue.splice(firstBg, 0, task as QueuedInferenceTask<unknown>);
                }
            } else {
                this.queue.push(task as QueuedInferenceTask<unknown>);
            }

            void this.pump();
        });
    }

    private async pump(): Promise<void> {
        if (this.inFlight || this.queue.length === 0) return;
        const next = this.queue.shift();
        if (!next) return;

        this.inFlight = true;
        this.activeController = next.controller;
        try {
            const value = await next.execute(next.controller.signal);
            next.resolve(value);
        } catch (err) {
            next.reject(err);
        } finally {
            this.activeController = null;
            this.inFlight = false;
            void this.pump();
        }
    }
}

export class OllamaProvider implements AgentInferenceProvider {
    public readonly name = 'ollama' as const;
    private readonly baseUrl: string;
    private readonly model: string;
    private readonly timeoutMs: number;
    private readonly queue = new BoundedSerialInferenceQueue(MAX_QUEUE_SIZE);

    private stats = {
        lastDurationMs: 0,
        totalRequests: 0,
        modelFailures: 0,
        fallbackCount: 0,
        rejectedProposals: 0,
        lastPromptTokens: 0,
        lastEvalTokens: 0,
        lastError: undefined as string | undefined,
        lastProvider: 'idle' as LivingWorldDiagnosticsSnapshot['lastProvider'],
        ollamaReachable: false,
    };

    constructor(options?: { baseUrl?: string; model?: string; timeoutMs?: number }) {
        this.baseUrl = options?.baseUrl ?? resolveConfiguredOllamaBaseUrl();
        this.model = options?.model ?? resolveConfiguredOllamaModel();
        this.timeoutMs = options?.timeoutMs ?? 20_000;
    }

    getDiagnostics(backgroundRequestsLastMinute = 0): LivingWorldDiagnosticsSnapshot {
        return {
            queueLength: this.queue.getQueueLength(),
            inFlight: this.queue.isInFlight(),
            lastDurationMs: this.stats.lastDurationMs,
            totalRequests: this.stats.totalRequests,
            modelFailures: this.stats.modelFailures,
            fallbackCount: this.stats.fallbackCount,
            rejectedProposals: this.stats.rejectedProposals,
            lastPromptTokens: this.stats.lastPromptTokens,
            lastEvalTokens: this.stats.lastEvalTokens,
            lastError: this.stats.lastError,
            lastProvider: this.stats.lastProvider,
            ollamaReachable: this.stats.ollamaReachable,
            configuredModel: this.model,
            backgroundRequestsLastMinute,
        };
    }

    cancelAll(): void {
        this.queue.cancelAllPending();
    }

    async healthCheck(signal?: AbortSignal) {
        const started = Date.now();
        if (!isServerOllamaEnabled()) {
            this.stats.ollamaReachable = false;
            return {
                ok: false,
                model: this.model,
                latencyMs: 0,
                error: 'Ollama disabled in this environment (deterministic fallback active).',
            };
        }
        try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 2500);
            signal?.addEventListener('abort', () => ctrl.abort(), { once: true });
            const res = await fetch(`${this.baseUrl}/api/tags`, {
                method: 'GET',
                signal: ctrl.signal,
            });
            clearTimeout(timer);
            if (!res.ok) {
                this.stats.ollamaReachable = false;
                return {
                    ok: false,
                    model: this.model,
                    latencyMs: Date.now() - started,
                    error: `HTTP ${res.status}`,
                };
            }
            const json = (await res.json()) as { models?: Array<{ name?: string }> };
            const hasModel = (json.models ?? []).some(
                (m) => m.name === this.model || m.name?.startsWith(this.model.split(':')[0] ?? ''),
            );
            this.stats.ollamaReachable = hasModel;
            return {
                ok: hasModel,
                model: this.model,
                latencyMs: Date.now() - started,
                error: hasModel ? undefined : `Model ${this.model} not found in Ollama tags`,
            };
        } catch (err) {
            this.stats.ollamaReachable = false;
            return {
                ok: false,
                model: this.model,
                latencyMs: Date.now() - started,
                error: err instanceof Error ? err.message : 'Ollama unreachable',
            };
        }
    }

    async proposeDecision(
        request: AgentInferenceRequest,
        externalSignal?: AbortSignal,
    ): Promise<AgentInferenceResult> {
        return this.queue.enqueue(request.priority, async (queueSignal) => {
            const started = Date.now();
            this.stats.totalRequests += 1;

            const mergedCtrl = new AbortController();
            const timer = setTimeout(() => mergedCtrl.abort(), this.timeoutMs);
            queueSignal.addEventListener('abort', () => mergedCtrl.abort(), { once: true });
            externalSignal?.addEventListener('abort', () => mergedCtrl.abort(), { once: true });

            try {
                const prompt = buildCompactInferencePrompt(request);
                const response = await fetch(`${this.baseUrl}/api/chat`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    signal: mergedCtrl.signal,
                    body: JSON.stringify({
                        model: this.model,
                        stream: false,
                        format: OLLAMA_PROPOSAL_JSON_SCHEMA,
                        keep_alive: OLLAMA_KEEP_ALIVE,
                        options: {
                            num_ctx: OLLAMA_NUM_CTX,
                            num_predict: OLLAMA_NUM_PREDICT,
                            temperature: 0.45,
                        },
                        messages: [
                            { role: 'system', content: prompt.system },
                            { role: 'user', content: prompt.user },
                        ],
                    }),
                });

                if (!response.ok) {
                    throw new Error(`Ollama returned HTTP ${response.status}`);
                }

                const payload = (await response.json()) as {
                    message?: { content?: string };
                    prompt_eval_count?: number;
                    eval_count?: number;
                };

                const rawContent = payload.message?.content ?? '';
                const rawJson = extractJsonProposalFromText(rawContent);
                if (!rawJson) {
                    throw new Error('Model returned unparseable JSON payload');
                }

                const durationMs = Date.now() - started;
                this.stats.lastDurationMs = durationMs;
                this.stats.lastPromptTokens = payload.prompt_eval_count ?? 0;
                this.stats.lastEvalTokens = payload.eval_count ?? 0;
                this.stats.lastProvider = 'ollama';
                this.stats.lastError = undefined;
                this.stats.ollamaReachable = true;

                return {
                    requestId: request.requestId,
                    provider: 'ollama',
                    proposal: rawJson as AgentInferenceResult['proposal'],
                    durationMs,
                    promptTokens: payload.prompt_eval_count,
                    evalTokens: payload.eval_count,
                };
            } finally {
                clearTimeout(timer);
            }
        });
    }

    async proposeValidatedWithFallback(
        request: AgentInferenceRequest,
        enableAi: boolean,
    ): Promise<{
        result: AgentInferenceResult;
        fallbackTriggered: boolean;
        validationError?: string;
    }> {
        if (!enableAi || !isServerOllamaEnabled()) {
            const fb = await deterministicFallbackProvider.proposeDecision(request);
            this.stats.lastProvider = 'deterministic_fallback';
            return { result: fb, fallbackTriggered: false };
        }

        try {
            const res = await this.proposeDecision(request);
            const validated = validateAgentProposal(res.proposal, request.agent.id, request);
            if (validated.valid && validated.proposal) {
                return {
                    result: { ...res, proposal: validated.proposal },
                    fallbackTriggered: false,
                };
            }

            this.stats.rejectedProposals += 1;
            this.stats.fallbackCount += 1;
            this.stats.lastError = validated.reason;
            logServerEvent('warn', 'living_world_proposal_rejected', {
                agentId: request.agent.id,
                reason: validated.reason,
            });
            const fb = await deterministicFallbackProvider.proposeDecision(request);
            this.stats.lastProvider = 'deterministic_fallback';
            return {
                result: fb,
                fallbackTriggered: true,
                validationError: validated.reason,
            };
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Ollama inference failed';
            this.stats.modelFailures += 1;
            this.stats.fallbackCount += 1;
            this.stats.lastError = message;
            this.stats.ollamaReachable = false;
            logServerEvent('warn', 'living_world_inference_fallback', {
                agentId: request.agent.id,
                reason: message,
            });
            const fb = await deterministicFallbackProvider.proposeDecision(request);
            this.stats.lastProvider = 'deterministic_fallback';
            return {
                result: fb,
                fallbackTriggered: true,
                validationError: message,
            };
        }
    }
}

const globalForOllama = globalThis as unknown as {
    traceOllamaProvider?: OllamaProvider;
};

export const ollamaProvider = globalForOllama.traceOllamaProvider ?? new OllamaProvider();

if (process.env.NODE_ENV !== 'production') {
    globalForOllama.traceOllamaProvider = ollamaProvider;
}
