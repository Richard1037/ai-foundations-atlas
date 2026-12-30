import React, { useCallback, useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MODULES, STAGES } from '../../data/curriculum';
import { useStudyStore } from '../../store/useStudyStore';
import type { ModuleLearningProgress, ModuleMeta } from '../../types/curriculum';

export interface DependencyGraphProps {
  onNavigate?: (slug: string) => void;
}

const VIEW_W = 1200;
const VIEW_H = 656;
const NODE_W = 186;
const NODE_H = 88;

const COL_X = [28, 262, 496, 730, 992] as const;
const ROW_Y = [108, 232, 356, 480] as const;

const NODE_DISPLAY_LINES: Record<string, [string, string]> = {
  'm0-1': ['Data, Objectives &', 'Linear Models'],
  'm0-2': ['Classical Models &', 'Unsupervised'],
  'm0-3': ['NumPy & Minimal', 'PyTorch Loop'],
  'm1-1': ['Gradient Descent', '& Momentum'],
  'm1-2': ['Overfitting &', 'Weight Decay'],
  'm1-3': ['Inductive Bias:', 'Trees & Ensembles'],
  'm1-4': ['Evaluation Rigor', '& Data Leakage'],
  'm2-1': ['Autodiff &', 'Compute Graphs'],
  'm2-2': ['Signal Propagation', '& Normalization'],
  'm2-3': ['Optimization', 'Dynamics'],
  'm2-4': ['Architectural', 'Inductive Biases'],
  'm3-1': ['Transformer', 'Internals'],
  'm3-2': ['Pre-training &', 'Scaling Laws'],
  'm3-3': ['Post-training,', 'Alignment & RL'],
  'm3-4': ['Generative &', 'SSL Models'],
  'm4-1': ['MDPs, Bellman &', 'Value Methods'],
  'm4-2': ['Policy Gradients', '& PPO'],
  'm4-3': ['Systems-Aware', 'Research Literacy'],
  'm4-4': ['Research Craft &', 'Reproduction'],
};

const RL_BRIDGE_SOURCES = new Set(['m4-1', 'm4-2']);
const RL_BRIDGE_TARGET = 'm3-3';

function isRlBridgeEdge(fromId: string, toId: string): boolean {
  return toId === RL_BRIDGE_TARGET && RL_BRIDGE_SOURCES.has(fromId);
}

function getStageColor(order: number): string {
  switch (order) {
    case 0:
      return 'var(--stage-0)';
    case 1:
      return 'var(--stage-1)';
    case 2:
      return 'var(--stage-2)';
    case 3:
      return 'var(--stage-3)';
    case 4:
      return 'var(--stage-4)';
    default:
      return 'var(--accent)';
  }
}

function countCompletedSteps(progress?: ModuleLearningProgress): number {
  if (!progress) return 0;
  let total = 0;
  if (progress.read) total += 1;
  if (progress.explain) total += 1;
  if (progress.implement) total += 1;
  if (progress.transfer) total += 1;
  return total;
}

interface NodeLayout {
  mod: ModuleMeta;
  stageOrder: number;
  stageColor: string;
  col: number;
  row: number;
  x: number;
  y: number;
  cx: number;
  cy: number;
}

interface EdgeLayout {
  key: string;
  from: string;
  to: string;
  d: string;
  isRlBridge: boolean;
  isLongHighway: boolean;
}

function roundedOrthogonalPath(pts: Array<[number, number]>, radius = 10): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    const dx1 = curr[0] - prev[0];
    const dy1 = curr[1] - prev[1];
    const dx2 = next[0] - curr[0];
    const dy2 = next[1] - curr[1];
    const len1 = Math.hypot(dx1, dy1);
    const len2 = Math.hypot(dx2, dy2);
    const r = Math.min(radius, len1 / 2, len2 / 2);
    if (r < 0.5) {
      d += ` L ${curr[0]} ${curr[1]}`;
      continue;
    }
    const sx = curr[0] - (dx1 / len1) * r;
    const sy = curr[1] - (dy1 / len1) * r;
    const ex = curr[0] + (dx2 / len2) * r;
    const ey = curr[1] + (dy2 / len2) * r;
    d += ` L ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${curr[0]} ${curr[1]} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

function buildEdgePath(src: NodeLayout, dst: NodeLayout): { d: string; isLongHighway: boolean } {
  const key = `${src.mod.id}->${dst.mod.id}`;

  // Dedicated highlighted cross-stage RL bridge curves in the wide Stage 3 <-> 4 gutter
  if (key === 'm4-1->m3-3') {
    return {
      d: `M ${src.x} ${src.y + 56} C ${src.x - 42} ${src.y + 56}, ${dst.x + NODE_W + 40} ${dst.y + 34}, ${dst.x + NODE_W} ${dst.y + 34}`,
      isLongHighway: false,
    };
  }
  if (key === 'm4-2->m3-3') {
    return {
      d: `M ${src.x} ${src.y + 54} C ${src.x - 28} ${src.y + 54}, ${dst.x + NODE_W + 30} ${dst.y + 54}, ${dst.x + NODE_W} ${dst.y + 54}`,
      isLongHighway: false,
    };
  }

  // Dedicated clean highway channels so long skip-stage edges never cut across node interiors
  switch (key) {
    case 'm1-1->m4-1':
      return {
        d: roundedOrthogonalPath([
          [src.cx, src.y],
          [src.cx, 74],
          [dst.cx + 22, 74],
          [dst.cx + 22, dst.y],
        ]),
        isLongHighway: true,
      };
    case 'm0-1->m4-1':
      return {
        d: roundedOrthogonalPath([
          [src.cx, src.y],
          [src.cx, 90],
          [dst.cx - 18, 90],
          [dst.cx - 18, dst.y],
        ]),
        isLongHighway: true,
      };
    case 'm0-3->m2-1':
      return {
        d: roundedOrthogonalPath([
          [src.x + NODE_W, src.y + 20],
          [src.x + NODE_W + 22, src.y + 20],
          [src.x + NODE_W + 22, 345],
          [dst.x - 16, 345],
          [dst.x - 16, dst.y + 62],
          [dst.x, dst.y + 62],
        ]),
        isLongHighway: true,
      };
    case 'm0-3->m4-3':
      return {
        d: roundedOrthogonalPath([
          [src.x + NODE_W, src.y + 72],
          [src.x + NODE_W + 30, src.y + 72],
          [src.x + NODE_W + 30, 462],
          [dst.x - 24, 462],
          [dst.x - 24, dst.y + 70],
          [dst.x, dst.y + 70],
        ]),
        isLongHighway: true,
      };
    case 'm1-2->m3-2':
      return {
        d: roundedOrthogonalPath([
          [src.x + NODE_W, src.y + 70],
          [src.x + NODE_W + 16, src.y + 70],
          [src.x + NODE_W + 16, 332],
          [dst.x - 14, 332],
          [dst.x - 14, dst.y + 70],
          [dst.x, dst.y + 70],
        ]),
        isLongHighway: true,
      };
    case 'm2-1->m4-2':
      return {
        d: roundedOrthogonalPath([
          [src.x + NODE_W, src.y + 72],
          [src.x + NODE_W + 22, src.y + 72],
          [src.x + NODE_W + 22, 214],
          [dst.x - 56, 214],
          [dst.x - 56, dst.y + 24],
          [dst.x, dst.y + 24],
        ]),
        isLongHighway: true,
      };
    case 'm1-4->m4-4':
      return {
        d: roundedOrthogonalPath([
          [src.cx, src.y + NODE_H],
          [src.cx, 594],
          [dst.cx, 594],
          [dst.cx, dst.y + NODE_H],
        ]),
        isLongHighway: true,
      };
    // Intra-column skip loops tucked cleanly in the left gutter of each column
    case 'm0-1->m0-3':
      return {
        d: roundedOrthogonalPath([
          [src.x, src.y + 60],
          [12, src.y + 60],
          [12, dst.y + 42],
          [dst.x, dst.y + 42],
        ]),
        isLongHighway: false,
      };
    case 'm1-2->m1-4':
      return {
        d: roundedOrthogonalPath([
          [src.x, src.y + 60],
          [src.x - 16, src.y + 60],
          [src.x - 16, dst.y + 42],
          [dst.x, dst.y + 42],
        ]),
        isLongHighway: false,
      };
    case 'm3-1->m3-3':
      return {
        d: roundedOrthogonalPath([
          [src.x, src.y + 60],
          [src.x - 14, src.y + 60],
          [src.x - 14, dst.y + 26],
          [dst.x, dst.y + 26],
        ]),
        isLongHighway: false,
      };
    case 'm3-1->m3-4':
      return {
        d: roundedOrthogonalPath([
          [src.x, src.y + 74],
          [src.x - 28, src.y + 74],
          [src.x - 28, dst.y + 30],
          [dst.x, dst.y + 30],
        ]),
        isLongHighway: false,
      };
    default:
      break;
  }

  // Direct vertical step within the same column
  if (src.col === dst.col && dst.row === src.row + 1) {
    return {
      d: `M ${src.cx} ${src.y + NODE_H} L ${dst.cx} ${dst.y}`,
      isLongHighway: false,
    };
  }

  // Adjacent-column forward curve with slight vertical slot distribution for busy anchors
  const srcOffset =
    key === 'm0-1->m1-2'
      ? 14
      : key === 'm0-1->m1-4'
        ? 26
        : key === 'm1-1->m2-3'
          ? 18
          : key === 'm2-1->m3-4'
            ? 12
            : 0;
  const dstOffset =
    key === 'm1-3->m2-4'
      ? 10
      : key === 'm2-4->m3-1'
        ? 12
        : key === 'm2-2->m3-1'
          ? -12
          : key === 'm3-1->m4-3'
            ? -18
            : 0;

  const x1 = src.x + NODE_W;
  const y1 = src.cy + srcOffset;
  const x2 = dst.x;
  const y2 = dst.cy + dstOffset;
  const mx = (x1 + x2) / 2;

  return {
    d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
    isLongHighway: false,
  };
}

function collectChain(startId: string, adjacency: Map<string, string[]>): {
  nodes: Set<string>;
  edges: Set<string>;
} {
  const nodes = new Set<string>();
  const edges = new Set<string>();
  const queue = [startId];
  const visited = new Set<string>([startId]);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const neighbors = adjacency.get(curr) ?? [];
    for (const next of neighbors) {
      edges.add(`${curr}->${next}`);
      nodes.add(next);
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return { nodes, edges };
}

export const DependencyGraph: React.FC<DependencyGraphProps> = ({ onNavigate }) => {
  const navigate = useNavigate();
  const { state } = useStudyStore();
  const uid = useId().replace(/:/g, '');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const activeId = hoveredId ?? focusedId;

  const {
    stageColumns,
    nodes,
    nodeMap,
    edges,
    prereqMap,
    dependentMap,
  } = useMemo(() => {
    const layouts: NodeLayout[] = [];
    const byId = new Map<string, NodeLayout>();

    const columns = STAGES.map((stage, colIdx) => {
      const stageMods = MODULES.filter((m) => m.stageId === stage.id);
      stageMods.forEach((mod, rowIdx) => {
        const x = COL_X[colIdx] ?? 28;
        const y = ROW_Y[rowIdx] ?? 108;
        const layout: NodeLayout = {
          mod,
          stageOrder: stage.order,
          stageColor: getStageColor(stage.order),
          col: colIdx,
          row: rowIdx,
          x,
          y,
          cx: x + NODE_W / 2,
          cy: y + NODE_H / 2,
        };
        layouts.push(layout);
        byId.set(mod.id, layout);
      });
      return {
        stage,
        colIdx,
        x: COL_X[colIdx] ?? 28,
        color: getStageColor(stage.order),
        count: stageMods.length,
      };
    });

    const pMap = new Map<string, string[]>();
    const dMap = new Map<string, string[]>();
    for (const mod of MODULES) {
      pMap.set(mod.id, []);
      dMap.set(mod.id, []);
    }

    const edgeList: EdgeLayout[] = [];
    for (const mod of MODULES) {
      const dst = byId.get(mod.id);
      if (!dst) continue;
      for (const prereqId of mod.prerequisites ?? []) {
        const src = byId.get(prereqId);
        if (!src) continue;
        pMap.get(mod.id)?.push(prereqId);
        dMap.get(prereqId)?.push(mod.id);
        const { d, isLongHighway } = buildEdgePath(src, dst);
        edgeList.push({
          key: `${prereqId}->${mod.id}`,
          from: prereqId,
          to: mod.id,
          d,
          isRlBridge: isRlBridgeEdge(prereqId, mod.id),
          isLongHighway,
        });
      }
    }

    return {
      stageColumns: columns,
      nodes: layouts,
      nodeMap: byId,
      edges: edgeList,
      prereqMap: pMap,
      dependentMap: dMap,
    };
  }, []);

  const highlight = useMemo(() => {
    if (!activeId) return null;
    const up = collectChain(activeId, prereqMap);
    const down = collectChain(activeId, dependentMap);
    // collectChain on prereqMap yields edges stored as (dependent -> prereq); invert to match EdgeLayout keys
    const upEdges = new Set<string>();
    for (const e of up.edges) {
      const [dependent, prereq] = e.split('->');
      upEdges.add(`${prereq}->${dependent}`);
    }
    return {
      activeId,
      upstreamNodes: up.nodes,
      downstreamNodes: down.nodes,
      upstreamEdges: upEdges,
      downstreamEdges: down.edges,
    };
  }, [activeId, prereqMap, dependentMap]);

  const completedSet = useMemo(() => new Set(state.completedModules), [state.completedModules]);

  const openModule = useCallback(
    (slug: string) => {
      onNavigate?.(slug);
      navigate(`/module/${slug}`);
    },
    [navigate, onNavigate]
  );

  const activeSummary = useMemo(() => {
    if (!activeId) return null;
    const activeNode = nodeMap.get(activeId);
    if (!activeNode) return null;
    const directPrereqs = (prereqMap.get(activeId) ?? [])
      .map((id) => nodeMap.get(id)?.mod.order)
      .filter((v): v is string => Boolean(v));
    const directDeps = (dependentMap.get(activeId) ?? [])
      .map((id) => nodeMap.get(id)?.mod.order)
      .filter((v): v is string => Boolean(v));
    return {
      mod: activeNode.mod,
      stageColor: activeNode.stageColor,
      directPrereqs,
      directDeps,
    };
  }, [activeId, nodeMap, prereqMap, dependentMap]);

  const sortedEdges = useMemo(() => {
    if (!highlight) {
      // Draw regular highways first, normal curves next, RL bridge prominently on top
      return [...edges].sort((a, b) => {
        const rank = (e: EdgeLayout) => (e.isRlBridge ? 2 : e.isLongHighway ? 0 : 1);
        return rank(a) - rank(b);
      });
    }
    return [...edges].sort((a, b) => {
      const rank = (e: EdgeLayout) => {
        if (highlight.upstreamEdges.has(e.key) || highlight.downstreamEdges.has(e.key)) {
          return e.isRlBridge ? 4 : 3;
        }
        return e.isRlBridge ? 2 : 0;
      };
      return rank(a) - rank(b);
    });
  }, [edges, highlight]);

  return (
    <section
      aria-label="Curriculum prerequisite dependency graph"
      className="space-y-4"
    >
      {/* Quiet top readout + legend (responsive, never squeezed inside horizontal scroll) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div
          className="text-[13.5px] leading-[1.5] text-[var(--muted)] min-h-[22px]"
          aria-live="polite"
        >
          {activeSummary ? (
            <span>
              <strong
                className="font-mono font-semibold tabular-nums"
                style={{ color: activeSummary.stageColor }}
              >
                {activeSummary.mod.order}
              </strong>{' '}
              <span className="text-[var(--fg)] font-medium">{activeSummary.mod.title}</span>
              <span className="mx-2 text-[var(--border-strong)]" aria-hidden="true">
                ·
              </span>
              <span>
                Prereqs:{' '}
                <span className="font-mono tabular-nums text-[var(--fg)]">
                  {activeSummary.directPrereqs.length > 0
                    ? activeSummary.directPrereqs.join(', ')
                    : 'None'}
                </span>
              </span>
              <span className="mx-2 text-[var(--border-strong)]" aria-hidden="true">
                ·
              </span>
              <span>
                Unlocks:{' '}
                <span className="font-mono tabular-nums text-[var(--fg)]">
                  {activeSummary.directDeps.length > 0
                    ? activeSummary.directDeps.join(', ')
                    : 'Capstone'}
                </span>
              </span>
            </span>
          ) : (
            <span>
              Hover or focus any module to trace its upstream prerequisites and downstream dependents. Select a node to open it.
            </span>
          )}
        </div>

        <ul
          className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[var(--muted)] m-0 p-0 list-none shrink-0"
          aria-label="Dependency graph legend"
        >
          <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="w-2.5 h-2.5 rounded-full bg-[var(--plot-3)] shrink-0"
              aria-hidden="true"
            />
            Completed
          </li>
          <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="w-3.5 h-2.5 rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] shrink-0"
              aria-hidden="true"
            />
            Core
          </li>
          <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="w-3.5 h-2.5 rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--surface)] shrink-0"
              aria-hidden="true"
            />
            Optional frontier
          </li>
          <li className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true" className="shrink-0">
              <line
                x1="0"
                y1="5"
                x2="17"
                y2="5"
                stroke="var(--stage-4)"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              <path d="M 15 1.5 L 21 5 L 15 8.5 Z" fill="var(--stage-4)" />
            </svg>
            Cross-stage RL link
          </li>
        </ul>
      </div>

      {/* Horizontal scroll container preserving >=13px actual SVG typography at every viewport */}
      <div className="overflow-x-auto atlas-thin-scroll pb-2">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block w-full min-w-[1040px] h-auto select-none"
          role="img"
          aria-labelledby={`${uid}-title ${uid}-desc`}
        >
          <title id={`${uid}-title`}>AI Research Foundations Atlas dependency graph</title>
          <desc id={`${uid}-desc`}>
            Directed acyclic graph of all 19 modules across Stages 0 through 4. Arrows point from prerequisite modules to dependent modules. Modules 4.1 (MDPs, Bellman Equations &amp; Value Methods) and 4.2 (Policy Gradients, Actor-Critic &amp; PPO) form a highlighted cross-stage RL prerequisite bridge feeding Module 3.3 (Post-training, Alignment &amp; Reasoning).
          </desc>

          <defs>
            <marker
              id={`${uid}-arrow-muted`}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 Z" fill="var(--border-strong)" />
            </marker>
            <marker
              id={`${uid}-arrow-up`}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 Z" fill="var(--accent)" />
            </marker>
            <marker
              id={`${uid}-arrow-down`}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 Z" fill="var(--plot-3)" />
            </marker>
            <marker
              id={`${uid}-arrow-rl`}
              viewBox="0 0 9 9"
              refX="8"
              refY="4.5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 4.5 L 0 8 Z" fill="var(--stage-4)" />
            </marker>
          </defs>

          {/* Subtle stage column headers */}
          <g aria-hidden="true">
            {stageColumns.map(({ stage, x, color, count }) => (
              <g key={stage.id}>
                <text
                  x={x}
                  y={26}
                  fill="var(--fg)"
                  fontFamily="var(--font-display)"
                  fontSize="16"
                  fontWeight="500"
                >
                  Stage {stage.order}
                </text>
                <text
                  x={x + NODE_W}
                  y={26}
                  textAnchor="end"
                  fill="var(--muted)"
                  fontFamily="var(--font-mono)"
                  fontSize="13.5"
                >
                  {count} {count === 1 ? 'mod' : 'mods'}
                </text>
                <text
                  x={x}
                  y={45}
                  fill="var(--muted)"
                  fontFamily="var(--font-sans)"
                  fontSize="13.5"
                >
                  {stage.order === 0
                    ? 'Data to Learning'
                    : stage.order === 1
                      ? 'ML Core Intuition'
                      : stage.order === 2
                        ? 'DL From Scratch'
                        : stage.order === 3
                          ? 'Modern Foundations'
                          : 'RL & Research Craft'}
                </text>
                <line
                  x1={x}
                  y1={55}
                  x2={x + NODE_W}
                  y2={55}
                  stroke={color}
                  strokeWidth="2"
                  strokeOpacity="0.85"
                />
              </g>
            ))}
          </g>

          {/* Directed prerequisite edges */}
          <g aria-hidden="true">
            {sortedEdges.map((edge) => {
              const isUp = highlight?.upstreamEdges.has(edge.key) ?? false;
              const isDown = highlight?.downstreamEdges.has(edge.key) ?? false;
              const isDimmed = Boolean(highlight && !isUp && !isDown);

              let stroke = 'var(--border-strong)';
              let strokeWidth = edge.isLongHighway ? 1.25 : 1.4;
              let opacity = edge.isLongHighway ? 0.42 : 0.62;
              let markerEnd = `url(#${uid}-arrow-muted)`;
              let dashArray: string | undefined;

              if (edge.isRlBridge) {
                stroke = 'var(--stage-4)';
                strokeWidth = isUp || isDown ? 2.6 : 2.1;
                opacity = isDimmed ? 0.2 : 0.96;
                markerEnd = `url(#${uid}-arrow-rl)`;
                dashArray = '6 4';
              } else if (isUp) {
                stroke = 'var(--accent)';
                strokeWidth = 2.2;
                opacity = 0.96;
                markerEnd = `url(#${uid}-arrow-up)`;
              } else if (isDown) {
                stroke = 'var(--plot-3)';
                strokeWidth = 2.2;
                opacity = 0.96;
                markerEnd = `url(#${uid}-arrow-down)`;
              } else if (isDimmed) {
                opacity = 0.1;
              }

              return (
                <path
                  key={edge.key}
                  d={edge.d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeOpacity={opacity}
                  strokeDasharray={dashArray}
                  strokeLinecap="round"
                  markerEnd={markerEnd}
                  className="transition-[stroke-opacity] duration-150 ease-out motion-reduce:transition-none"
                />
              );
            })}

            {/* Quiet inline bridge tag anchored in the Stage 3 <-> 4 gutter */}
            <g
              className="transition-[opacity] duration-150 ease-out motion-reduce:transition-none"
              opacity={
                highlight &&
                !highlight.upstreamEdges.has('m4-1->m3-3') &&
                !highlight.upstreamEdges.has('m4-2->m3-3') &&
                !highlight.downstreamEdges.has('m4-1->m3-3') &&
                !highlight.downstreamEdges.has('m4-2->m3-3')
                  ? 0.24
                  : 1
              }
            >
              <rect
                x={924}
                y={308}
                width={60}
                height={22}
                fill="var(--bg)"
              />
              <text
                x={954}
                y={323.5}
                textAnchor="middle"
                fill="var(--stage-4)"
                fontFamily="var(--font-mono)"
                fontSize="13.5"
                fontWeight="600"
              >
                RL→3.3
              </text>
            </g>
          </g>

          {/* Module nodes */}
          <g>
            {nodes.map((node) => {
              const { mod, stageColor, stageOrder, x, y } = node;
              const isDone = completedSet.has(mod.id);
              const stepsDone = countCompletedSteps(state.moduleProgress?.[mod.id]);
              const isFrontier = Boolean(mod.optionalFrontier);
              const isActive = highlight?.activeId === mod.id;
              const isUp = highlight?.upstreamNodes.has(mod.id) ?? false;
              const isDown = highlight?.downstreamNodes.has(mod.id) ?? false;
              const isDimmed = Boolean(highlight && !isActive && !isUp && !isDown);
              const isFocused = focusedId === mod.id;
              const lines = NODE_DISPLAY_LINES[mod.id] ?? [mod.title, ''];

              const prereqOrders = (prereqMap.get(mod.id) ?? [])
                .map((id) => nodeMap.get(id)?.mod.order)
                .filter(Boolean)
                .join(', ');
              const depOrders = (dependentMap.get(mod.id) ?? [])
                .map((id) => nodeMap.get(id)?.mod.order)
                .filter(Boolean)
                .join(', ');

              const statusLabel = isDone
                ? 'Completed'
                : stepsDone > 0
                  ? `${stepsDone} of 4 steps completed`
                  : 'Not started';

              const ariaLabel = [
                `Module ${mod.order}: ${mod.title}`,
                `Stage ${stageOrder}`,
                statusLabel,
                isFrontier ? 'Optional frontier' : 'Core module',
                prereqOrders ? `Prerequisites: ${prereqOrders}` : 'No prerequisites',
                depOrders ? `Unlocks: ${depOrders}` : 'Capstone module',
              ].join('. ');

              const strokeColor = isActive
                ? stageColor
                : isUp
                  ? 'var(--accent)'
                  : isDown
                    ? 'var(--plot-3)'
                    : 'var(--border-strong)';

              const strokeWidth = isActive ? 2 : isUp || isDown ? 1.65 : 1.15;

              return (
                <g
                  key={mod.id}
                  role="link"
                  tabIndex={0}
                  aria-label={ariaLabel}
                  opacity={isDimmed ? 0.28 : 1}
                  className="cursor-pointer focus-visible:outline-none transition-[opacity] duration-150 ease-out motion-reduce:transition-none"
                  onMouseEnter={() => setHoveredId(mod.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === mod.id ? null : prev))}
                  onFocus={() => setFocusedId(mod.id)}
                  onBlur={() => setFocusedId((prev) => (prev === mod.id ? null : prev))}
                  onClick={() => openModule(mod.slug)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openModule(mod.slug);
                    }
                  }}
                >
                  <title>{`${mod.order} ${mod.title}${isFrontier ? ' (Optional frontier)' : ''}`}</title>

                  {/* Explicit accessible keyboard focus ring */}
                  {isFocused && (
                    <rect
                      x={x - 3.5}
                      y={y - 3.5}
                      width={NODE_W + 7}
                      height={NODE_H + 7}
                      rx={11}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth={2}
                    />
                  )}

                  {/* Node body */}
                  <rect
                    x={x}
                    y={y}
                    width={NODE_W}
                    height={NODE_H}
                    rx={8}
                    fill={isActive ? 'var(--surface-elevated)' : 'var(--surface)'}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray={isFrontier && !isActive ? '4 3' : undefined}
                  />

                  {/* Subtle top stage hairline indicator inside node */}
                  <line
                    x1={x + 12}
                    y1={y + 1.5}
                    x2={x + 40}
                    y2={y + 1.5}
                    stroke={stageColor}
                    strokeWidth={2}
                    strokeOpacity={isActive ? 1 : 0.72}
                    strokeLinecap="round"
                  />

                  {/* Metadata row: order + status dot + optional step progress + Frontier marker */}
                  <text
                    x={x + 12}
                    y={y + 24}
                    fill={stageColor}
                    fontFamily="var(--font-mono)"
                    fontSize="13.5"
                    fontWeight="600"
                  >
                    {mod.order}
                  </text>

                  {/* Completion / step-progress dot */}
                  {isDone ? (
                    <g aria-hidden="true">
                      <circle cx={x + 46} cy={y + 19.5} r={5.5} fill="var(--plot-3)" />
                      <path
                        d={`M ${x + 43.3} ${y + 19.5} L ${x + 45.2} ${y + 21.4} L ${x + 48.8} ${y + 17.6}`}
                        fill="none"
                        stroke="var(--bg)"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  ) : stepsDone > 0 ? (
                    <text
                      x={x + 42}
                      y={y + 24}
                      fill="var(--muted)"
                      fontFamily="var(--font-mono)"
                      fontSize="13.5"
                    >
                      {stepsDone}/4
                    </text>
                  ) : (
                    <circle
                      cx={x + 46}
                      cy={y + 19.5}
                      r={4}
                      fill="none"
                      stroke="var(--border-strong)"
                      strokeWidth={1.25}
                      aria-hidden="true"
                    />
                  )}

                  {isFrontier && (
                    <text
                      x={x + NODE_W - 12}
                      y={y + 24}
                      textAnchor="end"
                      fill="var(--muted)"
                      fontFamily="var(--font-sans)"
                      fontSize="13.5"
                    >
                      Frontier
                    </text>
                  )}

                  {/* Two-line crisp module title */}
                  <text
                    x={x + 12}
                    y={y + 50}
                    fill="var(--fg)"
                    fontFamily="var(--font-sans)"
                    fontSize="13.5"
                    fontWeight="600"
                  >
                    {lines[0]}
                  </text>
                  {lines[1] && (
                    <text
                      x={x + 12}
                      y={y + 69}
                      fill="var(--fg)"
                      fontFamily="var(--font-sans)"
                      fontSize="13.5"
                      fontWeight="600"
                    >
                      {lines[1]}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Quiet explanatory note for the cross-stage RL prerequisite bridge */}
          <g aria-hidden="true">
            <line
              x1={736}
              y1={633}
              x2={766}
              y2={633}
              stroke="var(--stage-4)"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <path d="M 762 629 L 770 633 L 762 637 Z" fill="var(--stage-4)" />
            <text
              x={780}
              y={637.5}
              fill="var(--muted)"
              fontFamily="var(--font-sans)"
              fontSize="13.5"
            >
              4.1 / 4.2 → 3.3: RL foundations for RLHF / DPO / GRPO
            </text>
          </g>
        </svg>
      </div>
    </section>
  );
};
