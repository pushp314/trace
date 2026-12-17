export type PythonRuntimeState =
    | 'uninitialized'
    | 'loading'
    | 'ready'
    | 'running'
    | 'completed'
    | 'failed'
    | 'timed_out'
    | 'cancelled';

export type PythonExecutionMode = 'run' | 'test' | 'tool';

export type PythonTerminalStatus = 'completed' | 'failed' | 'timed_out' | 'cancelled';

export interface PythonExceptionInfo {
    type: string;
    message: string;
    line: number | null;
    column: number | null;
    traceback: string;
    friendlyTitle: string;
    friendlyExplanation: string;
    recommendedKbIds: string[];
}

export type PythonTestComparisonStrategy =
    | 'exact'
    | 'float_close'
    | 'unordered_list'
    | 'json_equal'
    | 'contains_keys'
    | 'raises_exception';

export interface PythonExerciseTestCase {
    id: string;
    title: string;
    description: string;
    functionName: string;
    args: unknown[];
    expected?: unknown;
    expectedException?: string;
    comparisonStrategy: PythonTestComparisonStrategy;
    floatTolerance?: number;
    failureHint?: string;
}

export interface PythonTestCaseResult {
    id: string;
    title: string;
    passed: boolean;
    expectedSummary: string;
    actualSummary: string;
    errorMessage?: string;
    failureHint?: string;
    durationMs: number;
}

export interface PythonExecutionRequest {
    requestId: string;
    sourceCode: string;
    missionId?: string;
    entryFunctionName?: string;
    syntheticInput?: unknown;
    allowedVirtualFiles?: Record<string, string>;
    mode: PythonExecutionMode;
    timeoutMs?: number;
    testCases?: PythonExerciseTestCase[];
}

export interface PythonExecutionResult {
    requestId: string;
    status: PythonTerminalStatus;
    mode: PythonExecutionMode;
    stdout: string;
    stderr: string;
    returnValue?: unknown;
    exception: PythonExceptionInfo | null;
    durationMs: number;
    testResults: PythonTestCaseResult[];
    allTestsPassed: boolean;
    outputTruncated: boolean;
    codeHash: string;
}

export interface PythonIsolationProbeResult {
    canAccessParentDom: boolean;
    canAccessLocalStorage: boolean;
    canAccessCookies: boolean;
    canNavigateTop: boolean;
    externalFetchBlocked: boolean;
    appOriginFetchBlocked: boolean;
    windowOriginIsOpaque: boolean;
    details: Record<string, string>;
}

export interface PythonControllerSnapshot {
    state: PythonRuntimeState;
    loadingProgress: number;
    loadingStage: string;
    activeRequestId: string | null;
    lastResult: PythonExecutionResult | null;
}

export interface RawWorkerTestCaseOutput {
    id: string;
    passedExecution: boolean;
    actual?: unknown;
    errorType?: string;
    errorMessage?: string;
    durationMs: number;
}

export type SandboxOutboundCommand =
    | {
          channel: string;
          type: 'init';
          requestId: string;
      }
    | {
          channel: string;
          type: 'execute';
          requestId: string;
          mode: PythonExecutionMode;
          sourceCode: string;
          entryFunctionName?: string;
          syntheticInput?: unknown;
          allowedVirtualFiles?: Record<string, string>;
          testCases?: Array<{
              id: string;
              functionName: string;
              args: unknown[];
          }>;
      }
    | {
          channel: string;
          type: 'probe_isolation';
          requestId: string;
      };

export type SandboxInboundMessage =
    | {
          channel: string;
          type: 'sandbox_ready';
      }
    | {
          channel: string;
          type: 'runtime_progress';
          requestId: string;
          progress: number;
          stage: string;
      }
    | {
          channel: string;
          type: 'runtime_ready';
          requestId: string;
      }
    | {
          channel: string;
          type: 'execution_result';
          requestId: string;
          mode: PythonExecutionMode;
          ok: boolean;
          stdout: string;
          stderr: string;
          outputTruncated: boolean;
          returnValue?: unknown;
          exception: {
              type: string;
              message: string;
              line: number | null;
              column: number | null;
              traceback: string;
          } | null;
          rawTestOutputs?: RawWorkerTestCaseOutput[];
          durationMs: number;
      }
    | {
          channel: string;
          type: 'runtime_error';
          requestId: string;
          message: string;
      }
    | {
          channel: string;
          type: 'isolation_probe_result';
          requestId: string;
          probe: PythonIsolationProbeResult;
      };
