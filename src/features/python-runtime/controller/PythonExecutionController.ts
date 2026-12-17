import {
    DEFAULT_EXECUTION_TIMEOUT_MS,
    DEFAULT_TEST_TIMEOUT_MS,
    MAX_INPUT_BYTES,
    MAX_OUTPUT_CHARS,
    MAX_SOURCE_BYTES,
    SANDBOX_CHANNEL,
    diagnosePythonException,
    evaluateTestResults,
    hashPythonSource,
    isValidSandboxInboundMessage,
    truncateOutput,
    utf8ByteLength,
} from '../protocol/messageProtocol';
import { buildSandboxSrcDoc } from '../isolation/sandboxHtml';
import type {
    PythonControllerSnapshot,
    PythonExecutionRequest,
    PythonExecutionResult,
    PythonIsolationProbeResult,
    PythonRuntimeState,
    SandboxInboundMessage,
    SandboxOutboundCommand,
} from '../types/runtime';

export interface PythonExecutionControllerOptions {
    assetOrigin?: string;
    bootTimeoutMs?: number;
    defaultTimeoutMs?: number;
    mountContainer?: HTMLElement;
}

type SnapshotListener = (snapshot: PythonControllerSnapshot) => void;

interface PendingExecution {
    request: PythonExecutionRequest;
    codeHash: string;
    startedAt: number;
    timerId: ReturnType<typeof setTimeout>;
    resolve: (result: PythonExecutionResult) => void;
}

let requestSeq = 0;

export function nextPythonRequestId(prefix: string = 'pyreq'): string {
    requestSeq += 1;
    return `${prefix}_${Date.now()}_${requestSeq}`;
}

export class PythonExecutionController {
    private snapshot: PythonControllerSnapshot = {
        state: 'uninitialized',
        loadingProgress: 0,
        loadingStage: 'Idle (runtime loads on first run)',
        activeRequestId: null,
        lastResult: null,
    };

    private readonly listeners = new Set<SnapshotListener>();
    private readonly options: PythonExecutionControllerOptions;
    private iframe: HTMLIFrameElement | null = null;
    private sandboxReady = false;
    private runtimeReady = false;
    private initPromise: Promise<void> | null = null;
    private initRequestId: string | null = null;
    private pendingInitResolve: (() => void) | null = null;
    private pendingInitReject: ((reason: Error) => void) | null = null;
    private initTimerId: ReturnType<typeof setTimeout> | null = null;
    private pendingExecution: PendingExecution | null = null;
    private pendingProbe: {
        requestId: string;
        resolve: (probe: PythonIsolationProbeResult) => void;
        reject: (err: Error) => void;
        timerId: ReturnType<typeof setTimeout>;
    } | null = null;
    private messageHandler: ((event: MessageEvent) => void) | null = null;
    private disposed = false;

    constructor(options: PythonExecutionControllerOptions = {}) {
        this.options = options;
    }

    getSnapshot(): PythonControllerSnapshot {
        return { ...this.snapshot };
    }

    subscribe(listener: SnapshotListener): () => void {
        this.listeners.add(listener);
        listener(this.getSnapshot());
        return () => {
            this.listeners.delete(listener);
        };
    }

    private updateSnapshot(partial: Partial<PythonControllerSnapshot>): void {
        this.snapshot = { ...this.snapshot, ...partial };
        const current = this.getSnapshot();
        this.listeners.forEach((listener) => listener(current));
    }

    private resolveOrigin(): string {
        if (this.options.assetOrigin) {
            return this.options.assetOrigin;
        }
        if (typeof window !== 'undefined' && window.location?.origin) {
            return window.location.origin;
        }
        return 'http://127.0.0.1:8080';
    }

    private attachMessageListener(): void {
        if (this.messageHandler || typeof window === 'undefined') return;
        this.messageHandler = (event: MessageEvent) => {
            this.handleWindowMessage(event);
        };
        window.addEventListener('message', this.messageHandler);
    }

    private detachMessageListener(): void {
        if (this.messageHandler && typeof window !== 'undefined') {
            window.removeEventListener('message', this.messageHandler);
        }
        this.messageHandler = null;
    }

    private postToSandbox(command: SandboxOutboundCommand): void {
        if (!this.iframe?.contentWindow) {
            throw new Error('Python isolation sandbox iframe is not mounted.');
        }
        this.iframe.contentWindow.postMessage(command, '*');
    }

    private mountSandboxIframe(): void {
        if (typeof document === 'undefined') {
            throw new Error('Browser DOM is required to mount isolated Python runtime.');
        }
        if (this.iframe) return;

        this.attachMessageListener();
        const iframe = document.createElement('iframe');
        iframe.setAttribute('sandbox', 'allow-scripts');
        iframe.setAttribute('aria-hidden', 'true');
        iframe.setAttribute('title', 'TRACE Isolated Python Sandbox');
        iframe.style.display = 'none';
        iframe.style.width = '0px';
        iframe.style.height = '0px';
        iframe.style.border = 'none';
        iframe.srcdoc = buildSandboxSrcDoc(this.resolveOrigin());

        const container = this.options.mountContainer ?? document.body;
        container.appendChild(iframe);
        this.iframe = iframe;
        this.sandboxReady = false;
        this.runtimeReady = false;
    }

    private teardownSandboxIframe(): void {
        if (this.initTimerId) {
            clearTimeout(this.initTimerId);
            this.initTimerId = null;
        }
        if (this.iframe) {
            this.iframe.remove();
            this.iframe = null;
        }
        this.sandboxReady = false;
        this.runtimeReady = false;
        this.initPromise = null;
        this.initRequestId = null;
        this.pendingInitResolve = null;
        this.pendingInitReject = null;
    }

    async ensureReady(): Promise<void> {
        if (this.disposed) {
            throw new Error('PythonExecutionController has been disposed.');
        }
        if (this.runtimeReady && this.iframe) {
            return;
        }
        if (this.initPromise) {
            return this.initPromise;
        }

        const requestId = nextPythonRequestId('init');
        this.initRequestId = requestId;
        this.updateSnapshot({
            state: 'loading',
            loadingProgress: 10,
            loadingStage: 'Creating isolated sandbox...',
            activeRequestId: null,
        });

        this.initPromise = new Promise<void>((resolve, reject) => {
            this.pendingInitResolve = resolve;
            this.pendingInitReject = reject;

            const bootTimeout = this.options.bootTimeoutMs ?? 30000;
            this.initTimerId = setTimeout(() => {
                const err = new Error(
                    'Timed out waiting for isolated Python runtime to initialize.',
                );
                this.teardownSandboxIframe();
                this.updateSnapshot({
                    state: 'failed',
                    loadingProgress: 0,
                    loadingStage: 'Runtime initialization timed out',
                });
                reject(err);
            }, bootTimeout);

            try {
                this.mountSandboxIframe();
            } catch (err) {
                const error = err instanceof Error ? err : new Error(String(err));
                this.teardownSandboxIframe();
                this.updateSnapshot({
                    state: 'failed',
                    loadingProgress: 0,
                    loadingStage: error.message,
                });
                reject(error);
            }
        });

        return this.initPromise;
    }

    private handleWindowMessage(event: MessageEvent): void {
        // Only trust messages originating from our currently mounted sandbox iframe.
        if (!this.iframe || event.source !== this.iframe.contentWindow) {
            return;
        }
        if (!isValidSandboxInboundMessage(event.data)) {
            return;
        }

        const msg: SandboxInboundMessage = event.data;

        if (msg.type === 'sandbox_ready') {
            this.sandboxReady = true;
            if (this.initRequestId && !this.runtimeReady) {
                this.postToSandbox({
                    channel: SANDBOX_CHANNEL,
                    type: 'init',
                    requestId: this.initRequestId,
                });
            }
            if (this.pendingProbe && this.pendingProbe.requestId) {
                this.postToSandbox({
                    channel: SANDBOX_CHANNEL,
                    type: 'probe_isolation',
                    requestId: this.pendingProbe.requestId,
                });
            }
            return;
        }

        if (msg.type === 'isolation_probe_result') {
            if (this.pendingProbe && msg.requestId === this.pendingProbe.requestId) {
                const probe = this.pendingProbe;
                this.pendingProbe = null;
                clearTimeout(probe.timerId);
                probe.resolve(msg.probe);
            }
            return;
        }

        if (msg.type === 'runtime_progress') {
            if (msg.requestId === this.initRequestId) {
                this.updateSnapshot({
                    state: 'loading',
                    loadingProgress: msg.progress,
                    loadingStage: msg.stage,
                });
            }
            return;
        }

        if (msg.type === 'runtime_ready') {
            if (msg.requestId === this.initRequestId) {
                if (this.initTimerId) {
                    clearTimeout(this.initTimerId);
                    this.initTimerId = null;
                }
                this.runtimeReady = true;
                const resolveInit = this.pendingInitResolve;
                this.pendingInitResolve = null;
                this.pendingInitReject = null;
                this.initPromise = null;
                this.initRequestId = null;
                this.updateSnapshot({
                    state: this.pendingExecution ? 'running' : 'ready',
                    loadingProgress: 100,
                    loadingStage: 'Python runtime ready',
                });
                resolveInit?.();
            }
            return;
        }

        if (msg.type === 'runtime_error') {
            if (
                (msg.requestId === this.initRequestId || msg.requestId === 'worker_error') &&
                this.pendingInitReject
            ) {
                const rejectInit = this.pendingInitReject;
                this.teardownSandboxIframe();
                this.updateSnapshot({
                    state: 'failed',
                    loadingProgress: 0,
                    loadingStage: msg.message,
                });
                rejectInit(new Error(msg.message));
                return;
            }

            if (
                this.pendingExecution &&
                (msg.requestId === this.pendingExecution.request.requestId ||
                    msg.requestId === 'worker_error')
            ) {
                const pending = this.pendingExecution;
                this.pendingExecution = null;
                clearTimeout(pending.timerId);
                const result: PythonExecutionResult = {
                    requestId: pending.request.requestId,
                    status: 'failed',
                    mode: pending.request.mode,
                    stdout: '',
                    stderr: msg.message,
                    exception: diagnosePythonException(
                        'RuntimeError',
                        msg.message,
                        null,
                        null,
                        msg.message,
                    ),
                    durationMs: Math.round(performance.now() - pending.startedAt),
                    testResults: [],
                    allTestsPassed: false,
                    outputTruncated: false,
                    codeHash: pending.codeHash,
                };
                this.updateSnapshot({
                    state: 'failed',
                    activeRequestId: null,
                    lastResult: result,
                });
                pending.resolve(result);
            }
            return;
        }

        if (msg.type === 'execution_result') {
            if (
                !this.pendingExecution ||
                msg.requestId !== this.pendingExecution.request.requestId
            ) {
                // Ignore stale execution results from superseded or cancelled runs.
                return;
            }

            const pending = this.pendingExecution;
            this.pendingExecution = null;
            clearTimeout(pending.timerId);

            const outTrunc = truncateOutput(msg.stdout, MAX_OUTPUT_CHARS);
            const errTrunc = truncateOutput(msg.stderr, MAX_OUTPUT_CHARS);

            const exception = msg.exception
                ? diagnosePythonException(
                      msg.exception.type,
                      msg.exception.message,
                      msg.exception.line,
                      msg.exception.column,
                      msg.exception.traceback,
                  )
                : null;

            const testResults =
                pending.request.mode === 'test' && pending.request.testCases
                    ? exception
                        ? []
                        : evaluateTestResults(pending.request.testCases, msg.rawTestOutputs ?? [])
                    : [];

            const allTestsPassed =
                pending.request.mode === 'test'
                    ? !exception && testResults.length > 0 && testResults.every((tc) => tc.passed)
                    : false;

            const status: PythonExecutionResult['status'] =
                exception || (pending.request.mode === 'test' && !allTestsPassed)
                    ? 'failed'
                    : 'completed';

            const result: PythonExecutionResult = {
                requestId: pending.request.requestId,
                status,
                mode: pending.request.mode,
                stdout: outTrunc.text,
                stderr: errTrunc.text,
                returnValue: msg.returnValue,
                exception,
                durationMs: msg.durationMs,
                testResults,
                allTestsPassed,
                outputTruncated: msg.outputTruncated || outTrunc.truncated || errTrunc.truncated,
                codeHash: pending.codeHash,
            };

            this.updateSnapshot({
                state: status,
                activeRequestId: null,
                lastResult: result,
            });
            pending.resolve(result);
        }
    }

    private buildPreflightFailure(
        request: PythonExecutionRequest,
        type: string,
        message: string,
    ): PythonExecutionResult {
        const result: PythonExecutionResult = {
            requestId: request.requestId,
            status: 'failed',
            mode: request.mode,
            stdout: '',
            stderr: message,
            exception: diagnosePythonException(type, message, null, null, message),
            durationMs: 0,
            testResults: [],
            allTestsPassed: false,
            outputTruncated: false,
            codeHash: hashPythonSource(request.sourceCode),
        };
        this.updateSnapshot({
            state: 'failed',
            activeRequestId: null,
            lastResult: result,
        });
        return result;
    }

    async execute(request: PythonExecutionRequest): Promise<PythonExecutionResult> {
        if (this.disposed) {
            throw new Error('PythonExecutionController has been disposed.');
        }

        // Enforce source and input size limits before crossing into the sandbox.
        if (utf8ByteLength(request.sourceCode) > MAX_SOURCE_BYTES) {
            return this.buildPreflightFailure(
                request,
                'ValueError',
                `Source code exceeds the ${MAX_SOURCE_BYTES / 1024} KB safety limit.`,
            );
        }

        const serializedInput = JSON.stringify(request.syntheticInput ?? null);
        if (utf8ByteLength(serializedInput) > MAX_INPUT_BYTES) {
            return this.buildPreflightFailure(
                request,
                'ValueError',
                `Input dataset exceeds the ${MAX_INPUT_BYTES / 1024} KB safety limit.`,
            );
        }

        // Cancel any older active run cleanly so stale results cannot overtake newer runs.
        if (this.pendingExecution) {
            this.cancelExecution();
        }

        try {
            await this.ensureReady();
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            return this.buildPreflightFailure(request, 'RuntimeError', message);
        }

        if (this.disposed) {
            return this.buildPreflightFailure(
                request,
                'RuntimeError',
                'Controller was disposed before execution started.',
            );
        }

        const codeHash = hashPythonSource(request.sourceCode);
        const timeoutMs =
            request.timeoutMs ??
            this.options.defaultTimeoutMs ??
            (request.mode === 'test' ? DEFAULT_TEST_TIMEOUT_MS : DEFAULT_EXECUTION_TIMEOUT_MS);

        this.updateSnapshot({
            state: 'running',
            activeRequestId: request.requestId,
        });

        return new Promise<PythonExecutionResult>((resolve) => {
            const startedAt = performance.now();
            const timerId = setTimeout(() => {
                if (
                    !this.pendingExecution ||
                    this.pendingExecution.request.requestId !== request.requestId
                ) {
                    return;
                }
                this.pendingExecution = null;
                // Terminate worker and iframe cleanly so runaway loops cannot keep running.
                this.teardownSandboxIframe();
                const message = `Execution exceeded the ${timeoutMs} ms safety limit and was terminated.`;
                const result: PythonExecutionResult = {
                    requestId: request.requestId,
                    status: 'timed_out',
                    mode: request.mode,
                    stdout: '',
                    stderr: message,
                    exception: diagnosePythonException(
                        'TimeoutError',
                        message,
                        null,
                        null,
                        message,
                    ),
                    durationMs: timeoutMs,
                    testResults: [],
                    allTestsPassed: false,
                    outputTruncated: false,
                    codeHash,
                };
                this.updateSnapshot({
                    state: 'timed_out',
                    loadingProgress: 0,
                    loadingStage: 'Runtime reset after timeout (ready on next run)',
                    activeRequestId: null,
                    lastResult: result,
                });
                resolve(result);
            }, timeoutMs);

            this.pendingExecution = {
                request,
                codeHash,
                startedAt,
                timerId,
                resolve,
            };

            try {
                this.postToSandbox({
                    channel: SANDBOX_CHANNEL,
                    type: 'execute',
                    requestId: request.requestId,
                    mode: request.mode,
                    sourceCode: request.sourceCode,
                    entryFunctionName: request.entryFunctionName,
                    syntheticInput: request.syntheticInput,
                    allowedVirtualFiles: request.allowedVirtualFiles,
                    testCases: request.testCases?.map((tc) => ({
                        id: tc.id,
                        functionName: tc.functionName,
                        args: tc.args,
                    })),
                });
            } catch (err) {
                clearTimeout(timerId);
                this.pendingExecution = null;
                const message = err instanceof Error ? err.message : String(err);
                const failResult = this.buildPreflightFailure(request, 'RuntimeError', message);
                resolve(failResult);
            }
        });
    }

    cancelExecution(): void {
        if (this.pendingExecution) {
            const pending = this.pendingExecution;
            this.pendingExecution = null;
            clearTimeout(pending.timerId);
            const result: PythonExecutionResult = {
                requestId: pending.request.requestId,
                status: 'cancelled',
                mode: pending.request.mode,
                stdout: '',
                stderr: 'Execution cancelled by user.',
                exception: null,
                durationMs: Math.round(performance.now() - pending.startedAt),
                testResults: [],
                allTestsPassed: false,
                outputTruncated: false,
                codeHash: pending.codeHash,
            };
            // Destroy and reset worker so CPU-bound loops stop immediately and safely recover next run.
            this.teardownSandboxIframe();
            this.updateSnapshot({
                state: 'cancelled',
                loadingProgress: 0,
                loadingStage: 'Runtime reset after cancellation',
                activeRequestId: null,
                lastResult: result,
            });
            pending.resolve(result);
            return;
        }

        if (this.initPromise) {
            const rejectInit = this.pendingInitReject;
            this.teardownSandboxIframe();
            this.updateSnapshot({
                state: 'cancelled',
                loadingProgress: 0,
                loadingStage: 'Initialization cancelled',
                activeRequestId: null,
            });
            rejectInit?.(new Error('Python runtime initialization cancelled.'));
        }
    }

    async runIsolationProbe(): Promise<PythonIsolationProbeResult> {
        if (this.disposed) {
            throw new Error('Controller has been disposed.');
        }

        const requestId = nextPythonRequestId('probe');
        if (!this.iframe) {
            this.mountSandboxIframe();
        }

        return new Promise<PythonIsolationProbeResult>((resolve, reject) => {
            const timerId = setTimeout(() => {
                if (this.pendingProbe?.requestId === requestId) {
                    this.pendingProbe = null;
                    reject(new Error('Timed out waiting for isolation probe result.'));
                }
            }, 6000);

            this.pendingProbe = {
                requestId,
                resolve,
                reject,
                timerId,
            };

            if (this.sandboxReady) {
                this.postToSandbox({
                    channel: SANDBOX_CHANNEL,
                    type: 'probe_isolation',
                    requestId,
                });
            }
        });
    }

    getState(): PythonRuntimeState {
        return this.snapshot.state;
    }

    dispose(): void {
        this.disposed = true;
        this.cancelExecution();
        this.teardownSandboxIframe();
        this.detachMessageListener();
        this.listeners.clear();
    }
}

let sharedController: PythonExecutionController | null = null;

export function getSharedPythonController(): PythonExecutionController {
    if (!sharedController) {
        sharedController = new PythonExecutionController();
    }
    return sharedController;
}
