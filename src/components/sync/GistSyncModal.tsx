import React, { useRef, useState } from 'react';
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
  const [importFeedback, setImportFeedback] = useState<string>('');

  if (!open) return null;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importJson(text);
      setImportFeedback('Backup imported successfully.');
    } catch {
      setImportFeedback('Invalid JSON backup file.');
    }
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gist-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <h2 id="gist-modal-title" className="text-[16px] font-semibold text-[var(--fg)] m-0">
            GitHub Private Gist Sync
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sync modal"
            className="ui-transition p-1 rounded-md text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)] bg-transparent border-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto text-[13px]">
          {/* Setup Instructions */}
          <div className="p-3.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] space-y-1.5 text-[var(--muted)]">
            <div className="font-semibold text-[var(--fg)]">Zero-backend sync in 3 steps</div>
            <ol className="m-0 pl-4 space-y-1 leading-relaxed">
              <li>Open GitHub Settings → Developer settings → Fine-grained tokens.</li>
              <li>Create a token with only <strong>Account permissions → Gists: Read and write</strong>.</li>
              <li>Paste it below. Leave Gist ID blank to auto-create a private Gist.</li>
            </ol>
            <p className="m-0 pt-1 text-[12px]">
              Your token stays exclusively in this browser's <code className="font-mono text-[var(--fg)]">localStorage</code> and is never written into Gist or JSON exports.
            </p>
          </div>

          {/* Conflict Banner */}
          {syncStatus === 'conflict' && conflictRemoteState && (
            <div className="p-3.5 rounded-lg border border-[var(--plot-4)] bg-[var(--bg)] space-y-2.5">
              <div className="flex items-start gap-2 text-[var(--fg)] font-semibold">
                <AlertTriangle className="w-4 h-4 text-[var(--plot-4)] shrink-0 mt-0.5" />
                <span>Sync conflict detected</span>
              </div>
              <p className="m-0 text-[var(--muted)] leading-relaxed">
                Local: <span className="font-mono text-[var(--fg)]">{state.updatedAt.slice(0, 19).replace('T', ' ')}</span>
                <br />
                Remote: <span className="font-mono text-[var(--fg)]">{conflictRemoteState.updatedAt.slice(0, 19).replace('T', ' ')}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void resolveConflict('remote')}
                  className="ui-transition px-3 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] font-medium cursor-pointer border-0"
                >
                  Use Remote
                </button>
                <button
                  type="button"
                  onClick={() => void resolveConflict('local')}
                  className="ui-transition px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg)] font-medium cursor-pointer"
                >
                  Overwrite with Local
                </button>
              </div>
            </div>
          )}

          {/* Credentials Form */}
          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="font-medium text-[var(--fg)]">Fine-Grained Personal Access Token</span>
              <input
                type="password"
                value={gistConfig.token}
                onChange={(e) => updateGistConfig({ token: e.target.value })}
                placeholder="github_pat_..."
                className="w-full px-3 py-2 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] font-mono text-[13px]"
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
                className="w-full px-3 py-2 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] font-mono text-[13px]"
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
              className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] font-medium cursor-pointer border-0 disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              Push to Gist
            </button>
            <button
              type="button"
              disabled={syncStatus === 'syncing'}
              onClick={() => void syncPull()}
              className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg)] font-medium hover:bg-[var(--border)] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Pull from Gist
            </button>
            {gistConfig.token && (
              <button
                type="button"
                onClick={clearGistToken}
                className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md text-[var(--muted)] hover:text-[var(--plot-2)] bg-transparent border-0 cursor-pointer ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear token
              </button>
            )}
          </div>

          {/* Status line */}
          {syncMessage && (
            <div className="flex items-center gap-2 text-[13px] text-[var(--muted)]">
              {syncStatus === 'ok' && <CheckCircle2 className="w-4 h-4 text-[var(--plot-3)] shrink-0" />}
              {syncStatus === 'error' && <AlertTriangle className="w-4 h-4 text-[var(--plot-2)] shrink-0" />}
              <span>{syncMessage}</span>
            </div>
          )}
          {gistConfig.lastSyncedAt && (
            <div className="text-[12px] text-[var(--muted)] font-mono tabular-nums">
              Last synced: {gistConfig.lastSyncedAt.slice(0, 19).replace('T', ' ')} UTC
            </div>
          )}

          {/* Offline Backup Fallback */}
          <div className="pt-4 border-t border-[var(--border)] space-y-2.5">
            <div className="font-semibold text-[var(--fg)]">Offline JSON Backup</div>
            <p className="m-0 text-[var(--muted)]">
              Works without GitHub. Tokens are stripped automatically from exports.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={exportJson}
                className="ui-transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ui-transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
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
              <div className="text-[12px] text-[var(--plot-3)]">{importFeedback}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
