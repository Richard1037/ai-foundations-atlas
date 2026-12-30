import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  RotateCcw,
  Square,
  XCircle,
} from 'lucide-react';
import {
  createPyodideRunner,
  type PyodidePhase,
  type PyodideRunner,
  type PyodideRunResult,
} from '../../lib/pyodideRunner';

export interface BrowserPythonRunnerProps {
  labId: string;
  filename: string;
  starterCode: string;
  assertions: string;
  onPass?: (outputSummary: string) => void;
}

type RunnerDisplayStatus =
  | 'idle'
  | 'loading-runtime'
  | 'loading-numpy'
  | 'executing'
  | 'passed'
  | 'completed-no-pass'
  | 'failed'
  | 'timed-out'
  | 'stopped';

function buildOutputSummary(stdout: string): string {
  const lines = stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const passLine = lines.find((line) => line.includes('PASS:')) ?? '';
  const firstMetricLine = lines.find((line) => !line.includes('PASS:')) ?? '';
  const combined =
    firstMetricLine && passLine
      ? `${firstMetricLine} | ${passLine}`
      : passLine || lines[lines.length - 1] || 'PASS:';
  return combined.slice(0, 240);
}

function formatDuration(durationMs: number): string {
  if (durationMs < 1000) return `${durationMs} ms`;
  return `${(durationMs / 1000).toFixed(2)} s`;
}

function deriveStatus(result: PyodideRunResult): RunnerDisplayStatus {
  if (result.stopped) return 'stopped';
  if (result.timedOut) return 'timed-out';
  if (result.ok && result.stdout.includes('PASS:')) return 'passed';
  if (result.ok) return 'completed-no-pass';
  return 'failed';
}

export const BrowserPythonRunner: React.FC<BrowserPythonRunnerProps> = ({
  labId,
  filename,
  starterCode,
  assertions,
  onPass,
}) => {
  const [code, setCode] = useState(starterCode);
  const [status, setStatus] = useState<RunnerDisplayStatus>('idle');
  const [result, setResult] = useState<PyodideRunResult | null>(null);
  const [editedSinceRun, setEditedSinceRun] = useState(false);

  const runnerRef = useRef<PyodideRunner | null>(null);
  const onPassRef = useRef(onPass);
  const sessionTokenRef = useRef(0);
  const isBusyRef = useRef(false);

  onPassRef.current = onPass;

  const isBusy =
    status === 'loading-runtime' ||
    status === 'loading-numpy' ||
    status === 'executing';
  isBusyRef.current = isBusy;

  const isModifiedFromStarter = code !== starterCode;

  const lineCount = useMemo(() => {
    const lines = code.split('\n').length;
    return Math.min(20, Math.max(10, lines + 1));
  }, [code]);

  // Reset editor cleanly when switching labs without unloading a warm idle worker
  useEffect(() => {
    sessionTokenRef.current += 1;
    if (isBusyRef.current && runnerRef.current) {
      runnerRef.current.stop();
    }
    setCode(starterCode);
    setStatus('idle');
    setResult(null);
    setEditedSinceRun(false);
  }, [labId, starterCode]);

  // Dispose worker cleanly on unmount
  useEffect(() => {
    return () => {
      sessionTokenRef.current += 1;
      runnerRef.current?.dispose();
      runnerRef.current = null;
    };
  }, []);

  const handleRun = useCallback(async () => {
    const token = ++sessionTokenRef.current;
    if (!runnerRef.current) {
      runnerRef.current = createPyodideRunner();
    }

    setResult(null);
    setEditedSinceRun(false);
    setStatus('loading-runtime');

    const nextResult = await runnerRef.current.run({
      code,
      assertions,
      filename,
      onPhaseChange: (phase: PyodidePhase) => {
        if (sessionTokenRef.current !== token) return;
        if (phase !== 'idle') {
          setStatus(phase);
        }
      },
    });

    if (sessionTokenRef.current !== token) return;

    const nextStatus = deriveStatus(nextResult);
    setResult(nextResult);
    setStatus(nextStatus);

    if (nextResult.ok === true && nextResult.stdout.includes('PASS:')) {
      onPassRef.current?.(buildOutputSummary(nextResult.stdout));
    }
  }, [assertions, code, filename]);

  const handleStop = useCallback(() => {
    runnerRef.current?.stop();
  }, []);

  const handleReset = useCallback(() => {
    if (isBusy) return;
    setCode(starterCode);
    setResult(null);
    setStatus('idle');
    setEditedSinceRun(false);
  }, [isBusy, starterCode]);

  const statusMeta = useMemo(() => {
    switch (status) {
      case 'loading-runtime':
        return {
          label: 'Loading Python runtime...',
          color: 'var(--accent)',
          icon: <Loader2 className="w-4 h-4 animate-spin shrink-0" />,
        };
      case 'loading-numpy':
        return {
          label: 'Loading NumPy...',
          color: 'var(--accent)',
          icon: <Loader2 className="w-4 h-4 animate-spin shrink-0" />,
        };
      case 'executing':
        return {
          label: 'Running assertions...',
          color: 'var(--accent)',
          icon: <Loader2 className="w-4 h-4 animate-spin shrink-0" />,
        };
      case 'passed':
        return {
          label: 'Passed',
          color: 'var(--plot-3)',
          icon: <CheckCircle2 className="w-4 h-4 atlas-check-pop shrink-0" />,
        };
      case 'completed-no-pass':
        return {
          label: 'Finished (no PASS marker)',
          color: 'var(--plot-4)',
          icon: <AlertCircle className="w-4 h-4 shrink-0" />,
        };
      case 'failed':
        return {
          label: 'Failed',
          color: 'var(--plot-2)',
          icon: <XCircle className="w-4 h-4 shrink-0" />,
        };
      case 'timed-out':
        return {
          label: 'Timed out',
          color: 'var(--plot-2)',
          icon: <Clock className="w-4 h-4 shrink-0" />,
        };
      case 'stopped':
        return {
          label: 'Stopped',
          color: 'var(--muted)',
          icon: <Square className="w-3.5 h-3.5 shrink-0" />,
        };
      default:
        return {
          label: 'Idle (not downloaded yet)',
          color: 'var(--muted)',
          icon: null,
        };
    }
  }, [status]);

  const hasOutput =
    result !== null &&
    (result.stdout.length > 0 ||
      result.stderr.length > 0 ||
      Boolean(result.error));

  return (
    <section
      aria-label="Browser Python Pilot"
      className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden min-w-0"
    >
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface-elevated)]/40 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[13.5px] font-semibold text-[var(--fg)] m-0">
            Browser Python Pilot (Stage 1 · On-demand Pyodide + NumPy)
          </h2>
          {isModifiedFromStarter && (
            <span className="text-[13px] font-mono text-[var(--muted)]">
              Modified
            </span>
          )}
        </div>
        <p className="m-0 text-[13px] leading-[1.55] text-[var(--muted)]">
          Nothing downloads or runs until you click{' '}
          <strong className="text-[var(--fg)] font-medium">Run checks in browser</strong>.
          CDN availability is required for Pyodide; local{' '}
          <code className="font-mono text-[var(--fg)]">python {filename}</code>{' '}
          always works offline.
        </p>
      </div>

      <div className="p-4 sm:p-5 space-y-3.5">
        <textarea
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            if (result) setEditedSinceRun(true);
          }}
          rows={lineCount}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label={`Editable Python code for ${filename}`}
          className="atlas-thin-scroll w-full min-h-[220px] resize-y rounded-lg border border-[var(--border)] bg-[var(--code-bg)] px-3.5 py-3 font-mono text-[13px] leading-[1.6] text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-0"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRun()}
              disabled={isBusy}
              className="ui-transition inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-[var(--accent)] px-3.5 py-2 text-[13px] font-semibold text-[var(--accent-fg)] cursor-pointer hover:opacity-90 disabled:opacity-55 disabled:cursor-not-allowed"
            >
              <Play className="w-3.5 h-3.5 shrink-0" />
              Run checks in browser
            </button>

            <button
              type="button"
              onClick={handleStop}
              disabled={!isBusy}
              className="ui-transition inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-2 text-[13px] font-medium text-[var(--fg)] cursor-pointer hover:border-[var(--fg)]/40 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Square className="w-3 h-3 shrink-0" />
              Stop
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={isBusy || (!isModifiedFromStarter && status === 'idle')}
              className="ui-transition inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-[13px] font-medium text-[var(--muted)] cursor-pointer hover:text-[var(--fg)] hover:border-[var(--border-strong)] disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              Reset to starter
            </button>
          </div>

          <div
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium tabular-nums"
            style={{ color: statusMeta.color }}
          >
            {statusMeta.icon}
            <span>{statusMeta.label}</span>
          </div>
        </div>

        {result && (
          <div
            className="rounded-lg border overflow-hidden min-w-0"
            style={{
              borderColor:
                status === 'passed'
                  ? 'color-mix(in srgb, var(--plot-3) 45%, var(--border))'
                  : status === 'failed' || status === 'timed-out'
                  ? 'color-mix(in srgb, var(--plot-2) 45%, var(--border))'
                  : 'var(--border)',
              backgroundColor: 'var(--code-bg)',
            }}
          >
            <div
              className="px-3.5 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-[13px]"
              style={{
                borderColor: 'var(--border)',
                backgroundColor:
                  status === 'passed'
                    ? 'var(--success-soft)'
                    : status === 'failed' || status === 'timed-out'
                    ? 'var(--danger-soft)'
                    : 'var(--surface-elevated)',
              }}
            >
              <span className="font-semibold text-[var(--fg)]">
                Run output
              </span>
              <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
                {formatDuration(result.durationMs)}
                {editedSinceRun ? ' · Outdated (code edited)' : ''}
              </span>
            </div>

            <div className="atlas-thin-scroll max-h-[320px] overflow-y-auto overflow-x-auto p-3.5 space-y-3">
              {status === 'completed-no-pass' && (
                <p className="m-0 text-[13px] leading-[1.55] text-[var(--plot-4)]">
                  Execution finished without exceptions, but stdout did not include{' '}
                  <code className="font-mono">PASS:</code>. Keep the self-check print
                  statement to record verification.
                </p>
              )}

              {result.stdout.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[13px] font-semibold text-[var(--muted)]">
                    stdout
                  </div>
                  <pre className="m-0 whitespace-pre-wrap break-words font-mono text-[13px] leading-[1.6] text-[var(--fg)]">
                    <code>{result.stdout}</code>
                  </pre>
                </div>
              )}

              {result.stderr.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[13px] font-semibold text-[var(--plot-4)]">
                    stderr
                  </div>
                  <pre className="m-0 whitespace-pre-wrap break-words font-mono text-[13px] leading-[1.6] text-[var(--plot-4)]">
                    <code>{result.stderr}</code>
                  </pre>
                </div>
              )}

              {result.error && (
                <div className="space-y-1">
                  <div
                    className="text-[13px] font-semibold"
                    style={{
                      color:
                        status === 'stopped' ? 'var(--muted)' : 'var(--plot-2)',
                    }}
                  >
                    {result.loadFailed
                      ? 'Offline / CDN unavailable'
                      : status === 'stopped'
                      ? 'Run stopped'
                      : status === 'timed-out'
                      ? 'Timeout'
                      : 'Error / Traceback'}
                  </div>
                  <pre
                    className="m-0 whitespace-pre-wrap break-words font-mono text-[13px] leading-[1.6]"
                    style={{
                      color:
                        status === 'stopped' ? 'var(--fg)' : 'var(--plot-2)',
                    }}
                  >
                    <code>{result.error}</code>
                  </pre>
                </div>
              )}

              {!hasOutput && (
                <p className="m-0 text-[13px] font-mono text-[var(--muted)]">
                  (No output produced.)
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
