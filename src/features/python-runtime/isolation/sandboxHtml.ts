import { MAX_OUTPUT_CHARS, SANDBOX_CHANNEL } from '../protocol/messageProtocol';

export function buildSandboxSrcDoc(assetOrigin: string): string {
    const normalizedOrigin = assetOrigin.replace(/\/$/, '');
    const pyodideBaseUrl = `${normalizedOrigin}/pyodide/`;

    // Strict CSP: no external network, no navigation/popups, network restricted solely to local /pyodide/ runtime files.
    const csp = [
        "default-src 'none'",
        `script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: data: ${pyodideBaseUrl}`,
        `connect-src ${pyodideBaseUrl} blob: data:`,
        'worker-src blob: data:',
        'child-src blob: data:',
    ].join('; ');

    const workerScript = `
const CHANNEL = ${JSON.stringify(SANDBOX_CHANNEL)};
const PYODIDE_BASE_URL = ${JSON.stringify(pyodideBaseUrl)};
const ASSET_ORIGIN = ${JSON.stringify(normalizedOrigin)};
const MAX_OUTPUT_CHARS = ${MAX_OUTPUT_CHARS};

// Capture native fetch before restricting network capabilities inside the worker.
const _nativeFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = async (input, init) => {
  const targetUrl =
    typeof input === 'string'
      ? input
      : input && typeof input.url === 'string'
      ? input.url
      : String(input);
  if (!targetUrl.startsWith(PYODIDE_BASE_URL)) {
    throw new DOMException(
      'Network access outside local Pyodide runtime is blocked by TRACE isolation policy.',
      'SecurityError'
    );
  }
  return _nativeFetch(input, init);
};

// Block other network channels inside the worker global scope.
for (const apiName of ['XMLHttpRequest', 'WebSocket', 'EventSource']) {
  try {
    Object.defineProperty(globalThis, apiName, {
      configurable: false,
      value: function BlockedNetworkApi() {
        throw new DOMException(apiName + ' is disabled in TRACE runtime.', 'SecurityError');
      },
    });
  } catch {
    // Ignore if environment marks property non-configurable.
  }
}

let pyodideInstance = null;
let initPromise = null;

async function getPyodide(requestId) {
  if (pyodideInstance) return pyodideInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    self.postMessage({
      channel: CHANNEL,
      type: 'runtime_progress',
      requestId,
      progress: 20,
      stage: 'Loading Python WebAssembly core...',
    });

    const pyodideModule = await import(PYODIDE_BASE_URL + 'pyodide.mjs');

    self.postMessage({
      channel: CHANNEL,
      type: 'runtime_progress',
      requestId,
      progress: 55,
      stage: 'Initializing isolated Python interpreter...',
    });

    const instance = await pyodideModule.loadPyodide({
      indexURL: PYODIDE_BASE_URL,
      fullStdLib: false,
    });

    self.postMessage({
      channel: CHANNEL,
      type: 'runtime_progress',
      requestId,
      progress: 85,
      stage: 'Preparing virtual workspace and test harness...',
    });

    await instance.runPythonAsync(\`
import io, json, sys, traceback, copy, os

MAX_OUT = \${MAX_OUTPUT_CHARS}

class _TraceBoundedStream(io.TextIOBase):
    def __init__(self, limit):
        self._limit = limit
        self._parts = []
        self._length = 0
        self.truncated = False

    def write(self, s):
        if not s:
            return 0
        text = str(s)
        if self._length >= self._limit:
            self.truncated = True
            return len(text)
        remaining = self._limit - self._length
        if len(text) > remaining:
            self._parts.append(text[:remaining])
            self._length += remaining
            self.truncated = True
        else:
            self._parts.append(text)
            self._length += len(text)
        return len(text)

    def flush(self):
        pass

    def getvalue(self):
        return ''.join(self._parts)

def _extract_exception_info(exc):
    tb_str = ''.join(traceback.format_exception(type(exc), exc, exc.__traceback__))
    exc_type = type(exc).__name__
    msg = str(exc)
    line = None
    col = None
    if isinstance(exc, SyntaxError):
        line = exc.lineno
        col = exc.offset
    else:
        frames = traceback.extract_tb(exc.__traceback__)
        for frame in reversed(frames):
            if frame.filename == 'main.py':
                line = frame.lineno
                break
    return {
        'type': exc_type,
        'message': msg,
        'line': line,
        'column': col,
        'traceback': tb_str,
    }

def _trace_run_source(source_code):
    out_buf = _TraceBoundedStream(MAX_OUT)
    err_buf = _TraceBoundedStream(MAX_OUT)
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = out_buf
    sys.stderr = err_buf
    exc_info = None
    ok = True
    try:
        ns = {'__name__': '__main__'}
        compiled = compile(source_code, 'main.py', 'exec')
        exec(compiled, ns)
    except BaseException as exc:
        ok = False
        exc_info = _extract_exception_info(exc)
    finally:
        sys.stdout = old_out
        sys.stderr = old_err

    return json.dumps({
        'ok': ok,
        'stdout': out_buf.getvalue(),
        'stderr': err_buf.getvalue(),
        'outputTruncated': out_buf.truncated or err_buf.truncated,
        'exception': exc_info,
    })

def _trace_run_tests(source_code, test_cases_json):
    test_cases = json.loads(test_cases_json)
    out_buf = _TraceBoundedStream(MAX_OUT)
    err_buf = _TraceBoundedStream(MAX_OUT)
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = out_buf
    sys.stderr = err_buf
    top_exc = None
    raw_results = []

    try:
        compiled = compile(source_code, 'main.py', 'exec')
        import time
        for idx, tc in enumerate(test_cases):
            # Capture top-level output on first compilation check only so output stays clean.
            if idx > 0:
                sys.stdout = io.StringIO()
            case_ns = {'__name__': '__main__'}
            t0 = time.perf_counter()
            try:
                exec(compiled, case_ns)
            except BaseException as exc:
                top_exc = _extract_exception_info(exc)
                break
            finally:
                if idx > 0:
                    sys.stdout = out_buf

            fn_name = tc['functionName']
            if fn_name not in case_ns or not callable(case_ns[fn_name]):
                raw_results.append({
                    'id': tc['id'],
                    'passedExecution': False,
                    'errorType': 'NameError',
                    'errorMessage': f"Function '{fn_name}' is not defined.",
                    'durationMs': round((time.perf_counter() - t0) * 1000, 2),
                })
                continue

            fn = case_ns[fn_name]
            args = copy.deepcopy(tc.get('args', []))
            try:
                res = fn(*args)
                # Verify JSON serializability cleanly inside Python.
                json.dumps(res)
                raw_results.append({
                    'id': tc['id'],
                    'passedExecution': True,
                    'actual': res,
                    'durationMs': round((time.perf_counter() - t0) * 1000, 2),
                })
            except BaseException as exc:
                raw_results.append({
                    'id': tc['id'],
                    'passedExecution': False,
                    'errorType': type(exc).__name__,
                    'errorMessage': str(exc),
                    'durationMs': round((time.perf_counter() - t0) * 1000, 2),
                })
    except BaseException as exc:
        top_exc = _extract_exception_info(exc)
    finally:
        sys.stdout = old_out
        sys.stderr = old_err

    return json.dumps({
        'ok': top_exc is None,
        'stdout': out_buf.getvalue(),
        'stderr': err_buf.getvalue(),
        'outputTruncated': out_buf.truncated or err_buf.truncated,
        'exception': top_exc,
        'rawTestOutputs': raw_results,
    })

def _trace_run_tool(source_code, entry_fn, input_json):
    out_buf = _TraceBoundedStream(MAX_OUT)
    err_buf = _TraceBoundedStream(MAX_OUT)
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = out_buf
    sys.stderr = err_buf
    exc_info = None
    return_val = None
    ok = True

    try:
        ns = {'__name__': '__main__'}
        compiled = compile(source_code, 'main.py', 'exec')
        exec(compiled, ns)
        if entry_fn not in ns or not callable(ns[entry_fn]):
            raise NameError(f"Tool entry function '{entry_fn}' is missing.")
        payload = json.loads(input_json)
        if isinstance(payload, dict) and '__args__' in payload and isinstance(payload['__args__'], list):
            return_val = ns[entry_fn](*copy.deepcopy(payload['__args__']))
        else:
            return_val = ns[entry_fn](copy.deepcopy(payload))
        json.dumps(return_val)
    except BaseException as exc:
        ok = False
        exc_info = _extract_exception_info(exc)
    finally:
        sys.stdout = old_out
        sys.stderr = old_err

    return json.dumps({
        'ok': ok,
        'stdout': out_buf.getvalue(),
        'stderr': err_buf.getvalue(),
        'outputTruncated': out_buf.truncated or err_buf.truncated,
        'returnValue': return_val,
        'exception': exc_info,
    })
\`);

    pyodideInstance = instance;
    self.postMessage({
      channel: CHANNEL,
      type: 'runtime_progress',
      requestId,
      progress: 100,
      stage: 'Python runtime ready',
    });
    self.postMessage({
      channel: CHANNEL,
      type: 'runtime_ready',
      requestId,
    });
    return instance;
  })();

  return initPromise;
}

function mountVirtualFiles(pyodide, files) {
  const FS = pyodide.FS;
  try {
    FS.mkdirTree('/workspace');
  } catch {
    // Exists
  }
  if (files && typeof files === 'object') {
    for (const [rawPath, content] of Object.entries(files)) {
      const normalized = String(rawPath).replace(/^[/]+/, '').split('..').join('');
      if (!normalized) continue;
      const fullPath = '/workspace/' + normalized;
      const parts = fullPath.split('/');
      parts.pop();
      const parentDir = parts.join('/');
      if (parentDir) {
        FS.mkdirTree(parentDir);
      }
      FS.writeFile(fullPath, String(content), { encoding: 'utf8' });
    }
  }
  try {
    FS.chdir('/workspace');
  } catch {
    // Ignore
  }
}

self.onmessage = async (event) => {
  const msg = event.data;
  if (!msg || msg.channel !== CHANNEL) return;

  if (msg.type === 'init') {
    try {
      await getPyodide(msg.requestId);
    } catch (err) {
      self.postMessage({
        channel: CHANNEL,
        type: 'runtime_error',
        requestId: msg.requestId,
        message: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  if (msg.type === 'probe_isolation') {
    let externalFetchBlocked = false;
    let appOriginFetchBlocked = false;
    let externalDetail = 'unexpectedly allowed';
    let appDetail = 'unexpectedly allowed';
    try {
      await _nativeFetch('https://example.com/');
    } catch (err) {
      externalFetchBlocked = true;
      externalDetail = err instanceof Error ? err.message : String(err);
    }
    try {
      await _nativeFetch(ASSET_ORIGIN + '/');
    } catch (err) {
      appOriginFetchBlocked = true;
      appDetail = err instanceof Error ? err.message : String(err);
    }
    self.postMessage({
      channel: CHANNEL,
      type: 'worker_probe_result',
      requestId: msg.requestId,
      externalFetchBlocked,
      appOriginFetchBlocked,
      externalDetail,
      appDetail,
    });
    return;
  }

  if (msg.type === 'execute') {
    const startMs = performance.now();
    try {
      const pyodide = await getPyodide(msg.requestId);
      mountVirtualFiles(pyodide, msg.allowedVirtualFiles);

      let jsonPayload = '{}';
      if (msg.mode === 'test') {
        const fn = pyodide.globals.get('_trace_run_tests');
        jsonPayload = fn(msg.sourceCode, JSON.stringify(msg.testCases || []));
        fn.destroy?.();
      } else if (msg.mode === 'tool') {
        const fn = pyodide.globals.get('_trace_run_tool');
        jsonPayload = fn(
          msg.sourceCode,
          msg.entryFunctionName || 'main',
          JSON.stringify(msg.syntheticInput ?? null)
        );
        fn.destroy?.();
      } else {
        const fn = pyodide.globals.get('_trace_run_source');
        jsonPayload = fn(msg.sourceCode);
        fn.destroy?.();
      }

      const parsed = JSON.parse(jsonPayload);
      self.postMessage({
        channel: CHANNEL,
        type: 'execution_result',
        requestId: msg.requestId,
        mode: msg.mode,
        ok: Boolean(parsed.ok),
        stdout: String(parsed.stdout || ''),
        stderr: String(parsed.stderr || ''),
        outputTruncated: Boolean(parsed.outputTruncated),
        returnValue: parsed.returnValue,
        exception: parsed.exception || null,
        rawTestOutputs: parsed.rawTestOutputs || undefined,
        durationMs: Math.round(performance.now() - startMs),
      });
    } catch (err) {
      self.postMessage({
        channel: CHANNEL,
        type: 'runtime_error',
        requestId: msg.requestId,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }
};
`;

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="Content-Security-Policy" content="${csp.replace(/"/g, '&quot;')}" />
  <title>TRACE Python Sandbox</title>
</head>
<body>
<script>
(function () {
  const CHANNEL = ${JSON.stringify(SANDBOX_CHANNEL)};
  const workerSource = ${JSON.stringify(workerScript)};
  const dataUrl = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(workerSource);
  const worker = new Worker(dataUrl, { type: 'module' });

  worker.onmessage = function (ev) {
    const data = ev.data;
    if (!data || data.channel !== CHANNEL) return;
    if (data.type === 'worker_probe_result') {
      const details = {
        externalFetch: data.externalDetail || '',
        appFetch: data.appDetail || '',
      };
      let canAccessParentDom = false;
      try {
        canAccessParentDom = Boolean(window.parent && window.parent.document && window.parent.document.body);
      } catch (e) {
        details.parentDom = e.message || String(e);
      }
      let canAccessLocalStorage = false;
      try {
        canAccessLocalStorage = Boolean(window.localStorage && window.localStorage.length >= 0);
      } catch (e) {
        details.localStorage = e.message || String(e);
      }
      let canAccessCookies = false;
      try {
        void document.cookie;
        canAccessCookies = true;
      } catch (e) {
        details.cookies = e.message || String(e);
      }
      let canNavigateTop = false;
      try {
        window.top.location.href = 'about:blank';
        canNavigateTop = true;
      } catch (e) {
        details.topNavigation = e.message || String(e);
      }
      window.parent.postMessage({
        channel: CHANNEL,
        type: 'isolation_probe_result',
        requestId: data.requestId,
        probe: {
          canAccessParentDom: canAccessParentDom,
          canAccessLocalStorage: canAccessLocalStorage,
          canAccessCookies: canAccessCookies,
          canNavigateTop: canNavigateTop,
          externalFetchBlocked: Boolean(data.externalFetchBlocked),
          appOriginFetchBlocked: Boolean(data.appOriginFetchBlocked),
          windowOriginIsOpaque: window.origin === 'null',
          details: details,
        },
      }, '*');
      return;
    }

    window.parent.postMessage(data, '*');
  };

  worker.onerror = function (err) {
    window.parent.postMessage({
      channel: CHANNEL,
      type: 'runtime_error',
      requestId: 'worker_error',
      message: err && err.message ? err.message : 'Python worker error',
    }, '*');
  };

  window.addEventListener('message', function (ev) {
    if (ev.source !== window.parent) return;
    const msg = ev.data;
    if (!msg || msg.channel !== CHANNEL) return;
    worker.postMessage(msg);
  });

  window.parent.postMessage({ channel: CHANNEL, type: 'sandbox_ready' }, '*');
})();
</script>
</body>
</html>`;
}
