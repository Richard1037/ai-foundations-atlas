import React, { useMemo, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { MODULES } from '../data/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import type { ResearchLogEntry } from '../types/curriculum';

export const ResearchLogPage: React.FC = () => {
  const { state, upsertLog, deleteLog } = useStudyStore();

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
    const lines: string[] = ['# Foundations Atlas — English Research Log', ''];
    for (const entry of state.researchLogs) {
      lines.push(`## ${entry.title} (${entry.type.toUpperCase()})`);
      lines.push(`*Updated: ${entry.updatedAt.slice(0, 10)}*`);
      if (entry.body) lines.push('', entry.body);
      if (entry.paperMeta) {
        lines.push(
          '',
          `- **Core bottleneck:** ${entry.paperMeta.bottleneck}`,
          `- **Key assumption:** ${entry.paperMeta.assumption}`,
          `- **Decisive ablation:** ${entry.paperMeta.decisiveAblation}`,
          `- **Failure modes / open questions:** ${entry.paperMeta.failureModes}`,
          `- **2-sentence takeaway:** ${entry.paperMeta.takeaway}`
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

  const moduleName = (id?: string) => {
    const m = MODULES.find((item) => item.id === id);
    return m ? `${m.order} ${m.title}` : 'General';
  };

  const segBtn = (active: boolean) =>
    `ui-transition px-3 py-1.5 text-[13px] font-medium cursor-pointer border-0 ${
      active
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'bg-transparent text-[var(--muted)] hover:text-[var(--fg)]'
    }`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div className="space-y-1.5 max-w-[65ch]">
          <h1 className="text-[28px] font-semibold tracking-tight text-[var(--fg)] m-0">
            English Research Log
          </h1>
          <p className="text-[14px] text-[var(--muted)] m-0">
            Capture empirical observations, failed hypotheses, and structured 5-question paper notes. Automatically stored locally and ready for GitHub Private Gist sync.
          </p>
        </div>

        <button
          type="button"
          onClick={exportMarkdown}
          disabled={state.researchLogs.length === 0}
          className="ui-transition inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] text-[13px] font-medium hover:bg-[var(--surface-elevated)] cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Export Markdown
        </button>
      </div>

      {/* Entry Composer */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden" role="group" aria-label="Entry template">
            <button type="button" onClick={() => setMode('note')} className={segBtn(mode === 'note')}>
              Module note
            </button>
            <button type="button" onClick={() => setMode('paper')} className={segBtn(mode === 'paper')}>
              5-Q paper note
            </button>
          </div>

          <select
            value={moduleId}
            onChange={(e) => setModuleId(e.target.value)}
            className="px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] text-[13px]"
            aria-label="Link to module"
          >
            <option value="">General / Unlinked</option>
            {MODULES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.order} {m.title}
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={mode === 'paper' ? 'Paper title (Author, Year)' : 'Observation or experiment title'}
          className="w-full px-3.5 py-2 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] text-[14px]"
          required
        />

        {mode === 'note' ? (
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder="Hypothesis, setup, unexpected result, or open question..."
            className="w-full px-3.5 py-2.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] text-[14px] leading-relaxed resize-y"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
            {(
              [
                ['bottleneck', '1. Core bottleneck addressed?'],
                ['assumption', '2. Key assumption made?'],
                ['decisiveAblation', '3. Which ablation actually proves it?'],
                ['failureModes', '4. Failure modes / open questions?'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="space-y-1 block">
                <span className="font-medium text-[var(--fg)]">{label}</span>
                <textarea
                  rows={2}
                  value={paperMeta[key]}
                  onChange={(e) => setPaperMeta((p) => ({ ...p, [key]: e.target.value }))}
                  className="w-full px-3 py-2 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] resize-y"
                />
              </label>
            ))}
            <label className="space-y-1 block md:col-span-2">
              <span className="font-medium text-[var(--fg)]">5. Two-sentence takeaway</span>
              <textarea
                rows={2}
                value={paperMeta.takeaway}
                onChange={(e) => setPaperMeta((p) => ({ ...p, takeaway: e.target.value }))}
                className="w-full px-3 py-2 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] resize-y"
              />
            </label>
          </div>
        )}

        <button
          type="submit"
          className="ui-transition inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
        >
          <Plus className="w-4 h-4" />
          Add entry
        </button>
      </form>

      {/* Filter & List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden" role="group" aria-label="Filter entries">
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
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center text-[14px] text-[var(--muted)]">
            No log entries yet. Write your first empirical takeaway above or from any module page.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((entry: ResearchLogEntry) => (
              <article
                key={entry.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h2 className="text-[16px] font-semibold text-[var(--fg)] m-0">
                      {entry.title}
                    </h2>
                    <div className="text-[12px] text-[var(--muted)] tabular-nums">
                      {entry.type === 'paper' ? '5-Q Paper Note' : 'Note'} · {moduleName(entry.moduleId)} · {entry.updatedAt.slice(0, 10)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteLog(entry.id)}
                    aria-label={`Delete ${entry.title}`}
                    className="ui-transition p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--plot-2)] hover:bg-[var(--bg)] bg-transparent border-0 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {entry.body && (
                  <p className="text-[14px] leading-relaxed text-[var(--fg)] m-0 whitespace-pre-wrap max-w-[65ch]">
                    {entry.body}
                  </p>
                )}

                {entry.paperMeta && (
                  <dl className="m-0 grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px] pt-2 border-t border-[var(--border)]">
                    <div>
                      <dt className="font-semibold text-[var(--fg)]">Core bottleneck</dt>
                      <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.bottleneck || '—'}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[var(--fg)]">Key assumption</dt>
                      <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.assumption || '—'}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[var(--fg)]">Decisive ablation</dt>
                      <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.decisiveAblation || '—'}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[var(--fg)]">Failure modes / open questions</dt>
                      <dd className="m-0 text-[var(--muted)]">{entry.paperMeta.failureModes || '—'}</dd>
                    </div>
                    <div className="md:col-span-2">
                      <dt className="font-semibold text-[var(--fg)]">Two-sentence takeaway</dt>
                      <dd className="m-0 text-[var(--fg)]">{entry.paperMeta.takeaway || '—'}</dd>
                    </div>
                  </dl>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
