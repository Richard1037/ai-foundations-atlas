const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/';
const PYODIDE_ENTRY_URL = `${PYODIDE_INDEX_URL}pyodide.mjs`;

type RunPhase = 'loading-runtime' | 'loading-numpy' | 'executing';

interface RunRequestMessage {
  type: 'run';
  runId: number;
  code: string;
  assertions: string;
}

interface StatusMessage {
  type: 'status';
  runId: number;
  phase: RunPhase;
}

interface ResultMessage {
  type: 'result';
  runId: number;
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
  loadError?: boolean;
  durationMs: number;
}

interface PyodideGlobals {
  set: (key: string, value: unknown) => void;
  delete: (key: string) => void;
}

interface PyodideRuntime {
  loadPackage: (packages: string | string[]) => Promise<void>;
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: PyodideGlobals;
}

interface PyodideModule {
  loadPyodide: (config: { indexURL: string }) => Promise<PyodideRuntime>;
}

interface WorkerScope {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  postMessage: (message: StatusMessage | ResultMessage) => void;
}

const PYTHON_EXEC_HARNESS = `
import io as _atlas_io
import json as _atlas_json
import sys as _atlas_sys
import traceback as _atlas_traceback

def _atlas_run_isolated(user_code, assertions_code):
    stdout_buf = _atlas_io.StringIO()
    stderr_buf = _atlas_io.StringIO()
    prev_stdout = _atlas_sys.stdout
    prev_stderr = _atlas_sys.stderr
    ok = False
    error_text = ""
    ns = {"__name__": "__main__"}
    try:
        _atlas_sys.stdout = stdout_buf
        _atlas_sys.stderr = stderr_buf
        compiled_user = compile(user_code, "starter_code.py", "exec")
        exec(compiled_user, ns)
        if assertions_code and assertions_code.strip():
            compiled_checks = compile(assertions_code, "self_checks.py", "exec")
            exec(compiled_checks, ns)
        ok = True
    except BaseException:
        error_text = _atlas_traceback.format_exc()
        ok = False
    finally:
        _atlas_sys.stdout = prev_stdout
        _atlas_sys.stderr = prev_stderr
    return _atlas_json.dumps({
        "ok": ok,
        "stdout": stdout_buf.getvalue(),
        "stderr": stderr_buf.getvalue(),
        "error": error_text,
    })

_atlas_result_json = _atlas_run_isolated(_atlas_user_code, _atlas_assertions_code)
_atlas_result_json
`;

const workerScope = self as unknown as WorkerScope;

let cachedPyodide: PyodideRuntime | null = null;
let numpyReady = false;

function isRunRequest(data: unknown): data is RunRequestMessage {
  if (typeof data !== 'object' || data === null) return false;
  const candidate = data as Record<string, unknown>;
  return (
    candidate.type === 'run' &&
    typeof candidate.runId === 'number' &&
    typeof candidate.code === 'string' &&
    typeof candidate.assertions === 'string'
  );
}

function postStatus(runId: number, phase: RunPhase): void {
  workerScope.postMessage({ type: 'status', runId, phase });
}

function postResult(message: ResultMessage): void {
  workerScope.postMessage(message);
}

function formatUnknownError(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return String(err);
}

async function ensureRuntime(runId: number): Promise<PyodideRuntime> {
  if (!cachedPyodide) {
    postStatus(runId, 'loading-runtime');
    const mod = (await import(
      /* @vite-ignore */ PYODIDE_ENTRY_URL
    )) as PyodideModule;
    if (typeof mod.loadPyodide !== 'function') {
      throw new Error('Pyodide module loaded without loadPyodide export.');
    }
    cachedPyodide = await mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
  }

  if (!numpyReady) {
    postStatus(runId, 'loading-numpy');
    await cachedPyodide.loadPackage('numpy');
    numpyReady = true;
  }

  return cachedPyodide;
}

function parseHarnessPayload(raw: unknown): {
  ok: boolean;
  stdout: string;
  stderr: string;
  error: string;
} {
  if (typeof raw !== 'string') {
    throw new Error('Unexpected response from Python execution harness.');
  }
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  return {
    ok: parsed.ok === true,
    stdout: typeof parsed.stdout === 'string' ? parsed.stdout : '',
    stderr: typeof parsed.stderr === 'string' ? parsed.stderr : '',
    error: typeof parsed.error === 'string' ? parsed.error : '',
  };
}

function cleanupHarnessGlobals(pyodide: PyodideRuntime): void {
  const keys = [
    '_atlas_user_code',
    '_atlas_assertions_code',
    '_atlas_run_isolated',
    '_atlas_result_json',
    '_atlas_io',
    '_atlas_json',
    '_atlas_sys',
    '_atlas_traceback',
  ];
  for (const key of keys) {
    try {
      pyodide.globals.delete(key);
    } catch {
      // Ignore cleanup errors if a key was not defined
    }
  }
}

workerScope.onmessage = (event: MessageEvent<unknown>) => {
  if (!isRunRequest(event.data)) return;
  const { runId, code, assertions } = event.data;
  const startedAt = performance.now();

  void (async () => {
    let pyodide: PyodideRuntime;
    try {
      pyodide = await ensureRuntime(runId);
    } catch (err) {
      postResult({
        type: 'result',
        runId,
        ok: false,
        stdout: '',
        stderr: '',
        error: formatUnknownError(err),
        loadError: true,
        durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
      });
      return;
    }

    try {
      postStatus(runId, 'executing');
      pyodide.globals.set('_atlas_user_code', code);
      pyodide.globals.set('_atlas_assertions_code', assertions);
      const raw = await pyodide.runPythonAsync(PYTHON_EXEC_HARNESS);
      const payload = parseHarnessPayload(raw);
      postResult({
        type: 'result',
        runId,
        ok: payload.ok,
        stdout: payload.stdout,
        stderr: payload.stderr,
        ...(payload.error ? { error: payload.error } : {}),
        durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
      });
    } catch (err) {
      postResult({
        type: 'result',
        runId,
        ok: false,
        stdout: '',
        stderr: '',
        error: formatUnknownError(err),
        durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
      });
    } finally {
      cleanupHarnessGlobals(pyodide);
    }
  })();
};
