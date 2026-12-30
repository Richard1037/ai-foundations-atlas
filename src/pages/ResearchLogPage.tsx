import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Download, Plus, Trash2 } from 'lucide-react';
import { MODULES } from '../data/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import type { ResearchLogEntry } from '../types/curriculum';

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
  const [mode, setMode] = useState<'note' | 'paper'>('note');
  const [title, setTitle] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [body, setBody] = useState('');
  const [paperMeta, setPaperMeta] = useState({
    bottleneck: '',
    assumption: '',
    decisiveAblation: '',
    failureModes: '',
    takeaway: '',
  });

  const filtered = useMemo(
    () =>
      state.researchLogs.filter((entry) =>
        filterType === 'all' ? true : entry.type === filterType
      ),
    [state.researchLogs, filterType]
  );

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
    upsertLog({
      id: `log-${Date.now()}`,
      moduleId: moduleId || undefined,
      title: title.trim(),
      type: mode,
      body: body.trim(),
      ...(mode === 'paper' ? { paperMeta: { ...paperMeta } } : {}),
    });
    setTitle('');
    setBody('');
    setPaperMeta({
      bottleneck: '',
      assumption: '',
      decisiveAblation: '',
      failureModes: '',
      takeaway: '',
    });
  };

  const exportMarkdown = () => {
    const lines: string[] = ['# Foundations Atlas | Research Log', ''];
    for (const entry of state.researchLogs) {
      const kind = entry.type === 'paper' ? '5-Q paper note' : 'Note';
      lines.push(`## ${entry.title} (${kind})`);
      lines.push(`*Updated: ${entry.updatedAt.slice(0, 10)}*`);
      if (entry.body) lines.push('', entry.body);
      if (entry.paperMeta) {
        lines.push(
          '',
          `- **Core bottleneck:** ${entry.paperMeta.bottleneck || 'Not recorded'}`,
          `- **Key assumption:** ${entry.paperMeta.assumption || 'Not recorded'}`,
          `- **Decisive ablation:** ${entry.paperMeta.decisiveAblation || 'Not recorded'}`,
          `- **Failure modes or open questions:** ${entry.paperMeta.failureModes || 'Not recorded'}`,
          `- **Two-sentence takeaway:** ${entry.paperMeta.takeaway || 'Not recorded'}`
        );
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

  return (
    <div className="atlas-reveal max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div className="space-y-2.5 max-w-[62ch]">
          <h1 className="font-display text-[clamp(2rem,3vw,2.5rem)] font-medium tracking-[-0.025em] leading-[1.12] text-[var(--fg)] m-0">
            Research Log
          </h1>
          <p className="text-[15px] leading-[1.66] text-[var(--muted)] m-0">
            Capture empirical observations, failed hypotheses, and structured 5-question paper notes. Stored locally and ready for GitHub private Gist sync.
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
              className="ui-transition appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] text-[13px] max-w-full hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 cursor-pointer"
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
                ['decisiveAblation', '3. Which ablation actually proves it?'],
                ['failureModes', '4. Failure modes or open questions?'],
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
          <div
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden divide-x divide-[var(--border)]"
            role="group"
            aria-label="Filter entries"
          >
            {(['all', 'note', 'paper'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setFilterType(t)} className={segBtn(filterType === t)}>
                {t === 'all' ? 'All' : t === 'note' ? 'Notes' : 'Papers'}
              </button>
            ))}
          </div>
          <span className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
            {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-14 px-4 border-y border-[var(--border)] text-center space-y-4">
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
        ) : (
          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {filtered.map((entry: ResearchLogEntry) => {
              const linkedMod = getModuleMeta(entry.moduleId);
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
                        <dt className="font-semibold text-[var(--fg)]">Decisive ablation</dt>
                        <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.decisiveAblation || 'Not recorded'}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[var(--fg)]">Failure modes or open questions</dt>
                        <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.failureModes || 'Not recorded'}</dd>
                      </div>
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
