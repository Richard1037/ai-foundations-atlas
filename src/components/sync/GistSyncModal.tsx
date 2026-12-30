import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, Download, RefreshCw, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useStudyStore } from '../../store/useStudyStore';

interface GistSyncModalProps {
  open: boolean;
  onClose: () => void;
}

export const GistSyncModal: React.FC<GistSyncModalProps> = ({ open, onClose }) => {
  const {
    state,
    gistConfig,
    syncStatus,
    syncMessage,
    conflictRemoteState,
    updateGistConfig,
    syncPush,
    syncPull,
    resolveConflict,
    clearGistToken,
    exportJson,
    importJson,
  } = useStudyStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const [importFeedback, setImportFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocusedRef.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importJson(text);
      setImportFeedback({ text: 'Backup imported successfully.', ok: true });
    } catch {
      setImportFeedback({ text: 'Invalid JSON backup file.', ok: false });
    }
    e.target.value = '';
  };

  const inputClasses =
    'ui-transition w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] font-mono text-[13px] placeholder:text-[var(--muted)]/75 hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gist-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="atlas-modal-in w-full max-w-lg rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden max-h-[90vh] flex flex-col"
        style={{ boxShadow: 'var(--shadow-lab)' }}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <h2 id="gist-modal-title" className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
            GitHub private Gist sync
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close sync modal"
            className="ui-transition p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)] bg-transparent border-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto text-[13px]">
          {/* Setup Instructions */}
          <div className="border-l-2 border-[var(--border-strong)] bg-[var(--surface-elevated)]/45 pl-4 pr-3.5 py-3 rounded-r-lg space-y-1.5 text-[var(--muted)]">
            <div className="font-semibold text-[var(--fg)]">Zero-backend sync in 3 steps</div>
            <ol className="list-decimal m-0 pl-4 space-y-1 leading-relaxed">
              <li>Open GitHub Settings → Developer settings → Fine-grained tokens.</li>
              <li>Create a token with only <strong>Account permissions → Gists: Read and write</strong>.</li>
              <li>Paste it below. Leave Gist ID blank to auto-create a private Gist.</li>
            </ol>
            <p className="m-0 pt-1 text-[13px]">
              Your token stays exclusively in this browser&apos;s <code className="font-mono text-[var(--fg)]">localStorage</code> and is never written into Gist or JSON exports.
            </p>
          </div>

          {/* Conflict Banner */}
          {syncStatus === 'conflict' && conflictRemoteState && (
            <div
              className="border-l-2 rounded-r-lg px-4 py-3 space-y-2.5"
              style={{
                borderLeftColor: 'var(--plot-4)',
                backgroundColor: 'color-mix(in srgb, var(--plot-4) 10%, transparent)',
              }}
            >
              <div className="flex items-start gap-2 text-[var(--fg)] font-semibold">
                <AlertTriangle className="w-4 h-4 text-[var(--plot-4)] shrink-0 mt-0.5" />
                <span>Sync conflict detected</span>
              </div>
              <p className="m-0 text-[var(--muted)] leading-relaxed">
                Local: <span className="font-mono text-[var(--fg)] tabular-nums">{state.updatedAt.slice(0, 19).replace('T', ' ')}</span>
                <br />
                Remote: <span className="font-mono text-[var(--fg)] tabular-nums">{conflictRemoteState.updatedAt.slice(0, 19).replace('T', ' ')}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void resolveConflict('remote')}
                  className="ui-transition px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] font-medium cursor-pointer border-0 hover:opacity-90"
                >
                  Use remote
                </button>
                <button
                  type="button"
                  onClick={() => void resolveConflict('local')}
                  className="ui-transition px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg)] font-medium cursor-pointer hover:bg-[var(--border)]"
                >
                  Overwrite with local
                </button>
              </div>
            </div>
          )}

          {/* Credentials Form */}
          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="font-medium text-[var(--fg)]">Fine-grained personal access token</span>
              <input
                type="password"
                value={gistConfig.token}
                onChange={(e) => updateGistConfig({ token: e.target.value })}
                placeholder="github_pat_..."
                className={inputClasses}
                autoComplete="off"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-medium text-[var(--fg)]">Private Gist ID (optional)</span>
              <input
                type="text"
                value={gistConfig.gistId}
                onChange={(e) => updateGistConfig({ gistId: e.target.value })}
                placeholder="Auto-created on first push"
                className={inputClasses}
              />
            </label>

            <label className="flex items-center gap-2 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={gistConfig.autoSync}
                onChange={(e) => updateGistConfig({ autoSync: e.target.checked })}
                className="accent-[var(--accent)] w-4 h-4"
              />
              <span className="text-[var(--fg)]">Auto-sync 2s after progress or log changes</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={syncStatus === 'syncing'}
              onClick={() => void syncPush(false)}
              className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] font-medium cursor-pointer border-0 hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Upload className="w-3.5 h-3.5" />
              Push to Gist
            </button>
            <button
              type="button"
              disabled={syncStatus === 'syncing'}
              onClick={() => void syncPull()}
              className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg)] font-medium hover:bg-[var(--border)] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Pull from Gist
            </button>
            {gistConfig.token && (
              <button
                type="button"
                onClick={clearGistToken}
                className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[var(--muted)] hover:text-[var(--plot-2)] bg-transparent border-0 cursor-pointer ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear token
              </button>
            )}
          </div>

          {/* Status line */}
          {syncMessage && (
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-[13px]"
              style={{
                backgroundColor:
                  syncStatus === 'ok'
                    ? 'var(--success-soft)'
                    : syncStatus === 'error'
                      ? 'var(--danger-soft)'
                      : syncStatus === 'conflict'
                        ? 'color-mix(in srgb, var(--plot-4) 10%, transparent)'
                        : 'transparent',
                color:
                  syncStatus === 'ok'
                    ? 'var(--plot-3)'
                    : syncStatus === 'error'
                      ? 'var(--plot-2)'
                      : syncStatus === 'conflict'
                        ? 'var(--plot-4)'
                        : 'var(--muted)',
              }}
            >
              {syncStatus === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              {syncStatus === 'error' && <AlertTriangle className="w-4 h-4 shrink-0" />}
              {syncStatus === 'conflict' && <AlertTriangle className="w-4 h-4 shrink-0" />}
              <span>{syncMessage}</span>
            </div>
          )}
          {gistConfig.lastSyncedAt && (
            <div className="text-[13px] text-[var(--muted)] font-mono tabular-nums">
              Last synced: {gistConfig.lastSyncedAt.slice(0, 19).replace('T', ' ')} UTC
            </div>
          )}

          {/* Offline Backup Fallback */}
          <div className="pt-4 border-t border-[var(--border)] space-y-2.5">
            <div className="font-semibold text-[var(--fg)]">Offline JSON backup</div>
            <p className="m-0 text-[var(--muted)]">
              Works without GitHub. Tokens are stripped automatically from exports.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={exportJson}
                className="ui-transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ui-transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={(e) => void handleImportFile(e)}
                className="hidden"
              />
            </div>
            {importFeedback && (
              <div
                className="text-[13px]"
                style={{ color: importFeedback.ok ? 'var(--plot-3)' : 'var(--plot-2)' }}
              >
                {importFeedback.text}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
