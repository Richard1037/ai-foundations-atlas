import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';
import {
  LabWorkflowPanel,
  ProvenanceNote,
  type LabExperimentPreset,
} from './LabWorkflow';

type DatasetKind = 'linear' | 'xor' | 'circles' | 'moons';
type ModelKind = 'logistic' | 'tree' | 'bagged';

interface Sample {
  x: number;
  y: number;
  label: 0 | 1;
}

interface TreeNode {
  leaf: boolean;
  prob: number;
  feature?: 0 | 1;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

function makeRng(seedInit: number) {
  let s = seedInit >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const randn = () => {
    let u = 0;
    let v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return { rand, randn };
}

function generateDataset(kind: DatasetKind, n: number, seed: number): Sample[] {
  const { rand, randn } = makeRng(seed);
  const out: Sample[] = [];
  for (let i = 0; i < n; i++) {
    const label: 0 | 1 = i % 2 === 0 ? 0 : 1;
    if (kind === 'linear') {
      const cx = label === 1 ? 0.55 : -0.55;
      const cy = label === 1 ? 0.45 : -0.45;
      out.push({ x: cx + randn() * 0.38, y: cy + randn() * 0.38, label });
    } else if (kind === 'xor') {
      const q = Math.floor(rand() * 4);
      const cx = q === 0 || q === 2 ? 0.58 : -0.58;
      const cy = q === 0 || q === 1 ? 0.58 : -0.58;
      const yLabel: 0 | 1 = cx * cy > 0 ? 1 : 0;
      out.push({ x: cx + randn() * 0.25, y: cy + randn() * 0.25, label: yLabel });
    } else if (kind === 'circles') {
      const r = (label === 1 ? 0.42 : 0.88) + randn() * 0.08;
      const theta = rand() * Math.PI * 2;
      out.push({ x: r * Math.cos(theta), y: r * Math.sin(theta), label });
    } else {
      // moons
      const t = rand() * Math.PI;
      if (label === 0) {
        out.push({
          x: Math.cos(t) * 0.72 - 0.15 + randn() * 0.11,
          y: Math.sin(t) * 0.65 - 0.12 + randn() * 0.11,
          label: 0,
        });
      } else {
        out.push({
          x: 1 - Math.cos(t) * 0.72 - 0.55 + randn() * 0.11,
          y: 0.28 - Math.sin(t) * 0.65 + randn() * 0.11,
          label: 1,
        });
      }
    }
  }
  return out;
}

function trainLogistic(data: Sample[]) {
  let w0 = 0;
  let w1 = 0;
  let b = 0;
  const lr = 0.45;
  const reg = 0.01;
  for (let step = 0; step < 260; step++) {
    let gw0 = 0;
    let gw1 = 0;
    let gb = 0;
    for (const s of data) {
      const z = Math.max(-25, Math.min(25, w0 * s.x + w1 * s.y + b));
      const p = 1 / (1 + Math.exp(-z));
      const err = p - s.label;
      gw0 += err * s.x;
      gw1 += err * s.y;
      gb += err;
    }
    const n = data.length;
    w0 -= lr * (gw0 / n + reg * w0);
    w1 -= lr * (gw1 / n + reg * w1);
    b -= lr * (gb / n);
  }
  return (x: number, y: number) => 1 / (1 + Math.exp(-Math.max(-25, Math.min(25, w0 * x + w1 * y + b))));
}

function gini(p: number): number {
  return 1 - p * p - (1 - p) * (1 - p);
}

function buildTree(data: Sample[], depth: number, maxDepth: number): TreeNode {
  const n = data.length;
  const pos = data.reduce((a, s) => a + s.label, 0);
  const prob = n === 0 ? 0.5 : pos / n;
  if (depth >= maxDepth || n <= 4 || pos === 0 || pos === n) {
    return { leaf: true, prob };
  }

  let bestScore = Infinity;
  let bestFeat: 0 | 1 = 0;
  let bestThresh = 0;
  let bestLeft: Sample[] = [];
  let bestRight: Sample[] = [];

  for (const feat of [0, 1] as const) {
    const vals = data.map((s) => (feat === 0 ? s.x : s.y)).sort((a, b) => a - b);
    const step = Math.max(1, Math.floor(vals.length / 18));
    for (let i = 0; i < vals.length - 1; i += step) {
      const t = 0.5 * (vals[i] + vals[i + 1]);
      const left: Sample[] = [];
      const right: Sample[] = [];
      let pl = 0;
      let pr = 0;
      for (const s of data) {
        if ((feat === 0 ? s.x : s.y) <= t) {
          left.push(s);
          pl += s.label;
        } else {
          right.push(s);
          pr += s.label;
        }
      }
      if (left.length === 0 || right.length === 0) continue;
      const score =
        (left.length * gini(pl / left.length) + right.length * gini(pr / right.length)) / n;
      if (score < bestScore) {
        bestScore = score;
        bestFeat = feat;
        bestThresh = t;
        bestLeft = left;
        bestRight = right;
      }
    }
  }

  if (bestLeft.length === 0 || bestRight.length === 0) {
    return { leaf: true, prob };
  }

  return {
    leaf: false,
    prob,
    feature: bestFeat,
    threshold: bestThresh,
    left: buildTree(bestLeft, depth + 1, maxDepth),
    right: buildTree(bestRight, depth + 1, maxDepth),
  };
}

function evalTree(node: TreeNode, x: number, y: number): number {
  if (node.leaf) return node.prob;
  const val = node.feature === 0 ? x : y;
  return val <= (node.threshold ?? 0)
    ? evalTree(node.left!, x, y)
    : evalTree(node.right!, x, y);
}

function buildBaggedTrees(data: Sample[], maxDepth: number, numTrees: number, seed: number) {
  const { rand } = makeRng(seed + 91);
  const trees: TreeNode[] = [];
  for (let t = 0; t < numTrees; t++) {
    const boot: Sample[] = [];
    for (let i = 0; i < data.length; i++) {
      boot.push(data[Math.floor(rand() * data.length)]);
    }
    trees.push(buildTree(boot, 0, maxDepth));
  }
  return (x: number, y: number) => {
    let sum = 0;
    for (const tr of trees) sum += evalTree(tr, x, y);
    return sum / trees.length;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  if (h.length === 3) {
    return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
  }
  return [parseInt(h.slice(0, 2), 16) || 88, parseInt(h.slice(2, 4), 16) || 166, parseInt(h.slice(4, 6), 16) || 255];
}

export const InductiveBiasLab: React.FC = () => {
  const { locale } = useLocale();
  const isZh = locale === 'zh';
  const t = useCallback(<T,>(en: T, zh: T): T => (isZh ? zh : en), [isZh]);
  const colors = useThemeColors();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [dataset, setDataset] = useState<DatasetKind>('xor');
  const [model, setModel] = useState<ModelKind>('tree');
  const [depth, setDepth] = useState(3);
  const [numTrees, setNumTrees] = useState(9);
  const [seed, setSeed] = useState(13);

  const trainData = useMemo(() => generateDataset(dataset, 110, seed), [dataset, seed]);
  const valData = useMemo(() => generateDataset(dataset, 90, seed + 86), [dataset, seed]);

  const predict = useMemo(() => {
    if (model === 'logistic') return trainLogistic(trainData);
    if (model === 'tree') {
      const root = buildTree(trainData, 0, depth);
      return (x: number, y: number) => evalTree(root, x, y);
    }
    return buildBaggedTrees(trainData, depth, numTrees, 42);
  }, [model, trainData, depth, numTrees]);

  const trainAcc = useMemo(() => {
    const ok = trainData.filter((s) => (predict(s.x, s.y) >= 0.5 ? 1 : 0) === s.label).length;
    return ok / trainData.length;
  }, [trainData, predict]);

  const valAcc = useMemo(() => {
    const ok = valData.filter((s) => (predict(s.x, s.y) >= 0.5 ? 1 : 0) === s.label).length;
    return ok / valData.length;
  }, [valData, predict]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const W = rect.width;
    const H = rect.height;
    const xMin = -1.35;
    const xMax = 1.35;
    const yMin = -1.35;
    const yMax = 1.35;

    const c0 = hexToRgb(colors.plot2);
    const c1 = hexToRgb(colors.plot1);
    const bgRgb = hexToRgb(colors.bg);

    // Draw decision boundary heatmap on coarse grid
    const grid = 52;
    const cw = W / grid;
    const ch = H / grid;
    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const x = xMin + ((gx + 0.5) / grid) * (xMax - xMin);
        const y = yMax - ((gy + 0.5) / grid) * (yMax - yMin);
        const p = predict(x, y);
        const target = p >= 0.5 ? c1 : c0;
        const alpha = Math.abs(p - 0.5) * 0.55 + 0.08;
        const r = Math.round(bgRgb[0] * (1 - alpha) + target[0] * alpha);
        const g = Math.round(bgRgb[1] * (1 - alpha) + target[1] * alpha);
        const b = Math.round(bgRgb[2] * (1 - alpha) + target[2] * alpha);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(gx * cw, gy * ch, cw + 0.8, ch + 0.8);
      }
    }

    const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const toY = (y: number) => ((yMax - y) / (yMax - yMin)) * H;

    // Training samples (filled circles)
    for (const s of trainData) {
      ctx.fillStyle = s.label === 1 ? colors.plot1 : colors.plot2;
      ctx.strokeStyle = colors.bg;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(toX(s.x), toY(s.y), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Legend
    ctx.fillStyle = colors.bg;
    ctx.fillRect(8, 8, 172, 24);
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, 172, 24);
    ctx.font = '12px Inter, sans-serif';
    ctx.fillStyle = colors.plot1;
    ctx.fillText(isZh ? '● 类别 1' : '● Class 1', 16, 24);
    ctx.fillStyle = colors.plot2;
    ctx.fillText(isZh ? '● 类别 0' : '● Class 0', 96, 24);
  }, [colors, isZh, predict, trainData]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const segBtn = (active: boolean) =>
    `ui-transition px-2.5 sm:px-3 py-1.5 text-[13px] font-medium cursor-pointer border-0 ${
      active
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'bg-transparent text-[var(--muted)] hover:text-[var(--fg)]'
    }`;

  const presets: LabExperimentPreset[] = useMemo(
    () => [
      {
        label: isZh ? 'Bagging 集成树（d=6，M=17，XOR）' : 'Bagged trees (d=6, M=17, XOR)',
        kind: 'controlled',
        values: { dataset: 'xor', model: 'bagged', depth: 6, numTrees: 17, seed: 13 },
      },
      {
        label: isZh ? '单棵决策树（d=6，XOR）' : 'Single tree (d=6, XOR)',
        kind: 'equal-budget',
        values: { dataset: 'xor', model: 'tree', depth: 6, numTrees: 9, seed: 13 },
      },
      {
        label: isZh ? 'XOR 上的逻辑回归' : 'Logistic on XOR',
        kind: 'counterexample',
        values: { dataset: 'xor', model: 'logistic', depth: 3, numTrees: 9, seed: 13 },
      },
    ],
    [isZh]
  );

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (
      values.dataset === 'linear' ||
      values.dataset === 'xor' ||
      values.dataset === 'circles' ||
      values.dataset === 'moons'
    ) {
      setDataset(values.dataset);
    }
    if (values.model === 'logistic' || values.model === 'tree' || values.model === 'bagged') {
      setModel(values.model);
    }
    if (typeof values.depth === 'number') setDepth(Math.max(1, Math.min(6, Math.round(values.depth))));
    if (typeof values.numTrees === 'number') setNumTrees(Math.max(3, Math.min(17, Math.round(values.numTrees))));
    if (typeof values.seed === 'number') setSeed(values.seed);
  }, []);

  const configSnapshot = useMemo(
    () => ({ dataset, model, depth, numTrees, seed }),
    [dataset, model, depth, numTrees, seed]
  );

  const currentMetrics = useMemo(
    () => [
      { key: 'train_acc', label: isZh ? '训练准确率' : 'Train acc', value: `${(trainAcc * 100).toFixed(1)}%` },
      { key: 'val_acc', label: isZh ? '验证准确率' : 'Val acc', value: `${(valAcc * 100).toFixed(1)}%` },
      { key: 'gap', label: isZh ? '泛化差值' : 'Train-Val gap', value: `${((trainAcc - valAcc) * 100).toFixed(1)}%` },
    ],
    [isZh, trainAcc, valAcc]
  );

  const tableRows = useMemo(() => {
    const score = (fn: (x: number, y: number) => number, rows: Sample[]) =>
      (rows.filter((s) => (fn(s.x, s.y) >= 0.5 ? 1 : 0) === s.label).length / rows.length) * 100;
    const logFn = trainLogistic(trainData);
    const treeRoot = buildTree(trainData, 0, depth);
    const treeFn = (x: number, y: number) => evalTree(treeRoot, x, y);
    const bagFn = buildBaggedTrees(trainData, depth, numTrees, 42);
    const rows: Array<Array<string | number>> = [
      [isZh ? '逻辑回归' : 'Logistic', `${score(logFn, trainData).toFixed(1)}%`, `${score(logFn, valData).toFixed(1)}%`, `${(score(logFn, trainData) - score(logFn, valData)).toFixed(1)} pp`],
      [isZh ? `决策树 (d=${depth})` : `Decision tree (d=${depth})`, `${score(treeFn, trainData).toFixed(1)}%`, `${score(treeFn, valData).toFixed(1)}%`, `${(score(treeFn, trainData) - score(treeFn, valData)).toFixed(1)} pp`],
      [isZh ? `Bagging 集成 (d=${depth}, M=${numTrees})` : `Bagged (d=${depth}, M=${numTrees})`, `${score(bagFn, trainData).toFixed(1)}%`, `${score(bagFn, valData).toFixed(1)}%`, `${(score(bagFn, trainData) - score(bagFn, valData)).toFixed(1)} pp`],
    ];
    return rows;
  }, [isZh, trainData, valData, depth, numTrees]);

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] space-y-1">
        <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
          {t(
            'Interactive Lab: Inductive Bias & Decision Geometry',
            '交互实验：归纳偏置与决策边界几何'
          )}
        </h3>
        <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed">
          {t('Active rule:', '当前规则：')}{' '}
          {model === 'logistic' ? (
            <InlineMath tex="\hat{y}(x) = \sigma(w^\top x + b)" />
          ) : model === 'tree' ? (
            <InlineMath tex="G(p) = 2p(1 - p), \; d_{\max} \in [1, 6]" />
          ) : (
            <InlineMath tex="\hat{p}(x) = \tfrac{1}{M}\sum_{m=1}^{M} f_m(x)" />
          )}
        </p>
      </div>

      {/* Connected segmented selectors */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden"
          role="group"
          aria-label={t('Dataset geometry', '数据几何形状')}
        >
          {([
            ['linear', t('Linear', '线性')],
            ['xor', 'XOR'],
            ['circles', t('Circles', '同心圆')],
            ['moons', t('Moons', '双月牙')],
          ] as const).map(([kind, label]) => (
            <button key={kind} type="button" onClick={() => setDataset(kind)} className={segBtn(dataset === kind)}>
              {label}
            </button>
          ))}
        </div>

        <div
          className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden"
          role="group"
          aria-label={t('Model family', '模型族')}
        >
          {([
            ['logistic', t('Logistic', '逻辑回归')],
            ['tree', t('Decision tree', '决策树')],
            ['bagged', t('Bagged ensemble', 'Bagging 集成')],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setModel(id)} className={segBtn(model === id)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {model !== 'logistic' && (
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
          <label className="space-y-1.5 block">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">
                {t('Max tree depth', '最大树深')} (<InlineMath tex="d_{\max}" />)
              </span>
              <span className="font-mono tabular-nums text-[var(--fg)]">{depth}</span>
            </div>
            <input type="range" min="1" max="6" step="1" value={depth} onChange={(e) => setDepth(parseInt(e.target.value, 10))} className="w-full" />
          </label>
          {model === 'bagged' && (
            <label className="space-y-1.5 block">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">
                  {t('Ensemble trees', '集成树数量')} (<InlineMath tex="M" />)
                </span>
                <span className="font-mono tabular-nums text-[var(--fg)]">{numTrees}</span>
              </div>
              <input type="range" min="3" max="17" step="2" value={numTrees} onChange={(e) => setNumTrees(parseInt(e.target.value, 10))} className="w-full" />
            </label>
          )}
        </div>
      )}

      <div className="p-4 sm:p-5">
        <canvas ref={canvasRef} className="w-full h-72 rounded-lg border border-[var(--border)] block" />
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums text-[var(--muted)]">
          <span>{t('Train acc:', '训练准确率：')} <strong className="text-[var(--plot-3)]">{(trainAcc * 100).toFixed(1)}%</strong></span>
          <span>{t('Val acc:', '验证准确率：')} <strong className="text-[var(--fg)]">{(valAcc * 100).toFixed(1)}%</strong></span>
          <span>{t('Gap:', '泛化差值：')} <strong className="text-[var(--plot-4)]">{((trainAcc - valAcc) * 100).toFixed(1)}%</strong></span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[var(--muted)] font-medium">
            {model === 'logistic' && dataset !== 'linear'
              ? t(
                  'Single linear cut cannot separate non-linear structure',
                  '单一线性超平面无法划分非线性结构'
                )
              : model === 'tree' && depth >= 5
                ? t(
                    'Deep single tree memorizes noisy pockets (try Bagging)',
                    '过深的单棵树会记忆噪声局部区域（可尝试 Bagging）'
                  )
                : model === 'bagged'
                  ? t(
                      'Bootstrap averaging smooths axis-aligned variance',
                      '自助采样平均可平滑轴对齐分裂带来的方差'
                    )
                  : t(
                      'Inductive bias matches dataset geometry',
                      '归纳偏置与数据几何结构相匹配'
                    )}
          </span>
          <ProvenanceNote kind="computed" note={isZh ? `种子 ${seed}` : `Seed ${seed}`} />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-1-3"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        presets={presets}
        currentMetrics={currentMetrics}
        seed={seed}
        onSeedChange={setSeed}
        tableCaption={
          isZh
            ? `${dataset.toUpperCase()} 上的模型族对比（seed=${seed}，depth=${depth}，M=${numTrees}）`
            : `Model family comparison on ${dataset.toUpperCase()} (seed=${seed}, depth=${depth}, M=${numTrees})`
        }
        tableColumns={isZh ? ['模型族', '训练准确率', '验证准确率', '差值'] : ['Model family', 'Train acc', 'Val acc', 'Gap']}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
