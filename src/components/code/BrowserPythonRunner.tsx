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
import { tr } from '../../lib/i18n';
import { useLocale } from '../../hooks/useLocalizedCurriculum';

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
  const { locale } = useLocale();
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
          label: tr(locale, 'Loading Python runtime...', '正在加载 Python 运行时...'),
          color: 'var(--accent)',
          icon: <Loader2 className="w-4 h-4 animate-spin shrink-0" />,
        };
      case 'loading-numpy':
        return {
          label: tr(locale, 'Loading NumPy...', '正在加载 NumPy...'),
          color: 'var(--accent)',
          icon: <Loader2 className="w-4 h-4 animate-spin shrink-0" />,
        };
      case 'executing':
        return {
          label: tr(locale, 'Running assertions...', '正在运行断言检查...'),
          color: 'var(--accent)',
          icon: <Loader2 className="w-4 h-4 animate-spin shrink-0" />,
        };
      case 'passed':
        return {
          label: tr(locale, 'Passed', '已通过'),
          color: 'var(--plot-3)',
          icon: <CheckCircle2 className="w-4 h-4 atlas-check-pop shrink-0" />,
        };
      case 'completed-no-pass':
        return {
          label: tr(locale, 'Finished (no PASS marker)', '运行结束（未检测到 PASS 标记）'),
          color: 'var(--plot-4)',
          icon: <AlertCircle className="w-4 h-4 shrink-0" />,
        };
      case 'failed':
        return {
          label: tr(locale, 'Failed', '未通过'),
          color: 'var(--plot-2)',
          icon: <XCircle className="w-4 h-4 shrink-0" />,
        };
      case 'timed-out':
        return {
          label: tr(locale, 'Timed out', '运行超时'),
          color: 'var(--plot-2)',
          icon: <Clock className="w-4 h-4 shrink-0" />,
        };
      case 'stopped':
        return {
          label: tr(locale, 'Stopped', '已停止'),
          color: 'var(--muted)',
          icon: <Square className="w-3.5 h-3.5 shrink-0" />,
        };
      default:
        return {
          label: tr(locale, 'Idle (not downloaded yet)', '未启动（尚未下载）'),
          color: 'var(--muted)',
          icon: null,
        };
    }
  }, [locale, status]);

  const hasOutput =
    result !== null &&
    (result.stdout.length > 0 ||
      result.stderr.length > 0 ||
      Boolean(result.error));

  return (
    <section
      aria-label={tr(locale, 'Browser Python Pilot', '浏览器 Python 试点')}
      className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden min-w-0"
    >
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface-elevated)]/40 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[13.5px] font-semibold text-[var(--fg)] m-0">
            {tr(
              locale,
              'Browser Python Pilot (Stage 1 · On-demand Pyodide + NumPy)',
              '浏览器 Python 试点（Stage 1 · 按需加载 Pyodide + NumPy）'
            )}
          </h2>
          {isModifiedFromStarter && (
            <span className="text-[13px] font-mono text-[var(--muted)]">
              {tr(locale, 'Modified', '已修改')}
            </span>
          )}
        </div>
        <p className="m-0 text-[13px] leading-[1.55] text-[var(--muted)]">
          {locale === 'zh' ? (
            <>
              点击{' '}
              <strong className="text-[var(--fg)] font-medium">在浏览器运行检查</strong>{' '}
              前不会下载或执行任何内容。加载 Pyodide 需要可访问 CDN；本地{' '}
              <code className="font-mono text-[var(--fg)]">python {filename}</code>{' '}
              始终可离线运行。
            </>
          ) : (
            <>
              Nothing downloads or runs until you click{' '}
              <strong className="text-[var(--fg)] font-medium">Run checks in browser</strong>.
              CDN availability is required for Pyodide; local{' '}
              <code className="font-mono text-[var(--fg)]">python {filename}</code>{' '}
              always works offline.
            </>
          )}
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
          aria-label={tr(
            locale,
            `Editable Python code for ${filename}`,
            `${filename} 的可编辑 Python 代码`
          )}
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
              {tr(locale, 'Run checks in browser', '在浏览器运行检查')}
            </button>

            <button
              type="button"
              onClick={handleStop}
              disabled={!isBusy}
              className="ui-transition inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-2 text-[13px] font-medium text-[var(--fg)] cursor-pointer hover:border-[var(--fg)]/40 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Square className="w-3 h-3 shrink-0" />
              {tr(locale, 'Stop', '停止')}
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={isBusy || (!isModifiedFromStarter && status === 'idle')}
              className="ui-transition inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-[13px] font-medium text-[var(--muted)] cursor-pointer hover:text-[var(--fg)] hover:border-[var(--border-strong)] disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              {tr(locale, 'Reset to starter', '重置为模板')}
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
                {tr(locale, 'Run output', '运行输出')}
              </span>
              <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
                {formatDuration(result.durationMs)}
                {editedSinceRun
                  ? tr(locale, ' · Outdated (code edited)', ' · 结果已过期（代码已修改）')
                  : ''}
              </span>
            </div>

            <div className="atlas-thin-scroll max-h-[320px] overflow-y-auto overflow-x-auto p-3.5 space-y-3">
              {status === 'completed-no-pass' && (
                <p className="m-0 text-[13px] leading-[1.55] text-[var(--plot-4)]">
                  {locale === 'zh' ? (
                    <>
                      代码运行结束且未抛出异常，但标准输出中未包含{' '}
                      <code className="font-mono">PASS:</code>。请保留自检打印语句以记录验证结果。
                    </>
                  ) : (
                    <>
                      Execution finished without exceptions, but stdout did not include{' '}
                      <code className="font-mono">PASS:</code>. Keep the self-check print
                      statement to record verification.
                    </>
                  )}
                </p>
              )}

              {result.stdout.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[13px] font-semibold text-[var(--muted)]">
                    {tr(locale, 'stdout', '标准输出（stdout）')}
                  </div>
                  <pre className="m-0 whitespace-pre-wrap break-words font-mono text-[13px] leading-[1.6] text-[var(--fg)]">
                    <code>{result.stdout}</code>
                  </pre>
                </div>
              )}

              {result.stderr.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[13px] font-semibold text-[var(--plot-4)]">
                    {tr(locale, 'stderr', '标准错误（stderr）')}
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
                      ? tr(locale, 'Offline / CDN unavailable', '离线或 CDN 不可用')
                      : status === 'stopped'
                      ? tr(locale, 'Run stopped', '运行已停止')
                      : status === 'timed-out'
                      ? tr(locale, 'Timeout', '运行超时')
                      : tr(locale, 'Error / Traceback', '错误 / 调用栈')}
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
                  {tr(locale, '(No output produced.)', '（无输出内容。）')}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
