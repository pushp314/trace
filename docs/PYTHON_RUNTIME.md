# TRACE — Python Runtime Architecture

## Overview

TRACE executes genuine player-authored Python code inside the browser using local static **Pyodide (`pyodide@314.0.8`)** assets served from `/public/pyodide/`—never simulating execution with string pattern matching, JavaScript `eval()`, or executing untrusted player code on the server.

## Asset Synchronization

Core runtime binaries (`pyodide.js`, `pyodide.mjs`, `pyodide.asm.mjs`, `pyodide.asm.wasm`, `python_stdlib.zip`, `pyodide-lock.json`) are copied cleanly from `node_modules/pyodide` to `public/pyodide/` via:

```bash
npm run pyodide:sync
```

`npm run dev` and `npm run build` automatically invoke `scripts/sync-pyodide.mjs`. `public/pyodide/` is ignored in git so large WebAssembly artifacts do not bloat commits.

## Lifecycle & Controller States

`PythonExecutionController` (`src/features/python-runtime/controller/PythonExecutionController.ts`) exposes a strict deterministic state machine:

1. `uninitialized` — Default state when opening Code Studio (zero WASM download until player clicks **Run**, **Run Tests**, or runs a **Toolbox** tool).
2. `loading` — Lazy-booting sandbox iframe + `data:` URI Module Web Worker + `loadPyodide({ indexURL })`, reporting percentage progress (`10% -> 20% -> 55% -> 85% -> 100%`).
3. `ready` — Runtime warm and idle, reused safely across subsequent runs.
4. `running` — Active Python program, behavioural test suite, or Toolbox execution in flight.
5. `completed` — Execution finished without uncaught exceptions (or all behavioural test cases passed).
6. `failed` — Syntax error, runtime exception, assertion failure, or preflight safety limit violation.
7. `timed_out` — Hard deadline (`3500 ms` run / `4500 ms` test default) exceeded; sandbox iframe and worker were terminated cleanly and will re-initialize automatically on next run.
8. `cancelled` — Explicitly interrupted via **Stop** button (`cancelExecution()`), terminating the underlying worker and freeing CPU immediately.

## Preflight & Runtime Limits

- **Source limit**: `16 KB` UTF-8 max (`MAX_SOURCE_BYTES`).
- **Input payload limit**: `64 KB` serialized JSON max (`MAX_INPUT_BYTES`).
- **Output limit**: `32 KB` per stream (`_TraceBoundedStream` inside Python + `truncateOutput` guard in TypeScript), setting `outputTruncated: true`.
- **Fresh namespace isolation**: Each `'run'` and each individual `'test'` case executes inside an isolated namespace with deep-copied JSON arguments (`json.loads` / `copy.deepcopy`), preventing mutable inputs from leaking state across test cases.

## Error Diagnosis & Troubleshooting

`diagnosePythonException` (`src/features/python-runtime/protocol/messageProtocol.ts`) inspects actual CPython exception classes (`SyntaxError`, `IndentationError`, `TypeError`, `ValueError`, `NameError`, `IndexError`, `KeyError`, `ZeroDivisionError`, `AttributeError`, `ImportError`, `ModuleNotFoundError`, `TimeoutError`), maps exact line numbers in `'main.py'` to Monaco editor markers, and links matching Knowledge Base articles without overwriting the player's code.
