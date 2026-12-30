import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Download, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { MODULES } from '../data/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import type { ReproStatus, ResearchLogEntry } from '../types/curriculum';

const REPRO_STATUS_OPTIONS: ReadonlyArray<{ value: ReproStatus; label: string; dotColor: string }> = [
  { value: 'not-started', label: 'Not started', dotColor: 'var(--muted)' },
  { value: 'in-progress', label: 'In progress', dotColor: 'var(--plot-1)' },
  { value: 'reproduced', label: 'Reproduced', dotColor: 'var(--plot-3)' },
  { value: 'partial', label: 'Partial', dotColor: 'var(--plot-4)' },
  { value: 'failed', label: 'Failed', dotColor: 'var(--plot-2)' },
];

const REPRO_STATUS_MAP: Record<ReproStatus, { label: string; dotColor: string }> = {
  'not-started': { label: 'Not started', dotColor: 'var(--muted)' },
  'in-progress': { label: 'In progress', dotColor: 'var(--plot-1)' },
  reproduced: { label: 'Reproduced', dotColor: 'var(--plot-3)' },
  partial: { label: 'Partial', dotColor: 'var(--plot-4)' },
  failed: { label: 'Failed', dotColor: 'var(--plot-2)' },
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
    const lines: string[] = ['# Foundations Atlas | Research Log', ''];
    for (const entry of state.researchLogs) {
      const kind = entry.type === 'paper' ? '5-Q paper note' : 'Note';
      lines.push(`## ${entry.title} (${kind})`);
      lines.push(`*Updated: ${entry.updatedAt.slice(0, 10)}*`);

      const metaLines: string[] = [];
      if (entry.reproStatus && REPRO_STATUS_MAP[entry.reproStatus]) {
        metaLines.push(`- **Reproduction status:** ${REPRO_STATUS_MAP[entry.reproStatus].label}`);
      }
      if (entry.citation?.trim()) {
        const trimmed = entry.citation.trim();
        const safeUrl = resolveSafeCitationUrl(trimmed);
        const safeLabel = trimmed.replace(/([[\]])/g, '\\$1');
        metaLines.push(
          safeUrl && safeUrl !== trimmed
            ? `- **Citation:** [${safeLabel}](${safeUrl})`
            : `- **Citation:** ${safeUrl ?? trimmed}`
        );
      }
      if (entry.figureRef?.trim()) {
        metaLines.push(`- **Figure / Table:** ${entry.figureRef.trim()}`);
      }
      if (entry.experimentConfig?.trim()) {
        metaLines.push(`- **Experiment config:** ${entry.experimentConfig.trim()}`);
      }
      if (entry.limitations?.trim()) {
        metaLines.push(`- **Limitations:** ${entry.limitations.trim()}`);
      }
      if (metaLines.length > 0) {
        lines.push('', ...metaLines);
      }

      if (entry.body) lines.push('', entry.body);
      if (entry.paperMeta) {
        const alt = entry.paperMeta.alternativeExplanations?.trim() ?? '';
        const fail = entry.paperMeta.failureModes?.trim() ?? '';
        lines.push(
          '',
          `- **Core bottleneck:** ${entry.paperMeta.bottleneck || 'Not recorded'}`,
          `- **Key assumption:** ${entry.paperMeta.assumption || 'Not recorded'}`,
          `- **Empirical experiment or ablation:** ${entry.paperMeta.decisiveAblation || 'Not recorded'}`
        );
        if (alt && fail && alt !== fail) {
          lines.push(
            `- **Alternative explanations:** ${alt}`,
            `- **Failure modes or open questions:** ${fail}`
          );
        } else if (alt) {
          lines.push(`- **Alternative explanations:** ${alt}`);
        } else if (fail) {
          lines.push(`- **Failure modes or open questions:** ${fail}`);
        } else {
          lines.push('- **Alternative explanations:** Not recorded');
        }
        lines.push(`- **Two-sentence takeaway:** ${entry.paperMeta.takeaway || 'Not recorded'}`);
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

  const getModuleMeta = (id?: string) => MODULES.find((item) => item.id === id);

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
            Research Log
          </h1>
          <p className="text-[15px] leading-[1.66] text-[var(--muted)] m-0">
            Capture empirical observations, failed hypotheses, and structured 5-question paper notes. Stored locally and ready for GitHub secret Gist sync.
          </p>
        </div>

        <button
          type="button"
          onClick={exportMarkdown}
          disabled={state.researchLogs.length === 0}
          title={
            state.researchLogs.length === 0
              ? 'Add an entry to enable Markdown export'
              : 'Export all entries as Markdown'
          }
          className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] text-[13px] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed shrink-0"
        >
          <Download className="w-4 h-4" />
          Export markdown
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
            aria-label="Entry template"
          >
            <button type="button" onClick={() => setMode('note')} className={segBtn(mode === 'note')}>
              Module note
            </button>
            <button type="button" onClick={() => setMode('paper')} className={segBtn(mode === 'paper')}>
              5-Q paper note
            </button>
          </div>

          <div className="relative inline-flex items-center max-w-full">
            <select
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              className={selectClasses}
              aria-label="Link to module"
            >
              <option value="">General / unlinked</option>
              {MODULES.map((m) => (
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
          placeholder={mode === 'paper' ? 'Paper title (author, year)' : 'Observation or experiment title'}
          className={`${fieldClasses} px-3.5 py-2.5 text-[14.5px]`}
          required
        />

        {mode === 'note' ? (
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder="Hypothesis, setup, unexpected result, or open question..."
            className={`${fieldClasses} px-3.5 py-2.5 text-[14.5px] leading-relaxed resize-y`}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[13px]">
            {(
              [
                ['bottleneck', '1. Core bottleneck addressed?'],
                ['assumption', '2. Key assumption made?'],
                ['decisiveAblation', '3. What empirical experiment or ablation supports the main claim?'],
                ['alternativeExplanations', '4. What alternative explanations, confounders, or failure modes remain?'],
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
              <span className="font-medium text-[var(--fg)]">5. Two-sentence takeaway</span>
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
              Research metadata (optional)
            </span>
            {filledMetadataCount > 0 && (
              <span className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
                {filledMetadataCount} filled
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
                    placeholder="arXiv:1706.03762, 10.1038/..., or https://..."
                    className={`${fieldClasses} px-3 py-2 text-[13.5px]`}
                  />
                </label>

                <label className="space-y-1.5 block">
                  <span className="font-medium text-[var(--fg)]">Figure / Table ref</span>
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
                  <span className="font-medium text-[var(--fg)]">Reproduction status</span>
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
                      <option value="">Not specified</option>
                      {REPRO_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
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
                  <span className="font-medium text-[var(--fg)]">Experiment config</span>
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
                  <span className="font-medium text-[var(--fg)]">Limitations</span>
                  <textarea
                    rows={2}
                    tabIndex={tabIndexWhenOpen}
                    value={researchMeta.limitations}
                    onChange={(e) =>
                      setResearchMeta((m) => ({ ...m, limitations: e.target.value }))
                    }
                    placeholder="Known confounders, dataset scope, or compute constraints..."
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
            Add entry
          </button>
        </div>
      </form>

      {/* Filter & Hairline-Divided Archival Entry List */}
      <section aria-label="Log entries" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden divide-x divide-[var(--border)]"
              role="group"
              aria-label="Filter entries by type"
            >
              {(['all', 'note', 'paper'] as const).map((t) => (
                <button key={t} type="button" onClick={() => setFilterType(t)} className={segBtn(filterType === t)}>
                  {t === 'all' ? 'All' : t === 'note' ? 'Notes' : 'Papers'}
                </button>
              ))}
            </div>

            <div className="relative inline-flex items-center max-w-full">
              <select
                value={filterReproStatus}
                onChange={(e) => setFilterReproStatus(e.target.value as 'all' | ReproStatus)}
                aria-label="Filter entries by reproduction status"
                className="ui-transition appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] text-[13px] max-w-full hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 cursor-pointer"
              >
                <option value="all">All statuses</option>
                {REPRO_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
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
            {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {state.researchLogs.length === 0 ? (
          <div className="py-10 px-4 border-y border-[var(--border)] text-center space-y-4">
            <ArchivalNotebookEmblem />
            <div className="space-y-1">
              <p className="text-[15px] font-medium text-[var(--fg)] m-0">
                No log entries yet
              </p>
              <p className="text-[14px] text-[var(--muted)] m-0 max-w-[46ch] mx-auto">
                Record your first empirical takeaway above or capture observations from any module page.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => startEntry('note')}
                className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] text-[13px] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                Write a module note
              </button>
              <button
                type="button"
                onClick={() => startEntry('paper')}
                className="ui-transition inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border)] bg-transparent text-[var(--muted)] text-[13px] font-medium hover:text-[var(--fg)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]/60 cursor-pointer"
              >
                Log a 5-Q paper note
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 px-4 border-y border-[var(--border)] text-center space-y-3">
            <div className="space-y-1">
              <p className="text-[15px] font-medium text-[var(--fg)] m-0">
                No matching entries
              </p>
              <p className="text-[14px] text-[var(--muted)] m-0 max-w-[46ch] mx-auto">
                No saved notes match the active type and reproduction status filters.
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
              Reset filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {filtered.map((entry: ResearchLogEntry) => {
              const linkedMod = getModuleMeta(entry.moduleId);
              const reproInfo = entry.reproStatus ? REPRO_STATUS_MAP[entry.reproStatus] : undefined;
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

              return (
                <article key={entry.id} className="py-6 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
                        {entry.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--muted)] tabular-nums">
                        <span>{entry.type === 'paper' ? '5-Q paper note' : 'Note'}</span>
                        <span aria-hidden="true">·</span>
                        {linkedMod ? (
                          <Link
                            to={`/module/${linkedMod.slug}`}
                            className="ui-transition text-[var(--muted)] hover:text-[var(--accent)] no-underline hover:underline"
                          >
                            <span className="font-mono">{linkedMod.order}</span> {linkedMod.title}
                          </Link>
                        ) : (
                          <span>General</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[13px]">{entry.updatedAt.slice(0, 10)}</span>
                        {reproInfo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1.5 text-[var(--fg)]/85">
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: reproInfo.dotColor }}
                              />
                              {reproInfo.label}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteLog(entry.id)}
                      aria-label={`Delete ${entry.title}`}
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
                          <dt className="font-medium text-[var(--fg)] inline">Citation: </dt>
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
                          <dt className="font-medium text-[var(--fg)] inline">Figure / Table: </dt>
                          <dd className="m-0 inline text-[var(--muted)]">{figureRefText}</dd>
                        </div>
                      )}
                      {configText && (
                        <div className="min-w-0 sm:col-span-2">
                          <dt className="font-medium text-[var(--fg)] inline">Experiment config: </dt>
                          <dd className="m-0 inline font-mono text-[13px] text-[var(--muted)] break-words">
                            {configText}
                          </dd>
                        </div>
                      )}
                      {limitationsText && (
                        <div className="min-w-0 sm:col-span-2 max-w-[65ch]">
                          <dt className="font-medium text-[var(--fg)] inline">Limitations: </dt>
                          <dd className="m-0 inline text-[var(--muted)]">{limitationsText}</dd>
                        </div>
                      )}
                    </dl>
                  )}

                  {entry.paperMeta && (
                    <dl className="m-0 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 pt-3 border-t border-[var(--border)]/65 text-[13.5px] leading-relaxed">
                      <div>
                        <dt className="font-semibold text-[var(--fg)]">Core bottleneck</dt>
                        <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.bottleneck || 'Not recorded'}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[var(--fg)]">Key assumption</dt>
                        <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.assumption || 'Not recorded'}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[var(--fg)]">Empirical experiment or ablation</dt>
                        <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.decisiveAblation || 'Not recorded'}</dd>
                      </div>
                      {hasDistinctAltAndFail ? (
                        <>
                          <div>
                            <dt className="font-semibold text-[var(--fg)]">Alternative explanations</dt>
                            <dd className="m-0 text-[var(--muted)]">{altText}</dd>
                          </div>
                          <div className="md:col-span-2">
                            <dt className="font-semibold text-[var(--fg)]">Failure modes or open questions</dt>
                            <dd className="m-0 text-[var(--muted)]">{failText}</dd>
                          </div>
                        </>
                      ) : (
                        <div>
                          <dt className="font-semibold text-[var(--fg)]">Alternative explanations or failure modes</dt>
                          <dd className="m-0 text-[var(--muted)]">{altText || failText || 'Not recorded'}</dd>
                        </div>
                      )}
                      <div className="md:col-span-2">
                        <dt className="font-semibold text-[var(--fg)]">Two-sentence takeaway</dt>
                        <dd className="m-0 text-[var(--fg)]/90">{entry.paperMeta.takeaway || 'Not recorded'}</dd>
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
