import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, Download, RefreshCw, Trash2, AlertTriangle, CheckCircle2, ShieldAlert, Unplug } from 'lucide-react';
import { useStudyStore } from '../../store/useStudyStore';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';

interface GistSyncModalProps {
  open: boolean;
  onClose: () => void;
}

function localizeSyncMessage(locale: 'en' | 'zh', message: string): string {
  if (locale !== 'zh') return message;
  const map: Record<string, string> = {
    'Enter a GitHub Fine-Grained PAT first.':
      '请先输入 GitHub Fine-grained 个人访问令牌。',
    'Syncing to secret Gist...': '正在同步至 Secret Gist...',
    'Remote Gist has newer changes. Choose which copy to keep.':
      '远端 Gist 有更新的修改，请选择要保留的版本。',
    'Saved to secret Gist.': '已保存至 Secret Gist。',
    'Fetching from secret Gist...': '正在从 Secret Gist 拉取...',
    'Loaded latest state from secret Gist.':
      '已从 Secret Gist 加载最新状态。',
    'Adopted remote Gist copy.': '已采用远端 Gist 副本。',
    'Token cleared from this tab. Gist ID kept locally.':
      '已清除当前标签页中的令牌，Gist ID 仍保留在本地。',
    'Disconnected. All notes and progress remain stored locally.':
      '已断开同步。所有笔记与学习进度均保留在本地。',
  };
  return map[message] ?? message;
}

export const GistSyncModal: React.FC<GistSyncModalProps> = ({ open, onClose }) => {
  const { locale } = useLocale();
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
      setImportFeedback({
        text: tr(locale, 'Backup imported successfully.', '备份导入成功。'),
        ok: true,
      });
    } catch {
      setImportFeedback({
        text: tr(locale, 'Invalid JSON backup file.', '无效的 JSON 备份文件。'),
        ok: false,
      });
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
            {tr(locale, 'GitHub Secret Gist Sync', 'GitHub Secret Gist 同步')}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={tr(locale, 'Close sync modal', '关闭同步设置弹窗')}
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
                  <div className="font-semibold text-[var(--fg)]">
                    {tr(
                      locale,
                      'Legacy token removed from localStorage',
                      '已从 localStorage 移除旧版令牌'
                    )}
                  </div>
                  <p className="m-0 text-[var(--muted)] leading-relaxed">
                    {locale === 'zh' ? (
                      <>
                        检测到此前保存在 <code className="font-mono text-[var(--fg)]">localStorage</code>{' '}
                        中的 GitHub 令牌，已自动清除。所有笔记、进度与 Gist ID 均完好保留，仅在需要同步时重新粘贴令牌即可。
                      </>
                    ) : (
                      <>
                        A previously stored GitHub token was detected in <code className="font-mono text-[var(--fg)]">localStorage</code> and cleared automatically. All notes, progress, and your Gist ID remain intact. Paste your token again only when you want to sync.
                      </>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={dismissLegacyTokenNotice}
                  className="ui-transition shrink-0 px-2.5 py-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer text-[13px]"
                >
                  {tr(locale, 'Dismiss', '知道了')}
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
              {tr(
                locale,
                'Secret Gists are unlisted, not truly private: anyone with the Gist URL can read them. Do not sync credentials or confidential data.',
                'Secret Gist 仅是不公开列出，并非绝对私密：任何持有 Gist 链接的人均可读取。请勿同步凭据或机密数据。'
              )}
            </p>
          </div>

          {/* Setup Instructions */}
          <div className="border-l-2 border-[var(--border-strong)] bg-[var(--surface-elevated)]/45 pl-4 pr-3.5 py-3 rounded-r-lg space-y-1.5 text-[var(--muted)]">
            <div className="font-semibold text-[var(--fg)]">
              {tr(locale, 'Optional zero-backend sync', '可选的零后端同步')}
            </div>
            {locale === 'zh' ? (
              <>
                <ol className="list-decimal m-0 pl-4 space-y-1 leading-relaxed">
                  <li>打开 GitHub Settings → Developer settings → Fine-grained tokens。</li>
                  <li>
                    创建仅授予 <strong>Gists: Read and write</strong> 权限的令牌。
                  </li>
                  <li>粘贴至下方输入框。Gist ID 留空将在首次推送时自动创建 Secret Gist。</li>
                </ol>
                <p className="m-0 pt-1 text-[13px]">
                  默认情况下，令牌仅驻留于内存中，刷新或关闭标签页后自动清空。令牌绝不会写入{' '}
                  <code className="font-mono text-[var(--fg)]">localStorage</code>、Gist 内容、日志或 JSON 导出文件。
                </p>
              </>
            ) : (
              <>
                <ol className="list-decimal m-0 pl-4 space-y-1 leading-relaxed">
                  <li>Open GitHub Settings → Developer settings → Fine-grained tokens.</li>
                  <li>Create a token scoped strictly to <strong>Gists: Read and write</strong> only.</li>
                  <li>Paste it below. Leave Gist ID blank to auto-create an unlisted secret Gist.</li>
                </ol>
                <p className="m-0 pt-1 text-[13px]">
                  By default, your token stays in memory only and clears on reload or tab close. It is never written to <code className="font-mono text-[var(--fg)]">localStorage</code>, Gist payloads, logs, or JSON exports.
                </p>
              </>
            )}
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
                <span>{tr(locale, 'Sync conflict detected', '检测到同步冲突')}</span>
              </div>
              <p className="m-0 text-[var(--muted)] leading-relaxed">
                {tr(locale, 'Local: ', '本地：')}
                <span className="font-mono text-[var(--fg)] tabular-nums">{state.updatedAt.slice(0, 19).replace('T', ' ')}</span>
                <br />
                {tr(locale, 'Remote: ', '远端：')}
                <span className="font-mono text-[var(--fg)] tabular-nums">{conflictRemoteState.updatedAt.slice(0, 19).replace('T', ' ')}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void resolveConflict('remote')}
                  className="ui-transition px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] font-medium cursor-pointer border-0 hover:opacity-90"
                >
                  {tr(locale, 'Use remote', '使用远端')}
                </button>
                <button
                  type="button"
                  onClick={() => void resolveConflict('local')}
                  className="ui-transition px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg)] font-medium cursor-pointer hover:bg-[var(--border)]"
                >
                  {tr(locale, 'Overwrite with local', '用本地覆盖')}
                </button>
              </div>
            </div>
          )}

          {/* Credentials Form */}
          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="font-medium text-[var(--fg)]">
                {tr(locale, 'Fine-grained personal access token', 'Fine-grained 个人访问令牌')}
              </span>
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
              <span className="font-medium text-[var(--fg)]">
                {tr(locale, 'Secret Gist ID (optional)', 'Secret Gist ID（可选）')}
              </span>
              <input
                type="text"
                value={gistConfig.gistId}
                onChange={(e) => updateGistConfig({ gistId: e.target.value })}
                placeholder={tr(locale, 'Auto-created on first push', '首次推送时自动创建')}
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
                {tr(
                  locale,
                  'Keep token for this tab session only (sessionStorage)',
                  '仅在当前标签页会话中保留令牌（sessionStorage）'
                )}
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
                {tr(
                  locale,
                  'Auto-sync 2s after progress or log changes while connected',
                  '已连接时，进度或日志变更 2 秒后自动同步'
                )}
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
                {tr(locale, 'Push to Gist', '推送到 Gist')}
              </button>
              <button
                type="button"
                disabled={syncStatus === 'syncing'}
                onClick={() => void syncPull()}
                className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--fg)] font-medium hover:bg-[var(--border)] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {tr(locale, 'Pull from Gist', '从 Gist 拉取')}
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
                    {tr(locale, 'Clear token', '清除令牌')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={disconnectSync}
                  className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-transparent text-[var(--muted)] hover:text-[var(--plot-2)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <Unplug className="w-3.5 h-3.5" />
                  {tr(locale, 'Disconnect & stay local-only', '断开同步并仅保留本地')}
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
              <span>{localizeSyncMessage(locale, syncMessage)}</span>
            </div>
          )}
          {gistConfig.lastSyncedAt && (
            <div className="text-[13px] text-[var(--muted)] font-mono tabular-nums">
              {tr(locale, 'Last synced: ', '上次同步：')}
              {gistConfig.lastSyncedAt.slice(0, 19).replace('T', ' ')} UTC
            </div>
          )}

          {/* Offline Backup Fallback */}
          <div className="pt-4 border-t border-[var(--border)] space-y-2.5">
            <div className="font-semibold text-[var(--fg)]">
              {tr(locale, 'Offline JSON backup (recommended)', '离线 JSON 备份（推荐）')}
            </div>
            <p className="m-0 text-[var(--muted)] leading-relaxed">
              {tr(
                locale,
                'Full local-first portability with zero GitHub setup. Credentials and unknown keys are stripped automatically from exports.',
                '无需配置 GitHub，完全本地优先且便于迁移。导出时会自动剔除凭据与未知字段。'
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={exportJson}
                className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {tr(locale, 'Export JSON', '导出 JSON')}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {tr(locale, 'Import JSON', '导入 JSON')}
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
