import React, { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, Copy, Terminal } from 'lucide-react';
import { useLocalizedCurriculum } from '../hooks/useLocalizedCurriculum';
import { localizeDifficulty, tr } from '../lib/i18n';
import type { StageMeta } from '../types/curriculum';
import { useStudyStore } from '../store/useStudyStore';
import { BlockMath, MathText } from '../components/math/MathText';
import { PythonCodeBlock } from '../components/code/PythonCodeBlock';
import { BrowserPythonRunner } from '../components/code/BrowserPythonRunner';

const STAGE_COLOR: Record<StageMeta['id'], string> = {
  'stage-0': 'var(--stage-0)',
  'stage-1': 'var(--stage-1)',
  'stage-2': 'var(--stage-2)',
  'stage-3': 'var(--stage-3)',
  'stage-4': 'var(--stage-4)',
};

const SHORT_LAB_LABELS: Record<string, string> = {
  'data-objectives-linear-models': 'Linear & Logistic',
  'classical-models-unsupervised': 'Classical & PCA',
  'numpy-vectorization-pytorch-loop': 'NumPy & Loop',
  'gradient-descent': 'Gradient descent',
  'overfitting-weight-decay': 'Weight decay',
  'inductive-bias': 'Inductive bias',
  'evaluation-rigor': 'Evaluation',
  'autodiff-computational-graphs': 'Autodiff',
  'signal-propagation-normalization': 'Signal prop',
  'optimization-dynamics': 'Optimization',
  'architectural-inductive-biases': 'Architecture',
  'transformer-internals': 'Transformer',
  'pretraining-scaling-laws': 'Pre-training',
  'post-training-reasoning': 'Post-training',
  'generative-ssl': 'Generative',
  'mdps-value-methods': 'MDPs & value',
  'policy-gradients-ppo': 'PPO & policy',
  'systems-aware-research': 'Systems',
  'research-methodology': 'Methodology',
};

const SHORT_LAB_LABELS_ZH: Record<string, string> = {
  'data-objectives-linear-models': '线性与逻辑回归',
  'classical-models-unsupervised': '经典与 PCA',
  'numpy-vectorization-pytorch-loop': 'NumPy 与循环',
  'gradient-descent': '梯度下降',
  'overfitting-weight-decay': '权重衰减',
  'inductive-bias': '归纳偏置',
  'evaluation-rigor': '评估严谨性',
  'autodiff-computational-graphs': '自动微分',
  'signal-propagation-normalization': '信号传播',
  'optimization-dynamics': '优化动力学',
  'architectural-inductive-biases': '架构偏置',
  'transformer-internals': 'Transformer',
  'pretraining-scaling-laws': '预训练',
  'post-training-reasoning': '后训练',
  'generative-ssl': '生成与自监督',
  'mdps-value-methods': 'MDP 与价值',
  'policy-gradients-ppo': 'PPO 与策略',
  'systems-aware-research': '系统与研究',
  'research-methodology': '研究方法论',
};

const INLINE_CODE_SOFT =
  '[&_code]:px-1.5 [&_code]:py-0.5 [&_code]:border-0 [&_code]:rounded [&_code]:bg-[var(--surface-elevated)]/80 [&_code]:text-[13px] [&_code]:font-mono [&_code]:break-words';

export const CodeLabPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { state, toggleLab, recordSelfTestResult } = useStudyStore();
  const { stages, locale, getCodeLabModules, getModuleBySlug, getStageById } =
    useLocalizedCurriculum();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [solutionOpen, setSolutionOpen] = useState(false);

  const mod = slug ? getModuleBySlug(slug) : undefined;
  const [activeStage, setActiveStage] = useState<StageMeta['id']>(mod?.stageId ?? 'stage-1');

  useEffect(() => {
    if (mod) {
      setActiveStage(mod.stageId);
    }
    setSolutionOpen(false);
    setCopiedId(null);
  }, [mod?.slug, mod?.stageId]);

  if (!mod) return <Navigate to="/" replace />;
  if (!mod.codeExercise) return <Navigate to={`/module/${mod.slug}`} replace />;

  const stage = getStageById(mod.stageId);
  const stageVar = STAGE_COLOR[stage.id];
  const activeStageMeta = stages.find((s) => s.id === activeStage) ?? stage;
  const activeStageVar = STAGE_COLOR[activeStageMeta.id];
  const exercise = mod.codeExercise;
  const done = state.completedLabs.includes(exercise.id);
  const selfTestResult = state.selfTestResults?.[exercise.id];
  const filename = `lab_${mod.order.replace('.', '_')}.py`;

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
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-4 sm:space-y-5">
      {/* Top Breadcrumb + Completion Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-3 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--muted)] min-w-0">
          <Link to="/" className="ui-transition hover:text-[var(--fg)] whitespace-nowrap">
            {tr(locale, 'Roadmap', '路线图')}
          </Link>
          <span>/</span>
          <span className="whitespace-nowrap">
            {tr(locale, `Stage ${stage.order}`, `阶段 ${stage.order}`)}
          </span>
          <span>/</span>
          <Link
            to={`/module/${mod.slug}`}
            className="ui-transition hover:text-[var(--fg)] truncate max-w-[200px] sm:max-w-[280px]"
          >
            {mod.order} {mod.title}
          </Link>
          <span className="hidden sm:inline">/</span>
          <span className="hidden sm:inline text-[var(--fg)] font-medium whitespace-nowrap">
            {tr(locale, 'Code lab', '代码实验')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-w-full min-w-0">
          <Link
            to={`/module/${mod.slug}`}
            className="ui-transition hidden sm:inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] whitespace-nowrap no-underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {tr(locale, 'Back to module', '返回课程')}
          </Link>

          <span
            className="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap"
            title={
              selfTestResult
                ? selfTestResult.outputSummary
                  ? `${selfTestResult.outputSummary} (${selfTestResult.passedAt})`
                  : selfTestResult.passedAt
                : tr(locale, 'No automated self-test result recorded yet', '尚未记录自动自测结果')
            }
            style={{
              color: selfTestResult?.passed
                ? 'var(--plot-3)'
                : selfTestResult
                ? 'var(--plot-2)'
                : 'var(--muted)',
            }}
          >
            {selfTestResult?.passed && (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {selfTestResult?.passed
                ? tr(
                    locale,
                    `Self-test: Verified (${selfTestResult.runner === 'pyodide' ? 'Pyodide' : 'Local'})`,
                    `自动自测：已通过（${selfTestResult.runner === 'pyodide' ? 'Pyodide' : '本地检查'}）`
                  )
                : selfTestResult
                ? tr(locale, 'Self-test: Last run failed', '自动自测：上次未通过')
                : tr(locale, 'Self-test: Not run yet', '自动自测：尚未运行')}
            </span>
          </span>

          <span
            aria-hidden="true"
            className="hidden sm:inline-block w-px h-3.5 bg-[var(--border)]"
          />

          <label className="flex items-center gap-2 text-[13px] text-[var(--muted)] cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={done}
              onChange={() => toggleLab(exercise.id)}
              className="sr-only peer"
            />
            <span
              aria-hidden="true"
              className={`w-4 h-4 rounded flex items-center justify-center border ui-transition peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--accent)] peer-focus-visible:outline-offset-2 ${
                done
                  ? 'bg-[var(--plot-3)] border-[var(--plot-3)] text-[var(--accent-fg)] atlas-check-pop'
                  : 'border-[var(--border-strong)] bg-[var(--surface)]'
              }`}
            >
              {done && <Check className="w-3 h-3 stroke-[2.5]" />}
            </span>
            <span className={done ? 'text-[var(--fg)] font-medium' : ''}>
              {done
                ? tr(locale, 'Lab complete', '已完成')
                : tr(locale, 'Mark lab complete', '标记完成')}
            </span>
          </label>
        </div>
      </div>

      {/* Stage Tabs + Connected Segmented Lab Switcher */}
      <nav aria-label={tr(locale, 'Available code labs', '可选代码实验')} className="space-y-2.5 sm:space-y-3">
        <div
          role="tablist"
          aria-label={tr(locale, 'Filter code labs by stage', '按阶段筛选代码实验')}
          className="shadow-[inset_0_-1px_0_var(--border)] flex flex-nowrap items-center justify-between sm:justify-start gap-x-2 min-[460px]:gap-x-3 sm:gap-x-6"
        >
          {stages.map((s) => {
            const selected = s.id === activeStage;
            const tabStageVar = STAGE_COLOR[s.id];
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
                className={`ui-transition inline-flex items-baseline gap-1 sm:gap-1.5 pb-2 px-1 sm:px-0 bg-transparent border-0 border-b-2 text-[13px] sm:text-[13.5px] cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  selected
                    ? 'text-[var(--fg)] font-semibold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--fg)] font-medium'
                }`}
                style={{ borderBottomColor: selected ? tabStageVar : 'transparent' }}
              >
                <span className="inline-flex items-center gap-1 sm:gap-1.5">
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: tabStageVar,
                      opacity: selected ? 1 : 0.45,
                    }}
                  />
                  <span aria-hidden="true" className="min-[460px]:hidden">
                    S{s.order}
                  </span>
                  <span className="sr-only min-[460px]:hidden">
                    {tr(locale, `Stage ${s.order}`, `阶段 ${s.order}`)}
                  </span>
                  <span className="hidden min-[460px]:inline">
                    {tr(locale, `Stage ${s.order}`, `阶段 ${s.order}`)}
                  </span>
                </span>
                <span className="hidden sm:inline font-mono text-[13px] text-[var(--muted)] font-normal">
                  {sDone}/{sLabs.length}
                </span>
              </button>
            );
          })}
        </div>

        <div
          aria-label={tr(
            locale,
            `Labs in stage ${activeStageMeta.order}`,
            `阶段 ${activeStageMeta.order} 的实验`
          )}
          className={`${
            stageLabs.length === 4
              ? 'grid grid-cols-4'
              : stageLabs.length === 3
              ? 'grid grid-cols-3'
              : 'flex flex-wrap'
          } sm:inline-flex sm:flex-nowrap w-full sm:w-auto max-w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden divide-x divide-[var(--border)]`}
        >
          {stageLabs.map((item) => {
            const active = item.id === mod.id;
            const itemDone = item.codeExercise ? state.completedLabs.includes(item.codeExercise.id) : false;
            const shortLabel =
              (locale === 'zh' ? SHORT_LAB_LABELS_ZH[item.slug] : SHORT_LAB_LABELS[item.slug]) ??
              item.title.split(/[:&,：]/)[0].trim();
            return (
              <Link
                key={item.id}
                to={`/module/${item.slug}/lab`}
                title={item.title}
                aria-current={active ? 'page' : undefined}
                className={`ui-transition inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[13px] no-underline whitespace-nowrap min-w-0 ${
                  active
                    ? 'text-[var(--fg)] font-semibold'
                    : 'bg-transparent text-[var(--muted)] font-medium hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)]/60'
                }`}
                style={
                  active
                    ? {
                        backgroundColor: `color-mix(in srgb, ${activeStageVar} 14%, transparent)`,
                      }
                    : undefined
                }
              >
                <span
                  className="font-mono"
                  style={active ? { color: activeStageVar } : undefined}
                >
                  {item.order}
                </span>
                <span className="hidden lg:inline">{shortLabel}</span>
                {itemDone && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--plot-3)] shrink-0" />}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Main Content (keyed by slug for crisp entrance) */}
      <div key={mod.slug} className="atlas-reveal space-y-6 sm:space-y-7">
        {/* Header: starts directly with H1 */}
        <header className="space-y-2.5">
          <h1 className="font-display text-[clamp(1.85rem,3vw,2.45rem)] font-medium tracking-[-0.025em] leading-[1.12] text-[var(--fg)] m-0">
            <MathText text={exercise.title} />
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] font-mono text-[var(--muted)] tabular-nums">
            <span className="font-semibold whitespace-nowrap" style={{ color: stageVar }}>
              {tr(locale, `Lab ${mod.order}`, `实验 ${mod.order}`)}
            </span>
            <span className="whitespace-nowrap">
              <span aria-hidden="true" className="mr-2">·</span>
              {localizeDifficulty(locale, exercise.difficulty)}
            </span>
            <span className="whitespace-nowrap">
              <span aria-hidden="true" className="mr-2">·</span>
              {exercise.estimatedMinutes} {tr(locale, 'min', '分钟')}
            </span>
            <span className="whitespace-nowrap">
              <span aria-hidden="true" className="mr-2">·</span>
              Python / NumPy
            </span>
          </div>
          <p className={`text-[15px] leading-[1.66] text-[var(--muted)] m-0 max-w-[68ch] ${INLINE_CODE_SOFT}`}>
            <MathText text={exercise.goal} />
          </p>
        </header>

        {/* Two-Column Split Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.48fr)] gap-7 lg:gap-9 items-start">
          {/* Left Column: Continuous Borderless Specification Sheet */}
          <section
            aria-label={tr(locale, 'Problem specification', '题目规范')}
            className="min-w-0 divide-y divide-[var(--border)]"
          >
            {/* Problem statement */}
            <div className="pb-6 space-y-3">
              <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
                {tr(locale, 'Problem statement', '题目说明')}
              </h2>
              <div className={`space-y-2.5 text-[14.5px] leading-[1.7] text-[var(--fg)]/90 ${INLINE_CODE_SOFT}`}>
                {exercise.problemStatement.map((para, i) => (
                  <p key={i} className="m-0">
                    <MathText text={para} />
                  </p>
                ))}
              </div>
            </div>

            {/* Mathematical specification */}
            <div className="py-6 space-y-3">
              <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
                {tr(locale, 'Mathematical specification', '数学定义')}
              </h2>
              <div
                className="border-l-2 bg-[var(--surface)]/75 px-4 py-2.5 rounded-r-lg space-y-2 text-[14px] text-[var(--fg)]"
                style={{ borderLeftColor: stageVar }}
              >
                {exercise.mathSpec.map((tex, i) => (
                  <BlockMath key={i} tex={tex} />
                ))}
              </div>
            </div>

            {/* Function contract */}
            <div className="py-6 space-y-4">
              <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
                {tr(locale, 'Function contract', '函数签名与契约')}
              </h2>
              <PythonCodeBlock code={exercise.functionSpec.signature} compact />

              <div className="space-y-2">
                <div className="text-[13px] font-semibold text-[var(--muted)]">
                  {tr(locale, 'Parameters', '参数')}
                </div>
                <dl className={`m-0 divide-y divide-[var(--border)]/65 ${INLINE_CODE_SOFT}`}>
                  {exercise.functionSpec.parameters.map((param) => (
                    <div key={param.name} className="py-2.5 first:pt-0.5 last:pb-0 space-y-0.5">
                      <dt className="flex flex-wrap items-baseline gap-2 text-[13px]">
                        <code className="font-mono font-semibold text-[var(--fg)] bg-transparent px-0 py-0">{param.name}</code>
                        <span className="font-mono text-[13px] text-[var(--muted)]">{param.type}</span>
                      </dt>
                      <dd className="m-0 text-[13.5px] leading-relaxed text-[var(--muted)]">
                        <MathText text={param.description} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className={`space-y-1 pt-3 border-t border-[var(--border)]/65 ${INLINE_CODE_SOFT}`}>
                <div className="text-[13px] font-semibold text-[var(--muted)]">
                  {tr(locale, 'Returns', '返回值')}
                </div>
                <p className="m-0 text-[13.5px] leading-relaxed text-[var(--fg)]/90">
                  <MathText text={exercise.functionSpec.returns} />
                </p>
              </div>
            </div>

            {/* Implementation checklist */}
            <div className="py-6 space-y-3">
              <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
                {tr(locale, 'Implementation checklist', '实现清单')}
              </h2>
              <ol className={`list-decimal m-0 pl-5 space-y-2 text-[14px] leading-[1.65] text-[var(--fg)]/90 marker:text-[var(--muted)] marker:font-mono marker:text-[13px] ${INLINE_CODE_SOFT}`}>
                {exercise.requirements.map((req, i) => (
                  <li key={i}>
                    <MathText text={req} />
                  </li>
                ))}
              </ol>
            </div>

            {/* Constraints and pitfalls */}
            <div className="py-6 space-y-3">
              <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--fg)] m-0">
                {tr(locale, 'Constraints & pitfalls', '约束与常见陷阱')}
              </h2>
              <ul className={`list-disc m-0 pl-5 space-y-2 text-[14px] leading-[1.65] text-[var(--fg)]/85 marker:text-[var(--muted)] ${INLINE_CODE_SOFT}`}>
                {exercise.edgeCases.map((note, i) => (
                  <li key={i}>
                    <MathText text={note} />
                  </li>
                ))}
              </ul>
            </div>

            {/* Research extension */}
            <div className="pt-6">
              <div className={`border-l-2 border-[var(--border-strong)] pl-4 space-y-1.5 ${INLINE_CODE_SOFT}`}>
                <h2 className="text-[13px] font-semibold text-[var(--muted)] m-0">
                  {tr(locale, 'Research extension', '研究延伸')}
                </h2>
                <p className="m-0 text-[13.5px] leading-[1.65] text-[var(--muted)]">
                  <MathText text={exercise.researchExtension} />
                </p>
              </div>
            </div>
          </section>

          {/* Right Column: Unified Elevated Code Workbench */}
          <section
            aria-label={tr(locale, 'Code workspace and verification', '代码工作区与验证')}
            className="lg:sticky lg:top-20 space-y-6 min-w-0"
          >
            {/* Surface 1: Starter code + Sample I/O */}
            <div
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden min-w-0"
              style={{ boxShadow: 'var(--shadow-lab)' }}
            >
              <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] bg-[var(--surface-elevated)]/45 flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2 min-w-0">
                  <h2 className="text-[13.5px] font-mono font-medium text-[var(--fg)] m-0 truncate">
                    {filename}
                  </h2>
                  <span className="hidden sm:inline text-[13px] text-[var(--muted)] whitespace-nowrap">
                    · Python / NumPy
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText(exercise.starterCode, 'starter')}
                  className="ui-transition inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer shrink-0"
                >
                  {copiedId === 'starter' ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--plot-3)]">
                      <Check className="w-3.5 h-3.5 atlas-check-pop" />
                      {tr(locale, 'Copied', '已复制')}
                    </span>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      {tr(locale, 'Copy starter', '复制模板')}
                    </>
                  )}
                </button>
              </div>

              <PythonCodeBlock code={exercise.starterCode} />

              <div className="border-t border-[var(--border)] p-4 sm:p-5 bg-[var(--surface)] space-y-3">
                <h3 className="text-[13.5px] font-semibold text-[var(--fg)] m-0">
                  {tr(locale, 'Deterministic sample I/O', '确定性样例 I/O')}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--muted)]">
                      {tr(locale, 'Input', '输入')}
                    </div>
                    <pre className="m-0 px-3.5 py-2.5 rounded-lg bg-[var(--code-bg)] overflow-x-auto whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[var(--fg)] font-mono">
                      <code>{exercise.sampleIO.input}</code>
                    </pre>
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--muted)]">
                      {tr(locale, 'Expected output (verified)', '预期输出（已验证）')}
                    </div>
                    <pre className="m-0 px-3.5 py-2.5 rounded-lg bg-[var(--code-bg)] overflow-x-auto whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[var(--plot-3)] font-mono">
                      <code>{exercise.sampleIO.expectedOutput}</code>
                    </pre>
                  </div>
                </div>
              </div>
            </div>

            {mod.stageId === 'stage-1' && (
              <BrowserPythonRunner
                labId={exercise.id}
                filename={filename}
                starterCode={exercise.starterCode}
                assertions={exercise.assertions}
                onPass={(outputSummary) => {
                  recordSelfTestResult(exercise.id, {
                    passed: true,
                    passedAt: new Date().toISOString(),
                    runner: 'pyodide',
                    outputSummary,
                  });
                }}
              />
            )}

            {/* Surface 2: Verification script + smooth Reference solution disclosure */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden min-w-0">
              <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface-elevated)]/35 flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <h2 className="text-[13.5px] font-semibold text-[var(--fg)] m-0 flex items-center gap-1.5">
                    <Terminal
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: stageVar }}
                    />
                    {tr(locale, 'Self-check verification script', '自检脚本')}
                  </h2>
                  <p className="m-0 text-[13px] text-[var(--muted)]">
                    {locale === 'zh' ? (
                      <>
                        粘贴到你的实现下方，运行{' '}
                        <code className="font-mono text-[var(--fg)]">python {filename}</code>
                        。
                      </>
                    ) : (
                      <>
                        Paste directly below your implementation and run{' '}
                        <code className="font-mono text-[var(--fg)]">python {filename}</code>.
                      </>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText(exercise.assertions, 'assert')}
                  className="ui-transition inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer shrink-0"
                >
                  {copiedId === 'assert' ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--plot-3)]">
                      <Check className="w-3.5 h-3.5 atlas-check-pop" />
                      {tr(locale, 'Copied', '已复制')}
                    </span>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      {tr(locale, 'Copy checks', '复制断言')}
                    </>
                  )}
                </button>
              </div>

              <PythonCodeBlock code={exercise.assertions} />

              <div className="border-t border-[var(--border)]">
                <button
                  type="button"
                  aria-expanded={solutionOpen}
                  aria-controls="reference-solution-panel"
                  onClick={() => setSolutionOpen((prev) => !prev)}
                  className="ui-transition w-full px-4 sm:px-5 py-3.5 cursor-pointer flex items-center justify-between gap-2 text-left text-[13.5px] font-semibold text-[var(--fg)] bg-transparent border-0 hover:bg-[var(--surface-elevated)]/60 select-none"
                >
                  <span>
                    {tr(
                      locale,
                      'Reference solution (try it yourself first)',
                      '参考实现（建议先自行尝试）'
                    )}
                  </span>
                  <ChevronRight
                    className="chevron-icon w-4 h-4 text-[var(--muted)] shrink-0"
                    style={{
                      transform: solutionOpen ? 'rotate(90deg)' : 'rotate(0deg)',
                    }}
                  />
                </button>

                <div
                  id="reference-solution-panel"
                  className="atlas-accordion-panel"
                  data-open={solutionOpen ? 'true' : 'false'}
                  aria-hidden={!solutionOpen}
                >
                  <div className="overflow-hidden">
                    <div className="border-t border-[var(--border)]">
                      <div className="px-4 sm:px-5 py-2 bg-[var(--surface-elevated)]/30 border-b border-[var(--border)]/70 flex justify-end">
                        <button
                          type="button"
                          onClick={() => void copyText(exercise.referenceSolution, 'ref')}
                          tabIndex={solutionOpen ? 0 : -1}
                          className="ui-transition inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted)] hover:text-[var(--fg)] bg-transparent border-0 p-0 cursor-pointer"
                        >
                          {copiedId === 'ref' ? (
                            <span className="inline-flex items-center gap-1.5 text-[var(--plot-3)]">
                              <Check className="w-3.5 h-3.5 atlas-check-pop" />
                              {tr(locale, 'Copied', '已复制')}
                            </span>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              {tr(locale, 'Copy solution', '复制代码')}
                            </>
                          )}
                        </button>
                      </div>
                      <PythonCodeBlock code={exercise.referenceSolution} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Bottom Navigation */}
        <nav
          aria-label={tr(locale, 'Lab navigation', '实验导航')}
          className="pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4"
        >
          <Link
            to={`/module/${mod.slug}`}
            className="ui-transition inline-flex items-center gap-2 text-[14px] text-[var(--muted)] hover:text-[var(--fg)] no-underline"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>
              {tr(locale, `Back to ${mod.order} ${mod.title}`, `返回 ${mod.order} ${mod.title}`)}
            </span>
          </Link>

          {nextLab ? (
            <Link
              to={`/module/${nextLab.slug}/lab`}
              className="ui-transition inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent)] hover:underline no-underline ml-auto"
            >
              <span>
                {tr(
                  locale,
                  `Next lab: ${nextLab.order} ${nextLab.title}`,
                  `下一实验：${nextLab.order} ${nextLab.title}`
                )}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          ) : (
            <Link
              to="/log"
              className="ui-transition inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent)] hover:underline no-underline ml-auto"
            >
              {tr(locale, 'Open research log', '打开研究日志')}
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
};
