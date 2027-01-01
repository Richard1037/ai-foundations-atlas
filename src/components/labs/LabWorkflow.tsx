import React, { useId, useMemo, useState } from 'react';
import { Bookmark, Check, ChevronRight, RotateCcw, Table2, Trash2 } from 'lucide-react';
import type { LabConfigSnapshot, LabWorkspaceState } from '../../types/curriculum';
import { type LabProvenanceKind } from '../../data/labPrompts';
import { useLocale, useLocalizedLabPrompt } from '../../hooks/useLocalizedCurriculum';
import { tr } from '../../lib/i18n';
import { useStudyStore } from '../../store/useStudyStore';
import { MathText } from '../math/MathText';

export interface LabMetricEntry {
  key: string;
  label: string;
  value: string | number;
}

export interface LabExperimentPreset {
  label: string;
  kind: 'controlled' | 'equal-budget' | 'counterexample';
  values: Record<string, string | number | boolean>;
}

export interface ConfigDiffRow {
  key: string;
  label: string;
  baselineValue: string;
  currentValue: string;
  deltaLabel: string;
  changed: boolean;
}

function parseNumericValue(raw: string | number | undefined): {
  num: number;
  unit: string;
  decimals: number;
} | null {
  if (raw === undefined) return null;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return null;
    const s = String(raw);
    const dec = s.includes('.') ? Math.min(4, s.split('.')[1].length) : 0;
    return { num: raw, unit: '', decimals: dec };
  }
  const trimmed = raw.trim();
  const match = trimmed.match(/^([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\s*(%|GB|MB|×|x|nats|FLOP\/B)?$/);
  if (!match) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num)) return null;
  const unit = match[2] ?? '';
  const mantissa = match[1].split(/[eE]/)[0];
  const decimals = mantissa.includes('.') ? Math.min(4, mantissa.split('.')[1].length) : 0;
  return { num, unit, decimals };
}

function formatDeltaNumber(delta: number, decimals: number, unit: string): string {
  const sign = delta > 0 ? '+' : delta < 0 ? '-' : '';
  const abs = Math.abs(delta);
  if (abs === 0) return '0';
  const rendered =
    abs >= 1e4 || (abs > 0 && abs < 1e-3)
      ? abs.toExponential(2)
      : abs.toFixed(Math.max(decimals, abs < 1 ? 3 : 2));
  const suffix = unit === '%' ? ' pp' : unit ? ` ${unit}` : '';
  return `${sign}${rendered}${suffix}`;
}

export function computeConfigDiff(
  baseline?: LabConfigSnapshot | null,
  current: LabMetricEntry[] = [],
  locale: 'en' | 'zh' = 'en'
): ConfigDiffRow[] {
  const baseMetrics = baseline?.metrics ?? {};
  return current.map((entry) => {
    const rawBase = baseMetrics[entry.key];
    const currentValue = String(entry.value);
    if (!baseline || rawBase === undefined) {
      return {
        key: entry.key,
        label: entry.label,
        baselineValue: baseline ? tr(locale, 'n/a', '不适用') : tr(locale, 'unset', '未设定'),
        currentValue,
        deltaLabel: tr(locale, 'n/a', '不适用'),
        changed: false,
      };
    }

    const baselineValue = String(rawBase);
    const parsedBase = parseNumericValue(rawBase);
    const parsedCur = parseNumericValue(entry.value);
    if (parsedBase && parsedCur && parsedBase.unit === parsedCur.unit) {
      const delta = parsedCur.num - parsedBase.num;
      if (Math.abs(delta) < 1e-12) {
        return {
          key: entry.key,
          label: entry.label,
          baselineValue,
          currentValue,
          deltaLabel: '0',
          changed: false,
        };
      }
      return {
        key: entry.key,
        label: entry.label,
        baselineValue,
        currentValue,
        deltaLabel: formatDeltaNumber(
          delta,
          Math.max(parsedBase.decimals, parsedCur.decimals),
          parsedCur.unit
        ),
        changed: true,
      };
    }

    const changed = baselineValue !== currentValue;
    return {
      key: entry.key,
      label: entry.label,
      baselineValue,
      currentValue,
      deltaLabel: changed ? tr(locale, 'changed', '已变化') : tr(locale, 'same', '未变'),
      changed,
    };
  });
}

const PROVENANCE_META: Record<
  LabProvenanceKind,
  { label: { en: string; zh: string }; dotClass: string }
> = {
  computed: {
    label: { en: 'Computed simulation', zh: '实时数值仿真' },
    dotClass: 'bg-[var(--plot-3)]',
  },
  parametric: {
    label: { en: 'Parametric curve', zh: '参数解析曲线' },
    dotClass: 'bg-[var(--plot-1)]',
  },
  schematic: {
    label: { en: 'Schematic model', zh: '结构示意图' },
    dotClass: 'bg-[var(--plot-4)]',
  },
};

export const ProvenanceNote: React.FC<{ kind: LabProvenanceKind; note?: string }> = ({
  kind,
  note,
}) => {
  const { locale } = useLocale();
  const meta = PROVENANCE_META[kind];
  const label = meta.label[locale];
  return (
    <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg)] whitespace-nowrap">
        <span className={`w-1.5 h-1.5 rounded-full inline-block shrink-0 ${meta.dotClass}`} aria-hidden="true" />
        {label}
      </span>
      {note && (
        <>
          <span aria-hidden="true" className="opacity-50">·</span>
          <span>
            <MathText text={note} />
          </span>
        </>
      )}
    </p>
  );
};

export interface CanvasDataTableProps {
  caption: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  defaultOpen?: boolean;
}

export const CanvasDataTable: React.FC<CanvasDataTableProps> = ({
  caption,
  columns,
  rows,
  defaultOpen = false,
}) => {
  const { locale } = useLocale();
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className="border border-[var(--border)] rounded-lg bg-[var(--bg)]/60 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="ui-transition w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left text-[13px] font-medium text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer border-0 bg-transparent"
      >
        <span className="inline-flex items-center gap-2">
          <Table2 className="w-3.5 h-3.5 text-[var(--muted)]" aria-hidden="true" />
          <span>
            {open
              ? tr(locale, 'Hide data table', '收起数据表')
              : tr(locale, 'View data table', '查看数据表')}
          </span>
        </span>
        <ChevronRight
          className={`w-3.5 h-3.5 text-[var(--muted)] ui-transition ${open ? 'rotate-90' : ''}`}
          aria-hidden="true"
        />
      </button>

      <div id={panelId} className="atlas-accordion-panel" data-open={open ? 'true' : 'false'}>
        <div>
          <div className="overflow-x-auto border-t border-[var(--border)] atlas-thin-scroll">
            <table
              className="w-full border-collapse text-[13px] tabular-nums"
              aria-label={caption}
            >
              <caption className="text-left px-3.5 py-2 text-[13px] text-[var(--muted)] border-b border-[var(--border)] bg-[var(--surface)]/60">
                {caption}
              </caption>
              <thead>
                <tr className="bg-[var(--surface)]">
                  {columns.map((col, idx) => (
                    <th
                      key={`${col}-${idx}`}
                      scope="col"
                      className="px-3.5 py-2 text-left font-medium text-[var(--muted)] border-b border-[var(--border)] whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="border-b last:border-b-0 border-[var(--border)]/70 odd:bg-transparent even:bg-[var(--surface)]/30"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3.5 py-1.5 font-mono text-[13px] text-[var(--fg)] whitespace-nowrap"
                      >
                        {typeof cell === 'number' && !Number.isInteger(cell)
                          ? Math.abs(cell) < 1e-3 && cell !== 0
                            ? cell.toExponential(2)
                            : cell.toFixed(4)
                          : String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface LabWorkflowPanelProps {
  labId: string;
  configSnapshot: Record<string, string | number | boolean>;
  onRestoreConfig?: (values: Record<string, string | number | boolean>) => void;
  presets?: LabExperimentPreset[];
  currentMetrics: LabMetricEntry[];
  seed?: number;
  onSeedChange?: (seed: number) => void;
  tableCaption?: string;
  tableColumns?: string[];
  tableRows?: Array<Array<string | number>>;
  hideProvenance?: boolean;
}

type WorkflowTab = 'predict' | 'run' | 'explain';

const PRESET_KIND_LABEL: Record<LabExperimentPreset['kind'], { en: string; zh: string }> = {
  controlled: { en: 'Controlled', zh: '控制变量' },
  'equal-budget': { en: 'Equal budget', zh: '等预算' },
  counterexample: { en: 'Counterexample', zh: '反例' },
};

const SEED_PRESETS = [7, 42, 19] as const;
const MAX_SAVED_CONFIGS = 6;

function formatConfigValue(v: string | number | boolean, locale: 'en' | 'zh' = 'en'): string {
  if (typeof v === 'boolean') return v ? tr(locale, 'ON', '开') : tr(locale, 'OFF', '关');
  if (typeof v === 'number') {
    if (Number.isInteger(v)) return String(v);
    return Math.abs(v) < 1e-3 && v !== 0 ? v.toExponential(2) : String(Number(v.toFixed(4)));
  }
  return v;
}

function summarizeConfig(
  values: Record<string, string | number | boolean>,
  locale: 'en' | 'zh' = 'en'
): string {
  return Object.entries(values)
    .map(([k, v]) => `${k}=${formatConfigValue(v, locale)}`)
    .join(', ');
}

export const LabWorkflowPanel: React.FC<LabWorkflowPanelProps> = ({
  labId,
  configSnapshot,
  onRestoreConfig,
  presets,
  currentMetrics,
  seed,
  onSeedChange,
  tableCaption,
  tableColumns,
  tableRows,
  hideProvenance = false,
}) => {
  const { locale } = useLocale();
  const { state, updateLabWorkspace, upsertLog } = useStudyStore();
  const radioName = useId();
  const workflowPanelId = useId();
  const tablePanelId = useId();
  const canonicalId = useId();

  const spec = useLocalizedLabPrompt(labId);
  const workspace: LabWorkspaceState = state.labWorkspaces?.[labId] ?? {};

  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkflowTab>('predict');
  const [configLabel, setConfigLabel] = useState('');
  const [showCanonical, setShowCanonical] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const hasTable =
    Boolean(tableColumns && tableColumns.length > 0 && tableRows && tableRows.length > 0);

  const diffRows = useMemo(
    () => computeConfigDiff(workspace.baselineConfig, currentMetrics, locale),
    [workspace.baselineConfig, currentMetrics, locale]
  );

  const changedParams = useMemo(() => {
    const base = workspace.baselineConfig?.values;
    if (!base) return [];
    const keys = Array.from(new Set([...Object.keys(base), ...Object.keys(configSnapshot)]));
    return keys
      .map((k) => ({
        key: k,
        from: base[k] !== undefined ? formatConfigValue(base[k], locale) : tr(locale, 'n/a', '无'),
        to:
          configSnapshot[k] !== undefined
            ? formatConfigValue(configSnapshot[k], locale)
            : tr(locale, 'n/a', '无'),
      }))
      .filter((item) => item.from !== item.to);
  }, [workspace.baselineConfig, configSnapshot, locale]);

  const savedConfigs = workspace.savedConfigs ?? [];

  const metricsMap = useMemo(() => {
    const out: Record<string, string | number> = {};
    for (const m of currentMetrics) {
      out[m.key] = m.value;
    }
    return out;
  }, [currentMetrics]);

  if (!spec) return null;

  const hasPrediction = Boolean(workspace.predictionChoice || workspace.prediction?.trim());
  const hasBaseline = Boolean(workspace.baselineConfig);
  const hasExplanation = Boolean(workspace.explanation?.trim());

  const handleSetBaseline = () => {
    const snap: LabConfigSnapshot = {
      id: `base-${labId}-${Date.now()}`,
      label: tr(locale, 'Baseline', '基线'),
      createdAt: new Date().toISOString(),
      values: { ...configSnapshot },
      metrics: metricsMap,
    };
    updateLabWorkspace(labId, { baselineConfig: snap });
  };

  const handleClearBaseline = () => {
    updateLabWorkspace(labId, { baselineConfig: null });
  };

  const handleSaveConfig = () => {
    const trimmed = configLabel.trim();
    const label = trimmed || tr(locale, `Run ${savedConfigs.length + 1}`, `运行 ${savedConfigs.length + 1}`);
    const snap: LabConfigSnapshot = {
      id: `cfg-${labId}-${Date.now()}`,
      label,
      createdAt: new Date().toISOString(),
      values: { ...configSnapshot },
      metrics: metricsMap,
    };
    const next = [snap, ...savedConfigs].slice(0, MAX_SAVED_CONFIGS);
    updateLabWorkspace(labId, { savedConfigs: next });
    setConfigLabel('');
  };

  const handleRestore = (values: Record<string, string | number | boolean>) => {
    if (onRestoreConfig) onRestoreConfig(values);
    if (onSeedChange && typeof values.seed === 'number' && Number.isFinite(values.seed)) {
      onSeedChange(values.seed);
      updateLabWorkspace(labId, { seed: values.seed });
    }
  };

  const handleDeleteConfig = (id: string) => {
    updateLabWorkspace(labId, {
      savedConfigs: savedConfigs.filter((cfg) => cfg.id !== id),
    });
  };

  const handleSeedUpdate = (nextSeed: number) => {
    if (!Number.isFinite(nextSeed)) return;
    const clean = Math.max(0, Math.floor(nextSeed));
    if (onSeedChange) onSeedChange(clean);
    updateLabWorkspace(labId, { seed: clean });
  };

  const handleExportLog = () => {
    const timestamp = Date.now();
    const provenanceLabel = PROVENANCE_META[spec.provenance].label[locale];
    const configText =
      locale === 'zh'
        ? [
            `实验 ${spec.moduleOrder}：${spec.labTitle}`,
            seed !== undefined ? `随机种子：${seed}` : null,
            `当前配置：${summarizeConfig(configSnapshot, locale)}`,
            workspace.baselineConfig
              ? `基线配置：${summarizeConfig(workspace.baselineConfig.values, locale)}`
              : '基线配置：未记录',
            `当前指标：${currentMetrics.map((m) => `${m.label}=${m.value}`).join('，')}`,
          ]
            .filter(Boolean)
            .join('\n')
        : [
            `Lab ${spec.moduleOrder}: ${spec.labTitle}`,
            seed !== undefined ? `Seed: ${seed}` : null,
            `Current config: ${summarizeConfig(configSnapshot, locale)}`,
            workspace.baselineConfig
              ? `Baseline config: ${summarizeConfig(workspace.baselineConfig.values, locale)}`
              : 'Baseline config: not recorded',
            `Current metrics: ${currentMetrics.map((m) => `${m.label}=${m.value}`).join(', ')}`,
          ]
            .filter(Boolean)
            .join('\n');

    const bodyLines =
      locale === 'zh'
        ? [
            '预测：',
            workspace.predictionChoice
              ? `所选假设：${workspace.predictionChoice}`
              : '所选假设：未选择',
            workspace.prediction?.trim() ? workspace.prediction.trim() : '（未记录自由文本预测）',
            '',
            '对比：',
            ...diffRows.map(
              (r) =>
                `- ${r.label}：基线 ${r.baselineValue} → 当前 ${r.currentValue}（差值 ${r.deltaLabel}）`
            ),
            '',
            '机制解释：',
            workspace.explanation?.trim() ? workspace.explanation.trim() : '（暂未记录机制解释）',
          ]
        : [
            'Prediction:',
            workspace.predictionChoice ? `Selected option: ${workspace.predictionChoice}` : 'Selected option: none',
            workspace.prediction?.trim() ? workspace.prediction.trim() : '(no free-text prediction recorded)',
            '',
            'Comparison:',
            ...diffRows.map(
              (r) =>
                `- ${r.label}: baseline ${r.baselineValue} -> current ${r.currentValue} (delta ${r.deltaLabel})`
            ),
            '',
            'Mechanism explanation:',
            workspace.explanation?.trim() ? workspace.explanation.trim() : '(no explanation recorded yet)',
          ];

    upsertLog({
      id: `exp-${labId}-${timestamp}`,
      moduleId: spec.moduleId,
      title:
        locale === 'zh'
          ? `实验 ${spec.moduleOrder}：${spec.labTitle}`
          : `Experiment ${spec.moduleOrder}: ${spec.labTitle}`,
      type: 'note',
      body: bodyLines.join('\n'),
      experimentConfig: configText,
      limitations:
        locale === 'zh'
          ? `数据来源：${provenanceLabel}。${spec.provenanceNote}`
          : `Provenance: ${provenanceLabel}. ${spec.provenanceNote}`,
    });

    setSavedNotice(tr(locale, 'Saved to Research Log', '已保存至研究日志'));
    window.setTimeout(() => setSavedNotice(null), 3200);
  };

  const tabBtnClass = (tab: WorkflowTab) =>
    `ui-transition px-3 py-1.5 text-[13px] font-medium cursor-pointer border-0 border-b-2 whitespace-nowrap bg-transparent ${
      activeTab === tab
        ? 'border-[var(--accent)] text-[var(--fg)]'
        : 'border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
    }`;

  return (
    <div className="border-t border-[var(--border)] bg-[var(--bg)]/40">
      {/* Compact collapsed footer bar */}
      <div className="px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => setWorkflowOpen((v) => !v)}
          aria-expanded={workflowOpen}
          aria-controls={workflowPanelId}
          className="ui-transition inline-flex items-center gap-2 px-1 py-1 text-[13px] font-medium text-[var(--fg)] hover:text-[var(--accent)] cursor-pointer border-0 bg-transparent"
        >
          <ChevronRight
            className={`w-3.5 h-3.5 text-[var(--muted)] ui-transition ${workflowOpen ? 'rotate-90' : ''}`}
            aria-hidden="true"
          />
          <span>{tr(locale, 'Predict · Run · Explain', '预测 · 运行 · 解释')}</span>
          <span className="inline-flex items-center gap-1 ml-1" aria-hidden="true">
            <span
              className={`w-1.5 h-1.5 rounded-full ${hasPrediction ? 'bg-[var(--plot-3)]' : 'bg-[var(--border-strong)]'}`}
              title={tr(locale, 'Prediction recorded', '已记录预测')}
            />
            <span
              className={`w-1.5 h-1.5 rounded-full ${hasBaseline ? 'bg-[var(--plot-3)]' : 'bg-[var(--border-strong)]'}`}
              title={tr(locale, 'Baseline captured', '已保存基线')}
            />
            <span
              className={`w-1.5 h-1.5 rounded-full ${hasExplanation ? 'bg-[var(--plot-3)]' : 'bg-[var(--border-strong)]'}`}
              title={tr(locale, 'Explanation recorded', '已记录解释')}
            />
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-3 text-[13px]">
          {!hideProvenance && <ProvenanceNote kind={spec.provenance} />}
          {hasTable && (
            <button
              type="button"
              onClick={() => setTableOpen((v) => !v)}
              aria-expanded={tableOpen}
              aria-controls={tablePanelId}
              className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] text-[13px] font-medium cursor-pointer whitespace-nowrap"
            >
              <Table2 className="w-3.5 h-3.5 text-[var(--muted)]" aria-hidden="true" />
              <span>
                {tableOpen
                  ? tr(locale, 'Hide data table', '收起数据表')
                  : tr(locale, 'View data table', '查看数据表')}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible accessible HTML data table for canvas graphics */}
      {hasTable && tableColumns && tableRows && (
        <div id={tablePanelId} className="atlas-accordion-panel" data-open={tableOpen ? 'true' : 'false'}>
          <div>
            <div className="px-4 sm:px-5 pb-4 pt-1">
              <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] atlas-thin-scroll">
                <table
                  className="w-full border-collapse text-[13px] tabular-nums"
                  aria-label={tableCaption || tr(locale, `${spec.labTitle} data table`, `${spec.labTitle} 数据表`)}
                >
                  <caption className="text-left px-3.5 py-2 text-[13px] text-[var(--muted)] border-b border-[var(--border)] bg-[var(--bg)]/60">
                    {tableCaption || tr(locale, `${spec.labTitle} data summary`, `${spec.labTitle} 数据摘要`)}
                  </caption>
                  <thead>
                    <tr className="bg-[var(--bg)]/40">
                      {tableColumns.map((col, idx) => (
                        <th
                          key={`${col}-${idx}`}
                          scope="col"
                          className="px-3.5 py-2 text-left font-medium text-[var(--muted)] border-b border-[var(--border)] whitespace-nowrap"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className="border-b last:border-b-0 border-[var(--border)]/70 even:bg-[var(--bg)]/30"
                      >
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3.5 py-1.5 font-mono text-[13px] text-[var(--fg)] whitespace-nowrap"
                          >
                            {typeof cell === 'number' && !Number.isInteger(cell)
                              ? Math.abs(cell) < 1e-3 && cell !== 0
                                ? cell.toExponential(2)
                                : cell.toFixed(4)
                              : String(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Predict -> Run -> Explain workflow */}
      <div
        id={workflowPanelId}
        className="atlas-accordion-panel"
        data-open={workflowOpen ? 'true' : 'false'}
      >
        <div>
          <div className="border-t border-[var(--border)] bg-[var(--surface)]/50">
            <div className="px-4 sm:px-5 pt-2 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
              <div
                className="flex items-center gap-1"
                role="tablist"
                aria-label={tr(locale, 'Scientific lab workflow', '科学实验流程')}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'predict'}
                  onClick={() => setActiveTab('predict')}
                  className={tabBtnClass('predict')}
                >
                  {tr(locale, '1. Predict', '1. 预测')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'run'}
                  onClick={() => setActiveTab('run')}
                  className={tabBtnClass('run')}
                >
                  {tr(locale, '2. Run & compare', '2. 运行与对比')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'explain'}
                  onClick={() => setActiveTab('explain')}
                  className={tabBtnClass('explain')}
                >
                  {tr(locale, '3. Explain', '3. 解释')}
                </button>
              </div>
              <span className="text-[13px] text-[var(--muted)] pb-1.5">
                {spec.provenanceNote && <MathText text={spec.provenanceNote} />}
              </span>
            </div>

            <div className="px-4 sm:px-5 py-4 space-y-4 text-[13px]">
              {/* PREDICT */}
              {activeTab === 'predict' && (
                <div className="space-y-3.5 max-w-[70ch]">
                  <p className="text-[14px] text-[var(--fg)] font-medium m-0 leading-relaxed">
                    <MathText text={spec.predictQuestion} />
                  </p>

                  <div
                    className="space-y-2"
                    role="radiogroup"
                    aria-label={tr(locale, 'Prediction hypothesis options', '预测假设选项')}
                  >
                    {spec.predictOptions.map((opt, idx) => {
                      const checked = workspace.predictionChoice === opt;
                      return (
                        <label
                          key={idx}
                          className={`ui-transition flex items-start gap-2.5 px-3 py-2 rounded-lg border cursor-pointer leading-relaxed ${
                            checked
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--fg)]'
                              : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]'
                          }`}
                        >
                          <input
                            type="radio"
                            name={radioName}
                            checked={checked}
                            onChange={() => updateLabWorkspace(labId, { predictionChoice: opt })}
                            className="mt-1 shrink-0"
                          />
                          <span>
                            <MathText text={opt} />
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-[var(--muted)] font-medium">
                      {tr(
                        locale,
                        'Your falsifiable prediction (saved locally)',
                        '你的可证伪预测（本地自动保存）'
                      )}
                    </span>
                    <textarea
                      rows={2}
                      value={workspace.prediction ?? ''}
                      onChange={(e) => updateLabWorkspace(labId, { prediction: e.target.value })}
                      placeholder={tr(
                        locale,
                        'Write which metric moves first and why before adjusting the controls.',
                        '在调整参数前，先写下哪个指标会先变化以及原因。'
                      )}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[13px] text-[var(--fg)] leading-relaxed resize-y"
                    />
                  </label>
                </div>
              )}

              {/* RUN & COMPARE */}
              {activeTab === 'run' && (
                <div className="space-y-4">
                  {/* Seed + Experiment Presets */}
                  {(onSeedChange || (presets && presets.length > 0)) && (
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      {onSeedChange && (
                        <div className="space-y-1.5">
                          <div className="text-[var(--muted)] font-medium">
                            {tr(locale, 'Fixed seed', '固定随机种子')}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {SEED_PRESETS.map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => handleSeedUpdate(s)}
                                className={`ui-transition px-2.5 py-1 rounded-md border text-[13px] font-mono tabular-nums cursor-pointer ${
                                  seed === s
                                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)] font-medium'
                                    : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]'
                                }`}
                              >
                                {s}
                              </button>
                            ))}
                            <input
                              type="number"
                              min={0}
                              max={99999}
                              step={1}
                              value={seed ?? 42}
                              onChange={(e) => handleSeedUpdate(parseInt(e.target.value, 10))}
                              aria-label={tr(locale, 'Custom fixed seed', '自定义固定随机种子')}
                              className="w-20 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[13px] font-mono tabular-nums text-[var(--fg)]"
                            />
                          </div>
                        </div>
                      )}

                      {presets && presets.length > 0 && (
                        <div className="space-y-1.5 flex-1 min-w-[240px]">
                          <div className="text-[var(--muted)] font-medium">
                            {tr(locale, 'Experiment presets', '实验预设')}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {presets.map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => handleRestore(preset.values)}
                                className="ui-transition px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-elevated)] text-left text-[13px] text-[var(--fg)] cursor-pointer"
                              >
                                <span className="text-[var(--muted)] mr-1.5 font-medium">
                                  {PRESET_KIND_LABEL[preset.kind][locale]}
                                  {tr(locale, ': ', '：')}
                                </span>
                                <span>{preset.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Capture baseline & save config */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSetBaseline}
                      className="ui-transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
                    >
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      {hasBaseline
                        ? tr(locale, 'Update baseline', '更新基线')
                        : tr(locale, 'Set baseline', '设为基线')}
                    </button>

                    {hasBaseline && (
                      <button
                        type="button"
                        onClick={handleClearBaseline}
                        className="ui-transition px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)] text-[13px] cursor-pointer"
                      >
                        {tr(locale, 'Clear baseline', '清除基线')}
                      </button>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                      <input
                        type="text"
                        value={configLabel}
                        onChange={(e) => setConfigLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveConfig();
                        }}
                        placeholder={tr(
                          locale,
                          `Config name (${savedConfigs.length}/${MAX_SAVED_CONFIGS})`,
                          `配置名称（${savedConfigs.length}/${MAX_SAVED_CONFIGS}）`
                        )}
                        aria-label={tr(locale, 'Snapshot configuration name', '快照配置名称')}
                        className="w-44 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] text-[var(--fg)]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveConfig}
                        className="ui-transition px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] text-[13px] font-medium cursor-pointer whitespace-nowrap"
                      >
                        {tr(locale, 'Save config', '保存配置')}
                      </button>
                    </div>
                  </div>

                  {/* Baseline vs Current comparison table */}
                  <div className="space-y-2">
                    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] atlas-thin-scroll">
                      <table
                        className="w-full border-collapse text-[13px] tabular-nums"
                        aria-label={tr(
                          locale,
                          'Baseline vs current experiment comparison',
                          '基线与当前实验对比'
                        )}
                      >
                        <thead>
                          <tr className="bg-[var(--surface)]">
                            <th
                              scope="col"
                              className="px-3.5 py-2 text-left font-medium text-[var(--muted)] border-b border-[var(--border)]"
                            >
                              {tr(locale, 'Metric', '指标')}
                            </th>
                            <th
                              scope="col"
                              className="px-3.5 py-2 text-left font-medium text-[var(--muted)] border-b border-[var(--border)]"
                            >
                              {tr(locale, 'Baseline', '基线')}
                            </th>
                            <th
                              scope="col"
                              className="px-3.5 py-2 text-left font-medium text-[var(--muted)] border-b border-[var(--border)]"
                            >
                              {tr(locale, 'Current', '当前')}
                            </th>
                            <th
                              scope="col"
                              className="px-3.5 py-2 text-left font-medium text-[var(--muted)] border-b border-[var(--border)]"
                            >
                              {tr(locale, 'Delta', '变化量')}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {diffRows.map((row) => (
                            <tr
                              key={row.key}
                              className="border-b last:border-b-0 border-[var(--border)]/70"
                            >
                              <td className="px-3.5 py-1.5 text-[var(--fg)] whitespace-nowrap">
                                {row.label}
                              </td>
                              <td className="px-3.5 py-1.5 font-mono text-[var(--muted)] whitespace-nowrap">
                                {row.baselineValue}
                              </td>
                              <td className="px-3.5 py-1.5 font-mono text-[var(--fg)] font-medium whitespace-nowrap">
                                {row.currentValue}
                              </td>
                              <td
                                className={`px-3.5 py-1.5 font-mono whitespace-nowrap ${
                                  row.changed ? 'text-[var(--plot-1)] font-medium' : 'text-[var(--muted)]'
                                }`}
                              >
                                {row.deltaLabel}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {hasBaseline && (
                      <p className="text-[13px] text-[var(--muted)] m-0 font-mono leading-relaxed">
                        {changedParams.length === 0
                          ? tr(
                              locale,
                              'Changed parameters: none (current configuration matches baseline).',
                              '变更参数：无（当前配置与基线一致）。'
                            )
                          : locale === 'zh'
                            ? `变更参数：${changedParams.map((p) => `${p.key}: ${p.from} → ${p.to}`).join('，')}`
                            : `Changed parameters: ${changedParams.map((p) => `${p.key}: ${p.from} -> ${p.to}`).join(', ')}`}
                      </p>
                    )}
                  </div>

                  {/* Saved snapshots list */}
                  {savedConfigs.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[var(--muted)] font-medium">
                        {tr(
                          locale,
                          `Saved configurations (${savedConfigs.length}/${MAX_SAVED_CONFIGS})`,
                          `已保存配置（${savedConfigs.length}/${MAX_SAVED_CONFIGS}）`
                        )}
                      </div>
                      <ul className="space-y-1.5 list-none p-0 m-0">
                        {savedConfigs.map((cfg) => (
                          <li
                            key={cfg.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-[13px] font-medium text-[var(--fg)]">
                                {cfg.label}
                              </div>
                              <div className="text-[13px] font-mono text-[var(--muted)] truncate">
                                {summarizeConfig(cfg.values, locale)}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {onRestoreConfig && (
                                <button
                                  type="button"
                                  onClick={() => handleRestore(cfg.values)}
                                  className="ui-transition inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] text-[13px] cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                                  {tr(locale, 'Restore', '恢复')}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteConfig(cfg.id)}
                                aria-label={tr(
                                  locale,
                                  `Delete saved config ${cfg.label}`,
                                  `删除已保存配置 ${cfg.label}`
                                )}
                                className="ui-transition p-1.5 rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--plot-2)] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* EXPLAIN */}
              {activeTab === 'explain' && (
                <div className="space-y-3.5 max-w-[70ch]">
                  <label className="block space-y-1.5">
                    <span className="text-[var(--muted)] font-medium">
                      {tr(
                        locale,
                        'Mechanism explanation (1 to 2 sentences linking cause and metric)',
                        '机制解释（1 至 2 句，关联原因与指标变化）'
                      )}
                    </span>
                    <textarea
                      rows={3}
                      value={workspace.explanation ?? ''}
                      onChange={(e) => updateLabWorkspace(labId, { explanation: e.target.value })}
                      placeholder={tr(
                        locale,
                        'Explain why the observed delta occurred in terms of the underlying equation or assumption.',
                        '结合底层公式或假设，解释为何出现观察到的指标变化。'
                      )}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[13px] text-[var(--fg)] leading-relaxed resize-y"
                    />
                  </label>

                  <div className="border border-[var(--border)] rounded-lg bg-[var(--bg)]/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowCanonical((v) => !v)}
                      aria-expanded={showCanonical}
                      aria-controls={canonicalId}
                      className="ui-transition w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left text-[13px] font-medium text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer border-0 bg-transparent"
                    >
                      <span>{tr(locale, 'Check canonical explanation', '查看标准解释')}</span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 text-[var(--muted)] ui-transition ${showCanonical ? 'rotate-90' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    <div
                      id={canonicalId}
                      className="atlas-accordion-panel"
                      data-open={showCanonical ? 'true' : 'false'}
                    >
                      <div>
                        <p className="px-3.5 py-2.5 m-0 border-t border-[var(--border)] text-[13px] text-[var(--fg)] leading-relaxed">
                          <MathText text={spec.canonicalCheck} />
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleExportLog}
                      className="ui-transition px-3 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
                    >
                      {tr(
                        locale,
                        'Export experiment to Research Log',
                        '导出实验至研究日志'
                      )}
                    </button>
                    {savedNotice && (
                      <span className="atlas-check-pop inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--plot-3)]">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        {savedNotice}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
