import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { InlineMath } from '../math/MathText';
import { LabWorkflowPanel, ProvenanceNote } from './LabWorkflow';

interface GraphNode {
  id: string;
  label: string;
  op?: string;
  col: number; // normalized [0, 1]
  row: number; // normalized [0, 1]
  value: number;
  grad: number;
  fwdStage: number; // 0..6
  bwdStage: number; // 7..13 (0 = unused, higher = later in backward sweep)
  localFormula: string;
  localNote: string;
  parents: string[];
}

interface GraphEdge {
  from: string;
  to: string;
  localDeriv: number;
  bwdStage: number;
  label: string;
}

interface Params {
  x1: number;
  x2: number;
  w1: number;
  w2: number;
  b: number;
  y: number;
}

const DEFAULT_PARAMS: Params = {
  x1: 1.5,
  x2: -1.0,
  w1: 0.4,
  w2: -0.3,
  b: -0.2,
  y: -0.5,
};

function evalLoss(p: Params): number {
  const z = p.w1 * p.x1 + p.w2 * p.x2 + p.b;
  const a = Math.tanh(z);
  const e = a - p.y;
  return e * e;
}

function buildGraph(p: Params): { nodes: GraphNode[]; edges: GraphEdge[]; maxFdErr: number } {
  const p1 = p.w1 * p.x1;
  const p2 = p.w2 * p.x2;
  const s = p1 + p2;
  const z = s + p.b;
  const a = Math.tanh(z);
  const e = a - p.y;
  const L = e * e;

  // Exact reverse-mode adjoints
  const dL = 1.0;
  const de = 2.0 * e * dL;
  const da = 1.0 * de;
  const dy = -1.0 * de;
  const dz = (1.0 - a * a) * da;
  const ds = 1.0 * dz;
  const db = 1.0 * dz;
  const dp1 = 1.0 * ds;
  const dp2 = 1.0 * ds;
  const dw1 = p.x1 * dp1;
  const dx1 = p.w1 * dp1;
  const dw2 = p.x2 * dp2;
  const dx2 = p.w2 * dp2;

  // Centered finite-difference check
  const eps = 1e-6;
  const keys: (keyof Params)[] = ['x1', 'x2', 'w1', 'w2', 'b', 'y'];
  const adGrads: Record<keyof Params, number> = { x1: dx1, x2: dx2, w1: dw1, w2: dw2, b: db, y: dy };
  let maxFdErr = 0;
  for (const k of keys) {
    const plus = { ...p, [k]: p[k] + eps };
    const minus = { ...p, [k]: p[k] - eps };
    const fd = (evalLoss(plus) - evalLoss(minus)) / (2 * eps);
    maxFdErr = Math.max(maxFdErr, Math.abs(adGrads[k] - fd));
  }

  const nodes: GraphNode[] = [
    {
      id: 'x1', label: 'x1', col: 0.075, row: 0.14, value: p.x1, grad: dx1,
      fwdStage: 0, bwdStage: 12,
      localFormula: '\\frac{\\partial p_1}{\\partial x_1} = w_1',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial x_1} = w_1 \\cdot \\frac{\\partial \\mathcal{L}}{\\partial p_1} = ${p.w1.toFixed(2)} \\times ${dp1.toFixed(3)} = ${dx1.toFixed(4)}`,
      parents: [],
    },
    {
      id: 'w1', label: 'w1', col: 0.075, row: 0.31, value: p.w1, grad: dw1,
      fwdStage: 0, bwdStage: 12,
      localFormula: '\\frac{\\partial p_1}{\\partial w_1} = x_1',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial w_1} = x_1 \\cdot \\frac{\\partial \\mathcal{L}}{\\partial p_1} = ${p.x1.toFixed(2)} \\times ${dp1.toFixed(3)} = ${dw1.toFixed(4)}`,
      parents: [],
    },
    {
      id: 'x2', label: 'x2', col: 0.075, row: 0.50, value: p.x2, grad: dx2,
      fwdStage: 0, bwdStage: 12,
      localFormula: '\\frac{\\partial p_2}{\\partial x_2} = w_2',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial x_2} = w_2 \\cdot \\frac{\\partial \\mathcal{L}}{\\partial p_2} = ${p.w2.toFixed(2)} \\times ${dp2.toFixed(3)} = ${dx2.toFixed(4)}`,
      parents: [],
    },
    {
      id: 'w2', label: 'w2', col: 0.075, row: 0.67, value: p.w2, grad: dw2,
      fwdStage: 0, bwdStage: 12,
      localFormula: '\\frac{\\partial p_2}{\\partial w_2} = x_2',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial w_2} = x_2 \\cdot \\frac{\\partial \\mathcal{L}}{\\partial p_2} = ${p.x2.toFixed(2)} \\times ${dp2.toFixed(3)} = ${dw2.toFixed(4)}`,
      parents: [],
    },
    {
      id: 'b', label: 'b', col: 0.075, row: 0.86, value: p.b, grad: db,
      fwdStage: 0, bwdStage: 10,
      localFormula: '\\frac{\\partial z}{\\partial b} = 1',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial b} = 1 \\cdot \\frac{\\partial \\mathcal{L}}{\\partial z} = ${db.toFixed(4)}`,
      parents: [],
    },
    {
      id: 'p1', label: 'p1', op: '×', col: 0.24, row: 0.22, value: p1, grad: dp1,
      fwdStage: 1, bwdStage: 11,
      localFormula: 'p_1 = w_1 x_1',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial p_1} = 1 \\cdot \\frac{\\partial \\mathcal{L}}{\\partial s} = ${dp1.toFixed(4)}`,
      parents: ['x1', 'w1'],
    },
    {
      id: 'p2', label: 'p2', op: '×', col: 0.24, row: 0.58, value: p2, grad: dp2,
      fwdStage: 1, bwdStage: 11,
      localFormula: 'p_2 = w_2 x_2',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial p_2} = 1 \\cdot \\frac{\\partial \\mathcal{L}}{\\partial s} = ${dp2.toFixed(4)}`,
      parents: ['x2', 'w2'],
    },
    {
      id: 's', label: 's', op: '+', col: 0.39, row: 0.40, value: s, grad: ds,
      fwdStage: 2, bwdStage: 10,
      localFormula: 's = p_1 + p_2',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial s} = 1 \\cdot \\frac{\\partial \\mathcal{L}}{\\partial z} = ${ds.toFixed(4)}`,
      parents: ['p1', 'p2'],
    },
    {
      id: 'z', label: 'z', op: '+', col: 0.535, row: 0.52, value: z, grad: dz,
      fwdStage: 3, bwdStage: 9,
      localFormula: 'z = s + b',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial z} = (1 - a^2) \\cdot \\frac{\\partial \\mathcal{L}}{\\partial a} = ${(1 - a * a).toFixed(3)} \\times ${da.toFixed(3)} = ${dz.toFixed(4)}`,
      parents: ['s', 'b'],
    },
    {
      id: 'y', label: 'y', col: 0.535, row: 0.84, value: p.y, grad: dy,
      fwdStage: 0, bwdStage: 8,
      localFormula: '\\frac{\\partial e}{\\partial y} = -1',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial y} = -1 \\cdot \\frac{\\partial \\mathcal{L}}{\\partial e} = ${dy.toFixed(4)}`,
      parents: [],
    },
    {
      id: 'a', label: 'a', op: 'tanh', col: 0.675, row: 0.44, value: a, grad: da,
      fwdStage: 4, bwdStage: 8,
      localFormula: '\\frac{\\partial a}{\\partial z} = 1 - \\tanh^2(z)',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial a} = 1 \\cdot \\frac{\\partial \\mathcal{L}}{\\partial e} = ${da.toFixed(4)}`,
      parents: ['z'],
    },
    {
      id: 'e', label: 'e', op: '−', col: 0.805, row: 0.60, value: e, grad: de,
      fwdStage: 5, bwdStage: 7,
      localFormula: 'e = a - y',
      localNote: `\\frac{\\partial \\mathcal{L}}{\\partial e} = 2e \\cdot 1 = 2(${e.toFixed(3)}) = ${de.toFixed(4)}`,
      parents: ['a', 'y'],
    },
    {
      id: 'L', label: 'L', op: '(·)²', col: 0.925, row: 0.60, value: L, grad: dL,
      fwdStage: 6, bwdStage: 6,
      localFormula: '\\mathcal{L} = e^2, \\quad \\frac{\\partial \\mathcal{L}}{\\partial \\mathcal{L}} = 1',
      localNote: `\\mathcal{L} = (${e.toFixed(3)})^2 = ${L.toFixed(4)}`,
      parents: ['e'],
    },
  ];

  const edges: GraphEdge[] = [
    { from: 'x1', to: 'p1', localDeriv: p.w1, bwdStage: 12, label: p.w1.toFixed(2) },
    { from: 'w1', to: 'p1', localDeriv: p.x1, bwdStage: 12, label: p.x1.toFixed(2) },
    { from: 'x2', to: 'p2', localDeriv: p.w2, bwdStage: 12, label: p.w2.toFixed(2) },
    { from: 'w2', to: 'p2', localDeriv: p.x2, bwdStage: 12, label: p.x2.toFixed(2) },
    { from: 'p1', to: 's', localDeriv: 1, bwdStage: 11, label: '1' },
    { from: 'p2', to: 's', localDeriv: 1, bwdStage: 11, label: '1' },
    { from: 's', to: 'z', localDeriv: 1, bwdStage: 10, label: '1' },
    { from: 'b', to: 'z', localDeriv: 1, bwdStage: 10, label: '1' },
    { from: 'z', to: 'a', localDeriv: 1 - a * a, bwdStage: 9, label: (1 - a * a).toFixed(2) },
    { from: 'a', to: 'e', localDeriv: 1, bwdStage: 8, label: '1' },
    { from: 'y', to: 'e', localDeriv: -1, bwdStage: 8, label: '−1' },
    { from: 'e', to: 'L', localDeriv: 2 * e, bwdStage: 7, label: (2 * e).toFixed(2) },
  ];

  return { nodes, edges, maxFdErr };
}

const STAGE_CAPTION: { tex: string; phase: string }[] = [
  { phase: 'Inputs', tex: '\\text{Load leaves } x_1, x_2, w_1, w_2, b, y' },
  { phase: 'Forward 1/6', tex: 'p_1 = w_1 x_1,\\quad p_2 = w_2 x_2' },
  { phase: 'Forward 2/6', tex: 's = p_1 + p_2' },
  { phase: 'Forward 3/6', tex: 'z = s + b' },
  { phase: 'Forward 4/6', tex: 'a = \\tanh(z)' },
  { phase: 'Forward 5/6', tex: 'e = a - y' },
  { phase: 'Forward 6/6', tex: '\\mathcal{L} = e^2,\\quad \\bar{\\mathcal{L}} = 1' },
  { phase: 'Backward 1/6', tex: '\\bar{e} = 2e \\cdot \\bar{\\mathcal{L}}' },
  { phase: 'Backward 2/6', tex: '\\bar{a} = 1 \\cdot \\bar{e},\\quad \\bar{y} = -1 \\cdot \\bar{e}' },
  { phase: 'Backward 3/6', tex: '\\bar{z} = (1 - a^2) \\cdot \\bar{a}' },
  { phase: 'Backward 4/6', tex: '\\bar{s} = \\bar{z},\\quad \\bar{b} = \\bar{z}' },
  { phase: 'Backward 5/6', tex: '\\bar{p}_1 = \\bar{s},\\quad \\bar{p}_2 = \\bar{s}' },
  { phase: 'Backward 6/6', tex: '\\bar{w}_i = x_i \\bar{p}_i,\\quad \\bar{x}_i = w_i \\bar{p}_i' },
];

const MAX_STAGE = 12;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export const AutodiffGraphLab: React.FC = () => {
  const colors = useThemeColors();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [params, setParams] = useState<Params>(DEFAULT_PARAMS);
  const [stage, setStage] = useState<number>(MAX_STAGE);
  const [selectedId, setSelectedId] = useState<string>('w1');
  const [playing, setPlaying] = useState(false);

  const { nodes, edges, maxFdErr } = useMemo(() => buildGraph(params), [params]);
  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const selectedNode = nodeMap.get(selectedId) ?? nodes[0];

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStage((s) => {
        if (s >= MAX_STAGE) {
          setPlaying(false);
          return MAX_STAGE;
        }
        return s + 1;
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [playing]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = rect.width;
    const H = rect.height;

    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle column guide labels
    ctx.font = '11px Inter, sans-serif';
    ctx.fillStyle = colors.muted;
    ctx.textAlign = 'center';
    ctx.fillText('Leaves', W * 0.075, 16);
    ctx.fillText('Multiply', W * 0.24, 16);
    ctx.fillText('Sum', W * 0.39, 16);
    ctx.fillText('Pre-act', W * 0.535, 16);
    ctx.fillText('Activation', W * 0.675, 16);
    ctx.fillText('Residual', W * 0.805, 16);
    ctx.fillText('Loss', W * 0.925, 16);

    const boxW = Math.min(82, Math.max(66, W * 0.095));
    const boxH = 44;

    // Draw edges first
    for (const edge of edges) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;

      const x1 = a.col * W + boxW / 2;
      const y1 = a.row * H;
      const x2 = b.col * W - boxW / 2;
      const y2 = b.row * H;
      const midX = (x1 + x2) / 2;

      const fwdReady = stage >= b.fwdStage;
      const bwdActive = stage === edge.bwdStage;
      const bwdDone = stage > edge.bwdStage;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(midX, y1, midX, y2, x2, y2);
      if (bwdActive) {
        ctx.strokeStyle = colors.plot4;
        ctx.lineWidth = 2.6;
      } else if (bwdDone) {
        ctx.strokeStyle = colors.plot2;
        ctx.lineWidth = 1.8;
      } else if (fwdReady) {
        ctx.strokeStyle = colors.plot1;
        ctx.lineWidth = 1.8;
      } else {
        ctx.strokeStyle = colors.borderStrong;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
      }
      ctx.stroke();
      ctx.restore();

      // Arrowhead (forward or backward pulse)
      if (bwdActive || bwdDone) {
        const ax = x1 + 6;
        const ay = y1;
        ctx.fillStyle = bwdActive ? colors.plot4 : colors.plot2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(ax, ay - 3.5);
        ctx.lineTo(ax, ay + 3.5);
        ctx.closePath();
        ctx.fill();
      } else {
        const ax = x2 - 6;
        const ay = y2;
        ctx.fillStyle = fwdReady ? colors.plot1 : colors.borderStrong;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(ax, ay - 3.5);
        ctx.lineTo(ax, ay + 3.5);
        ctx.closePath();
        ctx.fill();
      }

      // Edge local derivative pill
      if (stage >= 6) {
        const lx = midX;
        const ly = (y1 + y2) / 2 - 2;
        ctx.font = '10px JetBrains Mono, monospace';
        const txt = `×${edge.label}`;
        const tw = ctx.measureText(txt).width + 6;
        ctx.fillStyle = colors.surfaceElevated;
        drawRoundedRect(ctx, lx - tw / 2, ly - 8, tw, 15, 4);
        ctx.fill();
        ctx.strokeStyle = bwdActive ? colors.plot4 : colors.border;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = bwdActive ? colors.plot4 : colors.muted;
        ctx.textAlign = 'center';
        ctx.fillText(txt, lx, ly + 3);
      }
    }

    // Draw nodes
    for (const node of nodes) {
      const cx = node.col * W;
      const cy = node.row * H;
      const x = cx - boxW / 2;
      const y = cy - boxH / 2;

      const fwdReady = stage >= node.fwdStage;
      const fwdNow = stage === node.fwdStage && stage > 0;
      const bwdReady = stage >= node.bwdStage && stage >= 6;
      const bwdNow = stage === node.bwdStage && stage >= 6;
      const isSelected = node.id === selectedId;

      ctx.fillStyle = colors.surface;
      drawRoundedRect(ctx, x, y, boxW, boxH, 7);
      ctx.fill();

      ctx.lineWidth = isSelected || fwdNow || bwdNow ? 2.2 : 1.2;
      if (isSelected) {
        ctx.strokeStyle = colors.accent;
      } else if (bwdNow) {
        ctx.strokeStyle = colors.plot4;
      } else if (fwdNow) {
        ctx.strokeStyle = colors.plot3;
      } else if (bwdReady) {
        ctx.strokeStyle = colors.plot2;
      } else if (fwdReady) {
        ctx.strokeStyle = colors.plot1;
      } else {
        ctx.strokeStyle = colors.borderStrong;
      }
      ctx.stroke();

      // Node header bar (label + op badge)
      ctx.textAlign = 'left';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillStyle = colors.fg;
      ctx.fillText(node.label, x + 6, y + 13);

      if (node.op) {
        ctx.textAlign = 'right';
        ctx.font = '10px Inter, sans-serif';
        ctx.fillStyle = colors.muted;
        ctx.fillText(node.op, x + boxW - 6, y + 13);
      }

      // Divider
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 17);
      ctx.lineTo(x + boxW - 4, y + 17);
      ctx.stroke();

      // Forward value
      ctx.textAlign = 'left';
      ctx.font = '10.5px JetBrains Mono, monospace';
      ctx.fillStyle = fwdReady ? colors.plot1 : colors.muted;
      ctx.fillText(fwdReady ? `v ${node.value.toFixed(2)}` : 'v  —', x + 6, y + 29);

      // Backward gradient
      ctx.fillStyle = bwdReady ? colors.plot2 : colors.muted;
      const gStr = bwdReady ? (Math.abs(node.grad) < 0.005 ? '0.00' : node.grad.toFixed(2)) : '—';
      ctx.fillText(`g ${gStr}`, x + 6, y + 40);
    }

    // Legend (top-left bottom area)
    ctx.textAlign = 'left';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillStyle = colors.plot1;
    ctx.fillText('■ Forward value (v)', 12, H - 10);
    ctx.fillStyle = colors.plot2;
    ctx.fillText('■ VJP gradient (g)', 134, H - 10);
    ctx.fillStyle = colors.plot4;
    ctx.fillText('■ Active local step', 248, H - 10);
  }, [colors, edges, nodeMap, nodes, selectedId, stage]);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const W = rect.width;
    const H = rect.height;
    const boxW = Math.min(82, Math.max(66, W * 0.095));
    const boxH = 44;

    for (const node of nodes) {
      const cx = node.col * W;
      const cy = node.row * H;
      if (Math.abs(mx - cx) <= boxW / 2 + 4 && Math.abs(my - cy) <= boxH / 2 + 4) {
        setSelectedId(node.id);
        return;
      }
    }
  };

  const updateParam = (key: keyof Params, val: number) => {
    setParams((prev) => ({ ...prev, [key]: val }));
    setPlaying(false);
  };

  const sliderSpecs: { key: keyof Params; tex: string; min: number; max: number; step: number }[] = [
    { key: 'x1', tex: 'x_1', min: -2, max: 2, step: 0.1 },
    { key: 'x2', tex: 'x_2', min: -2, max: 2, step: 0.1 },
    { key: 'y', tex: 'y', min: -1, max: 1, step: 0.1 },
    { key: 'w1', tex: 'w_1', min: -1.5, max: 1.5, step: 0.1 },
    { key: 'w2', tex: 'w_2', min: -1.5, max: 1.5, step: 0.1 },
    { key: 'b', tex: 'b', min: -1.5, max: 1.5, step: 0.1 },
  ];

  const caption = STAGE_CAPTION[stage];

  const handleRestoreConfig = useCallback((values: Record<string, string | number | boolean>) => {
    setPlaying(false);
    setParams((prev) => ({
      x1: typeof values.x1 === 'number' ? values.x1 : prev.x1,
      x2: typeof values.x2 === 'number' ? values.x2 : prev.x2,
      w1: typeof values.w1 === 'number' ? values.w1 : prev.w1,
      w2: typeof values.w2 === 'number' ? values.w2 : prev.w2,
      b: typeof values.b === 'number' ? values.b : prev.b,
      y: typeof values.y === 'number' ? values.y : prev.y,
    }));
    if (typeof values.stage === 'number') setStage(Math.max(0, Math.min(MAX_STAGE, Math.round(values.stage))));
    if (typeof values.selectedId === 'string') setSelectedId(values.selectedId);
  }, []);

  const configSnapshot = useMemo(
    () => ({
      x1: Number(params.x1.toFixed(2)),
      x2: Number(params.x2.toFixed(2)),
      w1: Number(params.w1.toFixed(2)),
      w2: Number(params.w2.toFixed(2)),
      b: Number(params.b.toFixed(2)),
      y: Number(params.y.toFixed(2)),
      stage,
      selectedId,
    }),
    [params, stage, selectedId]
  );

  const currentMetrics = useMemo(() => {
    const lossNode = nodeMap.get('L');
    const w1Node = nodeMap.get('w1');
    const zNode = nodeMap.get('z');
    return [
      { key: 'loss', label: 'Loss L', value: Number((lossNode?.value ?? 0).toFixed(4)) },
      { key: 'grad_w1', label: 'dL/dw1', value: Number((w1Node?.grad ?? 0).toFixed(4)) },
      { key: 'tanh_z', label: 'tanh(z)', value: Number((nodeMap.get('a')?.value ?? 0).toFixed(4)) },
      { key: 'z_val', label: 'Pre-act z', value: Number((zNode?.value ?? 0).toFixed(4)) },
      { key: 'fd_err', label: 'AD vs FD err', value: maxFdErr.toExponential(2) },
    ];
  }, [maxFdErr, nodeMap]);

  const tableRows = useMemo(
    () => nodes.map((n) => [n.label, n.op ?? 'leaf', n.value, n.grad]),
    [nodes]
  );

  return (
    <section className="my-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--fg)] m-0">
            Interactive Lab: Reverse-Mode Autodiff DAG
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed">
            Graph for <InlineMath tex="\mathcal{L} = (\tanh(w_1 x_1 + w_2 x_2 + b) - y)^2" />. Step through forward values and backward VJPs, or click any node to inspect its local rule.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStage(6);
            }}
            className="ui-transition px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] text-[13px] font-medium cursor-pointer"
          >
            Forward
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStage(MAX_STAGE);
            }}
            className="ui-transition px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] text-[13px] font-medium cursor-pointer"
          >
            Backward
          </button>
          <button
            type="button"
            onClick={() => {
              if (stage >= MAX_STAGE) setStage(0);
              setPlaying((p) => !p);
            }}
            className="ui-transition inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[13px] font-medium cursor-pointer border-0"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : 'Animate'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStage((s) => Math.max(0, s - 1));
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title="Previous step"
            aria-label="Previous step"
          >
            <StepBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStage((s) => Math.min(MAX_STAGE, s + 1));
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title="Next step"
            aria-label="Next step"
          >
            <StepForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setParams(DEFAULT_PARAMS);
              setStage(MAX_STAGE);
              setSelectedId('w1');
            }}
            className="ui-transition p-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
            title="Reset lab"
            aria-label="Reset lab"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border)] grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-3 text-[13px]">
        {sliderSpecs.map((spec) => (
          <label key={spec.key} className="space-y-1 block">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">
                <InlineMath tex={spec.tex} />
              </span>
              <span className="font-mono tabular-nums text-[var(--fg)]">{params[spec.key].toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={spec.min}
              max={spec.max}
              step={spec.step}
              value={params[spec.key]}
              onChange={(e) => updateParam(spec.key, parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
        ))}
      </div>

      <div className="p-4 sm:p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className="font-medium text-[var(--fg)]">
            {caption.phase}: <InlineMath tex={caption.tex} />
          </span>
          <span className="text-[var(--muted)]">
            Click any node box to inspect its local VJP
          </span>
        </div>
        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="w-full min-w-[740px] h-80 block cursor-pointer"
          />
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 border-t border-[var(--border)] bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--muted)]">
          <span>
            Selected: <strong className="font-mono text-[var(--fg)]">{selectedNode.label}</strong>
          </span>
          <span>
            Rule: <InlineMath tex={selectedNode.localFormula} />
          </span>
          <span>
            <InlineMath tex={selectedNode.localNote} />
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono tabular-nums text-[var(--plot-3)]">
            AD vs FD max err: {maxFdErr.toExponential(1)}
          </span>
          <ProvenanceNote kind="computed" />
        </div>
      </div>

      <LabWorkflowPanel
        labId="lab-2-1"
        configSnapshot={configSnapshot}
        onRestoreConfig={handleRestoreConfig}
        currentMetrics={currentMetrics}
        tableCaption="Computation graph forward values and reverse-mode VJP adjoints"
        tableColumns={['Node', 'Op', 'Value (v)', 'Gradient (dL/dv)']}
        tableRows={tableRows}
        hideProvenance
      />
    </section>
  );
};
