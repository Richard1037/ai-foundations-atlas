export type PyodidePhase =
  | 'idle'
  | 'loading-runtime'
  | 'loading-numpy'
  | 'executing';

export interface PyodideRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
  stopped?: boolean;
  timedOut?: boolean;
  loadFailed?: boolean;
  durationMs: number;
}

export interface PyodideRunInput {
  code: string;
  assertions: string;
  filename?: string;
  onPhaseChange?: (phase: PyodidePhase) => void;
}

export interface PyodideWorkerLike {
  postMessage(message: unknown): void;
  terminate(): void;
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export interface PyodideRunnerOptions {
  loadTimeoutMs?: number;
  execTimeoutMs?: number;
  workerFactory?: () => PyodideWorkerLike;
}

export interface PyodideRunner {
  run: (input: PyodideRunInput) => Promise<PyodideRunResult>;
  stop: () => void;
  dispose: () => void;
}

interface WorkerStatusPayload {
  type: 'status';
  runId: number;
  phase: Exclude<PyodidePhase, 'idle'>;
}

interface WorkerResultPayload {
  type: 'result';
  runId: number;
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
  loadError?: boolean;
  durationMs: number;
}

interface ActiveRun {
  runId: number;
  startedAt: number;
  phase: PyodidePhase;
  filename?: string;
  onPhaseChange?: (phase: PyodidePhase) => void;
  resolve: (result: PyodideRunResult) => void;
  timerId: number | null;
}

const DEFAULT_LOAD_TIMEOUT_MS = 45_000;
const DEFAULT_EXEC_TIMEOUT_MS = 15_000;

export function formatOfflineGuidance(filename?: string): string {
  const target = filename && filename.trim() ? filename.trim() : 'lab_x_y.py';
  return `Could not load Pyodide from CDN (offline or blocked). You can still run checks locally with: python ${target}`;
}

function isWorkerStatusPayload(data: unknown): data is WorkerStatusPayload {
  if (typeof data !== 'object' || data === null) return false;
  const obj = data as Record<string, unknown>;
  return (
    obj.type === 'status' &&
    typeof obj.runId === 'number' &&
    (obj.phase === 'loading-runtime' ||
      obj.phase === 'loading-numpy' ||
      obj.phase === 'executing')
  );
}

function isWorkerResultPayload(data: unknown): data is WorkerResultPayload {
  if (typeof data !== 'object' || data === null) return false;
  const obj = data as Record<string, unknown>;
  return (
    obj.type === 'result' &&
    typeof obj.runId === 'number' &&
    typeof obj.ok === 'boolean' &&
    typeof obj.stdout === 'string' &&
    typeof obj.stderr === 'string' &&
    typeof obj.durationMs === 'number'
  );
}

function defaultWorkerFactory(): PyodideWorkerLike {
  return new Worker(
    new URL('../workers/pyodide.worker.ts', import.meta.url),
    { type: 'module' }
  );
}

function elapsedSince(startedAt: number): number {
  return Math.max(0, Math.round(performance.now() - startedAt));
}

function formatTimeoutSeconds(ms: number): string {
  const seconds = ms / 1000;
  return Number.isInteger(seconds) ? `${seconds}s` : `${seconds.toFixed(1)}s`;
}

export function createPyodideRunner(options: PyodideRunnerOptions = {}): PyodideRunner {
  const loadTimeoutMs = options.loadTimeoutMs ?? DEFAULT_LOAD_TIMEOUT_MS;
  const execTimeoutMs = options.execTimeoutMs ?? DEFAULT_EXEC_TIMEOUT_MS;
  const workerFactory = options.workerFactory ?? defaultWorkerFactory;

  let worker: PyodideWorkerLike | null = null;
  let activeRun: ActiveRun | null = null;
  let nextRunId = 1;
  let disposed = false;

  function clearActiveTimer(run: ActiveRun): void {
    if (run.timerId !== null) {
      globalThis.clearTimeout(run.timerId);
      run.timerId = null;
    }
  }

  function terminateWorker(): void {
    if (!worker) return;
    worker.onmessage = null;
    worker.onerror = null;
    try {
      worker.terminate();
    } catch {
      // Ignore termination errors from already-closed workers
    }
    worker = null;
  }

  function settleActive(result: PyodideRunResult, destroyWorker: boolean): void {
    const run = activeRun;
    if (!run) {
      if (destroyWorker) terminateWorker();
      return;
    }
    activeRun = null;
    clearActiveTimer(run);
    if (destroyWorker) terminateWorker();
    run.onPhaseChange?.('idle');
    run.resolve(result);
  }

  function armTimeout(run: ActiveRun, kind: 'load' | 'exec'): void {
    clearActiveTimer(run);
    const limitMs = kind === 'load' ? loadTimeoutMs : execTimeoutMs;
    run.timerId = globalThis.setTimeout(() => {
      if (activeRun?.runId !== run.runId) return;
      const durationMs = elapsedSince(run.startedAt);
      const label = formatTimeoutSeconds(limitMs);
      if (kind === 'load') {
        settleActive(
          {
            ok: false,
            stdout: '',
            stderr: '',
            error: `${formatOfflineGuidance(run.filename)} (Timed out after ${label}.)`,
            timedOut: true,
            loadFailed: true,
            durationMs,
          },
          true
        );
      } else {
        settleActive(
          {
            ok: false,
            stdout: '',
            stderr: '',
            error: `Execution timed out after ${label}. Check for infinite loops or expensive operations, then try again.`,
            timedOut: true,
            durationMs,
          },
          true
        );
      }
    }, limitMs) as unknown as number;
  }

  function attachWorkerHandlers(instance: PyodideWorkerLike): void {
    instance.onmessage = (event: MessageEvent<unknown>) => {
      const run = activeRun;
      if (!run) return;
      const data = event.data;

      if (isWorkerStatusPayload(data)) {
        if (data.runId !== run.runId) return;
        run.phase = data.phase;
        run.onPhaseChange?.(data.phase);
        if (data.phase === 'executing') {
          armTimeout(run, 'exec');
        }
        return;
      }

      if (isWorkerResultPayload(data)) {
        if (data.runId !== run.runId) return;
        if (data.loadError) {
          settleActive(
            {
              ok: false,
              stdout: '',
              stderr: '',
              error: formatOfflineGuidance(run.filename),
              loadFailed: true,
              durationMs: data.durationMs,
            },
            false
          );
          return;
        }
        settleActive(
          {
            ok: data.ok,
            stdout: data.stdout,
            stderr: data.stderr,
            ...(data.error ? { error: data.error } : {}),
            durationMs: data.durationMs,
          },
          false
        );
      }
    };

    instance.onerror = (event: ErrorEvent) => {
      const run = activeRun;
      if (!run) {
        terminateWorker();
        return;
      }
      const durationMs = elapsedSince(run.startedAt);
      const isLoadPhase =
        run.phase === 'loading-runtime' || run.phase === 'loading-numpy';
      if (isLoadPhase) {
        settleActive(
          {
            ok: false,
            stdout: '',
            stderr: '',
            error: formatOfflineGuidance(run.filename),
            loadFailed: true,
            durationMs,
          },
          true
        );
        return;
      }
      const detail = event.message ? ` ${event.message}` : '';
      settleActive(
        {
          ok: false,
          stdout: '',
          stderr: '',
          error: `Browser Python worker encountered an error.${detail}`,
          durationMs,
        },
        true
      );
    };
  }

  function ensureWorker(): PyodideWorkerLike {
    if (!worker) {
      worker = workerFactory();
      attachWorkerHandlers(worker);
    }
    return worker;
  }

  function stop(): void {
    if (!activeRun) {
      terminateWorker();
      return;
    }
    const durationMs = elapsedSince(activeRun.startedAt);
    settleActive(
      {
        ok: false,
        stdout: '',
        stderr: '',
        error: 'Execution stopped by user.',
        stopped: true,
        durationMs,
      },
      true
    );
  }

  function dispose(): void {
    disposed = true;
    stop();
  }

  function run(input: PyodideRunInput): Promise<PyodideRunResult> {
    if (disposed) {
      return Promise.resolve({
        ok: false,
        stdout: '',
        stderr: '',
        error: 'Browser Python runner has been disposed.',
        stopped: true,
        durationMs: 0,
      });
    }

    if (activeRun) {
      stop();
    }

    return new Promise<PyodideRunResult>((resolve) => {
      const runId = nextRunId++;
      const startedAt = performance.now();
      const current: ActiveRun = {
        runId,
        startedAt,
        phase: 'loading-runtime',
        filename: input.filename,
        onPhaseChange: input.onPhaseChange,
        resolve,
        timerId: null,
      };
      activeRun = current;
      current.onPhaseChange?.('loading-runtime');

      let instance: PyodideWorkerLike;
      try {
        instance = ensureWorker();
      } catch {
        settleActive(
          {
            ok: false,
            stdout: '',
            stderr: '',
            error: formatOfflineGuidance(input.filename),
            loadFailed: true,
            durationMs: elapsedSince(startedAt),
          },
          true
        );
        return;
      }

      armTimeout(current, 'load');
      try {
        instance.postMessage({
          type: 'run',
          runId,
          code: input.code,
          assertions: input.assertions,
        });
      } catch {
        settleActive(
          {
            ok: false,
            stdout: '',
            stderr: '',
            error: formatOfflineGuidance(input.filename),
            loadFailed: true,
            durationMs: elapsedSince(startedAt),
          },
          true
        );
      }
    });
  }

  return { run, stop, dispose };
}
