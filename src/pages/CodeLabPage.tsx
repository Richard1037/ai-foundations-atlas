import React, { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, Copy, Terminal } from 'lucide-react';
import { STAGES, getCodeLabModules, getModuleBySlug, getStageById } from '../data/curriculum';
import type { StageMeta } from '../types/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import { BlockMath, MathText } from '../components/math/MathText';

export const CodeLabPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { state, toggleLab } = useStudyStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const mod = slug ? getModuleBySlug(slug) : undefined;
  const [activeStage, setActiveStage] = useState<StageMeta['id']>(mod?.stageId ?? 'stage-1');

  useEffect(() => {
    if (mod) {
      setActiveStage(mod.stageId);
    }
  }, [mod?.stageId]);

  if (!mod) return <Navigate to="/" replace />;
  if (!mod.codeExercise) return <Navigate to={`/module/${mod.slug}`} replace />;

  const stage = getStageById(mod.stageId);
  const exercise = mod.codeExercise;
  const done = state.completedLabs.includes(exercise.id);

  const allLabs = getCodeLabModules();
  const stageLabs = allLabs.filter((item) => item.stageId === activeStage);
  const currentIdx = allLabs.findIndex((m) => m.id === mod.id);
  const nextLab = currentIdx !== -1 && currentIdx < allLabs.length - 1 ? allLabs[currentIdx + 1] : undefined;

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // Clipboard may be restricted in headless contexts
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Top Breadcrumb + Completion Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)] min-w-0">
          <Link to="/" className="ui-transition hover:text-[var(--fg)] whitespace-nowrap">
            Roadmap
          </Link>
          <span>/</span>
          <span className="truncate">Stage {stage.order}</span>
          <span>/</span>
          <Link
            to={`/module/${mod.slug}`}
            className="ui-transition hover:text-[var(--fg)] truncate max-w-[260px]"
          >
            {mod.order} {mod.title}
          </Link>
          <span>/</span>
          <span className="text-[var(--fg)] font-medium whitespace-nowrap">Code Lab</span>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to={`/module/${mod.slug}`}
            className="ui-transition inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] whitespace-nowrap no-underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to module
          </Link>

          <label className="flex items-center gap-2 text-[13px] text-[var(--muted)] cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={done}
              onChange={() => toggleLab(exercise.id)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`w-4 h-4 rounded flex items-center justify-center border ui-transition ${
                done
                  ? 'bg-[var(--plot-3)] border-[var(--plot-3)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface)]'
              }`}
            >
              {done && <Check className="w-3 h-3 stroke-[2.5]" />}
            </span>
            <span className={done ? 'text-[var(--fg)] font-medium' : ''}>
              {done ? 'Lab complete' : 'Mark lab complete'}
            </span>
          </label>
        </div>
      </div>

      {/* Quick Lab Switcher */}
      <nav aria-label="Available code labs" className="space-y-2.5">
        <div
          role="tablist"
          aria-label="Filter code labs by stage"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STAGES.map((s) => {
            const selected = s.id === activeStage;
            const sLabs = allLabs.filter((item) => item.stageId === s.id);
            const sDone = sLabs.filter(
              (item) => item.codeExercise && state.completedLabs.includes(item.codeExercise.id)
            ).length;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveStage(s.id)}
                className={`ui-transition inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[12px] font-medium cursor-pointer whitespace-nowrap tabular-nums ${
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <span>Stage {s.order}</span>
                <span className={`font-mono text-[11px] ${selected ? 'opacity-85' : 'text-[var(--muted)]'}`}>
                  {sDone}/{sLabs.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {stageLabs.map((item) => {
            const active = item.id === mod.id;
            const itemDone = item.codeExercise ? state.completedLabs.includes(item.codeExercise.id) : false;
            return (
              <Link
                key={item.id}
                to={`/module/${item.slug}/lab`}
                className={`ui-transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-[12.5px] font-medium no-underline whitespace-nowrap ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <span className="font-mono">{item.order}</span>
                <span className="hidden sm:inline truncate max-w-[180px]">{item.title.split(':')[0]}</span>
                {itemDone && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--plot-3)] shrink-0" />}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Main Page Header */}
      <header className="space-y-2 pt-1">
        <div className="text-[12.5px] font-mono text-[var(--muted)] tabular-nums">
          Lab {mod.order} · {exercise.difficulty} · {exercise.estimatedMinutes} min · Python / NumPy
        </div>
        <h1 className="text-[24px] sm:text-[30px] font-semibold tracking-[-0.02em] leading-tight text-[var(--fg)] m-0">
          <MathText text={exercise.title} />
        </h1>
        <p className="text-[14.5px] leading-relaxed text-[var(--muted)] m-0 max-w-[70ch]">
          <MathText text={exercise.goal} />
        </p>
      </header>

      {/* Two-Column Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
        {/* Left Column: Structured Problem Specification */}
        <section
          aria-label="Problem specification"
          className="lg:col-span-5 space-y-6 min-w-0"
        >
          {/* Problem Statement */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-[15px] font-semibold text-[var(--fg)] m-0">
              Problem Statement
            </h2>
            <div className="space-y-2.5 text-[14px] leading-relaxed text-[var(--muted)]">
              {exercise.problemStatement.map((para, i) => (
                <p key={i} className="m-0">
                  <MathText text={para} />
                </p>
              ))}
            </div>
          </div>

          {/* Mathematical Specification */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-[15px] font-semibold text-[var(--fg)] m-0">
              Mathematical Specification
            </h2>
            <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-[14px] text-[var(--fg)]">
              {exercise.mathSpec.map((tex, i) => (
                <BlockMath key={i} tex={tex} />
              ))}
            </div>
          </div>

          {/* Function Contract */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3.5">
            <h2 className="text-[15px] font-semibold text-[var(--fg)] m-0">
              Function Contract
            </h2>
            <pre className="m-0 p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-x-auto text-[12px] leading-relaxed text-[var(--accent)] font-mono">
              <code>{exercise.functionSpec.signature}</code>
            </pre>

            <div className="space-y-2">
              <div className="text-[12.5px] font-semibold text-[var(--fg)]">Parameters</div>
              <dl className="m-0 space-y-2">
                {exercise.functionSpec.parameters.map((param) => (
                  <div
                    key={param.name}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg)]/60 px-3 py-2 space-y-0.5"
                  >
                    <dt className="flex flex-wrap items-baseline gap-2 text-[12.5px]">
                      <code className="font-mono font-semibold text-[var(--fg)]">{param.name}</code>
                      <span className="font-mono text-[11.5px] text-[var(--muted)]">{param.type}</span>
                    </dt>
                    <dd className="m-0 text-[13px] leading-relaxed text-[var(--muted)]">
                      <MathText text={param.description} />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="space-y-1 pt-1 border-t border-[var(--border)]">
              <div className="text-[12.5px] font-semibold text-[var(--fg)]">Returns</div>
              <p className="m-0 text-[13px] leading-relaxed text-[var(--muted)]">
                <MathText text={exercise.functionSpec.returns} />
              </p>
            </div>
          </div>

          {/* Implementation Checklist */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-[15px] font-semibold text-[var(--fg)] m-0">
              Implementation Checklist
            </h2>
            <ol className="m-0 pl-5 space-y-2 text-[13.5px] leading-relaxed text-[var(--muted)]">
              {exercise.requirements.map((req, i) => (
                <li key={i}>
                  <MathText text={req} />
                </li>
              ))}
            </ol>
          </div>

          {/* Edge Cases & Pitfalls */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-[15px] font-semibold text-[var(--fg)] m-0">
              Constraints &amp; Pitfalls
            </h2>
            <ul className="m-0 pl-5 space-y-2 text-[13.5px] leading-relaxed text-[var(--muted)]">
              {exercise.edgeCases.map((note, i) => (
                <li key={i}>
                  <MathText text={note} />
                </li>
              ))}
            </ul>
          </div>

          {/* Research Extension */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
            <h2 className="text-[14px] font-semibold text-[var(--fg)] m-0">
              Research Extension
            </h2>
            <p className="m-0 text-[13.5px] leading-relaxed text-[var(--muted)]">
              <MathText text={exercise.researchExtension} />
            </p>
          </div>
        </section>

        {/* Right Column: Starter Code, Sample I/O, Verification Script, Reference Solution */}
        <section
          aria-label="Code workspace and verification"
          className="lg:col-span-7 space-y-6 min-w-0 lg:sticky lg:top-20"
        >
          {/* Starter Code */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
              <h2 className="text-[14px] font-semibold text-[var(--fg)] m-0">
                Starter Code (Python / NumPy)
              </h2>
              <button
                type="button"
                onClick={() => copyText(exercise.starterCode, 'starter')}
                className="ui-transition inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer"
              >
                {copiedId === 'starter' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--plot-3)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === 'starter' ? 'Copied' : 'Copy starter'}
              </button>
            </div>
            <pre className="m-0 p-4 sm:p-5 bg-[var(--bg)] overflow-x-auto text-[13px] leading-relaxed text-[var(--fg)] font-mono">
              <code>{exercise.starterCode}</code>
            </pre>
          </div>

          {/* Deterministic Sample I/O */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
            <h2 className="text-[14px] font-semibold text-[var(--fg)] m-0">
              Deterministic Sample I/O
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="text-[12px] font-medium text-[var(--muted)]">Input</div>
                <pre className="m-0 p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-x-auto text-[12.5px] leading-relaxed text-[var(--fg)] font-mono">
                  <code>{exercise.sampleIO.input}</code>
                </pre>
              </div>
              <div className="space-y-1.5 min-w-0">
                <div className="text-[12px] font-medium text-[var(--muted)]">
                  Expected Output (Verified)
                </div>
                <pre className="m-0 p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-x-auto text-[12.5px] leading-relaxed text-[var(--plot-3)] font-mono">
                  <code>{exercise.sampleIO.expectedOutput}</code>
                </pre>
              </div>
            </div>
          </div>

          {/* Self-Check Verification Script */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="text-[14px] font-semibold text-[var(--fg)] m-0 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Self-Check Verification Script
                </h2>
                <p className="m-0 text-[12px] text-[var(--muted)]">
                  Self-contained assertions — paste directly below your implementation and run <code className="font-mono text-[var(--fg)]">python lab.py</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText(exercise.assertions, 'assert')}
                className="ui-transition inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer shrink-0"
              >
                {copiedId === 'assert' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--plot-3)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === 'assert' ? 'Copied' : 'Copy checks'}
              </button>
            </div>
            <pre className="m-0 p-4 sm:p-5 bg-[var(--bg)] overflow-x-auto text-[12.5px] leading-relaxed text-[var(--fg)] font-mono">
              <code>{exercise.assertions}</code>
            </pre>
          </div>

          {/* Collapsible Reference Solution */}
          <details className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <summary className="ui-transition px-4 sm:px-5 py-3.5 cursor-pointer flex items-center justify-between gap-2 text-[14px] font-semibold text-[var(--fg)] hover:bg-[var(--surface-elevated)] select-none">
              <span>Reference Solution (Try it yourself first)</span>
              <ChevronRight className="chevron-icon w-4 h-4 text-[var(--muted)] shrink-0" />
            </summary>
            <div className="border-t border-[var(--border)]">
              <div className="px-4 sm:px-5 py-2.5 bg-[var(--bg)]/60 border-b border-[var(--border)] flex justify-end">
                <button
                  type="button"
                  onClick={() => copyText(exercise.referenceSolution, 'ref')}
                  className="ui-transition inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer"
                >
                  {copiedId === 'ref' ? (
                    <Check className="w-3.5 h-3.5 text-[var(--plot-3)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === 'ref' ? 'Copied' : 'Copy solution'}
                </button>
              </div>
              <pre className="m-0 p-4 sm:p-5 bg-[var(--bg)] overflow-x-auto text-[13px] leading-relaxed text-[var(--fg)] font-mono">
                <code>{exercise.referenceSolution}</code>
              </pre>
            </div>
          </details>
        </section>
      </div>

      {/* Bottom Navigation */}
      <nav
        aria-label="Lab navigation"
        className="pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4"
      >
        <Link
          to={`/module/${mod.slug}`}
          className="ui-transition inline-flex items-center gap-2 text-[14px] text-[var(--muted)] hover:text-[var(--fg)] no-underline"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>
            Back to {mod.order} {mod.title}
          </span>
        </Link>

        {nextLab ? (
          <Link
            to={`/module/${nextLab.slug}/lab`}
            className="ui-transition inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent)] hover:underline no-underline ml-auto"
          >
            <span>
              Next Lab: {nextLab.order} {nextLab.title}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
        ) : (
          <Link
            to="/log"
            className="ui-transition inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent)] hover:underline no-underline ml-auto"
          >
            Open Research Log
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
        )}
      </nav>
    </div>
  );
};
