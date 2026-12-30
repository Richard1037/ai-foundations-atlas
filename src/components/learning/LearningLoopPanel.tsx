import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, ChevronRight, Terminal } from 'lucide-react';
import type { ModuleLearningProgress, ModuleMeta } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';
import { MathText } from '../math/MathText';

export interface LearningLoopPanelProps {
  mod: ModuleMeta;
  accentColor: string;
}

type LoopStepKey = 'read' | 'explain' | 'implement' | 'transfer';

const DEFAULT_PROGRESS: ModuleLearningProgress = {
  read: false,
  explain: false,
  implement: false,
  transfer: false,
};

function formatTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

interface StepCheckboxProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  id?: string;
}

const StepCheckbox: React.FC<StepCheckboxProps> = ({ checked, onChange, label, id }) => (
  <label
    htmlFor={id}
    className="group inline-flex items-center gap-2 text-[13px] text-[var(--muted)] cursor-pointer select-none whitespace-nowrap"
  >
    <input
      id={id}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="sr-only peer"
    />
    <span
      aria-hidden="true"
      className={`w-4 h-4 rounded-[4px] flex items-center justify-center border shrink-0 ui-transition peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--accent)] peer-focus-visible:outline-offset-2 ${
        checked
          ? 'bg-[var(--plot-3)] border-[var(--plot-3)] text-[var(--accent-fg)] atlas-check-pop'
          : 'border-[var(--border-strong)] bg-transparent group-hover:border-[var(--fg)]/60'
      }`}
    >
      {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
    </span>
    <span
      className={`ui-transition ${
        checked ? 'text-[var(--fg)] font-medium' : 'group-hover:text-[var(--fg)]'
      }`}
    >
      {label}
    </span>
  </label>
);

function scrollToSection(id: string): void {
  const target = document.getElementById(id);
  if (!target) return;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
}

export const LearningLoopPanel: React.FC<LearningLoopPanelProps> = ({ mod, accentColor }) => {
  const { state, updateModuleStep } = useStudyStore();
  const [hintsOpen, setHintsOpen] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [checkedChecklist, setCheckedChecklist] = useState<Record<number, boolean>>({});
  const hintsPanelRef = useRef<HTMLDivElement | null>(null);
  const outlinePanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHintsOpen(false);
    setOutlineOpen(false);
    setCheckedChecklist({});
  }, [mod.id]);

  useEffect(() => {
    hintsPanelRef.current?.toggleAttribute('inert', !hintsOpen);
  }, [hintsOpen, mod.id]);

  useEffect(() => {
    outlinePanelRef.current?.toggleAttribute('inert', !outlineOpen);
  }, [outlineOpen, mod.id]);

  const progress = state.moduleProgress?.[mod.id] ?? DEFAULT_PROGRESS;
  const labId = mod.codeExercise?.id;
  const labFilename = `lab_${mod.order.replace('.', '_')}.py`;
  const isLabManuallyComplete = labId ? state.completedLabs.includes(labId) : false;
  const selfTest = labId ? state.selfTestResults?.[labId] : undefined;

  const steps: Array<{ key: LoopStepKey; index: string; label: string; done: boolean }> = [
    { key: 'read', index: '01', label: 'Read', done: Boolean(progress.read) },
    { key: 'explain', index: '02', label: 'Explain', done: Boolean(progress.explain) },
    { key: 'implement', index: '03', label: 'Implement', done: Boolean(progress.implement) },
    { key: 'transfer', index: '04', label: 'Transfer', done: Boolean(progress.transfer) },
  ];
  const completedCount = steps.filter((s) => s.done).length;

  const explanationNote = progress.explanationNote ?? '';
  const transferNote = progress.transferNote ?? '';
  const hints = mod.transferExercise.hints ?? [];
  const checklist = mod.transferExercise.verificationChecklist ?? [];
  const checklistCheckedCount = checklist.filter((_, idx) => Boolean(checkedChecklist[idx])).length;

  const toggleChecklistItem = (idx: number) => {
    setCheckedChecklist((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <section
      id="learning-loop"
      data-outline-section="true"
      data-outline-label="Learning Loop"
      aria-label="Learning Loop"
      className="scroll-mt-24 pt-8 border-t border-[var(--border)] space-y-5"
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            data-outline-label="Learning Loop"
            className="font-display text-[23px] font-medium tracking-[-0.02em] leading-[1.28] text-[var(--fg)] m-0"
          >
            Learning Loop
          </h2>
          <span
            className="font-mono text-[13px] text-[var(--muted)] tabular-nums"
            aria-live="polite"
          >
            {completedCount}/4 steps
          </span>
        </div>
        <p className="text-[13.5px] text-[var(--muted)] m-0 max-w-[65ch] leading-relaxed">
          Progress through Read → Explain → Implement → Transfer. Mastery targets live inside each step, and manual progress stays separate from automated self-tests.
        </p>
      </div>

      {/* Compact 4-step progress strip */}
      <nav
        aria-label="Learning loop progress"
        className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--border)] border border-[var(--border)] rounded-lg overflow-hidden"
      >
        {steps.map((step) => (
          <button
            key={step.key}
            type="button"
            onClick={() => scrollToSection(`learning-step-${step.key}`)}
            className="group relative ui-transition flex items-center justify-between gap-2 px-3 py-2.5 bg-[var(--surface)] hover:bg-[var(--surface-elevated)]/70 border-0 cursor-pointer text-left focus-visible:outline-offset-[-2px]"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              {step.done ? (
                <Check
                  className="w-3.5 h-3.5 shrink-0 text-[var(--plot-3)] atlas-check-pop"
                  aria-label="Completed"
                />
              ) : (
                <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums shrink-0">
                  {step.index}
                </span>
              )}
              <span
                className={`text-[13px] truncate ${
                  step.done
                    ? 'text-[var(--fg)] font-medium'
                    : 'text-[var(--muted)] group-hover:text-[var(--fg)]'
                }`}
              >
                {step.label}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px]"
              style={{ backgroundColor: step.done ? 'var(--plot-3)' : 'transparent' }}
            />
          </button>
        ))}
      </nav>

      {/* Four sequential loop stages */}
      <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {/* Step 1: Read */}
        <div
          id="learning-step-read"
          className="scroll-mt-24 py-5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[15.5px] font-semibold text-[var(--fg)] m-0 flex items-baseline gap-2.5">
              <span
                className="font-mono text-[13px] font-medium tabular-nums"
                style={{ color: accentColor }}
              >
                01
              </span>
              <span>Read</span>
            </h3>
            <StepCheckbox
              id={`loop-read-${mod.id}`}
              checked={Boolean(progress.read)}
              onChange={() => updateModuleStep(mod.id, { read: !progress.read })}
              label={progress.read ? 'Read' : 'Mark read'}
            />
          </div>
          <p className="text-[14px] leading-[1.65] text-[var(--muted)] m-0 max-w-[65ch]">
            {mod.status === 'live' ? (
              <>
                Work through the visual intuition, test boundary cases in the interactive lab above, and check the{' '}
                <button
                  type="button"
                  onClick={() => scrollToSection('key-concepts')}
                  className="ui-transition inline bg-transparent border-0 p-0 text-[14px] text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {mod.keyConcepts.length} key concepts
                </button>{' '}
                ({mod.estimatedTime} estimated).
              </>
            ) : (
              <>
                Work through the evolution questions, just-in-time math pointers, and primary sources in the companion rail ({mod.estimatedTime} estimated).
              </>
            )}
          </p>
        </div>

        {/* Step 2: Explain */}
        <div
          id="learning-step-explain"
          className="scroll-mt-24 py-5 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[15.5px] font-semibold text-[var(--fg)] m-0 flex items-baseline gap-2.5">
              <span
                className="font-mono text-[13px] font-medium tabular-nums"
                style={{ color: accentColor }}
              >
                02
              </span>
              <span>Explain</span>
            </h3>
            <StepCheckbox
              id={`loop-explain-${mod.id}`}
              checked={Boolean(progress.explain)}
              onChange={() => updateModuleStep(mod.id, { explain: !progress.explain })}
              label={progress.explain ? 'Explained' : 'Mark explained'}
            />
          </div>

          <div
            className="border-l-2 pl-3.5 py-0.5 space-y-1"
            style={{ borderLeftColor: accentColor }}
          >
            <div className="font-mono text-[13px] font-medium text-[var(--muted)]">
              Explain criterion
            </div>
            <p className="text-[14.5px] leading-[1.62] text-[var(--fg)] m-0 max-w-[65ch]">
              <MathText text={mod.masteryCriteria.explain} />
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`explain-note-${mod.id}`}
              className="block text-[13px] font-medium text-[var(--muted)]"
            >
              Your 2 to 3 sentence explanation
            </label>
            <textarea
              id={`explain-note-${mod.id}`}
              value={explanationNote}
              onChange={(e) =>
                updateModuleStep(mod.id, { explanationNote: e.target.value })
              }
              rows={3}
              placeholder="State the core mechanism, why it works, and where it breaks down without glancing back..."
              className="ui-transition w-full px-3 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]/75 text-[var(--fg)] text-[13.5px] leading-relaxed resize-y placeholder:text-[var(--muted)]/75 focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="text-[13px] text-[var(--muted)] tabular-nums">
              {explanationNote.trim().length > 0
                ? `Saved locally (${explanationNote.trim().length} chars)`
                : 'Auto-saved locally on this device'}
            </div>
          </div>
        </div>

        {/* Step 3: Implement */}
        <div
          id="learning-step-implement"
          className="scroll-mt-24 py-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[15.5px] font-semibold text-[var(--fg)] m-0 flex items-baseline gap-2.5">
              <span
                className="font-mono text-[13px] font-medium tabular-nums"
                style={{ color: accentColor }}
              >
                03
              </span>
              <span>Implement</span>
            </h3>
            <span
              className={`font-mono text-[13px] tabular-nums ${
                progress.implement ? 'text-[var(--plot-3)] font-medium' : 'text-[var(--muted)]'
              }`}
            >
              {progress.implement ? 'Marked implemented' : 'Pending'}
            </span>
          </div>

          <dl
            className="m-0 border-l-2 pl-3.5 py-0.5 space-y-2.5"
            style={{ borderLeftColor: accentColor }}
          >
            <div className="space-y-0.5">
              <dt className="font-mono text-[13px] font-medium text-[var(--muted)]">
                Implement criterion
              </dt>
              <dd className="m-0 text-[14.5px] leading-[1.62] text-[var(--fg)] max-w-[65ch]">
                <MathText text={mod.masteryCriteria.implement} />
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="font-mono text-[13px] font-medium text-[var(--muted)]">
                Verify criterion
              </dt>
              <dd className="m-0 text-[14.5px] leading-[1.62] text-[var(--fg)] max-w-[65ch]">
                <MathText text={mod.masteryCriteria.verify} />
              </dd>
            </div>
          </dl>

          {/* Distinct side-by-side manual progress vs. automated self-test readouts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]/65 p-3.5 space-y-2.5 min-w-0">
              <div className="text-[13px] font-semibold text-[var(--fg)]">
                Manual progress
              </div>
              <StepCheckbox
                id={`loop-implement-${mod.id}`}
                checked={Boolean(progress.implement)}
                onChange={() => updateModuleStep(mod.id, { implement: !progress.implement })}
                label="Marked implemented"
              />
              <div className="text-[13px] text-[var(--muted)] leading-snug space-y-1.5">
                {mod.codeExercise ? (
                  <>
                    <p className="m-0">
                      Independent from automated checks. Code Lab checklist toggle:{' '}
                      <span className="text-[var(--fg)]">
                        {isLabManuallyComplete ? 'complete' : 'not marked'}
                      </span>
                      .
                    </p>
                    <Link
                      to={`/module/${mod.slug}/lab`}
                      className="group ui-transition inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent)] hover:underline no-underline"
                    >
                      Open Code Lab
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none" />
                    </Link>
                  </>
                ) : (
                  <p className="m-0">Track your own implementation outside the browser.</p>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]/65 p-3.5 space-y-2.5 min-w-0">
              <div className="text-[13px] font-semibold text-[var(--fg)] flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" aria-hidden="true" />
                <span>Automated self-test</span>
              </div>
              {!mod.codeExercise ? (
                <p className="text-[13px] text-[var(--muted)] m-0 leading-snug">
                  No Code Lab attached to this module yet.
                </p>
              ) : selfTest?.passed ? (
                <div className="space-y-1.5 min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--plot-3)]">
                    <CheckCircle2 className="w-4 h-4 shrink-0 atlas-check-pop" aria-hidden="true" />
                    <span>
                      {selfTest.runner === 'pyodide'
                        ? 'Passed via Pyodide'
                        : 'Passed via local check'}
                    </span>
                  </div>
                  <div className="text-[13px] text-[var(--muted)] tabular-nums">
                    Verified {formatTimestamp(selfTest.passedAt)}
                  </div>
                  {selfTest.outputSummary && (
                    <p className="m-0 text-[13px] font-mono text-[var(--fg)]/85 break-words leading-snug">
                      {selfTest.outputSummary}
                    </p>
                  )}
                </div>
              ) : selfTest && !selfTest.passed ? (
                <div className="space-y-1.5 min-w-0">
                  <div className="text-[13px] font-medium text-[var(--plot-2)]">
                    Last automated run did not pass
                  </div>
                  <div className="text-[13px] text-[var(--muted)] tabular-nums">
                    Recorded {formatTimestamp(selfTest.passedAt)}
                  </div>
                  {selfTest.outputSummary && (
                    <p className="m-0 text-[13px] font-mono text-[var(--muted)] break-words leading-snug">
                      {selfTest.outputSummary}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1 text-[13px] text-[var(--muted)] leading-snug">
                  <div className="text-[var(--fg)]/90 font-medium">
                    Not auto-verified yet
                  </div>
                  <p className="m-0">
                    {mod.stageId === 'stage-1' ? (
                      <>
                        Run local <code className="atlas-inline-code">python {labFilename}</code> or the Stage 1 browser pilot in Code Lab.
                      </>
                    ) : (
                      <>
                        Run local <code className="atlas-inline-code">python {labFilename}</code>. The in-browser runner is currently a Stage 1 pilot.
                      </>
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Step 4: Transfer */}
        <div
          id="learning-step-transfer"
          className="scroll-mt-24 py-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[15.5px] font-semibold text-[var(--fg)] m-0 flex items-baseline gap-2.5">
              <span
                className="font-mono text-[13px] font-medium tabular-nums"
                style={{ color: accentColor }}
              >
                04
              </span>
              <span>Transfer</span>
            </h3>
            <StepCheckbox
              id={`loop-transfer-${mod.id}`}
              checked={Boolean(progress.transfer)}
              onChange={() => updateModuleStep(mod.id, { transfer: !progress.transfer })}
              label={progress.transfer ? 'Transfer complete' : 'Mark transfer complete'}
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-[14.5px] font-semibold text-[var(--fg)] leading-snug">
              <MathText text={mod.transferExercise.title} />
            </div>
            <p className="text-[14px] leading-[1.68] text-[var(--fg)]/90 m-0 max-w-[65ch]">
              <MathText text={mod.transferExercise.prompt} />
            </p>
          </div>

          {/* Collapsible Hints */}
          {hints.length > 0 && (
            <div className="border-y border-[var(--border)]">
              <button
                id={`transfer-hints-trigger-${mod.id}`}
                type="button"
                onClick={() => setHintsOpen((prev) => !prev)}
                aria-expanded={hintsOpen}
                aria-controls={`transfer-hints-panel-${mod.id}`}
                className="ui-transition w-full flex items-center justify-between gap-2 py-2.5 px-1 text-left text-[13.5px] font-medium text-[var(--fg)] bg-transparent border-0 cursor-pointer hover:text-[var(--accent)]"
              >
                <span>Hints ({hints.length})</span>
                <ChevronRight
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                    hintsOpen ? 'rotate-90' : 'text-[var(--muted)]'
                  }`}
                  style={hintsOpen ? { color: accentColor } : undefined}
                />
              </button>
              <div
                ref={hintsPanelRef}
                id={`transfer-hints-panel-${mod.id}`}
                role="region"
                aria-labelledby={`transfer-hints-trigger-${mod.id}`}
                aria-hidden={!hintsOpen}
                className="atlas-accordion-panel"
                data-open={hintsOpen ? 'true' : 'false'}
              >
                <div className="overflow-hidden min-h-0">
                  <ol className="list-decimal m-0 pl-6 pr-3 pb-3.5 pt-1 space-y-1.5 text-[13.5px] leading-relaxed text-[var(--muted)] marker:font-mono marker:text-[13px]">
                    {hints.map((hint, idx) => (
                      <li key={idx}>
                        <MathText text={hint} />
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          )}

          {/* Learner attempt textarea */}
          <div className="space-y-1.5">
            <label
              htmlFor={`transfer-note-${mod.id}`}
              className="block text-[13px] font-medium text-[var(--muted)]"
            >
              Your transfer attempt
            </label>
            <textarea
              id={`transfer-note-${mod.id}`}
              value={transferNote}
              onChange={(e) =>
                updateModuleStep(mod.id, { transferNote: e.target.value })
              }
              rows={4}
              placeholder="Write your derivation, prediction, or diagnostic plan before checking the reference outline..."
              className="ui-transition w-full px-3 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]/75 text-[var(--fg)] text-[13.5px] leading-relaxed resize-y placeholder:text-[var(--muted)]/75 focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="text-[13px] text-[var(--muted)] tabular-nums">
              {transferNote.trim().length > 0
                ? `Saved locally (${transferNote.trim().length} chars)`
                : 'Auto-saved locally on this device'}
            </div>
          </div>

          {/* Interactive self-verification checklist */}
          {checklist.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                <span className="font-medium text-[var(--fg)]">Verification checklist</span>
                <span className="font-mono text-[var(--muted)] tabular-nums">
                  {checklistCheckedCount}/{checklist.length} checked
                </span>
              </div>
              <ul className="list-none m-0 p-0 space-y-2">
                {checklist.map((item, idx) => {
                  const checked = Boolean(checkedChecklist[idx]);
                  return (
                    <li key={idx} className="m-0">
                      <label className="group flex items-start gap-2.5 text-[13.5px] leading-snug cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleChecklistItem(idx)}
                          className="sr-only peer"
                        />
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 w-4 h-4 rounded-[4px] flex items-center justify-center border shrink-0 ui-transition peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--accent)] peer-focus-visible:outline-offset-2 ${
                            checked
                              ? 'bg-[var(--plot-3)] border-[var(--plot-3)] text-[var(--accent-fg)] atlas-check-pop'
                              : 'border-[var(--border-strong)] bg-transparent group-hover:border-[var(--fg)]/60'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                        </span>
                        <span
                          className={`ui-transition ${
                            checked ? 'text-[var(--fg)]' : 'text-[var(--muted)] group-hover:text-[var(--fg)]'
                          }`}
                        >
                          <MathText text={item} />
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Collapsible Reference outline */}
          <div className="border-y border-[var(--border)]">
            <button
              id={`transfer-outline-trigger-${mod.id}`}
              type="button"
              onClick={() => setOutlineOpen((prev) => !prev)}
              aria-expanded={outlineOpen}
              aria-controls={`transfer-outline-panel-${mod.id}`}
              className="ui-transition w-full flex items-center justify-between gap-2 py-2.5 px-1 text-left text-[13.5px] font-medium text-[var(--fg)] bg-transparent border-0 cursor-pointer hover:text-[var(--accent)]"
            >
              <span>Reference outline (attempt first)</span>
              <ChevronRight
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                  outlineOpen ? 'rotate-90' : 'text-[var(--muted)]'
                }`}
                style={outlineOpen ? { color: accentColor } : undefined}
              />
            </button>
            <div
              ref={outlinePanelRef}
              id={`transfer-outline-panel-${mod.id}`}
              role="region"
              aria-labelledby={`transfer-outline-trigger-${mod.id}`}
              aria-hidden={!outlineOpen}
              className="atlas-accordion-panel"
              data-open={outlineOpen ? 'true' : 'false'}
            >
              <div className="overflow-hidden min-h-0">
                <div
                  className="bg-[var(--surface)]/60 px-4 py-3.5 mb-2.5 border-l-2 text-[14px] leading-[1.68] text-[var(--fg)] max-w-[65ch]"
                  style={{ borderLeftColor: accentColor }}
                >
                  <MathText text={mod.transferExercise.referenceOutline} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
