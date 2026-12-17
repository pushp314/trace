import type {
    PythonExceptionInfo,
    PythonExerciseTestCase,
    PythonTestCaseResult,
    PythonTestComparisonStrategy,
    RawWorkerTestCaseOutput,
    SandboxInboundMessage,
} from '../types/runtime';

export const SANDBOX_CHANNEL = 'TRACE_PY_SANDBOX_V1' as const;
export const MAX_SOURCE_BYTES = 16 * 1024;
export const MAX_INPUT_BYTES = 64 * 1024;
export const MAX_OUTPUT_CHARS = 32 * 1024;
export const DEFAULT_EXECUTION_TIMEOUT_MS = 3500;
export const DEFAULT_TEST_TIMEOUT_MS = 4500;

const ALLOWED_INBOUND_TYPES = new Set([
    'sandbox_ready',
    'runtime_progress',
    'runtime_ready',
    'execution_result',
    'runtime_error',
    'isolation_probe_result',
]);

export function hashPythonSource(sourceCode: string): string {
    // Deterministic 32-bit FNV-1a hash for comparing exact code snapshots cleanly.
    let hash = 0x811c9dc5;
    for (let i = 0; i < sourceCode.length; i++) {
        hash ^= sourceCode.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
}

export function utf8ByteLength(text: string): number {
    return new TextEncoder().encode(text).length;
}

export function truncateOutput(
    text: string,
    maxChars: number = MAX_OUTPUT_CHARS,
): { text: string; truncated: boolean } {
    if (text.length <= maxChars) {
        return { text, truncated: false };
    }
    return {
        text: `${text.slice(0, maxChars)}\n... [Output truncated at ${maxChars} characters]`,
        truncated: true,
    };
}

export function isValidSandboxInboundMessage(data: unknown): data is SandboxInboundMessage {
    if (!data || typeof data !== 'object') {
        return false;
    }
    const record = data as Record<string, unknown>;
    if (record.channel !== SANDBOX_CHANNEL) {
        return false;
    }
    if (typeof record.type !== 'string' || !ALLOWED_INBOUND_TYPES.has(record.type)) {
        return false;
    }
    if (record.type === 'sandbox_ready') {
        return true;
    }
    if (typeof record.requestId !== 'string' || record.requestId.length === 0) {
        return false;
    }

    switch (record.type) {
        case 'runtime_progress':
            return typeof record.progress === 'number' && typeof record.stage === 'string';
        case 'runtime_ready':
            return true;
        case 'runtime_error':
            return typeof record.message === 'string';
        case 'isolation_probe_result':
            return Boolean(record.probe && typeof record.probe === 'object');
        case 'execution_result':
            return (
                typeof record.mode === 'string' &&
                ['run', 'test', 'tool'].includes(record.mode) &&
                typeof record.ok === 'boolean' &&
                typeof record.stdout === 'string' &&
                typeof record.stderr === 'string' &&
                typeof record.outputTruncated === 'boolean' &&
                typeof record.durationMs === 'number'
            );
        default:
            return false;
    }
}

interface ErrorGuideEntry {
    friendlyTitle: string;
    friendlyExplanation: string;
    recommendedKbIds: string[];
}

const ERROR_GUIDE: Record<string, ErrorGuideEntry> = {
    SyntaxError: {
        friendlyTitle: 'Syntax Error — Python Could Not Parse This Line',
        friendlyExplanation:
            'Python checked your code structure before running it and found missing punctuation (such as a colon `:`, parenthesis `)`, or quote) or an invalid statement.',
        recommendedKbIds: ['kb_py_execution_runtime', 'kb_py_tracebacks'],
    },
    IndentationError: {
        friendlyTitle: 'Indentation Error — Inconsistent Block Spacing',
        friendlyExplanation:
            'Python uses consistent indentation (typically 4 spaces) to group statements inside functions, loops, and `if` blocks.',
        recommendedKbIds: ['kb_py_execution_runtime', 'kb_py_tracebacks'],
    },
    TypeError: {
        friendlyTitle: 'Type Error — Incompatible Data Types',
        friendlyExplanation:
            'Your program tried an operation between incompatible types (for example, adding a number `int` and a text string `str`). Convert values explicitly with `int()` or inspect the input format.',
        recommendedKbIds: ['kb_py_type_conversion', 'kb_py_strings_ints'],
    },
    ValueError: {
        friendlyTitle: 'Value Error — Right Type, Invalid Contents',
        friendlyExplanation:
            'The function received an argument of the right type (such as a string), but its contents could not be converted or processed (such as `int("N/A")`). Guard conversions with `try/except ValueError`.',
        recommendedKbIds: ['kb_py_exceptions', 'kb_py_data_validation', 'kb_py_type_conversion'],
    },
    NameError: {
        friendlyTitle: 'Name Error — Undefined Variable or Function',
        friendlyExplanation:
            'Python could not find a variable or function with that spelling in the current scope. Check spelling, capitalization, and whether it was defined before use.',
        recommendedKbIds: ['kb_py_variables_references', 'kb_py_functions'],
    },
    IndexError: {
        friendlyTitle: 'Index Error — List Position Out of Range',
        friendlyExplanation:
            'Your code accessed a list index beyond the valid range (`0` to `len(items) - 1`). Check empty lists or loop bounds before indexing.',
        recommendedKbIds: ['kb_py_lists_dicts', 'kb_py_debugging'],
    },
    KeyError: {
        friendlyTitle: 'Key Error — Missing Dictionary Key',
        friendlyExplanation:
            'A dictionary lookup tried a key that does not exist in that record. Use `record.get("key")` or `if "key" in record:` when handling incomplete data.',
        recommendedKbIds: ['kb_py_lists_dicts', 'kb_py_data_validation'],
    },
    ZeroDivisionError: {
        friendlyTitle: 'Zero Division Error — Divisor Was Zero',
        friendlyExplanation:
            'Division by zero is undefined. Guard denominators before dividing when input collections might be empty or zero-valued.',
        recommendedKbIds: ['kb_py_exceptions', 'kb_py_debugging'],
    },
    AttributeError: {
        friendlyTitle: 'Attribute Error — Missing Method or Property',
        friendlyExplanation:
            'An object does not have the attribute or method you called on it—often because the variable is `None` or a different type than expected.',
        recommendedKbIds: ['kb_py_variables_references', 'kb_py_debugging'],
    },
    ImportError: {
        friendlyTitle: 'Import Error — Unavailable or Restricted Module',
        friendlyExplanation:
            'That module is unavailable in TRACE OS’s isolated Python runtime or misspelled. Stick to Python standard library modules such as `json`, `csv`, and `math`.',
        recommendedKbIds: ['kb_py_execution_runtime', 'kb_py_csv_json'],
    },
    ModuleNotFoundError: {
        friendlyTitle: 'Module Not Found — Unavailable Package',
        friendlyExplanation:
            'That module is not bundled in TRACE OS’s offline Pyodide environment. Standard library utilities (`json`, `csv`, `re`, `math`) are built in.',
        recommendedKbIds: ['kb_py_execution_runtime', 'kb_py_csv_json'],
    },
    TimeoutError: {
        friendlyTitle: 'Execution Timed Out — Possible Infinite Loop',
        friendlyExplanation:
            'Execution exceeded the runtime safety limit and was terminated cleanly. Check `while` loops and exit conditions to ensure every loop terminates.',
        recommendedKbIds: ['kb_py_debugging', 'kb_py_execution_runtime'],
    },
};

export function diagnosePythonException(
    type: string,
    message: string,
    line: number | null,
    column: number | null,
    traceback: string,
): PythonExceptionInfo {
    const guide = ERROR_GUIDE[type] ?? {
        friendlyTitle: `${type} — Runtime Exception`,
        friendlyExplanation:
            'Read the bottom line of the traceback first for the exception message, then check the line number highlighted in the editor.',
        recommendedKbIds: ['kb_py_tracebacks', 'kb_py_debugging'],
    };

    return {
        type,
        message,
        line,
        column,
        traceback,
        friendlyTitle: guide.friendlyTitle,
        friendlyExplanation: guide.friendlyExplanation,
        recommendedKbIds: guide.recommendedKbIds,
    };
}

function stableDeepEqual(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) return true;
    if (typeof a !== typeof b) return false;
    if (a === null || b === null) return a === b;

    if (Array.isArray(a) || Array.isArray(b)) {
        if (!Array.isArray(a) || !Array.isArray(b)) return false;
        if (a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) {
            if (!stableDeepEqual(a[i], b[i])) return false;
        }
        return true;
    }

    if (typeof a === 'object' && typeof b === 'object') {
        const aKeys = Object.keys(a as Record<string, unknown>).sort();
        const bKeys = Object.keys(b as Record<string, unknown>).sort();
        if (!stableDeepEqual(aKeys, bKeys)) return false;
        for (const key of aKeys) {
            if (
                !stableDeepEqual(
                    (a as Record<string, unknown>)[key],
                    (b as Record<string, unknown>)[key],
                )
            ) {
                return false;
            }
        }
        return true;
    }

    return false;
}

export function compareTestOutput(
    actual: unknown,
    expected: unknown,
    strategy: PythonTestComparisonStrategy,
    floatTolerance: number = 1e-6,
): boolean {
    switch (strategy) {
        case 'exact':
        case 'json_equal':
            return stableDeepEqual(actual, expected);

        case 'float_close': {
            if (typeof actual !== 'number' || typeof expected !== 'number') {
                return false;
            }
            if (Number.isNaN(actual) || Number.isNaN(expected)) {
                return false;
            }
            return Math.abs(actual - expected) <= floatTolerance;
        }

        case 'unordered_list': {
            if (!Array.isArray(actual) || !Array.isArray(expected)) {
                return false;
            }
            if (actual.length !== expected.length) {
                return false;
            }
            const normA = [...actual].map((x) => JSON.stringify(x)).sort();
            const normB = [...expected].map((x) => JSON.stringify(x)).sort();
            return stableDeepEqual(normA, normB);
        }

        case 'contains_keys': {
            if (
                !actual ||
                typeof actual !== 'object' ||
                Array.isArray(actual) ||
                !Array.isArray(expected)
            ) {
                return false;
            }
            const record = actual as Record<string, unknown>;
            return expected.every(
                (key) =>
                    typeof key === 'string' && Object.prototype.hasOwnProperty.call(record, key),
            );
        }

        case 'raises_exception':
            return false;

        default:
            return false;
    }
}

export function formatValuePreview(value: unknown): string {
    if (value === undefined) return 'None';
    try {
        return JSON.stringify(value);
    } catch {
        return String(value);
    }
}

export function evaluateTestResults(
    testCases: PythonExerciseTestCase[],
    rawOutputs: RawWorkerTestCaseOutput[],
): PythonTestCaseResult[] {
    const byId = new Map(rawOutputs.map((item) => [item.id, item]));

    return testCases.map((tc) => {
        const raw = byId.get(tc.id);
        if (!raw) {
            return {
                id: tc.id,
                title: tc.title,
                passed: false,
                expectedSummary: tc.expectedException
                    ? `Raises ${tc.expectedException}`
                    : formatValuePreview(tc.expected),
                actualSummary: 'No test output returned',
                errorMessage: 'Execution terminated before this test completed.',
                failureHint: tc.failureHint,
                durationMs: 0,
            };
        }

        if (tc.comparisonStrategy === 'raises_exception') {
            const expectedErr = tc.expectedException ?? 'Exception';
            const raised = !raw.passedExecution && raw.errorType === expectedErr;
            return {
                id: tc.id,
                title: tc.title,
                passed: raised,
                expectedSummary: `Raises ${expectedErr}`,
                actualSummary: raw.passedExecution
                    ? `Returned ${formatValuePreview(raw.actual)}`
                    : `${raw.errorType}: ${raw.errorMessage}`,
                errorMessage: raised ? undefined : 'Expected function to raise an exception.',
                failureHint: raised ? undefined : tc.failureHint,
                durationMs: raw.durationMs,
            };
        }

        if (!raw.passedExecution) {
            return {
                id: tc.id,
                title: tc.title,
                passed: false,
                expectedSummary: formatValuePreview(tc.expected),
                actualSummary: `${raw.errorType ?? 'Error'}: ${raw.errorMessage ?? 'Execution failed'}`,
                errorMessage: raw.errorMessage,
                failureHint: tc.failureHint,
                durationMs: raw.durationMs,
            };
        }

        const passed = compareTestOutput(
            raw.actual,
            tc.expected,
            tc.comparisonStrategy,
            tc.floatTolerance,
        );

        return {
            id: tc.id,
            title: tc.title,
            passed,
            expectedSummary: formatValuePreview(tc.expected),
            actualSummary: formatValuePreview(raw.actual),
            failureHint: passed ? undefined : tc.failureHint,
            durationMs: raw.durationMs,
        };
    });
}
