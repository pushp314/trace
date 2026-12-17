# TRACE — Execution Isolation & Threat Model

## Purpose

Player-authored Python code in TRACE is treated as **untrusted client code**. Because a standard same-origin Web Worker still inherits the parent web application's origin (and IndexedDB/Cache/network context), TRACE isolates Pyodide execution inside a layered defense-in-depth boundary.

## Isolation Layers

1. **Sandboxed Opaque-Origin Iframe (`src/features/python-runtime/isolation/sandboxHtml.ts`)**
   - Mounted as `<iframe sandbox="allow-scripts" aria-hidden="true">`.
   - Deliberately omits `allow-same-origin`, `allow-top-navigation`, `allow-top-navigation-by-user-activation`, `allow-popups`, and `allow-forms`.
   - Because `allow-same-origin` is absent, the iframe runs in an opaque `'null'` origin isolated from `window.parent.document`, parent `localStorage`, cookies, auth tokens, and Zustand game stores.

2. **Cross-Origin Static CORS Policy (`next.config.mjs`)**
   - Only static public `/pyodide/:path*` assets emit `Access-Control-Allow-Origin: *` and `Cross-Origin-Resource-Policy: cross-origin` headers so the opaque-origin iframe can load Pyodide WebAssembly without relaxing iframe sandbox flags.

3. **Content Security Policy Inside Sandbox `srcDoc`**
   - Locks `<meta http-equiv="Content-Security-Policy">`:
     - `default-src 'none'`
     - `connect-src ${origin}/pyodide/ blob: data:`
     - `worker-src blob: data:`
   - Prevents outbound network requests (`fetch`, etc.) to third-party domains or parent application endpoints.

4. **ES Module Web Worker + Runtime Network Restriction**
   - Inside the sandboxed iframe, Python runs inside a dedicated **ES Module Web Worker** (`new Worker(dataUrl, { type: 'module' })`), keeping the UI responsive even during infinite loops while avoiding opaque-origin Blob module CORS blocks.
   - Inside the worker, `globalThis.fetch` throws `SecurityError` for any URL not prefixed with `${origin}/pyodide/`, and `XMLHttpRequest`, `WebSocket`, and `EventSource` are shadowed to throw `SecurityError`.

5. **Strict Cross-Context Message Validation (`messageProtocol.ts`)**
   - Parent `window` ignores any `message` event whose `event.source !== iframe.contentWindow`.
   - All inbound payloads are checked against `SANDBOX_CHANNEL`, strict allowed message types, and the active `requestId` so spoofed or stale responses are discarded.

6. **Synthetic Data & Virtual Workspace Only**
   - Only explicit, non-sensitive synthetic fixtures (`transactions.csv`, `customer_records.json`, etc.) are mounted read-only under `/workspace/` inside Pyodide's virtual memory FS. Real host directories and credentials are never mounted.

## Known Limitations

- **Client-side execution limits**: Any browser JavaScript/WebAssembly runtime runs on the player's local machine. Server-side evaluation, database credentials, and private exam proctoring must **never** live inside this client sandbox; TRACE never passes server secrets into browser Pyodide and treats client test verification strictly as single-player educational gameplay.
- **CPU termination latency**: Cooperative Python interrupts are not instantaneous on tight infinite loops, so cancellation (`Stop`) and timeouts (`TimeoutError`) immediately remove the sandbox iframe and destroy the Web Worker, lazily recreating a fresh clean runtime on the next run.
