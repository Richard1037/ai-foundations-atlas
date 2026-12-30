import React, { useEffect, useRef } from 'react';
import { useThemeColors } from '../../hooks/useThemeColors';

export interface AtlasPointer {
  x: number;
  y: number;
  active: boolean;
}

interface AtlasFieldCanvasProps {
  activeStage: 'all' | string;
  pointer?: AtlasPointer;
}

type StageKey = 'all' | 'stage-0' | 'stage-1' | 'stage-2' | 'stage-3' | 'stage-4';

const STAGE_KEYS: StageKey[] = ['all', 'stage-0', 'stage-1', 'stage-2', 'stage-3', 'stage-4'];

function normalizeStage(stage: string): StageKey {
  if (
    stage === 'stage-0' ||
    stage === 'stage-1' ||
    stage === 'stage-2' ||
    stage === 'stage-3' ||
    stage === 'stage-4'
  ) {
    return stage;
  }
  return 'all';
}

function hexToRgba(color: string, alpha: number): string {
  const c = color.trim();
  const clamped = Math.max(0, Math.min(1, alpha));
  if (c.startsWith('#')) {
    let hex = c.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((ch) => ch + ch)
        .join('');
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        return `rgba(${r}, ${g}, ${b}, ${clamped})`;
      }
    }
  }
  const rgbMatch = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${clamped})`;
  }
  return `rgba(99, 179, 255, ${clamped})`;
}

interface DrawCtx {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  cx: number;
  cy: number;
  t: number;
  px: number;
  py: number;
  pWeight: number;
  isDark: boolean;
  borderStrong: string;
  fg: string;
  muted: string;
  accent: string;
  plot1: string;
  plot2: string;
  plot3: string;
  plot4: string;
}

function drawRegistrationGrid(d: DrawCtx, alpha: number) {
  const { ctx, w, h, cx, cy, muted, borderStrong, isDark } = d;
  ctx.save();
  ctx.globalAlpha = alpha;

  const startX = Math.max(w * 0.28, 0);
  const step = w < 640 ? 44 : 56;
  ctx.strokeStyle = hexToRgba(borderStrong, isDark ? 0.26 : 0.43);
  ctx.lineWidth = 0.75;

  // Fine right-biased coordinate crosshairs at focal center
  ctx.beginPath();
  ctx.moveTo(startX, cy);
  ctx.lineTo(w, cy);
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.stroke();

  // Graduated tick marks along horizontal and vertical datum axes
  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.24 : 0.36);
  ctx.beginPath();
  for (let x = cx; x <= w; x += step) {
    ctx.moveTo(x, cy - 3.5);
    ctx.lineTo(x, cy + 3.5);
  }
  for (let x = cx - step; x >= startX; x -= step) {
    ctx.moveTo(x, cy - 3.5);
    ctx.lineTo(x, cy + 3.5);
  }
  for (let y = cy; y <= h; y += step) {
    ctx.moveTo(cx - 3.5, y);
    ctx.lineTo(cx + 3.5, y);
  }
  for (let y = cy - step; y >= 0; y -= step) {
    ctx.moveTo(cx - 3.5, y);
    ctx.lineTo(cx + 3.5, y);
  }
  ctx.stroke();

  // Subtle corner graticule intersections on the right plate
  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.16 : 0.28);
  ctx.beginPath();
  const cols = Math.ceil((w - startX) / (step * 2));
  const rows = Math.ceil(h / (step * 1.5));
  for (let i = 1; i <= cols; i++) {
    const gx = cx + (i - Math.ceil(cols / 2)) * step * 2;
    if (gx < startX + 20 || gx > w - 12) continue;
    for (let j = -rows; j <= rows; j++) {
      const gy = cy + j * step * 1.5;
      if (gy < 12 || gy > h - 12) continue;
      if (Math.abs(gx - cx) < 12 && Math.abs(gy - cy) < 12) continue;
      ctx.moveTo(gx - 2.5, gy);
      ctx.lineTo(gx + 2.5, gy);
      ctx.moveTo(gx, gy - 2.5);
      ctx.lineTo(gx, gy + 2.5);
    }
  }
  ctx.stroke();

  ctx.restore();
}

function drawAllField(d: DrawCtx, alpha: number) {
  const { ctx, w, h, cx, cy, t, px, py, pWeight, isDark, plot1, plot3, muted, fg } = d;
  ctx.save();
  ctx.globalAlpha = alpha;

  const scale = Math.min(Math.max(w * 0.26, 170), 340);
  const tilt = -0.42;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const shiftX = (px - cx) * 0.035 * pWeight;
  const shiftY = (py - cy) * 0.035 * pWeight;
  const ocx = cx + shiftX;
  const ocy = cy + shiftY;

  // Concentric tilted anisotropic loss contours with gentle harmonic warp
  const levels = [0.22, 0.36, 0.52, 0.69, 0.88, 1.09, 1.32, 1.58, 1.88];
  levels.forEach((lv, idx) => {
    const rx = scale * lv * 1.18;
    const ry = scale * lv * 0.52;
    const isMajor = idx % 2 === 1;
    const baseAlpha = isDark
      ? isMajor
        ? 0.24 - idx * 0.014
        : 0.12 - idx * 0.006
      : isMajor
        ? 0.31 - idx * 0.014
        : 0.18 - idx * 0.006;

    ctx.beginPath();
    const steps = 96;
    for (let s = 0; s <= steps; s++) {
      const a = (s / steps) * Math.PI * 2;
      const warp = 1 + 0.055 * Math.sin(a * 2 + 0.4 + lv * 0.5) + 0.03 * Math.cos(a * 3 - 0.7);
      const lx = Math.cos(a) * rx * warp;
      const ly = Math.sin(a) * ry * warp;
      const x = ocx + lx * cosT - ly * sinT;
      const y = ocy + lx * sinT + ly * cosT;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = hexToRgba(idx < 4 ? plot1 : muted, Math.max(0.05, baseAlpha));
    ctx.lineWidth = isMajor ? 1.15 : 0.75;
    ctx.stroke();
  });

  // Dashed principal axis through optimum
  ctx.save();
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = hexToRgba(plot1, isDark ? 0.22 : 0.29);
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(ocx - cosT * scale * 1.65, ocy - sinT * scale * 1.65);
  ctx.lineTo(ocx + cosT * scale * 1.65, ocy + sinT * scale * 1.65);
  ctx.stroke();
  ctx.restore();

  // Flowing gradient geodesics curving toward optimum with subtle pointer gravity deflection
  const startAngles = [-2.65, -2.1, -1.35, -0.55, 0.2, 0.92, 1.72, 2.38];
  const rStart = scale * 1.48;
  const rEnd = scale * 0.07;

  startAngles.forEach((baseAngle, idx) => {
    const pts: Array<{ x: number; y: number }> = [];
    const steps = 42;
    const swirl = idx % 2 === 0 ? 0.52 : -0.44;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const ease = 1 - Math.pow(1 - u, 1.65);
      const r = rStart * (1 - ease) + rEnd * ease;
      const ang = baseAngle + swirl * Math.sin(u * Math.PI * 0.95) * (1 - 0.35 * u);
      const lx = Math.cos(ang) * r * 1.14;
      const ly = Math.sin(ang) * r * 0.56;
      let x = ocx + lx * cosT - ly * sinT;
      let y = ocy + lx * sinT + ly * cosT;

      // Gentle gravitational pull toward cursor
      if (pWeight > 0.001) {
        const dx = px - x;
        const dy = py - y;
        const distSq = dx * dx + dy * dy + 1600;
        const envelope = Math.sin(u * Math.PI);
        const pull = (3200 / distSq) * envelope * pWeight;
        x += dx * Math.min(pull, 0.14);
        y += dy * Math.min(pull, 0.14);
      }
      pts.push({ x, y });
    }

    ctx.beginPath();
    pts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    const isHighlight = idx === 1 || idx === 5;
    ctx.strokeStyle = hexToRgba(
      isHighlight ? plot3 : plot1,
      isDark ? (isHighlight ? 0.34 : 0.2) : isHighlight ? 0.39 : 0.26
    );
    ctx.lineWidth = isHighlight ? 1.25 : 0.9;
    ctx.stroke();

    // Animated tracer pulse drifting along each geodesic
    const travel = (t * (0.14 + (idx % 3) * 0.03) + idx * 0.23) % 1;
    const headIdx = travel * (steps - 1);
    const tailIdx = Math.max(0, headIdx - 8);
    const i0 = Math.floor(tailIdx);
    const i1 = Math.ceil(headIdx);

    ctx.beginPath();
    for (let i = i0; i <= i1 && i < pts.length; i++) {
      if (i === i0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = hexToRgba(isHighlight ? plot3 : plot1, isDark ? 0.58 : 0.62);
    ctx.lineWidth = isHighlight ? 1.85 : 1.45;
    ctx.stroke();

    const tip = pts[Math.min(pts.length - 1, Math.round(headIdx))];
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, isHighlight ? 2.2 : 1.7, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(isHighlight ? plot3 : fg, isDark ? 0.72 : 0.68);
    ctx.fill();
  });

  // Optimum target concentric rings
  ctx.beginPath();
  ctx.arc(ocx, ocy, 12, 0, Math.PI * 2);
  ctx.strokeStyle = hexToRgba(plot3, isDark ? 0.35 : 0.44);
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ocx, ocy, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(plot3, isDark ? 0.85 : 0.9);
  ctx.fill();

  // Subtle right-edge altitude caption linework (pure geometry, zero text)
  const tickX = Math.min(w - 28, ocx + scale * 1.15);
  const tickTop = Math.max(24, h * 0.24);
  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.18 : 0.3);
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(tickX, tickTop);
  ctx.lineTo(tickX, tickTop + 44);
  for (let i = 0; i <= 4; i++) {
    const ty = tickTop + i * 11;
    ctx.moveTo(tickX - 4, ty);
    ctx.lineTo(tickX, ty);
  }
  ctx.stroke();

  ctx.restore();
}

function drawStage0Field(d: DrawCtx, alpha: number) {
  const { ctx, w, h, cx, cy, t, px, py, pWeight, isDark, plot1, muted, borderStrong } = d;
  ctx.save();
  ctx.globalAlpha = alpha;

  const chartW = Math.min(Math.max(w * 0.34, 200), 410);
  const chartH = Math.min(Math.max(h * 0.44, 108), 166);
  const ox = cx - chartW * 0.54;
  const oy = Math.min(h - 24, cy + chartH * 0.46);
  const shiftX = ((px - cx) / Math.max(w, 1)) * 10 * pWeight;
  const shiftY = ((py - cy) / Math.max(h, 1)) * 8 * pWeight;

  // Fine copperplate axes and tick marks
  ctx.strokeStyle = hexToRgba(borderStrong, isDark ? 0.42 : 0.56);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ox, oy - chartH * 0.94);
  ctx.lineTo(ox, oy);
  ctx.lineTo(ox + chartW, oy);
  ctx.stroke();

  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.28 : 0.4);
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  for (let i = 1; i <= 5; i++) {
    const tx = ox + (i / 6) * chartW;
    ctx.moveTo(tx, oy);
    ctx.lineTo(tx, oy + 3.5);
  }
  for (let i = 1; i <= 4; i++) {
    const ty = oy - (i / 5) * chartH * 0.88;
    ctx.moveTo(ox - 3.5, ty);
    ctx.lineTo(ox, ty);
  }
  ctx.stroke();

  // Fitted linear regression line (yHat in normalized [0, 1] plot coords)
  const lineU0 = 0.14;
  const lineSlope = 0.68;
  const toX = (u: number) => ox + u * chartW + shiftX * (u - 0.5);
  const toY = (v: number) => oy - v * chartH * 0.9 + shiftY * 0.35;

  // Horizontal p = 0.5 logistic decision threshold hairline through sigmoid midpoint (u=0.5, v=0.48)
  const midY = toY(0.48);
  ctx.save();
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = hexToRgba(borderStrong, isDark ? 0.34 : 0.48);
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(ox + 2, midY);
  ctx.lineTo(ox + chartW - 2, midY);
  ctx.stroke();
  ctx.restore();

  // Deterministic scattered 2D points tinted subtly across two classes
  const classA: ReadonlyArray<readonly [number, number]> = [
    [0.08, 0.22], [0.13, 0.12], [0.19, 0.33], [0.24, 0.19],
    [0.31, 0.27], [0.36, 0.41], [0.42, 0.24], [0.47, 0.38],
    [0.54, 0.33], [0.61, 0.21], [0.68, 0.36],
  ];
  const classB: ReadonlyArray<readonly [number, number]> = [
    [0.35, 0.64], [0.44, 0.58], [0.51, 0.72], [0.57, 0.49],
    [0.63, 0.67], [0.69, 0.81], [0.74, 0.59], [0.79, 0.74],
    [0.85, 0.86], [0.91, 0.69], [0.94, 0.79],
  ];

  // Residual ticks connecting scattered points vertically to the fitted linear line
  ctx.strokeStyle = hexToRgba(borderStrong, isDark ? 0.36 : 0.48);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  [...classA, ...classB].forEach(([u, v], idx) => {
    if (idx % 2 === 1 && idx < 18) return;
    const x = toX(u);
    const y = toY(v);
    const yFit = toY(lineU0 + lineSlope * u);
    ctx.moveTo(x, y);
    ctx.lineTo(x, yFit);
  });
  ctx.stroke();

  // Fitted linear regression line
  ctx.strokeStyle = hexToRgba(plot1, isDark ? 0.66 : 0.76);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(toX(0.04), toY(lineU0 + lineSlope * 0.04));
  ctx.lineTo(toX(0.96), toY(lineU0 + lineSlope * 0.96));
  ctx.stroke();

  // Logistic decision boundary / sigmoid transition curve
  const sigmoidPts: Array<{ x: number; y: number }> = [];
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const u = 0.04 + (i / steps) * 0.92;
    const s = 1 / (1 + Math.exp(-(u - 0.5) * 9.5));
    const v = 0.1 + s * 0.76;
    sigmoidPts.push({ x: toX(u), y: toY(v) });
  }

  ctx.save();
  ctx.setLineDash([5, 3]);
  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.56 : 0.72);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  sigmoidPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();

  // Traveling probability marker along the sigmoid curve (static under reduced motion)
  const travel = (t * 0.2) % 1;
  const sigPt = sigmoidPts[Math.min(sigmoidPts.length - 1, Math.round(travel * (sigmoidPts.length - 1)))];
  ctx.beginPath();
  ctx.arc(sigPt.x, sigPt.y, 6.5, 0, Math.PI * 2);
  ctx.strokeStyle = hexToRgba(plot1, isDark ? 0.34 : 0.44);
  ctx.lineWidth = 0.95;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(sigPt.x, sigPt.y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(plot1, isDark ? 0.88 : 0.92);
  ctx.fill();

  // Class A: crisp hollow rings
  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.68 : 0.82);
  ctx.lineWidth = 1.15;
  classA.forEach(([u, v]) => {
    ctx.beginPath();
    ctx.arc(toX(u), toY(v), 2.8, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Class B: subtle solid plot1 points
  ctx.fillStyle = hexToRgba(plot1, isDark ? 0.62 : 0.72);
  classB.forEach(([u, v]) => {
    ctx.beginPath();
    ctx.arc(toX(u), toY(v), 2.7, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawStage1Field(d: DrawCtx, alpha: number) {
  const { ctx, w, cx, cy, t, px, py, pWeight, isDark, plot1, plot3, fg } = d;
  ctx.save();
  ctx.globalAlpha = alpha;

  const scale = Math.min(Math.max(w * 0.26, 165), 320);
  const tilt = -0.3;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const ocx = cx + (px - cx) * 0.025 * pWeight;
  const ocy = cy + (py - cy) * 0.025 * pWeight;

  const toWorld = (lx: number, ly: number) => ({
    x: ocx + lx * cosT - ly * sinT,
    y: ocy + lx * sinT + ly * cosT,
  });

  // Crisp elongated quadratic loss contours
  const radii = [0.22, 0.38, 0.56, 0.76, 0.98, 1.24, 1.54];
  radii.forEach((r, idx) => {
    ctx.beginPath();
    ctx.ellipse(ocx, ocy, scale * r * 1.26, scale * r * 0.42, tilt, 0, Math.PI * 2);
    ctx.strokeStyle = hexToRgba(plot1, isDark ? 0.28 - idx * 0.026 : 0.34 - idx * 0.024);
    ctx.lineWidth = idx === 2 || idx === 4 ? 1.2 : 0.85;
    ctx.stroke();
  });

  // Vanilla gradient descent zig-zag path in --plot-1
  const zigPts = [
    [-1.12, -0.34],
    [-0.92, 0.33],
    [-0.72, -0.25],
    [-0.55, 0.21],
    [-0.4, -0.16],
    [-0.28, 0.12],
    [-0.18, -0.08],
    [-0.1, 0.05],
    [-0.04, -0.02],
    [0, 0],
  ].map(([lx, ly]) => toWorld(lx * scale, ly * scale));

  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  zigPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = hexToRgba(plot1, isDark ? 0.62 : 0.66);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  zigPts.forEach((p, idx) => {
    if (idx === zigPts.length - 1) return;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
    ctx.strokeStyle = hexToRgba(plot1, isDark ? 0.72 : 0.64);
    ctx.lineWidth = 1.1;
    ctx.stroke();
  });

  // Damped momentum curve in --plot-3
  const momPts: Array<{ x: number; y: number }> = [];
  const momSteps = 56;
  for (let i = 0; i <= momSteps; i++) {
    const u = i / momSteps;
    const lx = -1.12 * scale * Math.pow(1 - u, 1.55) + 0.09 * scale * Math.sin(u * Math.PI * 1.35) * (1 - u);
    const ly =
      -0.34 * scale * Math.pow(1 - u, 2.1) +
      0.08 * scale * Math.sin(u * Math.PI * 2.1) * Math.pow(1 - u, 1.2);
    momPts.push(toWorld(lx, ly));
  }
  ctx.beginPath();
  momPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = hexToRgba(plot3, isDark ? 0.72 : 0.76);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Animated traveling dot along momentum trajectory
  const progress = (t * 0.24) % 1;
  const mp = momPts[Math.min(momPts.length - 1, Math.round(progress * (momPts.length - 1)))];
  ctx.beginPath();
  ctx.arc(mp.x, mp.y, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(plot3, 0.92);
  ctx.fill();

  // Start node and optimum marker
  ctx.beginPath();
  ctx.arc(zigPts[0].x, zigPts[0].y, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(fg, isDark ? 0.85 : 0.78);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ocx, ocy, 11, 0, Math.PI * 2);
  ctx.strokeStyle = hexToRgba(plot3, isDark ? 0.44 : 0.4);
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ocx, ocy, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(plot3, 0.9);
  ctx.fill();

  ctx.restore();
}

function drawStage2Field(d: DrawCtx, alpha: number) {
  const { ctx, w, h, cx, cy, t, px, py, pWeight, isDark, plot2, muted, fg } = d;
  ctx.save();
  ctx.globalAlpha = alpha;

  const spanX = Math.min(Math.max(w * 0.42, 240), 540);
  const leftX = cx - spanX * 0.56;
  const layers = 8;
  const dx = spanX / (layers - 1);
  const baseAmp = Math.min(h * 0.28, 86);
  const pointerTilt = ((py - cy) / Math.max(h, 1)) * 18 * pWeight;
  const phaseShift = ((px - cx) / Math.max(w, 1)) * 0.9 * pWeight;

  // Variance envelope bounds
  ctx.save();
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.28 : 0.3);
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(leftX - 24, cy - baseAmp * 0.95);
  ctx.lineTo(leftX + spanX + 24, cy - baseAmp * 0.95);
  ctx.moveTo(leftX - 24, cy + baseAmp * 0.95);
  ctx.lineTo(leftX + spanX + 24, cy + baseAmp * 0.95);
  ctx.stroke();
  ctx.restore();

  // Layered residual signal waves
  const waves = 6;
  for (let wi = 0; wi < waves; wi++) {
    const norm = (wi / (waves - 1)) * 2 - 1;
    ctx.beginPath();
    const steps = 80;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const x = leftX + u * spanX;
      const carrier = Math.sin(u * Math.PI * 2.5 + wi * 0.65 - t * 0.55 + phaseShift);
      const decay = 0.72 + 0.28 * Math.cos(u * Math.PI * 0.5);
      const y = cy + norm * baseAmp * 0.68 * decay + carrier * (12 + 6 * Math.abs(norm)) + pointerTilt * u;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const accentWave = wi === 1 || wi === 4;
    ctx.strokeStyle = hexToRgba(plot2, isDark ? (accentWave ? 0.48 : 0.22) : accentWave ? 0.5 : 0.28);
    ctx.lineWidth = accentWave ? 1.55 : 0.95;
    ctx.stroke();
  }

  // Residual skip arcs across pairs of layers
  for (let i = 0; i < layers - 2; i += 2) {
    const x1 = leftX + i * dx;
    const x2 = leftX + (i + 2) * dx;
    const midX = (x1 + x2) / 2;
    const arcY = cy - baseAmp * (1.02 + (i % 4 === 0 ? 0.22 : 0.08));
    ctx.beginPath();
    ctx.moveTo(x1, cy - baseAmp * 0.62);
    ctx.quadraticCurveTo(midX, arcY, x2, cy - baseAmp * 0.62);
    ctx.strokeStyle = hexToRgba(plot2, isDark ? 0.42 : 0.46);
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Animated traveling signal bead along skip arc
    const u = (t * 0.32 + i * 0.19) % 1;
    const bx = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * midX + u * u * x2;
    const by =
      (1 - u) * (1 - u) * (cy - baseAmp * 0.62) +
      2 * (1 - u) * u * arcY +
      u * u * (cy - baseAmp * 0.62);
    ctx.beginPath();
    ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(fg, isDark ? 0.8 : 0.65);
    ctx.fill();
  }

  // Vertical layer station spines & subtle node ticks
  for (let i = 0; i < layers; i++) {
    const lx = leftX + i * dx;
    ctx.beginPath();
    ctx.moveTo(lx, cy - baseAmp * 0.88);
    ctx.lineTo(lx, cy + baseAmp * 0.88);
    ctx.strokeStyle = hexToRgba(muted, isDark ? 0.28 : 0.3);
    ctx.lineWidth = 0.85;
    ctx.stroke();

    for (let n = -2; n <= 2; n++) {
      const ny = cy + n * baseAmp * 0.32;
      ctx.beginPath();
      ctx.arc(lx, ny, n === 0 ? 2.5 : 1.7, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(n === 0 ? plot2 : muted, isDark ? (n === 0 ? 0.82 : 0.42) : n === 0 ? 0.72 : 0.36);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawStage3Field(d: DrawCtx, alpha: number) {
  const { ctx, w, h, cx, cy, t, px, py, pWeight, isDark, plot3, muted, fg } = d;
  ctx.save();
  ctx.globalAlpha = alpha;

  const rMax = Math.min(Math.max(h * 0.38, 72), 118);
  const rcX = cx + Math.min(w * 0.04, 34);
  const rcY = cy - h * 0.05;
  const cursorAngle = Math.atan2(py - rcY, px - rcX) * 0.2 * pWeight;

  // Concentric RoPE rotary phase circles
  const ringRadii = [0.28, 0.5, 0.74, 1];
  ringRadii.forEach((f, idx) => {
    const r = rMax * f;
    ctx.beginPath();
    ctx.arc(rcX, rcY, r, 0, Math.PI * 2);
    ctx.strokeStyle = hexToRgba(plot3, isDark ? 0.32 - idx * 0.04 : 0.37 - idx * 0.03);
    ctx.lineWidth = idx === ringRadii.length - 1 ? 1.25 : 0.9;
    ctx.stroke();

    // Harmonic phase vector hand
    const omega = 0.55 / (1 + idx * 0.65);
    const angle = -Math.PI * 0.42 + idx * 0.85 + t * omega + cursorAngle;
    const vx = rcX + Math.cos(angle) * r;
    const vy = rcY + Math.sin(angle) * r;
    ctx.beginPath();
    ctx.moveTo(rcX, rcY);
    ctx.lineTo(vx, vy);
    ctx.strokeStyle = hexToRgba(plot3, isDark ? 0.42 : 0.38);
    ctx.lineWidth = 1.05;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(vx, vy, idx === 0 ? 2.4 : 2.8, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(idx % 2 === 0 ? plot3 : fg, isDark ? 0.85 : 0.72);
    ctx.fill();
  });

  // Fine protractor angle ticks on outer ring
  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.3 : 0.32);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let deg = 0; deg < 360; deg += 15) {
    const a = (deg * Math.PI) / 180;
    const inner = deg % 45 === 0 ? rMax - 7 : rMax - 3.5;
    ctx.moveTo(rcX + Math.cos(a) * inner, rcY + Math.sin(a) * inner);
    ctx.lineTo(rcX + Math.cos(a) * (rMax + 2), rcY + Math.sin(a) * (rMax + 2));
  }
  ctx.stroke();

  // Causal attention baseline and upper-triangular arc rays
  const tokenCount = 8;
  const span = Math.min(Math.max(w * 0.34, 210), 420);
  const startX = cx - span * 0.62;
  const baseY = Math.min(h - 32, rcY + rMax * 0.92);
  const tx = (i: number) => startX + (i / (tokenCount - 1)) * span;

  ctx.beginPath();
  ctx.moveTo(startX - 10, baseY);
  ctx.lineTo(startX + span + 10, baseY);
  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.34 : 0.34);
  ctx.lineWidth = 1;
  ctx.stroke();

  for (let q = 1; q < tokenCount; q++) {
    for (let k = 0; k < q; k++) {
      const dist = q - k;
      if (dist > 4 && (q + k) % 2 === 1) continue;
      const x1 = tx(k);
      const x2 = tx(q);
      const height = 18 + dist * 16 + (q % 2) * 5;
      const weight = Math.max(0.12, 0.52 - dist * 0.08);
      ctx.beginPath();
      ctx.moveTo(x1, baseY);
      ctx.quadraticCurveTo((x1 + x2) / 2, baseY - height, x2, baseY);
      ctx.strokeStyle = hexToRgba(plot3, isDark ? weight : Math.min(0.68, weight + 0.06));
      ctx.lineWidth = dist === 1 ? 1.35 : 0.9;
      ctx.stroke();
    }
  }

  for (let i = 0; i < tokenCount; i++) {
    ctx.beginPath();
    ctx.arc(tx(i), baseY, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(i === tokenCount - 1 ? plot3 : fg, isDark ? 0.78 : 0.65);
    ctx.fill();
  }

  ctx.restore();
}

function drawStage4Field(d: DrawCtx, alpha: number) {
  const { ctx, w, h, cx, cy, t, px, py, pWeight, isDark, plot4, muted, fg } = d;
  ctx.save();
  ctx.globalAlpha = alpha;

  // GPU Roofline frontier anchored right-of-center
  const chartW = Math.min(Math.max(w * 0.34, 210), 420);
  const chartH = Math.min(Math.max(h * 0.44, 110), 164);
  const ox = cx - chartW * 0.54;
  const oy = Math.min(h - 22, cy + chartH * 0.44);
  const shift = ((px - cx) / Math.max(w, 1)) * 14 * pWeight;
  const ridgeX = ox + chartW * 0.44 + shift;
  const ceilingY = oy - chartH * 0.76 + ((py - cy) / Math.max(h, 1)) * 10 * pWeight;

  // Subtle axes
  ctx.beginPath();
  ctx.moveTo(ox, oy - chartH * 0.92);
  ctx.lineTo(ox, oy);
  ctx.lineTo(ox + chartW, oy);
  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.34 : 0.34);
  ctx.lineWidth = 1;
  ctx.stroke();

  // Lower dashed baseline roofline
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(ox + 6, oy - 12);
  ctx.lineTo(ridgeX + 26, ceilingY + 26);
  ctx.lineTo(ox + chartW - 8, ceilingY + 26);
  ctx.strokeStyle = hexToRgba(muted, isDark ? 0.32 : 0.32);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Active compute/bandwidth roofline
  ctx.beginPath();
  ctx.moveTo(ox + 6, oy - 22);
  ctx.lineTo(ridgeX, ceilingY);
  ctx.lineTo(ox + chartW - 4, ceilingY);
  ctx.strokeStyle = hexToRgba(plot4, isDark ? 0.78 : 0.82);
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Ridge-point crosshair
  ctx.save();
  ctx.setLineDash([2, 4]);
  ctx.beginPath();
  ctx.moveTo(ridgeX, ceilingY);
  ctx.lineTo(ridgeX, oy);
  ctx.strokeStyle = hexToRgba(plot4, isDark ? 0.35 : 0.32);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(ridgeX, ceilingY, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(plot4, 0.92);
  ctx.fill();

  // Sweeping Bellman value trajectory arcs converging toward optimum/goal node
  const goalX = ox + chartW * 0.88;
  const goalY = ceilingY - 4;
  const starts = [
    [ox + chartW * 0.14, oy - chartH * 0.16],
    [ox + chartW * 0.24, oy - chartH * 0.06],
    [ox + chartW * 0.36, oy - chartH * 0.22],
    [ox + chartW * 0.56, oy - chartH * 0.14],
  ];

  starts.forEach(([sx, sy], idx) => {
    const cpx = sx + (goalX - sx) * 0.42;
    const cpy = Math.min(sy, goalY) - 24 - idx * 8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cpx, cpy, goalX, goalY);
    ctx.strokeStyle = hexToRgba(plot4, isDark ? 0.34 : 0.3);
    ctx.lineWidth = 1.1;
    ctx.stroke();

    const u = (t * (0.22 + idx * 0.03) + idx * 0.27) % 1;
    const bx = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cpx + u * u * goalX;
    const by = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cpy + u * u * goalY;
    ctx.beginPath();
    ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(fg, isDark ? 0.78 : 0.62);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(muted, isDark ? 0.55 : 0.5);
    ctx.fill();
  });

  ctx.beginPath();
  ctx.arc(goalX, goalY, 8.5, 0, Math.PI * 2);
  ctx.strokeStyle = hexToRgba(plot4, isDark ? 0.45 : 0.4);
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(goalX, goalY, 2.8, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(plot4, 0.9);
  ctx.fill();

  ctx.restore();
}

export const AtlasFieldCanvas: React.FC<AtlasFieldCanvasProps> = ({ activeStage, pointer }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const colors = useThemeColors();
  const colorsRef = useRef(colors);
  const targetStageRef = useRef<StageKey>(normalizeStage(activeStage));
  const pointerRef = useRef<AtlasPointer>({ x: 0, y: 0, active: false });
  const drawOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    colorsRef.current = colors;
    drawOnceRef.current?.();
  }, [colors]);

  useEffect(() => {
    targetStageRef.current = normalizeStage(activeStage);
    drawOnceRef.current?.();
  }, [activeStage]);

  useEffect(() => {
    pointerRef.current = pointer ?? { x: 0, y: 0, active: false };
  }, [pointer]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = motionQuery.matches;
    let width = 1;
    let height = 1;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    const weights: Record<StageKey, number> = {
      all: 0,
      'stage-0': 0,
      'stage-1': 0,
      'stage-2': 0,
      'stage-3': 0,
      'stage-4': 0,
    };
    weights[targetStageRef.current] = 1;

    let smoothPx = 0;
    let smoothPy = 0;
    let smoothPointerWeight = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced) {
        renderFrame(0, true);
      }
    };

    const renderFrame = (dt: number, snap: boolean) => {
      const c = colorsRef.current;
      const isDark = c.theme === 'dark';
      const target = targetStageRef.current;

      if (snap) {
        STAGE_KEYS.forEach((key) => {
          weights[key] = key === target ? 1 : 0;
        });
        smoothPointerWeight = 0;
      } else {
        const blend = 1 - Math.exp(-dt * 7.5);
        STAGE_KEYS.forEach((key) => {
          const goal = key === target ? 1 : 0;
          weights[key] += (goal - weights[key]) * blend;
          if (Math.abs(goal - weights[key]) < 0.002) {
            weights[key] = goal;
          }
        });

        const ptr = pointerRef.current;
        const pGoal = ptr.active ? 1 : 0;
        smoothPointerWeight += (pGoal - smoothPointerWeight) * (1 - Math.exp(-dt * 6));
        if (ptr.active) {
          smoothPx += (ptr.x - smoothPx) * (1 - Math.exp(-dt * 9));
          smoothPy += (ptr.y - smoothPy) * (1 - Math.exp(-dt * 9));
        }
      }

      ctx.clearRect(0, 0, width, height);

      const isMobile = width < 640;
      const cx = width * (isMobile ? 0.88 : 0.72);
      const cy = height * (isMobile ? 0.28 : 0.54);
      const mobileAlpha = isMobile ? 0.55 : 1;

      if (smoothPx === 0 && smoothPy === 0) {
        smoothPx = cx;
        smoothPy = cy;
      }

      const d: DrawCtx = {
        ctx,
        w: width,
        h: height,
        cx,
        cy,
        t: elapsed,
        px: smoothPx,
        py: smoothPy,
        pWeight: smoothPointerWeight,
        isDark,
        borderStrong: c.borderStrong,
        fg: c.fg,
        muted: c.muted,
        accent: c.accent,
        plot1: c.plot1,
        plot2: c.plot2,
        plot3: c.plot3,
        plot4: c.plot4,
      };

      drawRegistrationGrid(d, 0.9 * mobileAlpha);
      if (weights.all > 0.01) drawAllField(d, weights.all * mobileAlpha);
      if (weights['stage-0'] > 0.01) drawStage0Field(d, weights['stage-0'] * mobileAlpha);
      if (weights['stage-1'] > 0.01) drawStage1Field(d, weights['stage-1'] * mobileAlpha);
      if (weights['stage-2'] > 0.01) drawStage2Field(d, weights['stage-2'] * mobileAlpha);
      if (weights['stage-3'] > 0.01) drawStage3Field(d, weights['stage-3'] * mobileAlpha);
      if (weights['stage-4'] > 0.01) drawStage4Field(d, weights['stage-4'] * mobileAlpha);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;
      renderFrame(dt, false);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    drawOnceRef.current = () => {
      if (reduced) {
        renderFrame(0, true);
      }
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      reduced = event.matches;
      if (reduced) {
        stop();
        renderFrame(0, true);
      } else {
        start();
      }
    };

    resize();
    if (reduced) {
      renderFrame(0, true);
    } else {
      renderFrame(0, true);
      start();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    motionQuery.addEventListener('change', onMotionChange);

    return () => {
      stop();
      observer.disconnect();
      motionQuery.removeEventListener('change', onMotionChange);
      drawOnceRef.current = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="block w-full h-full pointer-events-none select-none"
    />
  );
};
