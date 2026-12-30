export type GdRegime = 'converging' | 'critical-oscillation' | 'diverging';

export interface GdPoint {
  x: number;
  y: number;
}

export const GD_VIEWPORT = {
  xMin: -3.2,
  xMax: 3.2,
  yMin: -1.6,
  yMax: 1.6,
} as const;

export const GD_OVERFLOW_LIMIT = 1e12;
const STABILITY_TOL = 1e-9;

export function gdLoss(p: GdPoint, kappa: number): number {
  return 0.5 * (p.x * p.x + kappa * p.y * p.y);
}

export function gdGrad(p: GdPoint, kappa: number): GdPoint {
  return { x: p.x, y: kappa * p.y };
}

/**
 * Classifies vanilla GD stability on f(x, y) = 0.5 * (x^2 + kappa * y^2).
 * Both Hessian eigenvalues (1 and kappa) must satisfy lr * lambda <= 2.
 */
export function gdStabilityRegime(lr: number, kappa: number): GdRegime {
  const maxEigen = Math.max(1, kappa);
  const product = lr * maxEigen;
  if (Math.abs(product - 2) <= STABILITY_TOL) return 'critical-oscillation';
  if (product > 2 + STABILITY_TOL) return 'diverging';
  return 'converging';
}

export interface GdTrajectoryResult {
  gd: GdPoint[];
  mom: GdPoint[];
  gdRegime: GdRegime;
  gdLossUnclamped: number[];
  momLossUnclamped: number[];
  anyDisplayClipped: boolean;
  gdOverflowed: boolean;
  momOverflowed: boolean;
  overflowed: boolean;
}

function isOutsideViewport(p: GdPoint): boolean {
  return (
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.y) ||
    p.x < GD_VIEWPORT.xMin ||
    p.x > GD_VIEWPORT.xMax ||
    p.y < GD_VIEWPORT.yMin ||
    p.y > GD_VIEWPORT.yMax
  );
}

function exceedsOverflowLimit(x: number, y: number): boolean {
  return (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    Math.abs(x) > GD_OVERFLOW_LIMIT ||
    Math.abs(y) > GD_OVERFLOW_LIMIT
  );
}

function clampToOverflow(val: number): number {
  if (!Number.isFinite(val)) return val < 0 ? -GD_OVERFLOW_LIMIT : GD_OVERFLOW_LIMIT;
  return Math.max(-GD_OVERFLOW_LIMIT, Math.min(GD_OVERFLOW_LIMIT, val));
}

/**
 * Simulates vanilla GD and classical Heavy Ball momentum without premature +/-12 clamping.
 * Numerical overflow is guarded cleanly only past 1e12 or non-finite values.
 */
export function computeGdTrajectories(
  start: GdPoint,
  kappa: number,
  lr: number,
  beta: number,
  maxSteps: number
): GdTrajectoryResult {
  const gd: GdPoint[] = [{ ...start }];
  const mom: GdPoint[] = [{ ...start }];
  const gdLossUnclamped: number[] = [gdLoss(start, kappa)];
  const momLossUnclamped: number[] = [gdLoss(start, kappa)];

  let pG: GdPoint = { ...start };
  let pM: GdPoint = { ...start };
  let v: GdPoint = { x: 0, y: 0 };
  let gdOverflowed = exceedsOverflowLimit(pG.x, pG.y);
  let momOverflowed = exceedsOverflowLimit(pM.x, pM.y);
  let anyDisplayClipped = isOutsideViewport(start);

  for (let i = 0; i < maxSteps; i++) {
    if (!gdOverflowed) {
      const gG = gdGrad(pG, kappa);
      const nextX = pG.x - lr * gG.x;
      const nextY = pG.y - lr * gG.y;
      if (exceedsOverflowLimit(nextX, nextY)) {
        gdOverflowed = true;
        pG = { x: clampToOverflow(nextX), y: clampToOverflow(nextY) };
        gdLossUnclamped.push(Infinity);
      } else {
        pG = { x: nextX, y: nextY };
        gdLossUnclamped.push(gdLoss(pG, kappa));
      }
    } else {
      gdLossUnclamped.push(Infinity);
    }
    gd.push({ ...pG });
    if (isOutsideViewport(pG)) anyDisplayClipped = true;

    if (!momOverflowed) {
      const gM = gdGrad(pM, kappa);
      const nextVx = beta * v.x + gM.x;
      const nextVy = beta * v.y + gM.y;
      const nextX = pM.x - lr * nextVx;
      const nextY = pM.y - lr * nextVy;
      if (exceedsOverflowLimit(nextVx, nextVy) || exceedsOverflowLimit(nextX, nextY)) {
        momOverflowed = true;
        v = { x: clampToOverflow(nextVx), y: clampToOverflow(nextVy) };
        pM = { x: clampToOverflow(nextX), y: clampToOverflow(nextY) };
        momLossUnclamped.push(Infinity);
      } else {
        v = { x: nextVx, y: nextVy };
        pM = { x: nextX, y: nextY };
        momLossUnclamped.push(gdLoss(pM, kappa));
      }
    } else {
      momLossUnclamped.push(Infinity);
    }
    mom.push({ ...pM });
    if (isOutsideViewport(pM)) anyDisplayClipped = true;
  }

  return {
    gd,
    mom,
    gdRegime: gdStabilityRegime(lr, kappa),
    gdLossUnclamped,
    momLossUnclamped,
    anyDisplayClipped,
    gdOverflowed,
    momOverflowed,
    overflowed: gdOverflowed || momOverflowed,
  };
}

/**
 * Exact single-sample cross-entropy loss: -ln(p_true).
 * Grows logarithmically to +infinity as p_true approaches 0+.
 */
export function crossEntropySingle(pTrue: number): number {
  return -Math.log(pTrue);
}

export function normalPdf(x: number, mu: number, sigma = 1): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

// Fast error function approximation (Abramowitz & Stegun 7.1.26)
function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-ax * ax));
  return sign * y;
}

export function normalCdf(x: number, mu: number, sigma = 1): number {
  return 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)));
}

export interface GaussianRocPrResult {
  tp: number;
  fn: number;
  fp: number;
  tn: number;
  tpr: number;
  fpr: number;
  precision: number;
  recall: number;
  f1: number;
  prevalence: number;
  rocPts: Array<{ fpr: number; tpr: number }>;
  prPts: Array<{ r: number; p: number }>;
  rocAuc: number;
  prAuc: number;
  expectedCost: number;
}

/**
 * Exact analytic ROC/PR rates and expected decision cost per sample for Gaussian scores:
 *   Neg ~ N(0, 1), Pos ~ N(dPrime, 1), class ratio 1 : negRatio.
 */
export function computeGaussianRocPr(
  dPrime: number,
  negRatio: number,
  threshold: number,
  fpCost = 1,
  fnCost = 10
): GaussianRocPrResult {
  const nPos = 100;
  const nNeg = nPos * negRatio;
  const prevalence = nPos / (nPos + nNeg);

  const tpr = 1 - normalCdf(threshold, dPrime, 1);
  const fpr = 1 - normalCdf(threshold, 0, 1);
  const tp = Math.round(nPos * tpr);
  const fn = nPos - tp;
  const fp = Math.round(nNeg * fpr);
  const tn = nNeg - fp;
  const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
  const recall = tpr;
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);

  // Expected decision cost per instance under prevalence pi and asymmetric (fpCost, fnCost)
  const expectedCost = prevalence * fnCost * (1 - tpr) + (1 - prevalence) * fpCost * fpr;

  const rocPts: Array<{ fpr: number; tpr: number }> = [{ fpr: 0, tpr: 0 }];
  const prPts: Array<{ r: number; p: number }> = [];
  for (let t = 6.0; t >= -4.0; t -= 0.08) {
    const rTpr = 1 - normalCdf(t, dPrime, 1);
    const rFpr = 1 - normalCdf(t, 0, 1);
    rocPts.push({ fpr: rFpr, tpr: rTpr });
    const denom = nPos * rTpr + nNeg * rFpr;
    if (denom > 1e-6) {
      prPts.push({ r: rTpr, p: (nPos * rTpr) / denom });
    }
  }
  rocPts.push({ fpr: 1, tpr: 1 });

  let rocAuc = 0;
  for (let i = 1; i < rocPts.length; i++) {
    rocAuc += (rocPts[i].fpr - rocPts[i - 1].fpr) * 0.5 * (rocPts[i].tpr + rocPts[i - 1].tpr);
  }

  let prAuc = 0;
  for (let i = 1; i < prPts.length; i++) {
    prAuc += (prPts[i].r - prPts[i - 1].r) * 0.5 * (prPts[i].p + prPts[i - 1].p);
  }

  return {
    tp,
    fn,
    fp,
    tn,
    tpr,
    fpr,
    precision,
    recall,
    f1,
    prevalence,
    rocPts,
    prPts,
    rocAuc,
    prAuc,
    expectedCost,
  };
}
