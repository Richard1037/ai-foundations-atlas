import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, Download, RefreshCw, Trash2, AlertTriangle, CheckCircle2, ShieldAlert, Unplug } from 'lucide-react';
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
    legacyTokenMigrated,
    dismissLegacyTokenNotice,
    updateGistConfig,
    syncPush,
    syncPull,
    resolveConflict,
    clearGistToken,
    disconnectSync,
    exportJson,
    importJson,
  } = useStudyStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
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

    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }

    const focusTimer = window.setTimeout(() => {
      if (bodyRef.current) {
        bodyRef.current.scrollTop = 0;
      }
      closeButtonRef.current?.focus({ preventScroll: true });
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

  const hasSyncConfig = Boolean(
    gistConfig.token ||
      gistConfig.gistId ||
      gistConfig.autoSync ||
      gistConfig.persistSessionToken ||
      gistConfig.lastSyncedAt
  );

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
            GitHub Secret Gist Sync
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

        <div ref={bodyRef} className="p-5 space-y-5 overflow-y-auto text-[13px]">
          {/* One-time Legacy Token Migration Notice */}
          {legacyTokenMigrated && (
            <div
              className="border-l-2 rounded-r-lg px-4 py-3 space-y-2"
              style={{
                borderLeftColor: 'var(--accent)',
                backgroundColor: 'var(--accent-soft)',
              }}
              role="status"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-semibold text-[var(--fg)]">Legacy token removed from localStorage</div>
                  <p className="m-0 text-[var(--muted)] leading-relaxed">
                    A previously stored GitHub token was detected in <code className="font-mono text-[var(--fg)]">localStorage</code> and cleared automatically. All notes, progress, and your Gist ID remain intact. Paste your token again only when you want to sync.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={dismissLegacyTokenNotice}
                  className="ui-transition shrink-0 px-2.5 py-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer text-[13px]"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Honest Secret Gist Warning */}
          <div
            className="border-l-2 rounded-r-lg px-4 py-3 flex items-start gap-2.5"
            style={{
              borderLeftColor: 'var(--plot-4)',
              backgroundColor: 'color-mix(in srgb, var(--plot-4) 10%, transparent)',
            }}
          >
            <ShieldAlert className="w-4 h-4 text-[var(--plot-4)] shrink-0 mt-0.5" />
            <p className="m-0 text-[var(--fg)] leading-relaxed">
              Secret Gists are unlisted, not truly private: anyone with the Gist URL can read them. Do not sync credentials or confidential data.
            </p>
          </div>

          {/* Setup Instructions */}
          <div className="border-l-2 border-[var(--border-strong)] bg-[var(--surface-elevated)]/45 pl-4 pr-3.5 py-3 rounded-r-lg space-y-1.5 text-[var(--muted)]">
            <div className="font-semibold text-[var(--fg)]">Optional zero-backend sync</div>
            <ol className="list-decimal m-0 pl-4 space-y-1 leading-relaxed">
              <li>Open GitHub Settings → Developer settings → Fine-grained tokens.</li>
              <li>Create a token scoped strictly to <strong>Gists: Read and write</strong> only.</li>
              <li>Paste it below. Leave Gist ID blank to auto-create an unlisted secret Gist.</li>
            </ol>
            <p className="m-0 pt-1 text-[13px]">
              By default, your token stays in memory only and clears on reload or tab close. It is never written to <code className="font-mono text-[var(--fg)]">localStorage</code>, Gist payloads, logs, or JSON exports.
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
                spellCheck={false}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-medium text-[var(--fg)]">Secret Gist ID (optional)</span>
              <input
                type="text"
                value={gistConfig.gistId}
                onChange={(e) => updateGistConfig({ gistId: e.target.value })}
                placeholder="Auto-created on first push"
                className={inputClasses}
                spellCheck={false}
              />
            </label>

            <label className="flex items-start gap-2 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={gistConfig.persistSessionToken}
                onChange={(e) => updateGistConfig({ persistSessionToken: e.target.checked })}
                className="accent-[var(--accent)] w-4 h-4 mt-0.5 shrink-0"
              />
              <span className="text-[var(--fg)] leading-snug">
                Keep token for this tab session only (sessionStorage)
              </span>
            </label>

            <label className="flex items-start gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={gistConfig.autoSync}
                onChange={(e) => updateGistConfig({ autoSync: e.target.checked })}
                className="accent-[var(--accent)] w-4 h-4 mt-0.5 shrink-0"
              />
              <span className="text-[var(--fg)] leading-snug">
                Auto-sync 2s after progress or log changes while connected
              </span>
            </label>
          </div>

          {/* Actions */}
          <div className="space-y-2.5">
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
            </div>

            {hasSyncConfig && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {gistConfig.token && (
                  <button
                    type="button"
                    onClick={clearGistToken}
                    className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-transparent text-[var(--muted)] hover:text-[var(--plot-2)] hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear token
                  </button>
                )}
                <button
                  type="button"
                  onClick={disconnectSync}
                  className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-transparent text-[var(--muted)] hover:text-[var(--plot-2)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <Unplug className="w-3.5 h-3.5" />
                  Disconnect &amp; stay local-only
                </button>
              </div>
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
            <div className="font-semibold text-[var(--fg)]">Offline JSON backup (recommended)</div>
            <p className="m-0 text-[var(--muted)] leading-relaxed">
              Full local-first portability with zero GitHub setup. Credentials and unknown keys are stripped automatically from exports.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={exportJson}
                className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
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
