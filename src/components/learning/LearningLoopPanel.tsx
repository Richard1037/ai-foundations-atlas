import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, ChevronRight, Terminal } from 'lucide-react';
import type { Locale, ModuleLearningProgress, ModuleMeta } from '../../types/curriculum';
import { tr } from '../../lib/i18n';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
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

function formatTimestamp(iso: string, locale: Locale): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(locale === 'zh' ? 'zh-CN' : undefined, {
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
  const { locale } = useLocale();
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
    { key: 'read', index: '01', label: tr(locale, 'Read', '阅读'), done: Boolean(progress.read) },
    { key: 'explain', index: '02', label: tr(locale, 'Explain', '解释'), done: Boolean(progress.explain) },
    { key: 'implement', index: '03', label: tr(locale, 'Implement', '实现'), done: Boolean(progress.implement) },
    { key: 'transfer', index: '04', label: tr(locale, 'Transfer', '迁移'), done: Boolean(progress.transfer) },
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
      data-outline-label={tr(locale, 'Learning Loop', '学习闭环')}
      aria-label={tr(locale, 'Learning Loop', '学习闭环')}
      className="scroll-mt-24 pt-8 border-t border-[var(--border)] space-y-5"
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            data-outline-label={tr(locale, 'Learning Loop', '学习闭环')}
            className="font-display text-[23px] font-medium tracking-[-0.02em] leading-[1.28] text-[var(--fg)] m-0"
          >
            {tr(locale, 'Learning Loop', '学习闭环')}
          </h2>
          <span
            className="font-mono text-[13px] text-[var(--muted)] tabular-nums"
            aria-live="polite"
          >
            {tr(locale, `${completedCount}/4 steps`, `${completedCount}/4 步`)}
          </span>
        </div>
        <p className="text-[13.5px] text-[var(--muted)] m-0 max-w-[65ch] leading-relaxed">
          {tr(
            locale,
            'Progress through Read → Explain → Implement → Transfer. Mastery targets live inside each step, and manual progress stays separate from automated self-tests.',
            '按「阅读 → 解释 → 实现 → 迁移」推进。掌握标准嵌入各步骤内，手动进度与自动自测结果相互独立。'
          )}
        </p>
      </div>

      {/* Compact 4-step progress strip */}
      <nav
        aria-label={tr(locale, 'Learning loop progress', '学习闭环进度')}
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
                  aria-label={tr(locale, 'Completed', '已完成')}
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
              <span>{tr(locale, 'Read', '阅读')}</span>
            </h3>
            <StepCheckbox
              id={`loop-read-${mod.id}`}
              checked={Boolean(progress.read)}
              onChange={() => updateModuleStep(mod.id, { read: !progress.read })}
              label={progress.read ? tr(locale, 'Read', '已阅读') : tr(locale, 'Mark read', '标记已读')}
            />
          </div>
          <p className="text-[14px] leading-[1.65] text-[var(--muted)] m-0 max-w-[65ch]">
            {mod.status === 'live' ? (
              locale === 'zh' ? (
                <>
                  理解本页的直觉图解，在上方交互实验中检验边界条件，并核对{' '}
                  <button
                    type="button"
                    onClick={() => scrollToSection('key-concepts')}
                    className="ui-transition inline bg-transparent border-0 p-0 text-[14px] text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    {mod.keyConcepts.length} 个核心概念
                  </button>
                  （预计 {mod.estimatedTime}）。
                </>
              ) : (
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
              )
            ) : locale === 'zh' ? (
              <>
                研读演化问题链、按需数学指引与右侧伴学栏中的原始资料（预计 {mod.estimatedTime}）。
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
              <span>{tr(locale, 'Explain', '解释')}</span>
            </h3>
            <StepCheckbox
              id={`loop-explain-${mod.id}`}
              checked={Boolean(progress.explain)}
              onChange={() => updateModuleStep(mod.id, { explain: !progress.explain })}
              label={
                progress.explain
                  ? tr(locale, 'Explained', '已解释')
                  : tr(locale, 'Mark explained', '标记已解释')
              }
            />
          </div>

          <div
            className="border-l-2 pl-3.5 py-0.5 space-y-1"
            style={{ borderLeftColor: accentColor }}
          >
            <div className="font-mono text-[13px] font-medium text-[var(--muted)]">
              {tr(locale, 'Explain criterion', '解释标准')}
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
              {tr(locale, 'Your 2 to 3 sentence explanation', '用 2 到 3 句话写下你的解释')}
            </label>
            <textarea
              id={`explain-note-${mod.id}`}
              value={explanationNote}
              onChange={(e) =>
                updateModuleStep(mod.id, { explanationNote: e.target.value })
              }
              rows={3}
              placeholder={tr(
                locale,
                'State the core mechanism, why it works, and where it breaks down without glancing back...',
                '脱离正文，说明核心机制、有效原因以及它会在什么条件下失效...'
              )}
              className="ui-transition w-full px-3 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]/75 text-[var(--fg)] text-[13.5px] leading-relaxed resize-y placeholder:text-[var(--muted)]/75 focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="text-[13px] text-[var(--muted)] tabular-nums">
              {explanationNote.trim().length > 0
                ? tr(
                    locale,
                    `Saved locally (${explanationNote.trim().length} chars)`,
                    `已保存到本地（${explanationNote.trim().length} 字符）`
                  )
                : tr(locale, 'Auto-saved locally on this device', '自动保存在本设备')}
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
              <span>{tr(locale, 'Implement', '实现')}</span>
            </h3>
            <span
              className={`font-mono text-[13px] tabular-nums ${
                progress.implement ? 'text-[var(--plot-3)] font-medium' : 'text-[var(--muted)]'
              }`}
            >
              {progress.implement
                ? tr(locale, 'Marked implemented', '已标记实现')
                : tr(locale, 'Pending', '待完成')}
            </span>
          </div>

          <dl
            className="m-0 border-l-2 pl-3.5 py-0.5 space-y-2.5"
            style={{ borderLeftColor: accentColor }}
          >
            <div className="space-y-0.5">
              <dt className="font-mono text-[13px] font-medium text-[var(--muted)]">
                {tr(locale, 'Implement criterion', '实现标准')}
              </dt>
              <dd className="m-0 text-[14.5px] leading-[1.62] text-[var(--fg)] max-w-[65ch]">
                <MathText text={mod.masteryCriteria.implement} />
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="font-mono text-[13px] font-medium text-[var(--muted)]">
                {tr(locale, 'Verify criterion', '验证标准')}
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
                {tr(locale, 'Manual progress', '手动进度')}
              </div>
              <StepCheckbox
                id={`loop-implement-${mod.id}`}
                checked={Boolean(progress.implement)}
                onChange={() => updateModuleStep(mod.id, { implement: !progress.implement })}
                label={tr(locale, 'Marked implemented', '标记已实现')}
              />
              <div className="text-[13px] text-[var(--muted)] leading-snug space-y-1.5">
                {mod.codeExercise ? (
                  <>
                    <p className="m-0">
                      {locale === 'zh' ? (
                        <>
                          独立于自动检查。代码实验完成勾选：
                          <span className="text-[var(--fg)]">
                            {isLabManuallyComplete ? '已完成' : '未勾选'}
                          </span>
                          。
                        </>
                      ) : (
                        <>
                          Independent from automated checks. Code Lab checklist toggle:{' '}
                          <span className="text-[var(--fg)]">
                            {isLabManuallyComplete ? 'complete' : 'not marked'}
                          </span>
                          .
                        </>
                      )}
                    </p>
                    <Link
                      to={`/module/${mod.slug}/lab`}
                      className="group ui-transition inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent)] hover:underline no-underline"
                    >
                      {tr(locale, 'Open Code Lab', '打开代码实验')}
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none" />
                    </Link>
                  </>
                ) : (
                  <p className="m-0">
                    {tr(
                      locale,
                      'Track your own implementation outside the browser.',
                      '在浏览器外记录你自己的代码实现进度。'
                    )}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]/65 p-3.5 space-y-2.5 min-w-0">
              <div className="text-[13px] font-semibold text-[var(--fg)] flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" aria-hidden="true" />
                <span>{tr(locale, 'Automated self-test', '自动自测')}</span>
              </div>
              {!mod.codeExercise ? (
                <p className="text-[13px] text-[var(--muted)] m-0 leading-snug">
                  {tr(
                    locale,
                    'No Code Lab attached to this module yet.',
                    '本模块暂未配套代码实验。'
                  )}
                </p>
              ) : selfTest?.passed ? (
                <div className="space-y-1.5 min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--plot-3)]">
                    <CheckCircle2 className="w-4 h-4 shrink-0 atlas-check-pop" aria-hidden="true" />
                    <span>
                      {selfTest.runner === 'pyodide'
                        ? tr(locale, 'Passed via Pyodide', '已通过（Pyodide）')
                        : tr(locale, 'Passed via local check', '已通过（本地检查）')}
                    </span>
                  </div>
                  <div className="text-[13px] text-[var(--muted)] tabular-nums">
                    {tr(
                      locale,
                      `Verified ${formatTimestamp(selfTest.passedAt, locale)}`,
                      `验证时间：${formatTimestamp(selfTest.passedAt, locale)}`
                    )}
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
                    {tr(locale, 'Last automated run did not pass', '上次自动运行未通过')}
                  </div>
                  <div className="text-[13px] text-[var(--muted)] tabular-nums">
                    {tr(
                      locale,
                      `Recorded ${formatTimestamp(selfTest.passedAt, locale)}`,
                      `记录时间：${formatTimestamp(selfTest.passedAt, locale)}`
                    )}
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
                    {tr(locale, 'Not auto-verified yet', '尚未通过自动验证')}
                  </div>
                  <p className="m-0">
                    {mod.stageId === 'stage-1' ? (
                      locale === 'zh' ? (
                        <>
                          在本地运行 <code className="atlas-inline-code">python {labFilename}</code>，或在代码实验页使用 Stage 1 浏览器试点。
                        </>
                      ) : (
                        <>
                          Run local <code className="atlas-inline-code">python {labFilename}</code> or the Stage 1 browser pilot in Code Lab.
                        </>
                      )
                    ) : locale === 'zh' ? (
                      <>
                        请在本地运行 <code className="atlas-inline-code">python {labFilename}</code>。浏览器内运行器目前仅作为 Stage 1 试点提供。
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
              <span>{tr(locale, 'Transfer', '迁移')}</span>
            </h3>
            <StepCheckbox
              id={`loop-transfer-${mod.id}`}
              checked={Boolean(progress.transfer)}
              onChange={() => updateModuleStep(mod.id, { transfer: !progress.transfer })}
              label={
                progress.transfer
                  ? tr(locale, 'Transfer complete', '已完成迁移')
                  : tr(locale, 'Mark transfer complete', '标记完成迁移')
              }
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
                <span>
                  {tr(locale, `Hints (${hints.length})`, `提示（${hints.length}）`)}
                </span>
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
              {tr(locale, 'Your transfer attempt', '你的迁移作答')}
            </label>
            <textarea
              id={`transfer-note-${mod.id}`}
              value={transferNote}
              onChange={(e) =>
                updateModuleStep(mod.id, { transferNote: e.target.value })
              }
              rows={4}
              placeholder={tr(
                locale,
                'Write your derivation, prediction, or diagnostic plan before checking the reference outline...',
                '在查看参考提纲前，写下你的推导、预测或诊断方案...'
              )}
              className="ui-transition w-full px-3 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]/75 text-[var(--fg)] text-[13.5px] leading-relaxed resize-y placeholder:text-[var(--muted)]/75 focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="text-[13px] text-[var(--muted)] tabular-nums">
              {transferNote.trim().length > 0
                ? tr(
                    locale,
                    `Saved locally (${transferNote.trim().length} chars)`,
                    `已保存到本地（${transferNote.trim().length} 字符）`
                  )
                : tr(locale, 'Auto-saved locally on this device', '自动保存在本设备')}
            </div>
          </div>

          {/* Interactive self-verification checklist */}
          {checklist.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                <span className="font-medium text-[var(--fg)]">
                  {tr(locale, 'Verification checklist', '自查清单')}
                </span>
                <span className="font-mono text-[var(--muted)] tabular-nums">
                  {tr(
                    locale,
                    `${checklistCheckedCount}/${checklist.length} checked`,
                    `已勾选 ${checklistCheckedCount}/${checklist.length}`
                  )}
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
              <span>
                {tr(locale, 'Reference outline (attempt first)', '参考提纲（请先独立作答）')}
              </span>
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
