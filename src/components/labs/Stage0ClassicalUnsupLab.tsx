import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';
import {
  fitDepthStumpTree,
  fitLinearSvm,
  fitPca2D,
  generateGeometryDataset,
  predictKnn,
  predictTree,
  runKmeans,
} from '../../lib/stage0Math';
import {
  LabWorkflowPanel,
  ProvenanceNote,
  type LabExperimentPreset,
} from './LabWorkflow';

type Family = 'knn' | 'svm' | 'tree' | 'kmeans' | 'pca';
type GeomKind = 'linear' | 'clusters' | 'rings';

function parseColor(raw: string): [number, number, number] {
  const c = raw.trim();
  if (c.startsWith('#')) {
    const h = c.slice(1);
    const full =
      h.length === 3
        ? h
            .split('')
            .map((ch) => ch + ch)
            .join('')
        : h;
    const n = parseInt(full, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const match = c.match(/\d+/g);
  if (match && match.length >= 3) {
    return [Number(match[0]), Number(match[1]), Number(match[2])];
  }
  return [99, 179, 255];
}

const SEEDS = [42, 7, 19] as const;

export const Stage0ClassicalUnsupLab: React.FC = () => {
  const { locale } = useLocale();
  const isZh = locale === 'zh';
  const t = useCallback(<T,>(en: T, zh: T): T => (isZh ? zh : en), [isZh]);
  const colors = useThemeColors();
  const mainRef = useRef<HTMLCanvasElement>(null);
  const sideRef = useRef<HTMLCanvasElement>(null);

  const [family, setFamily] = useState<Family>('knn');
  const [geom, setGeom] = useState<GeomKind>('rings');
  const [seed, setSeed] = useState<number>(42);
  const [kNeighbors, setKNeighbors] = useState<number>(5);
  const [svmLambda, setSvmLambda] = useState<number>(0.06);
  const [treeDepth, setTreeDepth] = useState<number>(3);
  const [kmeansK, setKmeansK] = useState<number>(3);
  const [kmeansIter, setKmeansIter] = useState<number>(6);
  const [showPcaDrop, setShowPcaDrop] = useState<boolean>(true);

  const dataset = useMemo(
    () => generateGeometryDataset(seed, geom, 120, 0.2),
    [seed, geom]
  );

  const trX = useMemo(() => dataset.train.map((s) => [s.x1, s.x2]), [dataset]);
  const trY = useMemo(() => dataset.train.map((s) => s.label), [dataset]);
  const allX = useMemo(
    () => [...dataset.train, ...dataset.val].map((s) => [s.x1, s.x2]),
    [dataset]
  );

  const svm = useMemo(
    () =>
      fitLinearSvm(
        trX,
        trY.map((v) => (v === 1 ? 1 : -1)),
        0.18,
        svmLambda,
        280
      ),
    [trX, trY, svmLambda]
  );

  const tree = useMemo(
    () => fitDepthStumpTree(trX, trY, treeDepth),
    [trX, trY, treeDepth]
  );

  const kmeans = useMemo(
    () => runKmeans(allX, kmeansK, seed + 5, 10),
    [allX, kmeansK, seed]
  );

  const pca = useMemo(() => fitPca2D(allX), [allX]);

  const predictSupervised = useCallback(
    (x1: number, x2: number) => {
      if (family === 'knn') return predictKnn(trX, trY, [x1, x2], kNeighbors);
      if (family === 'svm') {
        const s = svm.w[0] * x1 + svm.w[1] * x2 + svm.b;
        return s >= 0 ? 1 : 0;
      }
      return predictTree(tree, [x1, x2]);
    },
    [family, kNeighbors, svm, tree, trX, trY]
  );

  const supervisedMetrics = useMemo(() => {
    if (family === 'kmeans' || family === 'pca') return null;
    const score = (rows: typeof dataset.train) => {
      let ok = 0;
      for (const s of rows) {
        const p = predictSupervised(s.x1, s.x2);
        if ((p >= 0.5 ? 1 : 0) === s.label) ok += 1;
      }
      return rows.length > 0 ? ok / rows.length : 0;
    };
    return { trainAcc: score(dataset.train), valAcc: score(dataset.val) };
  }, [dataset, family, predictSupervised]);

  const activeKmeansSnap =
    kmeans.iterations[Math.min(kmeansIter - 1, kmeans.iterations.length - 1)] ??
    kmeans.iterations[0];

  const drawMain = useCallback(() => {
    const canvas = mainRef.current;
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
    const xMin = -2.2;
    const xMax = 2.2;
    const yMin = -2.2;
    const yMax = 2.2;
    const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const toY = (y: number) => ((yMax - y) / (yMax - yMin)) * H;

    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, W, H);

    const bgRgb = parseColor(colors.bg);
    const palette = [colors.plot1, colors.plot2, colors.plot3, colors.plot4, colors.muted];

    if (family === 'knn' || family === 'svm' || family === 'tree') {
      const c1 = parseColor(colors.plot1);
      const c0 = parseColor(colors.plot2);
      const grid = 44;
      const cw = W / grid;
      const ch = H / grid;
      for (let gy = 0; gy < grid; gy++) {
        for (let gx = 0; gx < grid; gx++) {
          const x1 = xMin + ((gx + 0.5) / grid) * (xMax - xMin);
          const x2 = yMax - ((gy + 0.5) / grid) * (yMax - yMin);
          let alpha = 0.24;
          let target = c1;
          if (family === 'svm') {
            const score = svm.w[0] * x1 + svm.w[1] * x2 + svm.b;
            target = score >= 0 ? c1 : c0;
            alpha = Math.min(0.38, Math.abs(score) * 0.16 + 0.06);
          } else {
            const p = predictSupervised(x1, x2);
            target = p >= 0.5 ? c1 : c0;
            alpha = Math.abs(p - 0.5) * 0.5 + 0.06;
          }
          const r = Math.round(bgRgb[0] * (1 - alpha) + target[0] * alpha);
          const g = Math.round(bgRgb[1] * (1 - alpha) + target[1] * alpha);
          const b = Math.round(bgRgb[2] * (1 - alpha) + target[2] * alpha);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(gx * cw, gy * ch, cw + 0.8, ch + 0.8);
        }
      }

      if (family === 'svm' && Math.abs(svm.w[1]) > 1e-4) {
        const drawLine = (offset: number, dash: number[], color: string, width: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.setLineDash(dash);
          ctx.beginPath();
          ctx.moveTo(toX(xMin), toY((offset - svm.w[0] * xMin - svm.b) / svm.w[1]));
          ctx.lineTo(toX(xMax), toY((offset - svm.w[0] * xMax - svm.b) / svm.w[1]));
          ctx.stroke();
          ctx.setLineDash([]);
        };
        drawLine(0, [], colors.fg, 2);
        drawLine(1, [4, 4], colors.muted, 1.2);
        drawLine(-1, [4, 4], colors.muted, 1.2);
      }

      for (const s of dataset.train) {
        ctx.beginPath();
        ctx.arc(toX(s.x1), toY(s.x2), 3.6, 0, Math.PI * 2);
        ctx.fillStyle = s.label === 1 ? colors.plot1 : colors.plot2;
        ctx.fill();
        ctx.strokeStyle = colors.bg;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      for (const s of dataset.val) {
        ctx.beginPath();
        ctx.arc(toX(s.x1), toY(s.x2), 4.4, 0, Math.PI * 2);
        ctx.fillStyle = colors.bg;
        ctx.fill();
        ctx.strokeStyle = s.label === 1 ? colors.plot1 : colors.plot2;
        ctx.lineWidth = 1.9;
        ctx.stroke();
      }
    } else if (family === 'kmeans' && activeKmeansSnap) {
      allX.forEach((pt, idx) => {
        const cluster = activeKmeansSnap.assignments[idx] ?? 0;
        ctx.beginPath();
        ctx.arc(toX(pt[0]), toY(pt[1]), 3.8, 0, Math.PI * 2);
        ctx.fillStyle = palette[cluster % palette.length];
        ctx.fill();
        ctx.strokeStyle = colors.bg;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      });
      activeKmeansSnap.centroids.forEach((c, ci) => {
        const cx = toX(c[0]);
        const cy = toY(c[1]);
        ctx.strokeStyle = colors.fg;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy - 6);
        ctx.lineTo(cx + 6, cy + 6);
        ctx.moveTo(cx + 6, cy - 6);
        ctx.lineTo(cx - 6, cy + 6);
        ctx.stroke();
        ctx.strokeStyle = palette[ci % palette.length];
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, cy, 9, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (family === 'pca') {
      const [v1x, v1y] = pca.components[0];
      const [v2x, v2y] = pca.components[1];
      const scale1 = 2 * Math.sqrt(Math.max(0.01, pca.eigenvalues[0]));
      const scale2 = 2 * Math.sqrt(Math.max(0.01, pca.eigenvalues[1]));

      // Reference axes
      ctx.strokeStyle = colors.borderStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(toX(xMin), toY(0));
      ctx.lineTo(toX(xMax), toY(0));
      ctx.moveTo(toX(0), toY(yMin));
      ctx.lineTo(toX(0), toY(yMax));
      ctx.stroke();

      // Principal span line
      ctx.strokeStyle = colors.plot1;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(toX(-3 * v1x), toY(-3 * v1y));
      ctx.lineTo(toX(3 * v1x), toY(3 * v1y));
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (showPcaDrop) {
        for (const [dx, dy] of pca.centered) {
          const score1 = dx * v1x + dy * v1y;
          ctx.strokeStyle = colors.plot4;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(toX(dx), toY(dy));
          ctx.lineTo(toX(score1 * v1x), toY(score1 * v1y));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      for (const [dx, dy] of pca.centered) {
        ctx.fillStyle = colors.fg;
        ctx.beginPath();
        ctx.arc(toX(dx), toY(dy), 3.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eigenvector arrows
      ctx.strokeStyle = colors.plot1;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(0));
      ctx.lineTo(toX(v1x * scale1), toY(v1y * scale1));
      ctx.stroke();

      ctx.strokeStyle = colors.plot4;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(0));
      ctx.lineTo(toX(v2x * scale2), toY(v2y * scale2));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillStyle = colors.plot1;
      ctx.fillText('PC1', toX(v1x * scale1) + 5, toY(v1y * scale1) - 4);
      ctx.fillStyle = colors.plot4;
      ctx.fillText('PC2', toX(v2x * scale2) + 5, toY(v2y * scale2) - 4);
    }
  }, [activeKmeansSnap, allX, colors, dataset, family, pca, predictSupervised, showPcaDrop, svm]);

  const drawSide = useCallback(() => {
    const canvas = sideRef.current;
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
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, W, H);

    const padL = 42;
    const padR = 16;
    const padT = 26;
    const padB = 34;
    const pw = Math.max(10, W - padL - padR);
    const ph = Math.max(10, H - padT - padB);

    ctx.strokeStyle = colors.borderStrong;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + ph);
    ctx.lineTo(padL + pw, padT + ph);
    ctx.stroke();

    if (family === 'kmeans') {
      const vals = kmeans.wcssHistory;
      const maxV = Math.max(1, ...vals);
      const tx = (i: number) => padL + (vals.length <= 1 ? 0 : (i / (vals.length - 1)) * pw);
      const ty = (v: number) => padT + ph - (v / maxV) * ph;

      ctx.strokeStyle = colors.plot3;
      ctx.lineWidth = 2;
      ctx.beginPath();
      vals.forEach((v, i) => {
        if (i === 0) ctx.moveTo(tx(i), ty(v));
        else ctx.lineTo(tx(i), ty(v));
      });
      ctx.stroke();

      const activeIdx = Math.min(kmeansIter - 1, vals.length - 1);
      ctx.fillStyle = colors.plot1;
      ctx.beginPath();
      ctx.arc(tx(activeIdx), ty(vals[activeIdx]), 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = colors.fg;
      ctx.font = '11.5px Inter, sans-serif';
      ctx.fillText(
        isZh ? 'K-means WCSS（单调不增）' : 'K-means WCSS (monotonic non-increasing)',
        padL,
        16
      );
      ctx.fillStyle = colors.muted;
      ctx.font = '10.5px JetBrains Mono, monospace';
      ctx.fillText(maxV.toFixed(0), 10, padT + 8);
      ctx.fillText(
        isZh ? `迭代 ${kmeansIter}/${vals.length}` : `Iter ${kmeansIter}/${vals.length}`,
        padL + pw / 2 - 28,
        H - 10
      );
    } else if (family === 'pca') {
      const [r1, r2] = pca.explainedVarianceRatio;
      const barW = pw * 0.28;
      const x1 = padL + pw * 0.16;
      const x2 = padL + pw * 0.56;
      ctx.fillStyle = colors.plot1;
      ctx.fillRect(x1, padT + ph * (1 - r1), barW, ph * r1);
      ctx.fillStyle = colors.plot4;
      ctx.fillRect(x2, padT + ph * (1 - r2), barW, ph * r2);

      ctx.fillStyle = colors.fg;
      ctx.font = '11.5px Inter, sans-serif';
      ctx.fillText(
        isZh ? '解释方差比（总和为 1.0）' : 'Explained variance ratio (sums to 1.0)',
        padL,
        16
      );
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(`PC1 ${(r1 * 100).toFixed(1)}%`, x1 - 4, H - 10);
      ctx.fillText(`PC2 ${(r2 * 100).toFixed(1)}%`, x2 - 4, H - 10);
    } else if (family === 'svm') {
      const vals = svm.lossHistory;
      const maxV = Math.max(0.5, ...vals);
      const tx = (i: number) => padL + (i / Math.max(1, vals.length - 1)) * pw;
      const ty = (v: number) => padT + ph - (Math.min(maxV, v) / maxV) * ph;
      ctx.strokeStyle = colors.plot2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      vals.forEach((v, i) => {
        if (i === 0) ctx.moveTo(tx(i), ty(v));
        else ctx.lineTo(tx(i), ty(v));
      });
      ctx.stroke();
      ctx.fillStyle = colors.fg;
      ctx.font = '11.5px Inter, sans-serif';
      ctx.fillText(
        isZh ? 'Hinge + L2 目标函数随次梯度步数变化' : 'Hinge + L2 objective vs. subgradient step',
        padL,
        16
      );
      ctx.fillStyle = colors.muted;
      ctx.font = '10.5px JetBrains Mono, monospace';
      ctx.fillText(maxV.toFixed(2), 8, padT + 8);
      ctx.fillText(
        isZh ? `第 1 → ${vals.length} 步` : `Step 1 → ${vals.length}`,
        padL + pw / 2 - 36,
        H - 10
      );
    } else {
      // Train vs Val accuracy bar chart for KNN / Decision Tree
      const trAcc = supervisedMetrics?.trainAcc ?? 0;
      const vaAcc = supervisedMetrics?.valAcc ?? 0;
      const barW = pw * 0.28;
      const x1 = padL + pw * 0.16;
      const x2 = padL + pw * 0.56;
      ctx.fillStyle = colors.plot3;
      ctx.fillRect(x1, padT + ph * (1 - trAcc), barW, ph * trAcc);
      ctx.fillStyle = colors.plot1;
      ctx.fillRect(x2, padT + ph * (1 - vaAcc), barW, ph * vaAcc);

      ctx.fillStyle = colors.fg;
      ctx.font = '11.5px Inter, sans-serif';
      ctx.fillText(
        isZh ? '训练集与验证集准确率对比' : 'Train vs. validation accuracy',
        padL,
        16
      );
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(
        isZh ? `训练 ${(trAcc * 100).toFixed(0)}%` : `Train ${(trAcc * 100).toFixed(0)}%`,
        x1 - 4,
        H - 10
      );
      ctx.fillText(
        isZh ? `验证 ${(vaAcc * 100).toFixed(0)}%` : `Val ${(vaAcc * 100).toFixed(0)}%`,
        x2,
        H - 10
      );
    }
  }, [colors, family, isZh, kmeans.wcssHistory, kmeansIter, pca.explainedVarianceRatio, supervisedMetrics, svm.lossHistory]);

  useEffect(() => {
    drawMain();
    drawSide();
    window.addEventListener('resize', drawMain);
    window.addEventListener('resize', drawSide);
    return () => {
      window.removeEventListener('resize', drawMain);
      window.removeEventListener('resize', drawSide);
    };
  }, [drawMain, drawSide]);

  const segBtn = (active: boolean) =>
    `ui-transition px-2.5 py-1.5 text-[13px] font-medium cursor-pointer border-0 ${
      active
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'bg-transparent text-[var(--muted)] hover:text-[var(--fg)]'
    }`;

  const presets = useMemo<LabExperimentPreset[]>(
    () => [
      {
        label: isZh ? '同心环上的 KNN（k=15）' : 'KNN k=15 on rings',
        kind: 'controlled',
        values: { family: 'knn', geom: 'rings', seed: 42, kNeighbors: 15, treeDepth: 3, svmLambda: 0.06 },
      },
      {
        label: isZh ? '同心环上的决策树（depth=3）' : 'Tree depth=3 on rings',
        kind: 'equal-budget',
        values: { family: 'tree', geom: 'rings', seed: 42, kNeighbors: 5, treeDepth: 3, svmLambda: 0.06 },
      },
      {
        label: isZh ? '同心环上的线性 SVM' : 'Linear SVM on rings',
        kind: 'counterexample',
        values: { family: 'svm', geom: 'rings', seed: 42, kNeighbors: 5, treeDepth: 3, svmLambda: 0.06 },
      },
    ],
    [isZh]
  );

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    if (
      values.family === 'knn' ||
      values.family === 'svm' ||
      values.family === 'tree' ||
      values.family === 'kmeans' ||
      values.family === 'pca'
    ) {
      setFamily(values.family);
    }
    if (values.geom === 'linear' || values.geom === 'clusters' || values.geom === 'rings') {
      setGeom(values.geom);
    }
    if (typeof values.seed === 'number') setSeed(values.seed);
    if (typeof values.kNeighbors === 'number') setKNeighbors(values.kNeighbors);
    if (typeof values.svmLambda === 'number') setSvmLambda(values.svmLambda);
    if (typeof values.treeDepth === 'number') setTreeDepth(values.treeDepth);
    if (typeof values.kmeansK === 'number') setKmeansK(values.kmeansK);
    if (typeof values.kmeansIter === 'number') setKmeansIter(values.kmeansIter);
    if (typeof values.showPcaDrop === 'boolean') setShowPcaDrop(values.showPcaDrop);
  }, []);

  const configSnapshot = useMemo(
    () => ({
      family,
      geom,
      seed,
      kNeighbors,
      svmLambda,
      treeDepth,
      kmeansK,
      kmeansIter,
      showPcaDrop,
    }),
    [family, geom, seed, kNeighbors, svmLambda, treeDepth, kmeansK, kmeansIter, showPcaDrop]
  );

  const currentMetrics = useMemo<Array<{ key: string; label: string; value: string | number }>>(() => {
    if (supervisedMetrics) {
      const base: Array<{ key: string; label: string; value: string | number }> = [
        { key: 'train_acc', label: isZh ? '训练准确率' : 'Train acc', value: `${(supervisedMetrics.trainAcc * 100).toFixed(1)}%` },
        { key: 'val_acc', label: isZh ? '验证准确率' : 'Val acc', value: `${(supervisedMetrics.valAcc * 100).toFixed(1)}%` },
      ];
      if (family === 'svm') {
        base.push({ key: 'margin', label: isZh ? '间隔 1/||w||' : 'Margin 1/||w||', value: Number(svm.margin.toFixed(4)) });
      }
      return base;
    }
    if (family === 'kmeans' && activeKmeansSnap) {
      return [
        { key: 'wcss_start', label: isZh ? 'WCSS 初始' : 'WCSS start', value: Number(kmeans.wcssHistory[0].toFixed(3)) },
        { key: 'wcss_cur', label: `WCSS (t=${kmeansIter})`, value: Number(activeKmeansSnap.wcss.toFixed(3)) },
      ];
    }
    return [
      { key: 'evr1', label: isZh ? 'PC1 方差比' : 'PC1 EVR', value: `${(pca.explainedVarianceRatio[0] * 100).toFixed(1)}%` },
      { key: 'evr2', label: isZh ? 'PC2 方差比' : 'PC2 EVR', value: `${(pca.explainedVarianceRatio[1] * 100).toFixed(1)}%` },
      { key: 'recon_mse', label: isZh ? '秩 1 MSE' : 'Rank-1 MSE', value: Number(pca.reconMse.toFixed(4)) },
    ];
  }, [activeKmeansSnap, family, isZh, kmeans.wcssHistory, kmeansIter, pca, supervisedMetrics, svm.margin]);

  const tableData = useMemo(() => {
    if (family === 'kmeans') {
      return {
        caption: isZh
          ? `K-means Lloyd WCSS 迭代轨迹（K=${kmeansK}，geom=${geom}，seed=${seed}）`
          : `K-means Lloyd WCSS trajectory (K=${kmeansK}, geom=${geom}, seed=${seed})`,
        columns: isZh ? ['迭代步', 'WCSS', '相对上步变化'] : ['Iteration', 'WCSS', 'Delta vs. prev'],
        rows: kmeans.wcssHistory.map((wcss, i) => [
          i + 1,
          wcss,
          i === 0 ? 0 : wcss - kmeans.wcssHistory[i - 1],
        ]),
      };
    }
    if (family === 'pca') {
      return {
        caption: isZh
          ? `二维 PCA 特征分解（geom=${geom}，seed=${seed}）`
          : `2D PCA eigen-decomposition (geom=${geom}, seed=${seed})`,
        columns: isZh ? ['主成分', '特征值', '解释方差比 (%)', '秩 1 MSE'] : ['Component', 'Eigenvalue', 'EVR (%)', 'Rank-1 MSE'],
        rows: [
          ['PC1', pca.eigenvalues[0], Number((pca.explainedVarianceRatio[0] * 100).toFixed(2)), pca.reconMse],
          ['PC2', pca.eigenvalues[1], Number((pca.explainedVarianceRatio[1] * 100).toFixed(2)), 0],
        ],
      };
    }
    if (family === 'svm') {
      const n = svm.lossHistory.length;
      const idxs = Array.from(
        new Set(Array.from({ length: Math.min(8, n) }, (_, k) => Math.round((k * (n - 1)) / Math.max(1, Math.min(8, n) - 1))))
      );
      return {
        caption: isZh
          ? `线性 SVM hinge+L2 目标函数检查点（lambda=${svmLambda.toFixed(2)}，seed=${seed}）`
          : `Linear SVM hinge+L2 objective checkpoints (lambda=${svmLambda.toFixed(2)}, seed=${seed})`,
        columns: isZh ? ['步数', '目标值'] : ['Step', 'Objective'],
        rows: idxs.map((i) => [i + 1, svm.lossHistory[i] ?? 0]),
      };
    }
    return {
      caption: isZh
        ? `${family.toUpperCase()} 验证集预测结果（geom=${geom}，seed=${seed}）`
        : `Validation predictions for ${family.toUpperCase()} (geom=${geom}, seed=${seed})`,
      columns: isZh ? ['序号', 'x1', 'x2', '真实标签', '得分', '是否正确'] : ['Idx', 'x1', 'x2', 'True', 'Score', 'Correct'],
      rows: dataset.val.slice(0, 8).map((s, i) => {
        const p = predictSupervised(s.x1, s.x2);
        const ok = (p >= 0.5 ? 1 : 0) === s.label;
        return [i + 1, s.x1, s.x2, s.label, p, isZh ? (ok ? '是' : '否') : ok ? 'yes' : 'no'];
      }),
    };
  }, [dataset.val, family, geom, isZh, kmeans.wcssHistory, kmeansK, pca, predictSupervised, seed, svm.lossHistory, svmLambda]);

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] space-y-1">
        <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
          {t(
            'Interactive Lab: Classical Model Families, K-means & PCA',
            '交互实验：经典模型族、K-means 与 PCA'
          )}
        </h3>
        <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed">
          {family === 'knn' &&
            t(
              'Non-parametric local majority vote across nearest training neighbors.',
              '基于最近训练邻居的非参数局部多数投票。'
            )}
          {family === 'svm' && (
            <>
              {t('Hinge margin objective:', 'Hinge 间隔目标函数：')}{' '}
              <InlineMath tex="\tfrac{1}{N}\sum \max(0, 1 - y_i(w^\top x_i + b)) + \tfrac{\lambda}{2}\|w\|^2" />
            </>
          )}
          {family === 'tree' && (
            <>
              {t('Greedy axis-aligned Gini splits:', '贪心轴对齐基尼分裂：')}{' '}
              <InlineMath tex="G(p) = 2p(1-p)" />
            </>
          )}
          {family === 'kmeans' &&
            t(
              'Alternating assignment and mean updates reducing within-cluster sum of squares (WCSS).',
              '交替执行簇分配与均值更新，不断降低簇内平方和（WCSS）。'
            )}
          {family === 'pca' && (
            <>
              {isZh ? (
                <>
                  中心化协方差矩阵的精确对称特征分解：秩 1 重建 MSE 等于 <InlineMath tex="\lambda_2" />。
                </>
              ) : (
                <>
                  Exact symmetric eigen-decomposition of centered covariance: rank-1 MSE equals <InlineMath tex="\lambda_2" />.
                </>
              )}
            </>
          )}
        </p>
      </div>

      <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden"
          role="group"
          aria-label={t('Algorithm family', '算法族')}
        >
          {([
            ['knn', 'KNN'],
            ['svm', t('Linear SVM', '线性 SVM')],
            ['tree', t('Tree', '决策树')],
            ['kmeans', 'K-means'],
            ['pca', 'PCA'],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setFamily(id)} className={segBtn(family === id)}>
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden"
            role="group"
            aria-label={t('Geometry', '数据几何结构')}
          >
            {([
              ['linear', t('Linear', '线性')],
              ['clusters', t('Clusters', '聚簇')],
              ['rings', t('Rings', '同心环')],
            ] as const).map(([g, label]) => (
              <button key={g} type="button" onClick={() => setGeom(g)} className={segBtn(geom === g)}>
                {label}
              </button>
            ))}
          </div>

          <div
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden"
            role="group"
            aria-label={t('Fixed seed', '固定随机种子')}
          >
            {SEEDS.map((s) => (
              <button key={s} type="button" onClick={() => setSeed(s)} className={segBtn(seed === s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
        {family === 'knn' && (
          <label className="space-y-1.5 block">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">
                {t('Neighbors', '邻居数')} (<InlineMath tex="k" />)
              </span>
              <span className="font-mono tabular-nums text-[var(--fg)]">{kNeighbors}</span>
            </div>
            <input
              type="range"
              min="1"
              max="15"
              step="2"
              value={kNeighbors}
              onChange={(e) => setKNeighbors(parseInt(e.target.value, 10))}
              className="w-full"
            />
          </label>
        )}

        {family === 'svm' && (
          <label className="space-y-1.5 block">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">
                {t('Regularization', '正则化系数')} (<InlineMath tex="\lambda" />)
              </span>
              <span className="font-mono tabular-nums text-[var(--fg)]">{svmLambda.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.01"
              max="0.40"
              step="0.01"
              value={svmLambda}
              onChange={(e) => setSvmLambda(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
        )}

        {family === 'tree' && (
          <label className="space-y-1.5 block">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">
                {t('Max depth', '最大深度')} (<InlineMath tex="d_{\max}" />)
              </span>
              <span className="font-mono tabular-nums text-[var(--fg)]">{treeDepth}</span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              step="1"
              value={treeDepth}
              onChange={(e) => setTreeDepth(parseInt(e.target.value, 10))}
              className="w-full"
            />
          </label>
        )}

        {family === 'kmeans' && (
          <>
            <label className="space-y-1.5 block">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">
                  {t('Clusters', '簇数')} (<InlineMath tex="K" />)
                </span>
                <span className="font-mono tabular-nums text-[var(--fg)]">{kmeansK}</span>
              </div>
              <input
                type="range"
                min="2"
                max="5"
                step="1"
                value={kmeansK}
                onChange={(e) => setKmeansK(parseInt(e.target.value, 10))}
                className="w-full"
              />
            </label>
            <label className="space-y-1.5 block">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">{t('Lloyd iteration', 'Lloyd 迭代步数')}</span>
                <span className="font-mono tabular-nums text-[var(--fg)]">{kmeansIter}</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                step="1"
                value={kmeansIter}
                onChange={(e) => setKmeansIter(parseInt(e.target.value, 10))}
                className="w-full"
              />
            </label>
          </>
        )}

        {family === 'pca' && (
          <label className="inline-flex items-center gap-2 cursor-pointer text-[13px] text-[var(--fg)]">
            <input
              type="checkbox"
              checked={showPcaDrop}
              onChange={(e) => setShowPcaDrop(e.target.checked)}
            />
            {t(
              'Show orthogonal projection residuals onto PC1',
              '显示向 PC1 的正交投影残差'
            )}
          </label>
        )}
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <canvas ref={mainRef} className="w-full h-64 rounded-lg border border-[var(--border)] block" />
        <canvas ref={sideRef} className="w-full h-64 rounded-lg border border-[var(--border)] block" />
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[var(--muted)]">
          {supervisedMetrics && (
            <>
              <span>
                {t('Train acc:', '训练准确率：')} <strong className="text-[var(--plot-3)]">{(supervisedMetrics.trainAcc * 100).toFixed(1)}%</strong>
              </span>
              <span>
                {t('Val acc:', '验证准确率：')} <strong className="text-[var(--fg)]">{(supervisedMetrics.valAcc * 100).toFixed(1)}%</strong>
              </span>
              {family === 'svm' && (
                <span>
                  {t('Margin 1/‖w‖:', '间隔 1/‖w‖：')} <strong className="text-[var(--plot-4)]">{svm.margin.toFixed(2)}</strong>
                </span>
              )}
            </>
          )}
          {family === 'kmeans' && activeKmeansSnap && (
            <>
              <span>
                {t('WCSS(start):', 'WCSS(初始)：')} <strong className="text-[var(--fg)]">{kmeans.wcssHistory[0].toFixed(2)}</strong>
              </span>
              <span>
                WCSS(t={kmeansIter}): <strong className="text-[var(--plot-3)]">{activeKmeansSnap.wcss.toFixed(2)}</strong>
              </span>
            </>
          )}
          {family === 'pca' && (
            <>
              <span>
                {t('EVR:', '解释方差比：')} <strong className="text-[var(--plot-1)]">{(pca.explainedVarianceRatio[0] * 100).toFixed(1)}%</strong> /{' '}
                <strong className="text-[var(--plot-4)]">{(pca.explainedVarianceRatio[1] * 100).toFixed(1)}%</strong>
              </span>
              <span>
                {t('Rank-1 MSE:', '秩 1 重建 MSE：')} <strong className="text-[var(--fg)]">{pca.reconMse.toFixed(4)}</strong> (λ₂={pca.eigenvalues[1].toFixed(4)})
              </span>
            </>
          )}
        </div>
        <ProvenanceNote kind="computed" note={isZh ? `固定种子 ${seed}` : `Fixed seed ${seed}`} />
      </div>

      <LabWorkflowPanel
        labId="lab-0-2"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        presets={presets}
        currentMetrics={currentMetrics}
        seed={seed}
        onSeedChange={setSeed}
        tableCaption={tableData.caption}
        tableColumns={tableData.columns}
        tableRows={tableData.rows}
        hideProvenance
      />
    </section>
  );
};
