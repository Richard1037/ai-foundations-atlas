import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Download, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useStudyStore } from '../store/useStudyStore';
import { useLocale, useLocalizedCurriculum } from '../hooks/useLocalizedCurriculum';
import { localizeReproStatus, tr } from '../lib/i18n';
import type { ReproStatus, ResearchLogEntry } from '../types/curriculum';

const REPRO_STATUS_VALUES: ReadonlyArray<ReproStatus> = [
  'not-started',
  'in-progress',
  'reproduced',
  'partial',
  'failed',
];

const REPRO_DOT_COLOR: Record<ReproStatus, string> = {
  'not-started': 'var(--muted)',
  'in-progress': 'var(--plot-1)',
  reproduced: 'var(--plot-3)',
  partial: 'var(--plot-4)',
  failed: 'var(--plot-2)',
};

const EMPTY_PAPER_META = {
  bottleneck: '',
  assumption: '',
  decisiveAblation: '',
  alternativeExplanations: '',
  takeaway: '',
};

const EMPTY_RESEARCH_META = {
  citation: '',
  figureRef: '',
  experimentConfig: '',
  limitations: '',
  reproStatus: '' as '' | ReproStatus,
};

function resolveSafeCitationUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Modern arXiv ID (e.g. 1706.03762, arXiv:2303.08774v2)
  const modernArxiv = trimmed.match(/^(?:arxiv:\s*)?(\d{4}\.\d{4,5}(?:v\d+)?)$/i);
  if (modernArxiv) {
    return `https://arxiv.org/abs/${modernArxiv[1]}`;
  }

  // Legacy arXiv ID (e.g. hep-th/9901001, arXiv:cs/0102034v1)
  const legacyArxiv = trimmed.match(/^(?:arxiv:\s*)?([a-z-]+(?:\.[a-z]{2})?\/\d{7}(?:v\d+)?)$/i);
  if (legacyArxiv) {
    return `https://arxiv.org/abs/${legacyArxiv[1]}`;
  }

  // DOI (e.g. 10.1038/s41586-021-03819-2, doi:10.48550/arXiv.2203.15556)
  const doiMatch = trimmed.match(/^(?:doi:\s*)?(10\.\d{4,9}\/[^\s<>"'`\\]+)$/i);
  if (doiMatch) {
    const doi = doiMatch[1];
    if (doi.includes('..')) return null;
    try {
      const parsed = new URL(`https://doi.org/${encodeURI(doi)}`);
      if (
        parsed.protocol === 'https:' &&
        parsed.hostname === 'doi.org' &&
        parsed.pathname.startsWith('/10.')
      ) {
        return parsed.toString();
      }
    } catch {
      return null;
    }
    return null;
  }

  // Explicit HTTPS URL only (reject javascript:, data:, http:, protocol-relative //, etc.)
  if (/^https:\/\//i.test(trimmed) && !/[\s<>]/.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' && parsed.hostname.length > 0) {
        return parsed.toString();
      }
    } catch {
      return null;
    }
  }

  return null;
}

const ArchivalNotebookEmblem: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    fill="none"
    aria-hidden="true"
    className="mx-auto text-[var(--border-strong)]"
  >
    <rect x="10" y="7" width="28" height="34" rx="3" stroke="currentColor" strokeWidth="1.25" />
    <line x1="16" y1="7" x2="16" y2="41" stroke="currentColor" strokeWidth="1.25" />
    <line x1="21" y1="16" x2="32" y2="16" stroke="var(--accent)" strokeWidth="1.25" strokeLinecap="round" />
    <line x1="21" y1="22" x2="31" y2="22" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    <line x1="21" y1="28" x2="29" y2="28" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    <circle cx="13" cy="15" r="1" fill="currentColor" />
    <circle cx="13" cy="24" r="1" fill="currentColor" />
    <circle cx="13" cy="33" r="1" fill="currentColor" />
  </svg>
);

export const ResearchLogPage: React.FC = () => {
  const { state, upsertLog, deleteLog } = useStudyStore();
  const { locale } = useLocale();
  const { modules } = useLocalizedCurriculum();
  const titleInputRef = useRef<HTMLInputElement>(null);

  const [filterType, setFilterType] = useState<'all' | 'note' | 'paper'>('all');
  const [filterReproStatus, setFilterReproStatus] = useState<'all' | ReproStatus>('all');
  const [mode, setMode] = useState<'note' | 'paper'>('note');
  const [metadataOpen, setMetadataOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [body, setBody] = useState('');
  const [paperMeta, setPaperMeta] = useState(EMPTY_PAPER_META);
  const [researchMeta, setResearchMeta] = useState(EMPTY_RESEARCH_META);

  const filtered = useMemo(
    () =>
      state.researchLogs.filter((entry) => {
        if (filterType !== 'all' && entry.type !== filterType) return false;
        if (filterReproStatus !== 'all' && entry.reproStatus !== filterReproStatus) return false;
        return true;
      }),
    [state.researchLogs, filterType, filterReproStatus]
  );

  const filledMetadataCount = useMemo(() => {
    let count = 0;
    if (researchMeta.citation.trim()) count += 1;
    if (researchMeta.figureRef.trim()) count += 1;
    if (researchMeta.experimentConfig.trim()) count += 1;
    if (researchMeta.limitations.trim()) count += 1;
    if (researchMeta.reproStatus) count += 1;
    return count;
  }, [researchMeta]);

  const startEntry = (nextMode: 'note' | 'paper') => {
    setMode(nextMode);
    window.setTimeout(() => {
      const input = titleInputRef.current;
      if (!input) return;
      input.focus({ preventScroll: false });
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      input.scrollIntoView({
        block: 'center',
        behavior: prefersReduced ? 'auto' : 'smooth',
      });
    }, 0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const citation = researchMeta.citation.trim();
    const figureRef = researchMeta.figureRef.trim();
    const experimentConfig = researchMeta.experimentConfig.trim();
    const limitations = researchMeta.limitations.trim();
    const q4 = paperMeta.alternativeExplanations.trim();

    upsertLog({
      id: `log-${Date.now()}`,
      moduleId: moduleId || undefined,
      title: title.trim(),
      type: mode,
      body: body.trim(),
      ...(citation ? { citation } : {}),
      ...(figureRef ? { figureRef } : {}),
      ...(experimentConfig ? { experimentConfig } : {}),
      ...(limitations ? { limitations } : {}),
      ...(researchMeta.reproStatus ? { reproStatus: researchMeta.reproStatus } : {}),
      ...(mode === 'paper'
        ? {
            paperMeta: {
              bottleneck: paperMeta.bottleneck.trim(),
              assumption: paperMeta.assumption.trim(),
              decisiveAblation: paperMeta.decisiveAblation.trim(),
              failureModes: q4,
              takeaway: paperMeta.takeaway.trim(),
              ...(q4 ? { alternativeExplanations: q4 } : {}),
            },
          }
        : {}),
    });
    setTitle('');
    setBody('');
    setPaperMeta(EMPTY_PAPER_META);
    setResearchMeta(EMPTY_RESEARCH_META);
  };

  const exportMarkdown = () => {
    const lines: string[] = [
      tr(locale, '# Foundations Atlas | Research Log', '# Foundations Atlas | 研究日志'),
      '',
    ];
    for (const entry of state.researchLogs) {
      const kind =
        entry.type === 'paper'
          ? tr(locale, '5-Q paper note', '五问论文笔记')
          : tr(locale, 'Note', '笔记');
      lines.push(`## ${entry.title} (${kind})`);
      lines.push(`*${tr(locale, 'Updated:', '更新于：')} ${entry.updatedAt.slice(0, 10)}*`);

      const metaLines: string[] = [];
      if (entry.reproStatus && REPRO_DOT_COLOR[entry.reproStatus]) {
        metaLines.push(
          `- **${tr(locale, 'Reproduction status:', '复现状态：')}** ${localizeReproStatus(locale, entry.reproStatus)}`
        );
      }
      if (entry.citation?.trim()) {
        const trimmed = entry.citation.trim();
        const safeUrl = resolveSafeCitationUrl(trimmed);
        const safeLabel = trimmed.replace(/([[\]])/g, '\\$1');
        metaLines.push(
          safeUrl && safeUrl !== trimmed
            ? `- **${tr(locale, 'Citation:', '引用：')}** [${safeLabel}](${safeUrl})`
            : `- **${tr(locale, 'Citation:', '引用：')}** ${safeUrl ?? trimmed}`
        );
      }
      if (entry.figureRef?.trim()) {
        metaLines.push(`- **${tr(locale, 'Figure / Table:', '图 / 表：')}** ${entry.figureRef.trim()}`);
      }
      if (entry.experimentConfig?.trim()) {
        metaLines.push(`- **${tr(locale, 'Experiment config:', '实验配置：')}** ${entry.experimentConfig.trim()}`);
      }
      if (entry.limitations?.trim()) {
        metaLines.push(`- **${tr(locale, 'Limitations:', '局限性：')}** ${entry.limitations.trim()}`);
      }
      if (metaLines.length > 0) {
        lines.push('', ...metaLines);
      }

      if (entry.body) lines.push('', entry.body);
      if (entry.paperMeta) {
        const notRecorded = tr(locale, 'Not recorded', '未记录');
        const alt = entry.paperMeta.alternativeExplanations?.trim() ?? '';
        const fail = entry.paperMeta.failureModes?.trim() ?? '';
        lines.push(
          '',
          `- **${tr(locale, 'Core bottleneck:', '核心瓶颈：')}** ${entry.paperMeta.bottleneck || notRecorded}`,
          `- **${tr(locale, 'Key assumption:', '关键假设：')}** ${entry.paperMeta.assumption || notRecorded}`,
          `- **${tr(locale, 'Empirical experiment or ablation:', '实证实验或消融：')}** ${entry.paperMeta.decisiveAblation || notRecorded}`
        );
        if (alt && fail && alt !== fail) {
          lines.push(
            `- **${tr(locale, 'Alternative explanations:', '替代解释：')}** ${alt}`,
            `- **${tr(locale, 'Failure modes or open questions:', '失效模式或开放问题：')}** ${fail}`
          );
        } else if (alt) {
          lines.push(`- **${tr(locale, 'Alternative explanations:', '替代解释：')}** ${alt}`);
        } else if (fail) {
          lines.push(`- **${tr(locale, 'Failure modes or open questions:', '失效模式或开放问题：')}** ${fail}`);
        } else {
          lines.push(`- **${tr(locale, 'Alternative explanations:', '替代解释：')}** ${notRecorded}`);
        }
        lines.push(`- **${tr(locale, 'Two-sentence takeaway:', '两句话总结：')}** ${entry.paperMeta.takeaway || notRecorded}`);
      }
      lines.push('', '---', '');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `research-log-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getModuleMeta = (id?: string) => modules.find((item) => item.id === id);

  const segBtn = (active: boolean) =>
    `ui-transition px-3.5 py-1.5 text-[13px] cursor-pointer border-0 whitespace-nowrap focus-visible:outline-offset-[-2px] ${
      active
        ? 'bg-[var(--accent-soft)] text-[var(--fg)] font-semibold'
        : 'bg-transparent text-[var(--muted)] font-medium hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)]/65'
    }`;

  const fieldClasses =
    'ui-transition w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] placeholder:text-[var(--muted)]/75 hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25';

  const selectClasses =
    'ui-transition appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] text-[13px] max-w-full hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 cursor-pointer';

  const tabIndexWhenOpen = metadataOpen ? undefined : -1;

  return (
    <div className="atlas-reveal max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div className="space-y-2.5 max-w-[62ch]">
          <h1 className="font-display text-[clamp(2rem,3vw,2.5rem)] font-medium tracking-[-0.025em] leading-[1.12] text-[var(--fg)] m-0">
            {tr(locale, 'Research Log', '研究日志')}
          </h1>
          <p className="text-[15px] leading-[1.66] text-[var(--muted)] m-0">
            {tr(
              locale,
              'Capture empirical observations, failed hypotheses, and structured 5-question paper notes. Stored locally and ready for GitHub secret Gist sync.',
              '记录实验观察、被否证的假设以及结构化的五问论文笔记。数据保存在本地，并支持可选的 GitHub Secret Gist 同步。'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={exportMarkdown}
          disabled={state.researchLogs.length === 0}
          title={
            state.researchLogs.length === 0
              ? tr(locale, 'Add an entry to enable Markdown export', '添加一条记录后即可导出 Markdown')
              : tr(locale, 'Export all entries as Markdown', '将全部记录导出为 Markdown')
          }
          className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] text-[13px] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed shrink-0"
        >
          <Download className="w-4 h-4" />
          {tr(locale, 'Export markdown', '导出 Markdown')}
        </button>
      </header>

      {/* Elevated Archival Composer */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6 space-y-4"
        style={{ boxShadow: 'var(--shadow-lab)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden divide-x divide-[var(--border)]"
            role="group"
            aria-label={tr(locale, 'Entry template', '记录模板')}
          >
            <button type="button" onClick={() => setMode('note')} className={segBtn(mode === 'note')}>
              {tr(locale, 'Module note', '课程笔记')}
            </button>
            <button type="button" onClick={() => setMode('paper')} className={segBtn(mode === 'paper')}>
              {tr(locale, '5-Q paper note', '五问论文笔记')}
            </button>
          </div>

          <div className="relative inline-flex items-center max-w-full">
            <select
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              className={selectClasses}
              aria-label={tr(locale, 'Link to module', '关联课程模块')}
            >
              <option value="">{tr(locale, 'General / unlinked', '通用 / 未关联')}</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.order} {m.title}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="w-4 h-4 text-[var(--muted)] pointer-events-none absolute right-2.5"
            />
          </div>
        </div>

        <input
          ref={titleInputRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            mode === 'paper'
              ? tr(locale, 'Paper title (author, year)', '论文标题（作者，年份）')
              : tr(locale, 'Observation or experiment title', '实验观察或笔记标题')
          }
          className={`${fieldClasses} px-3.5 py-2.5 text-[14.5px]`}
          required
        />

        {mode === 'note' ? (
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder={tr(
              locale,
              'Hypothesis, setup, unexpected result, or open question...',
              '假设、实验配置、异常现象或待验证的问题...'
            )}
            className={`${fieldClasses} px-3.5 py-2.5 text-[14.5px] leading-relaxed resize-y`}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[13px]">
            {(
              [
                [
                  'bottleneck',
                  tr(locale, '1. Core bottleneck addressed?', '1. 解决了什么核心瓶颈？'),
                ],
                [
                  'assumption',
                  tr(locale, '2. Key assumption made?', '2. 做了哪些关键假设？'),
                ],
                [
                  'decisiveAblation',
                  tr(
                    locale,
                    '3. What empirical experiment or ablation supports the main claim?',
                    '3. 哪项实证实验或消融实验支撑了核心主张？'
                  ),
                ],
                [
                  'alternativeExplanations',
                  tr(
                    locale,
                    '4. What alternative explanations, confounders, or failure modes remain?',
                    '4. 还存在哪些替代解释、混杂因素或失效模式？'
                  ),
                ],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="space-y-1.5 block">
                <span className="font-medium text-[var(--fg)]">{label}</span>
                <textarea
                  rows={2}
                  value={paperMeta[key]}
                  onChange={(e) => setPaperMeta((p) => ({ ...p, [key]: e.target.value }))}
                  className={`${fieldClasses} px-3 py-2 text-[13.5px] leading-relaxed resize-y`}
                />
              </label>
            ))}
            <label className="space-y-1.5 block md:col-span-2">
              <span className="font-medium text-[var(--fg)]">
                {tr(locale, '5. Two-sentence takeaway', '5. 两句话总结')}
              </span>
              <textarea
                rows={2}
                value={paperMeta.takeaway}
                onChange={(e) => setPaperMeta((p) => ({ ...p, takeaway: e.target.value }))}
                className={`${fieldClasses} px-3 py-2 text-[13.5px] leading-relaxed resize-y`}
              />
            </label>
          </div>
        )}

        {/* Calm collapsible structured research metadata */}
        <div className="border-t border-[var(--border)]/75 pt-3">
          <button
            type="button"
            onClick={() => setMetadataOpen((open) => !open)}
            aria-expanded={metadataOpen}
            aria-controls="research-metadata-panel"
            className="ui-transition w-full flex items-center justify-between gap-2 py-1 text-[13px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 cursor-pointer text-left rounded-md"
          >
            <span className="inline-flex items-center gap-1.5">
              <ChevronDown
                aria-hidden="true"
                className={`ui-transition w-4 h-4 shrink-0 ${metadataOpen ? 'rotate-180' : ''}`}
              />
              {tr(locale, 'Research metadata (optional)', '研究元数据（可选）')}
            </span>
            {filledMetadataCount > 0 && (
              <span className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
                {tr(locale, `${filledMetadataCount} filled`, `已填 ${filledMetadataCount} 项`)}
              </span>
            )}
          </button>

          <div
            id="research-metadata-panel"
            className="atlas-accordion-panel"
            data-open={metadataOpen ? 'true' : 'false'}
            aria-hidden={!metadataOpen}
          >
            <div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-3.5 text-[13px]">
                <label className="space-y-1.5 block">
                  <span className="font-medium text-[var(--fg)]">DOI / arXiv ID</span>
                  <input
                    type="text"
                    tabIndex={tabIndexWhenOpen}
                    value={researchMeta.citation}
                    onChange={(e) => setResearchMeta((m) => ({ ...m, citation: e.target.value }))}
                    placeholder={tr(
                      locale,
                      'arXiv:1706.03762, 10.1038/..., or https://...',
                      'arXiv:1706.03762、10.1038/... 或 https://...'
                    )}
                    className={`${fieldClasses} px-3 py-2 text-[13.5px]`}
                  />
                </label>

                <label className="space-y-1.5 block">
                  <span className="font-medium text-[var(--fg)]">
                    {tr(locale, 'Figure / Table ref', '图 / 表引用')}
                  </span>
                  <input
                    type="text"
                    tabIndex={tabIndexWhenOpen}
                    value={researchMeta.figureRef}
                    onChange={(e) => setResearchMeta((m) => ({ ...m, figureRef: e.target.value }))}
                    placeholder="Fig. 2, Table 1"
                    className={`${fieldClasses} px-3 py-2 text-[13.5px]`}
                  />
                </label>

                <label className="space-y-1.5 block">
                  <span className="font-medium text-[var(--fg)]">
                    {tr(locale, 'Reproduction status', '复现状态')}
                  </span>
                  <div className="relative flex items-center w-full">
                    <select
                      tabIndex={tabIndexWhenOpen}
                      value={researchMeta.reproStatus}
                      onChange={(e) =>
                        setResearchMeta((m) => ({
                          ...m,
                          reproStatus: e.target.value as '' | ReproStatus,
                        }))
                      }
                      className={`${selectClasses} w-full py-2 text-[13.5px]`}
                    >
                      <option value="">{tr(locale, 'Not specified', '未指定')}</option>
                      {REPRO_STATUS_VALUES.map((status) => (
                        <option key={status} value={status}>
                          {localizeReproStatus(locale, status)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className="w-4 h-4 text-[var(--muted)] pointer-events-none absolute right-2.5"
                    />
                  </div>
                </label>

                <label className="space-y-1.5 block">
                  <span className="font-medium text-[var(--fg)]">
                    {tr(locale, 'Experiment config', '实验配置')}
                  </span>
                  <input
                    type="text"
                    tabIndex={tabIndexWhenOpen}
                    value={researchMeta.experimentConfig}
                    onChange={(e) =>
                      setResearchMeta((m) => ({ ...m, experimentConfig: e.target.value }))
                    }
                    placeholder="seed=42, lr=0.06, 40 steps, baseline vs momentum"
                    className={`${fieldClasses} px-3 py-2 text-[13.5px] font-mono`}
                  />
                </label>

                <label className="space-y-1.5 block md:col-span-2">
                  <span className="font-medium text-[var(--fg)]">
                    {tr(locale, 'Limitations', '局限性')}
                  </span>
                  <textarea
                    rows={2}
                    tabIndex={tabIndexWhenOpen}
                    value={researchMeta.limitations}
                    onChange={(e) =>
                      setResearchMeta((m) => ({ ...m, limitations: e.target.value }))
                    }
                    placeholder={tr(
                      locale,
                      'Known confounders, dataset scope, or compute constraints...',
                      '已知混杂因素、数据集范围或算力约束...'
                    )}
                    className={`${fieldClasses} px-3 py-2 text-[13.5px] leading-relaxed resize-y`}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-1 flex items-center justify-end">
          <button
            type="submit"
            className="ui-transition inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0 hover:opacity-90"
          >
            <Plus className="w-4 h-4" />
            {tr(locale, 'Add entry', '添加记录')}
          </button>
        </div>
      </form>

      {/* Filter & Hairline-Divided Archival Entry List */}
      <section aria-label={tr(locale, 'Log entries', '日志记录列表')} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden divide-x divide-[var(--border)]"
              role="group"
              aria-label={tr(locale, 'Filter entries by type', '按类型筛选记录')}
            >
              {(['all', 'note', 'paper'] as const).map((t) => (
                <button key={t} type="button" onClick={() => setFilterType(t)} className={segBtn(filterType === t)}>
                  {t === 'all'
                    ? tr(locale, 'All', '全部')
                    : t === 'note'
                      ? tr(locale, 'Notes', '笔记')
                      : tr(locale, 'Papers', '论文')}
                </button>
              ))}
            </div>

            <div className="relative inline-flex items-center max-w-full">
              <select
                value={filterReproStatus}
                onChange={(e) => setFilterReproStatus(e.target.value as 'all' | ReproStatus)}
                aria-label={tr(locale, 'Filter entries by reproduction status', '按复现状态筛选')}
                className="ui-transition appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] text-[13px] max-w-full hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 cursor-pointer"
              >
                <option value="all">{tr(locale, 'All statuses', '全部复现状态')}</option>
                {REPRO_STATUS_VALUES.map((status) => (
                  <option key={status} value={status}>
                    {localizeReproStatus(locale, status)}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="w-4 h-4 text-[var(--muted)] pointer-events-none absolute right-2.5"
              />
            </div>
          </div>

          <span className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
            {tr(
              locale,
              `${filtered.length} ${filtered.length === 1 ? 'entry' : 'entries'}`,
              `${filtered.length} 条记录`
            )}
          </span>
        </div>

        {state.researchLogs.length === 0 ? (
          <div className="py-10 px-4 border-y border-[var(--border)] text-center space-y-4">
            <ArchivalNotebookEmblem />
            <div className="space-y-1">
              <p className="text-[15px] font-medium text-[var(--fg)] m-0">
                {tr(locale, 'No log entries yet', '暂无研究记录')}
              </p>
              <p className="text-[14px] text-[var(--muted)] m-0 max-w-[46ch] mx-auto">
                {tr(
                  locale,
                  'Record your first empirical takeaway above or capture observations from any module page.',
                  '在上方写下第一条实验结论，或在任意课程页面随手记录观察。'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => startEntry('note')}
                className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] text-[13px] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                {tr(locale, 'Write a module note', '写一条课程笔记')}
              </button>
              <button
                type="button"
                onClick={() => startEntry('paper')}
                className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border)] bg-transparent text-[var(--muted)] text-[13px] font-medium hover:text-[var(--fg)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]/60 cursor-pointer"
              >
                {tr(locale, 'Log a 5-Q paper note', '记录五问论文笔记')}
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 px-4 border-y border-[var(--border)] text-center space-y-3">
            <div className="space-y-1">
              <p className="text-[15px] font-medium text-[var(--fg)] m-0">
                {tr(locale, 'No matching entries', '没有匹配的记录')}
              </p>
              <p className="text-[14px] text-[var(--muted)] m-0 max-w-[46ch] mx-auto">
                {tr(
                  locale,
                  'No saved notes match the active type and reproduction status filters.',
                  '当前筛选条件（类型与复现状态）下没有找到匹配的笔记。'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFilterType('all');
                setFilterReproStatus('all');
              }}
              className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] text-[13px] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
            >
              {tr(locale, 'Reset filters', '重置筛选')}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {filtered.map((entry: ResearchLogEntry) => {
              const linkedMod = getModuleMeta(entry.moduleId);
              const reproColor = entry.reproStatus ? REPRO_DOT_COLOR[entry.reproStatus] : undefined;
              const citationText = entry.citation?.trim() ?? '';
              const safeCitationUrl = citationText ? resolveSafeCitationUrl(citationText) : null;
              const figureRefText = entry.figureRef?.trim() ?? '';
              const configText = entry.experimentConfig?.trim() ?? '';
              const limitationsText = entry.limitations?.trim() ?? '';
              const hasDetailMeta = Boolean(
                citationText || figureRefText || configText || limitationsText
              );
              const altText = entry.paperMeta?.alternativeExplanations?.trim() ?? '';
              const failText = entry.paperMeta?.failureModes?.trim() ?? '';
              const hasDistinctAltAndFail = Boolean(altText && failText && altText !== failText);
              const notRecorded = tr(locale, 'Not recorded', '未记录');

              return (
                <article key={entry.id} className="py-6 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
                        {entry.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--muted)] tabular-nums">
                        <span>
                          {entry.type === 'paper'
                            ? tr(locale, '5-Q paper note', '五问论文笔记')
                            : tr(locale, 'Note', '笔记')}
                        </span>
                        <span aria-hidden="true">·</span>
                        {linkedMod ? (
                          <Link
                            to={`/module/${linkedMod.slug}`}
                            className="ui-transition text-[var(--muted)] hover:text-[var(--accent)] no-underline hover:underline"
                          >
                            <span className="font-mono">{linkedMod.order}</span> {linkedMod.title}
                          </Link>
                        ) : (
                          <span>{tr(locale, 'General', '通用')}</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[13px]">{entry.updatedAt.slice(0, 10)}</span>
                        {entry.reproStatus && reproColor && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1.5 text-[var(--fg)]/85">
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: reproColor }}
                              />
                              {localizeReproStatus(locale, entry.reproStatus)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteLog(entry.id)}
                      aria-label={tr(locale, `Delete ${entry.title}`, `删除 ${entry.title}`)}
                      className="ui-transition p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--plot-2)] hover:bg-[var(--surface)] bg-transparent border-0 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {entry.body && (
                    <p className="text-[14.5px] leading-[1.7] text-[var(--fg)]/90 m-0 whitespace-pre-wrap max-w-[65ch]">
                      {entry.body}
                    </p>
                  )}

                  {hasDetailMeta && (
                    <dl className="m-0 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 pt-2.5 border-t border-[var(--border)]/50 text-[13px] leading-relaxed">
                      {citationText && (
                        <div className="min-w-0">
                          <dt className="font-medium text-[var(--fg)] inline">
                            {tr(locale, 'Citation: ', '引用：')}
                          </dt>
                          <dd className="m-0 inline text-[var(--muted)] break-words">
                            {safeCitationUrl ? (
                              <a
                                href={safeCitationUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ui-transition inline-flex items-center gap-1 text-[var(--accent)] no-underline hover:underline break-all"
                              >
                                <span>{citationText}</span>
                                <ExternalLink aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                              </a>
                            ) : (
                              citationText
                            )}
                          </dd>
                        </div>
                      )}
                      {figureRefText && (
                        <div className="min-w-0">
                          <dt className="font-medium text-[var(--fg)] inline">
                            {tr(locale, 'Figure / Table: ', '图 / 表：')}
                          </dt>
                          <dd className="m-0 inline text-[var(--muted)]">{figureRefText}</dd>
                        </div>
                      )}
                      {configText && (
                        <div className="min-w-0 sm:col-span-2">
                          <dt className="font-medium text-[var(--fg)] inline">
                            {tr(locale, 'Experiment config: ', '实验配置：')}
                          </dt>
                          <dd className="m-0 inline font-mono text-[13px] text-[var(--muted)] break-words">
                            {configText}
                          </dd>
                        </div>
                      )}
                      {limitationsText && (
                        <div className="min-w-0 sm:col-span-2 max-w-[65ch]">
                          <dt className="font-medium text-[var(--fg)] inline">
                            {tr(locale, 'Limitations: ', '局限性：')}
                          </dt>
                          <dd className="m-0 inline text-[var(--muted)]">{limitationsText}</dd>
                        </div>
                      )}
                    </dl>
                  )}

                  {entry.paperMeta && (
                    <dl className="m-0 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 pt-3 border-t border-[var(--border)]/65 text-[13.5px] leading-relaxed">
                      <div>
                        <dt className="font-semibold text-[var(--fg)]">
                          {tr(locale, 'Core bottleneck', '核心瓶颈')}
                        </dt>
                        <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.bottleneck || notRecorded}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[var(--fg)]">
                          {tr(locale, 'Key assumption', '关键假设')}
                        </dt>
                        <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.assumption || notRecorded}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[var(--fg)]">
                          {tr(locale, 'Empirical experiment or ablation', '实证实验或消融')}
                        </dt>
                        <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.decisiveAblation || notRecorded}</dd>
                      </div>
                      {hasDistinctAltAndFail ? (
                        <>
                          <div>
                            <dt className="font-semibold text-[var(--fg)]">
                              {tr(locale, 'Alternative explanations', '替代解释')}
                            </dt>
                            <dd className="m-0 text-[var(--muted)]">{altText}</dd>
                          </div>
                          <div className="md:col-span-2">
                            <dt className="font-semibold text-[var(--fg)]">
                              {tr(locale, 'Failure modes or open questions', '失效模式或开放问题')}
                            </dt>
                            <dd className="m-0 text-[var(--muted)]">{failText}</dd>
                          </div>
                        </>
                      ) : (
                        <div>
                          <dt className="font-semibold text-[var(--fg)]">
                            {tr(locale, 'Alternative explanations or failure modes', '替代解释或失效模式')}
                          </dt>
                          <dd className="m-0 text-[var(--muted)]">{altText || failText || notRecorded}</dd>
                        </div>
                      )}
                      <div className="md:col-span-2">
                        <dt className="font-semibold text-[var(--fg)]">
                          {tr(locale, 'Two-sentence takeaway', '两句话总结')}
                        </dt>
                        <dd className="m-0 text-[var(--fg)]/90">{entry.paperMeta.takeaway || notRecorded}</dd>
                      </div>
                    </dl>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
