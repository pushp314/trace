import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KNOWLEDGE_BASE_ARTICLES } from '@/content/knowledge-base/knowledgeBaseCatalog';
import {
    LEGACY_TRACE004_PY_001_CODE,
    PY_001_STARTER_CODE,
    PYTHON_EXERCISE_LIST,
} from '@/content/python/exercises/pythonExercises';
import { MENTOR_HINTS_BY_MISSION } from '@/content/python/hints/mentorHints';
import { VIRTUAL_FILES_CATALOG } from '@/content/virtual-files/virtualFilesCatalog';
import { PythonExecutionController } from '@/features/python-runtime/controller/PythonExecutionController';
import {
    MAX_INPUT_BYTES,
    MAX_OUTPUT_CHARS,
    MAX_SOURCE_BYTES,
    SANDBOX_CHANNEL,
    compareTestOutput,
    diagnosePythonException,
    evaluateTestResults,
    hashPythonSource,
    isValidSandboxInboundMessage,
    truncateOutput,
} from '@/features/python-runtime/protocol/messageProtocol';
import { createInitialSave, migrateSaveData } from '@/lib/save/localSave';
import { useGameStore } from '@/stores/gameStore';

describe('Python Runtime Protocol, Controller & Isolation Guarantees', () => {
    it('validates inbound sandbox messages strictly and rejects malformed payloads', () => {
        expect(
            isValidSandboxInboundMessage({
                channel: SANDBOX_CHANNEL,
                type: 'sandbox_ready',
            }),
        ).toBe(true);

        expect(
            isValidSandboxInboundMessage({
                channel: SANDBOX_CHANNEL,
                type: 'execution_result',
                requestId: 'req_1',
                mode: 'run',
                ok: true,
                stdout: '550\n',
                stderr: '',
                outputTruncated: false,
                exception: null,
                durationMs: 12,
            }),
        ).toBe(true);

        // Reject wrong channel, missing requestId, unsupported type, primitives
        expect(isValidSandboxInboundMessage(null)).toBe(false);
        expect(isValidSandboxInboundMessage({ channel: 'OTHER', type: 'sandbox_ready' })).toBe(
            false,
        );
        expect(
            isValidSandboxInboundMessage({
                channel: SANDBOX_CHANNEL,
                type: 'exec_shell',
                requestId: 'req_1',
            }),
        ).toBe(false);
        expect(
            isValidSandboxInboundMessage({
                channel: SANDBOX_CHANNEL,
                type: 'execution_result',
                requestId: '',
                mode: 'run',
            }),
        ).toBe(false);
    });

    it('truncates excessive stdout/stderr at 32 KB cleanly', () => {
        const oversized = 'A'.repeat(MAX_OUTPUT_CHARS + 500);
        const out = truncateOutput(oversized);
        expect(out.truncated).toBe(true);
        expect(out.text.length).toBeLessThan(oversized.length);
        expect(out.text).toContain('Output truncated');

        const safe = truncateOutput('550\n');
        expect(safe.truncated).toBe(false);
        expect(safe.text).toBe('550\n');
    });

    it('enforces preflight source & input byte limits and maps all common Python exceptions', async () => {
        const ctrl = new PythonExecutionController({ assetOrigin: 'http://127.0.0.1:8080' });
        const hugeCode = 'x = 1\n'.repeat(Math.ceil((MAX_SOURCE_BYTES + 100) / 6));
        const codeRes = await ctrl.execute({
            requestId: 'req_big_src',
            sourceCode: hugeCode,
            mode: 'run',
        });
        expect(codeRes.status).toBe('failed');
        expect(codeRes.exception?.type).toBe('ValueError');

        const hugeInput = 'B'.repeat(MAX_INPUT_BYTES + 128);
        const inputRes = await ctrl.execute({
            requestId: 'req_big_input',
            sourceCode: 'print(1)',
            syntheticInput: hugeInput,
            mode: 'tool',
        });
        expect(inputRes.status).toBe('failed');
        expect(inputRes.exception?.type).toBe('ValueError');
        ctrl.dispose();

        const kbIds = new Set(KNOWLEDGE_BASE_ARTICLES.map((a) => a.id));
        for (const excType of [
            'SyntaxError',
            'TypeError',
            'ValueError',
            'NameError',
            'IndexError',
            'KeyError',
            'ZeroDivisionError',
            'AttributeError',
            'ImportError',
            'TimeoutError',
        ]) {
            const diag = diagnosePythonException(excType, 'sample message', 4, 1, 'tb');
            expect(diag.friendlyExplanation.length).toBeGreaterThan(20);
            expect(diag.recommendedKbIds.length).toBeGreaterThan(0);
            for (const id of diag.recommendedKbIds) {
                expect(kbIds.has(id)).toBe(true);
            }
        }
    });

    it('handles controller state transitions, timeout cleanup, cancellation, and ignores stale results', async () => {
        vi.useFakeTimers();
        const ctrl = new PythonExecutionController({
            assetOrigin: 'http://127.0.0.1:8080',
            defaultTimeoutMs: 500,
        });
        expect(ctrl.getState()).toBe('uninitialized');

        // Simulate mounted ready controller state for deterministic state-machine testing
        const internal = ctrl as unknown as {
            runtimeReady: boolean;
            sandboxReady: boolean;
            iframe: {
                contentWindow: { postMessage: ReturnType<typeof vi.fn> };
                remove: ReturnType<typeof vi.fn>;
            } | null;
            handleWindowMessage: (e: MessageEvent) => void;
        };
        const fakeWin = { postMessage: vi.fn() };
        internal.iframe = { contentWindow: fakeWin, remove: vi.fn() };
        internal.runtimeReady = true;
        internal.sandboxReady = true;

        const states: string[] = [];
        const unsub = ctrl.subscribe((s) => states.push(s.state));

        // 1. Timeout transition
        const timeoutPromise = ctrl.execute({
            requestId: 'req_timeout_1',
            sourceCode: 'while True:\n    pass',
            mode: 'run',
            timeoutMs: 400,
        });
        await vi.advanceTimersByTimeAsync(450);
        const timeoutRes = await timeoutPromise;
        expect(timeoutRes.status).toBe('timed_out');
        expect(timeoutRes.exception?.type).toBe('TimeoutError');
        expect(states).toContain('running');
        expect(states).toContain('timed_out');

        // 2. Re-attach mock iframe to test stale request rejection + explicit cancel
        internal.iframe = { contentWindow: fakeWin, remove: vi.fn() };
        internal.runtimeReady = true;
        internal.sandboxReady = true;

        const run2 = ctrl.execute({
            requestId: 'req_current_2',
            sourceCode: 'print("hi")',
            mode: 'run',
            timeoutMs: 2000,
        });
        await Promise.resolve();
        await Promise.resolve();

        // Inject stale message with wrong requestId -> must be ignored
        internal.handleWindowMessage({
            source: fakeWin,
            data: {
                channel: SANDBOX_CHANNEL,
                type: 'execution_result',
                requestId: 'req_stale_old',
                mode: 'run',
                ok: true,
                stdout: 'STALE',
                stderr: '',
                outputTruncated: false,
                exception: null,
                durationMs: 1,
            },
        } as unknown as MessageEvent);
        expect(ctrl.getState()).toBe('running');

        // Inject message from untrusted source -> must be ignored
        internal.handleWindowMessage({
            source: {},
            data: {
                channel: SANDBOX_CHANNEL,
                type: 'execution_result',
                requestId: 'req_current_2',
                mode: 'run',
                ok: true,
                stdout: 'SPOOFED',
                stderr: '',
                outputTruncated: false,
                exception: null,
                durationMs: 1,
            },
        } as unknown as MessageEvent);
        expect(ctrl.getState()).toBe('running');

        // Cancel cleanly
        ctrl.cancelExecution();
        const cancelRes = await run2;
        expect(cancelRes.status).toBe('cancelled');
        expect(ctrl.getState()).toBe('cancelled');

        unsub();
        ctrl.dispose();
        vi.useRealTimers();
    });

    it('compares behavioural outputs accurately across exact, float, unordered, keys, and exceptions', () => {
        expect(compareTestOutput(550, 550, 'exact')).toBe(true);
        expect(compareTestOutput({ a: [1, 2], b: 0 }, { b: 0, a: [1, 2] }, 'json_equal')).toBe(
            true,
        );
        expect(compareTestOutput(0.30000004, 0.3, 'float_close', 1e-5)).toBe(true);
        expect(compareTestOutput(['b', 'a'], ['a', 'b'], 'unordered_list')).toBe(true);
        expect(
            compareTestOutput({ accepted: [], total: 0 }, ['accepted', 'total'], 'contains_keys'),
        ).toBe(true);

        const results = evaluateTestResults(
            [
                {
                    id: 't1',
                    title: 'Raises ValueError',
                    description: 'Raises',
                    functionName: 'parse',
                    args: ['bad'],
                    expectedException: 'ValueError',
                    comparisonStrategy: 'raises_exception',
                },
                {
                    id: 't2',
                    title: 'Exact sum',
                    description: 'Sum',
                    functionName: 'calc',
                    args: [['10', '20']],
                    expected: 30,
                    comparisonStrategy: 'exact',
                },
            ],
            [
                {
                    id: 't1',
                    passedExecution: false,
                    errorType: 'ValueError',
                    errorMessage: 'invalid literal',
                    durationMs: 1,
                },
                {
                    id: 't2',
                    passedExecution: true,
                    actual: 30,
                    durationMs: 1,
                },
            ],
        );
        expect(results.every((r) => r.passed)).toBe(true);
    });
});

describe('Python Exercise Catalog, Completion Gates, Tools & Save v5 Migration', () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    it('validates all Python exercises, virtual files, KB IDs, and 5-level mentor hints', () => {
        const vfsPaths = new Set(VIRTUAL_FILES_CATALOG.map((v) => v.path));
        const kbIds = new Set(KNOWLEDGE_BASE_ARTICLES.map((a) => a.id));

        for (const ex of PYTHON_EXERCISE_LIST) {
            expect(vfsPaths.has(ex.entryFilePath)).toBe(true);
            for (const p of [...ex.editableFilePaths, ...ex.readOnlyFixturePaths]) {
                expect(vfsPaths.has(p)).toBe(true);
            }
            for (const kb of ex.relatedKbIds) {
                expect(kbIds.has(kb)).toBe(true);
            }
            expect(ex.testCases.length).toBeGreaterThanOrEqual(2);
            const hints = MENTOR_HINTS_BY_MISSION[ex.missionId] ?? [];
            expect(hints.length).toBe(5);
        }
    });

    it('enforces test validation, stale invalidation on edit, tool unlock, and prevents duplicate rewards', () => {
        useGameStore.getState().startNewGame('Taylor', 'python_engineer');
        // Simulate completing onboarding and reaching Engineering Dept
        const store = useGameStore.getState();
        store.completeObjective('speak_to_colleague');

        // Attempt premature submission before passing tests -> blocked
        const premature = useGameStore.getState().submitPythonExercise('py_001');
        expect(premature.submitted).toBe(false);

        const fixedPy001 = `def calculate_total(amounts):\n    return sum(int(x) for x in amounts)\n`;
        const hash = hashPythonSource(fixedPy001);
        useGameStore.getState().setExerciseTestResult('ex_py_001', fixedPy001, {
            passedCount: 5,
            totalCount: 5,
            allPassed: true,
            codeHash: hash,
            testedAt: new Date().toISOString(),
            results: [],
        });

        // Editing code after passing immediately marks validation stale and blocks submit
        useGameStore
            .getState()
            .invalidateExerciseValidation(
                '/home/intern/engineering/report.py',
                fixedPy001 + '\n# edit',
            );
        expect(useGameStore.getState().pythonExercises.ex_py_001?.validationStatus).toBe('stale');
        const staleSubmit = useGameStore.getState().submitPythonExercise('py_001');
        expect(staleSubmit.submitted).toBe(false);

        // Re-pass with edited snapshot -> submit succeeds cleanly once
        const updatedHash = hashPythonSource(fixedPy001);
        useGameStore.getState().setExerciseTestResult('ex_py_001', fixedPy001, {
            passedCount: 5,
            totalCount: 5,
            allPassed: true,
            codeHash: updatedHash,
            testedAt: new Date().toISOString(),
            results: [],
        });

        const xpBefore = useGameStore.getState().totalXp;
        const creditsBefore = useGameStore.getState().credits;
        const okSubmit = useGameStore.getState().submitPythonExercise('py_001');
        expect(okSubmit.submitted).toBe(true);
        expect(useGameStore.getState().totalXp).toBe(xpBefore + 150);
        expect(useGameStore.getState().credits).toBe(creditsBefore + 250);
        expect(useGameStore.getState().softwareTools.tool_transaction_calculator).toBeDefined();
        expect(
            useGameStore
                .getState()
                .collectedEvidence.some((e) => e.evidenceId === 'ev_mirror_0172'),
        ).toBe(true);
        expect(useGameStore.getState().questStates.py_002).toBe('active');

        // Second submit attempt must NOT grant duplicate XP/credits
        const duplicate = useGameStore.getState().submitPythonExercise('py_001');
        expect(duplicate.submitted).toBe(false);
        expect(useGameStore.getState().totalXp).toBe(xpBefore + 150);
        expect(useGameStore.getState().credits).toBe(creditsBefore + 250);
    });

    it('migrates v4 saves to v5 while upgrading untouched starter code and preserving custom player edits', () => {
        const base = createInitialSave('Robin', 'python_engineer');

        // 1. V4 save with untouched legacy starter report.py -> migrates cleanly to new function starter
        const v4Untouched = {
            ...base,
            version: 4,
            virtualFileEdits: {
                '/home/intern/engineering/report.py': LEGACY_TRACE004_PY_001_CODE,
            },
        };
        const migratedUntouched = migrateSaveData(v4Untouched);
        expect(migratedUntouched?.version).toBe(5);
        expect(migratedUntouched?.employeeId).toBe('ACM-0172');
        expect(migratedUntouched?.virtualFileEdits['/home/intern/engineering/report.py']).toBe(
            PY_001_STARTER_CODE,
        );

        // 2. V4 save with custom player edit -> preserves custom edit intact
        const customCode = '# Custom note from TRACE-004\nprint(550)\n';
        const v4Custom = {
            ...base,
            version: 4,
            virtualFileEdits: {
                '/home/intern/engineering/report.py': customCode,
            },
        };
        const migratedCustom = migrateSaveData(v4Custom);
        expect(migratedCustom?.version).toBe(5);
        expect(migratedCustom?.virtualFileEdits['/home/intern/engineering/report.py']).toBe(
            customCode,
        );
    });
});
