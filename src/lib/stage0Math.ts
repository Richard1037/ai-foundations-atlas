// Pure, deterministic numerical routines for Stage 0 ("From Data to Learning").
// Zero React or DOM dependencies so every calculation stays reproducible across renders.

export interface SensorSample {
  x1: number;
  x2: number;
  y: number;
  z: 0 | 1;
}

export interface LinearLogisticDataset {
  seed: number;
  n: number;
  noise: number;
  train: SensorSample[];
  val: SensorSample[];
}

export interface GeometrySample {
  x1: number;
  x2: number;
  label: 0 | 1;
}

export interface GeometryDataset {
  seed: number;
  kind: 'linear' | 'clusters' | 'rings';
  n: number;
  noise: number;
  train: GeometrySample[];
  val: GeometrySample[];
}

export interface OlsResult {
  w: number[];
  b: number;
  trainMse: number;
  valMse: number;
  usedJitter: boolean;
}

export interface LogisticResult {
  w: number[];
  b: number;
  trainLoss: number;
  valLoss: number;
  trainAcc: number;
  valAcc: number;
  lossHistory: number[];
  valLossHistory: number[];
}

export interface SvmResult {
  w: number[];
  b: number;
  lossHistory: number[];
  trainAcc: number;
  margin: number;
}

export interface TreeNode {
  leaf: boolean;
  prob: number;
  prediction: 0 | 1;
  depth: number;
  feature?: 0 | 1;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

export interface KmeansIteration {
  centroids: number[][];
  assignments: number[];
  wcss: number;
}

export interface KmeansResult {
  centroids: number[][];
  assignments: number[];
  wcssHistory: number[];
  iterations: KmeansIteration[];
}

export interface Pca2DResult {
  mean: [number, number];
  cov: [[number, number], [number, number]];
  eigenvalues: [number, number];
  components: [[number, number], [number, number]];
  explainedVarianceRatio: [number, number];
  reconMse: number;
  centered: [number, number][];
}

export interface MlpStepSnapshot {
  step: number;
  forwardSample: { x1: number; x2: number; z: 0 | 1; logit: number; prob: number; hNorm: number };
  loss: number;
  gradNormW1: number;
  gradNormW2: number;
  maxDeltaParam: number;
  valAcc: number;
  batchIndices: number[];
}

export interface MlpDemoResult {
  seed: number;
  lr: number;
  steps: number;
  activation: 'tanh' | 'sigmoid';
  batchSize: number;
  initialLoss: number;
  finalLoss: number;
  lossHistory: number[];
  valLossHistory: number[];
  gradNormHistory: number[];
  trainAcc: number;
  valAcc: number;
  snapshots: MlpStepSnapshot[];
  trainSamples: GeometrySample[];
  valSamples: GeometrySample[];
  predict: (x1: number, x2: number) => number;
}

/** Deterministic 32-bit PRNG (Mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic uniform + Box-Muller standard normal generator pair. */
export function makeGaussianRng(seed: number): { rand: () => number; randn: () => number } {
  const rand = mulberry32(seed);
  let spare: number | null = null;
  const randn = () => {
    if (spare !== null) {
      const value = spare;
      spare = null;
      return value;
    }
    let u = 0;
    let v = 0;
    while (u <= 1e-12) u = rand();
    while (v <= 1e-12) v = rand();
    const mag = Math.sqrt(-2.0 * Math.log(u));
    spare = mag * Math.sin(2.0 * Math.PI * v);
    return mag * Math.cos(2.0 * Math.PI * v);
  };
  return { rand, randn };
}

/** Numerically stable logistic sigmoid. */
export function sigmoid(logit: number): number {
  if (logit >= 0) {
    const z = Math.exp(-logit);
    return 1 / (1 + z);
  }
  const z = Math.exp(logit);
  return z / (1 + z);
}

/**
 * Exact binary cross-entropy loss -log(p_true) for a single logit and binary label z in {0, 1}.
 * Uses max(t, 0) - t*z + log1p(exp(-|t|)) to avoid overflow and log(0).
 */
export function bceLossFromLogit(logit: number, z: number): number {
  return Math.max(logit, 0) - logit * z + Math.log1p(Math.exp(-Math.abs(logit)));
}

/**
 * Unified Stage 0 2D sensor-reading dataset with explicit 70/30 train/val split.
 * Regression target: y = 1.4*x1 - 0.8*x2 + 0.3 + eps
 * Binary target:     z = 1[1.2*x1 - 0.9*x2 + 0.1 + eps > 0]
 */
export function generateLinearLogisticDataset(
  seed = 42,
  n = 120,
  noise = 0.35
): LinearLogisticDataset {
  const { randn } = makeGaussianRng(seed);
  const all: SensorSample[] = [];
  for (let i = 0; i < n; i++) {
    const x1 = randn() * 0.95;
    const x2 = randn() * 0.95;
    const epsY = randn() * noise;
    const epsZ = randn() * noise;
    const y = 1.4 * x1 - 0.8 * x2 + 0.3 + epsY;
    const z: 0 | 1 = 1.2 * x1 - 0.9 * x2 + 0.1 + epsZ > 0 ? 1 : 0;
    all.push({ x1, x2, y, z });
  }
  const splitIdx = Math.max(1, Math.min(n - 1, Math.round(n * 0.7)));
  return {
    seed,
    n,
    noise,
    train: all.slice(0, splitIdx),
    val: all.slice(splitIdx),
  };
}

/**
 * Synthetic 2D geometry datasets built on the same sensor coordinate range (x1, x2).
 * - linear:   same separating rule as Module 0.1
 * - clusters: three operating clusters (two assigned class 1, one class 0)
 * - rings:    concentric inner (class 1) and outer (class 0) sensor rings
 */
export function generateGeometryDataset(
  seed = 42,
  kind: 'linear' | 'clusters' | 'rings' = 'linear',
  n = 120,
  noise = 0.2
): GeometryDataset {
  const { rand, randn } = makeGaussianRng(seed);
  const all: GeometrySample[] = [];

  for (let i = 0; i < n; i++) {
    if (kind === 'linear') {
      const x1 = randn() * 0.95;
      const x2 = randn() * 0.95;
      const label: 0 | 1 = 1.2 * x1 - 0.9 * x2 + 0.1 + randn() * noise > 0 ? 1 : 0;
      all.push({ x1, x2, label });
    } else if (kind === 'clusters') {
      const cluster = i % 3;
      if (cluster === 0) {
        all.push({
          x1: -1.1 + randn() * (0.3 + noise * 0.45),
          x2: -0.75 + randn() * (0.28 + noise * 0.45),
          label: 0,
        });
      } else if (cluster === 1) {
        all.push({
          x1: 0.95 + randn() * (0.3 + noise * 0.45),
          x2: 0.9 + randn() * (0.28 + noise * 0.45),
          label: 1,
        });
      } else {
        all.push({
          x1: 0.85 + randn() * (0.32 + noise * 0.45),
          x2: -0.95 + randn() * (0.28 + noise * 0.45),
          label: 0,
        });
      }
    } else {
      const inner = i % 2 === 0;
      const theta = rand() * Math.PI * 2;
      const radius = (inner ? 0.58 : 1.48) + randn() * (0.08 + noise * 0.35);
      all.push({
        x1: radius * Math.cos(theta),
        x2: radius * Math.sin(theta),
        label: inner ? 1 : 0,
      });
    }
  }

  // Deterministic Fisher-Yates shuffle so 70/30 split balances clusters and rings evenly.
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = all[i];
    all[i] = all[j];
    all[j] = tmp;
  }

  const splitIdx = Math.max(1, Math.min(n - 1, Math.round(n * 0.7)));
  return {
    seed,
    kind,
    n,
    noise,
    train: all.slice(0, splitIdx),
    val: all.slice(splitIdx),
  };
}

/** Solve A x = b via Gaussian elimination with partial pivoting. Returns null if singular. */
function solveLinearSystem(matrix: number[][], rhs: number[]): number[] | null {
  const m = matrix.length;
  const aug = matrix.map((row, idx) => [...row, rhs[idx]]);

  for (let col = 0; col < m; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(aug[col][col]);
    for (let r = col + 1; r < m; r++) {
      const val = Math.abs(aug[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-12) return null;
    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }
    const pivot = aug[col][col];
    for (let r = col + 1; r < m; r++) {
      const factor = aug[r][col] / pivot;
      for (let c = col; c <= m; c++) {
        aug[r][c] -= factor * aug[col][c];
      }
    }
  }

  const sol = new Array<number>(m).fill(0);
  for (let r = m - 1; r >= 0; r--) {
    let sum = aug[r][m];
    for (let c = r + 1; c < m; c++) {
      sum -= aug[r][c] * sol[c];
    }
    sol[r] = sum / aug[r][r];
  }
  return sol;
}

function computeMse(X: number[][], y: number[], w: number[], b: number): number {
  if (X.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < X.length; i++) {
    let pred = b;
    for (let j = 0; j < w.length; j++) pred += w[j] * X[i][j];
    const diff = pred - y[i];
    total += diff * diff;
  }
  return total / X.length;
}

/**
 * Ordinary Least Squares via normal equations.
 * Applies tiny ridge jitter (1e-8) ONLY to feature columns if singular; intercept stays unregularized.
 */
export function fitOls(
  X: number[][],
  y: number[],
  valX?: number[][],
  valY?: number[]
): OlsResult {
  const n = X.length;
  const d = n > 0 ? X[0].length : 0;
  const m = d + 1;

  const gram: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const rhs = new Array<number>(m).fill(0);

  for (let i = 0; i < n; i++) {
    const row = X[i];
    for (let j = 0; j < d; j++) {
      rhs[j] += row[j] * y[i];
      for (let k = 0; k < d; k++) {
        gram[j][k] += row[j] * row[k];
      }
      gram[j][d] += row[j];
      gram[d][j] += row[j];
    }
    gram[d][d] += 1;
    rhs[d] += y[i];
  }

  let usedJitter = false;
  let theta = solveLinearSystem(gram, rhs);
  if (!theta) {
    usedJitter = true;
    const jittered = gram.map((row) => [...row]);
    for (let j = 0; j < d; j++) {
      jittered[j][j] += 1e-8;
    }
    theta = solveLinearSystem(jittered, rhs) ?? new Array<number>(m).fill(0);
  }

  const w = theta.slice(0, d);
  const b = theta[d] ?? 0;
  const trainMse = computeMse(X, y, w, b);
  const valMse = valX && valY && valX.length > 0 ? computeMse(valX, valY, w, b) : trainMse;
  return { w, b, trainMse, valMse, usedJitter };
}

function evalLogistic(
  X: number[][],
  z: number[],
  w: number[],
  b: number
): { loss: number; acc: number } {
  if (X.length === 0) return { loss: 0, acc: 0 };
  let totalLoss = 0;
  let correct = 0;
  for (let i = 0; i < X.length; i++) {
    let logit = b;
    for (let j = 0; j < w.length; j++) logit += w[j] * X[i][j];
    totalLoss += bceLossFromLogit(logit, z[i]);
    const pred = logit >= 0 ? 1 : 0;
    if (pred === z[i]) correct += 1;
  }
  return { loss: totalLoss / X.length, acc: correct / X.length };
}

/**
 * Full-batch gradient descent for binary Logistic Regression with exact BCE loss.
 */
export function fitLogistic(
  X: number[][],
  z: number[],
  lr = 0.25,
  steps = 200,
  valX?: number[][],
  valZ?: number[]
): LogisticResult {
  const n = X.length;
  const d = n > 0 ? X[0].length : 0;
  const w = new Array<number>(d).fill(0);
  let b = 0;
  const lossHistory: number[] = [];
  const valLossHistory: number[] = [];

  for (let s = 0; s < steps; s++) {
    const gradW = new Array<number>(d).fill(0);
    let gradB = 0;
    let totalLoss = 0;

    for (let i = 0; i < n; i++) {
      let logit = b;
      for (let j = 0; j < d; j++) logit += w[j] * X[i][j];
      totalLoss += bceLossFromLogit(logit, z[i]);
      const err = sigmoid(logit) - z[i];
      for (let j = 0; j < d; j++) gradW[j] += err * X[i][j];
      gradB += err;
    }

    lossHistory.push(n > 0 ? totalLoss / n : 0);
    if (valX && valZ && valX.length > 0) {
      valLossHistory.push(evalLogistic(valX, valZ, w, b).loss);
    }

    if (n > 0) {
      for (let j = 0; j < d; j++) {
        w[j] -= lr * (gradW[j] / n);
      }
      b -= lr * (gradB / n);
    }
  }

  const trainEval = evalLogistic(X, z, w, b);
  const valEval = valX && valZ && valX.length > 0 ? evalLogistic(valX, valZ, w, b) : trainEval;

  return {
    w,
    b,
    trainLoss: trainEval.loss,
    valLoss: valEval.loss,
    trainAcc: trainEval.acc,
    valAcc: valEval.acc,
    lossHistory,
    valLossHistory,
  };
}

/** Deterministic k-nearest neighbors soft probability for binary labels in {0, 1}. */
export function predictKnn(
  trainX: number[][],
  trainY: number[],
  queryX: number[],
  k: number
): number {
  const n = trainX.length;
  if (n === 0) return 0.5;
  const clampedK = Math.max(1, Math.min(k, n));
  const dists = trainX.map((pt, idx) => {
    let sq = 0;
    for (let j = 0; j < queryX.length; j++) {
      const diff = pt[j] - queryX[j];
      sq += diff * diff;
    }
    return { sq, idx, label: trainY[idx] };
  });
  dists.sort((a, b) => (a.sq !== b.sq ? a.sq - b.sq : a.idx - b.idx));
  let pos = 0;
  for (let i = 0; i < clampedK; i++) pos += dists[i].label;
  return pos / clampedK;
}

/**
 * Linear SVM via subgradient descent on:
 *   L(w, b) = (1/N) * sum max(0, 1 - y_i (w^T x_i + b)) + (lambda / 2) * ||w||^2
 * Labels yPm1 must be in {-1, +1}. Intercept b is unregularized.
 */
export function fitLinearSvm(
  X: number[][],
  yPm1: number[],
  lr = 0.08,
  lambda = 0.05,
  steps = 300
): SvmResult {
  const n = X.length;
  const d = n > 0 ? X[0].length : 0;
  const w = new Array<number>(d).fill(0);
  let b = 0;
  const lossHistory: number[] = [];

  for (let s = 0; s < steps; s++) {
    const gradW = w.map((wj) => lambda * wj);
    let gradB = 0;
    let hingeSum = 0;

    for (let i = 0; i < n; i++) {
      let score = b;
      for (let j = 0; j < d; j++) score += w[j] * X[i][j];
      const margin = yPm1[i] * score;
      if (margin < 1) {
        hingeSum += 1 - margin;
        for (let j = 0; j < d; j++) gradW[j] -= (yPm1[i] * X[i][j]) / n;
        gradB -= yPm1[i] / n;
      }
    }

    let regNormSq = 0;
    for (let j = 0; j < d; j++) regNormSq += w[j] * w[j];
    lossHistory.push((n > 0 ? hingeSum / n : 0) + 0.5 * lambda * regNormSq);

    const stepLr = lr / (1 + 0.004 * s);
    for (let j = 0; j < d; j++) w[j] -= stepLr * gradW[j];
    b -= stepLr * gradB;
  }

  let correct = 0;
  for (let i = 0; i < n; i++) {
    let score = b;
    for (let j = 0; j < d; j++) score += w[j] * X[i][j];
    if ((score >= 0 ? 1 : -1) === yPm1[i]) correct += 1;
  }
  const norm = Math.sqrt(w.reduce((acc, v) => acc + v * v, 0));
  return {
    w,
    b,
    lossHistory,
    trainAcc: n > 0 ? correct / n : 0,
    margin: norm > 1e-9 ? 1 / norm : 0,
  };
}

function giniImpurity(pos: number, total: number): number {
  if (total === 0) return 0;
  const p = pos / total;
  return 2 * p * (1 - p);
}

/** Deterministic binary Gini decision tree for 2D inputs. */
export function fitDepthStumpTree(X: number[][], z: number[], maxDepth: number): TreeNode {
  const build = (indices: number[], depth: number): TreeNode => {
    const total = indices.length;
    let pos = 0;
    for (const idx of indices) pos += z[idx];
    const prob = total === 0 ? 0.5 : pos / total;
    const prediction: 0 | 1 = prob >= 0.5 ? 1 : 0;

    if (depth >= maxDepth || total <= 3 || pos === 0 || pos === total) {
      return { leaf: true, prob, prediction, depth };
    }

    let bestScore = Infinity;
    let bestFeat: 0 | 1 = 0;
    let bestThreshold = 0;
    let bestLeft: number[] = [];
    let bestRight: number[] = [];

    for (const feat of [0, 1] as const) {
      const sorted = [...indices].sort((a, b) =>
        X[a][feat] !== X[b][feat] ? X[a][feat] - X[b][feat] : a - b
      );
      let leftPos = 0;
      for (let i = 0; i < sorted.length - 1; i++) {
        const idx = sorted[i];
        leftPos += z[idx];
        const currVal = X[idx][feat];
        const nextVal = X[sorted[i + 1]][feat];
        if (nextVal - currVal < 1e-9) continue;

        const leftCount = i + 1;
        const rightCount = total - leftCount;
        const rightPos = pos - leftPos;
        const score =
          (leftCount * giniImpurity(leftPos, leftCount) +
            rightCount * giniImpurity(rightPos, rightCount)) /
          total;
        if (score < bestScore - 1e-12) {
          bestScore = score;
          bestFeat = feat;
          bestThreshold = 0.5 * (currVal + nextVal);
          bestLeft = sorted.slice(0, leftCount);
          bestRight = sorted.slice(leftCount);
        }
      }
    }

    if (bestLeft.length === 0 || bestRight.length === 0) {
      return { leaf: true, prob, prediction, depth };
    }

    return {
      leaf: false,
      prob,
      prediction,
      depth,
      feature: bestFeat,
      threshold: bestThreshold,
      left: build(bestLeft, depth + 1),
      right: build(bestRight, depth + 1),
    };
  };

  return build(
    X.map((_, idx) => idx),
    0
  );
}

export function predictTree(node: TreeNode, x: number[]): number {
  let curr = node;
  while (!curr.leaf && curr.feature !== undefined && curr.threshold !== undefined) {
    curr = x[curr.feature] <= curr.threshold ? curr.left! : curr.right!;
  }
  return curr.prob;
}

/**
 * Deterministic Lloyd K-means clustering recording exact WCSS at every iteration.
 * Keeps centroids fixed when a cluster becomes empty so WCSS is monotonically non-increasing.
 */
export function runKmeans(X: number[][], k: number, seed = 42, iters = 10): KmeansResult {
  const n = X.length;
  const d = n > 0 ? X[0].length : 2;
  const clampedK = Math.max(1, Math.min(k, Math.max(1, n)));
  const rng = mulberry32(seed);

  // Deterministic sample-without-replacement initialization.
  const chosen: number[] = [];
  const pool = X.map((_, idx) => idx);
  for (let c = 0; c < clampedK && pool.length > 0; c++) {
    const pick = Math.floor(rng() * pool.length);
    chosen.push(pool[pick]);
    pool.splice(pick, 1);
  }
  let centroids = chosen.map((idx) => [...X[idx]]);

  const assignPoints = (cents: number[][]) => {
    const assignments = new Array<number>(n).fill(0);
    let wcss = 0;
    for (let i = 0; i < n; i++) {
      let bestC = 0;
      let bestDist = Infinity;
      for (let c = 0; c < cents.length; c++) {
        let sq = 0;
        for (let j = 0; j < d; j++) {
          const diff = X[i][j] - cents[c][j];
          sq += diff * diff;
        }
        if (sq < bestDist) {
          bestDist = sq;
          bestC = c;
        }
      }
      assignments[i] = bestC;
      wcss += bestDist;
    }
    return { assignments, wcss };
  };

  const iterations: KmeansIteration[] = [];
  const wcssHistory: number[] = [];

  for (let t = 0; t < iters; t++) {
    const { assignments, wcss } = assignPoints(centroids);
    iterations.push({
      centroids: centroids.map((c) => [...c]),
      assignments: [...assignments],
      wcss,
    });
    wcssHistory.push(wcss);

    const sums = Array.from({ length: clampedK }, () => new Array<number>(d).fill(0));
    const counts = new Array<number>(clampedK).fill(0);
    for (let i = 0; i < n; i++) {
      const c = assignments[i];
      counts[c] += 1;
      for (let j = 0; j < d; j++) sums[c][j] += X[i][j];
    }
    centroids = centroids.map((prev, c) =>
      counts[c] > 0 ? sums[c].map((v) => v / counts[c]) : [...prev]
    );
  }

  const final = iterations[iterations.length - 1] ?? {
    centroids,
    assignments: [],
    wcss: 0,
  };
  return {
    centroids: final.centroids,
    assignments: final.assignments,
    wcssHistory,
    iterations,
  };
}

/**
 * Exact 2D PCA via closed-form symmetric 2x2 covariance eigen-decomposition.
 * Uses population covariance (1/N) so rank-1 reconstruction MSE equals eigenvalues[1] exactly.
 */
export function fitPca2D(X: number[][]): Pca2DResult {
  const n = X.length;
  if (n === 0) {
    return {
      mean: [0, 0],
      cov: [
        [1, 0],
        [0, 0],
      ],
      eigenvalues: [0, 0],
      components: [
        [1, 0],
        [0, 1],
      ],
      explainedVarianceRatio: [0.5, 0.5],
      reconMse: 0,
      centered: [],
    };
  }

  let mx = 0;
  let my = 0;
  for (const row of X) {
    mx += row[0];
    my += row[1];
  }
  mx /= n;
  my /= n;

  const centered: [number, number][] = X.map((row) => [row[0] - mx, row[1] - my]);
  let a = 0;
  let b = 0;
  let c = 0;
  for (const [dx, dy] of centered) {
    a += dx * dx;
    b += dx * dy;
    c += dy * dy;
  }
  a /= n;
  b /= n;
  c /= n;

  const trace = a + c;
  const disc = Math.sqrt(Math.max(0, (a - c) * (a - c) + 4 * b * b));
  const lam1 = Math.max(0, 0.5 * (trace + disc));
  const lam2 = Math.max(0, 0.5 * (trace - disc));

  let v1x = 1;
  let v1y = 0;
  if (Math.abs(b) > 1e-12) {
    v1x = lam1 - c;
    v1y = b;
  } else if (c > a) {
    v1x = 0;
    v1y = 1;
  }
  const len1 = Math.hypot(v1x, v1y) || 1;
  v1x /= len1;
  v1y /= len1;

  // Enforce deterministic eigenvector sign convention.
  if (Math.abs(v1x) >= Math.abs(v1y) ? v1x < 0 : v1y < 0) {
    v1x = -v1x;
    v1y = -v1y;
  }

  const v2x = -v1y;
  const v2y = v1x;

  let reconErr = 0;
  for (const [dx, dy] of centered) {
    const score1 = dx * v1x + dy * v1y;
    const rx = dx - score1 * v1x;
    const ry = dy - score1 * v1y;
    reconErr += rx * rx + ry * ry;
  }
  const reconMse = reconErr / n;
  const totalVar = lam1 + lam2;
  const ratio1 = totalVar > 1e-12 ? lam1 / totalVar : 0.5;
  const ratio2 = totalVar > 1e-12 ? lam2 / totalVar : 0.5;

  return {
    mean: [mx, my],
    cov: [
      [a, b],
      [b, c],
    ],
    eigenvalues: [lam1, lam2],
    components: [
      [v1x, v1y],
      [v2x, v2y],
    ],
    explainedVarianceRatio: [ratio1, ratio2],
    reconMse,
    centered,
  };
}

/**
 * Vectorized 2-layer MLP (2 -> 8 -> 1) training trace mirroring the exact 5-step PyTorch loop:
 *   1. forward   2. loss   3. zero_grad   4. backward   5. step
 * Uses concentric rings from the unified 2D sensor coordinate space so non-linearity clearly matters.
 */
export function runNumpyMlpStepDemo(
  seed = 7,
  lr = 0.2,
  steps = 60,
  batchSize = 16,
  activation: 'tanh' | 'sigmoid' = 'tanh'
): MlpDemoResult {
  const ds = generateGeometryDataset(seed, 'rings', 120, 0.18);
  const train = ds.train;
  const val = ds.val;
  const hidden = 8;
  const { rand, randn } = makeGaussianRng(seed + 101);

  const scale1 = activation === 'tanh' ? 1.1 : 1.4;
  const W1: number[][] = Array.from({ length: hidden }, () => [
    randn() * scale1,
    randn() * scale1,
  ]);
  const b1: number[] = new Array<number>(hidden).fill(0);
  const W2: number[] = Array.from({ length: hidden }, () => randn() * 0.7);
  let b2 = 0;

  const act = (u: number) => (activation === 'tanh' ? Math.tanh(u) : sigmoid(u));
  const dActFromOut = (h: number) => (activation === 'tanh' ? 1 - h * h : h * (1 - h));

  const forwardOne = (x1: number, x2: number) => {
    const h = new Array<number>(hidden);
    for (let j = 0; j < hidden; j++) {
      h[j] = act(W1[j][0] * x1 + W1[j][1] * x2 + b1[j]);
    }
    let logit = b2;
    for (let j = 0; j < hidden; j++) logit += W2[j] * h[j];
    return { h, logit, prob: sigmoid(logit) };
  };

  const evaluate = (rows: GeometrySample[]) => {
    let loss = 0;
    let correct = 0;
    for (const s of rows) {
      const { logit } = forwardOne(s.x1, s.x2);
      loss += bceLossFromLogit(logit, s.label);
      if ((logit >= 0 ? 1 : 0) === s.label) correct += 1;
    }
    return {
      loss: rows.length > 0 ? loss / rows.length : 0,
      acc: rows.length > 0 ? correct / rows.length : 0,
    };
  };

  const effBatch = Math.max(4, Math.min(batchSize, train.length));
  const lossHistory: number[] = [];
  const valLossHistory: number[] = [];
  const gradNormHistory: number[] = [];
  const snapshots: MlpStepSnapshot[] = [];

  for (let step = 0; step < steps; step++) {
    // Deterministic shuffled mini-batch indices.
    const batchIndices: number[] = [];
    for (let i = 0; i < effBatch; i++) {
      batchIndices.push(Math.floor(rand() * train.length));
    }

    // Step 3 (conceptually before backward): zero_grad
    const gW1: number[][] = Array.from({ length: hidden }, () => [0, 0]);
    const gb1 = new Array<number>(hidden).fill(0);
    const gW2 = new Array<number>(hidden).fill(0);
    let gb2 = 0;

    let batchLoss = 0;
    let sampleInfo = { x1: 0, x2: 0, z: 0 as 0 | 1, logit: 0, prob: 0.5, hNorm: 0 };

    for (let bi = 0; bi < effBatch; bi++) {
      const s = train[batchIndices[bi]];
      // Step 1: forward
      const { h, logit, prob } = forwardOne(s.x1, s.x2);
      // Step 2: loss
      batchLoss += bceLossFromLogit(logit, s.label);
      if (bi === 0) {
        const hNorm = Math.sqrt(h.reduce((acc, v) => acc + v * v, 0));
        sampleInfo = { x1: s.x1, x2: s.x2, z: s.label, logit, prob, hNorm };
      }
      // Step 4: backward (chain rule for BCE + sigmoid simplifies cleanly to prob - z)
      const dLogit = (prob - s.label) / effBatch;
      gb2 += dLogit;
      for (let j = 0; j < hidden; j++) {
        gW2[j] += dLogit * h[j];
        const dPre = dLogit * W2[j] * dActFromOut(h[j]);
        gb1[j] += dPre;
        gW1[j][0] += dPre * s.x1;
        gW1[j][1] += dPre * s.x2;
      }
    }

    const meanBatchLoss = batchLoss / effBatch;
    let normW1Sq = 0;
    let normW2Sq = 0;
    let maxDelta = 0;

    // Step 5: optimizer step
    for (let j = 0; j < hidden; j++) {
      normW1Sq += gW1[j][0] * gW1[j][0] + gW1[j][1] * gW1[j][1];
      normW2Sq += gW2[j] * gW2[j];
      const d0 = lr * gW1[j][0];
      const d1 = lr * gW1[j][1];
      const db1 = lr * gb1[j];
      const d2 = lr * gW2[j];
      W1[j][0] -= d0;
      W1[j][1] -= d1;
      b1[j] -= db1;
      W2[j] -= d2;
      maxDelta = Math.max(maxDelta, Math.abs(d0), Math.abs(d1), Math.abs(db1), Math.abs(d2));
    }
    const db2 = lr * gb2;
    b2 -= db2;
    maxDelta = Math.max(maxDelta, Math.abs(db2));

    const trainEval = evaluate(train);
    const valEval = evaluate(val);
    lossHistory.push(trainEval.loss);
    valLossHistory.push(valEval.loss);
    gradNormHistory.push(Math.sqrt(normW1Sq + normW2Sq));

    snapshots.push({
      step: step + 1,
      forwardSample: sampleInfo,
      loss: meanBatchLoss,
      gradNormW1: Math.sqrt(normW1Sq),
      gradNormW2: Math.sqrt(normW2Sq),
      maxDeltaParam: maxDelta,
      valAcc: valEval.acc,
      batchIndices,
    });
  }

  // Evaluate learned classifier snapshot using final frozen weights.
  const frozenW1 = W1.map((row) => [row[0], row[1]]);
  const frozenB1 = [...b1];
  const frozenW2 = [...W2];
  const frozenB2 = b2;
  const predict = (x1: number, x2: number) => {
    let logit = frozenB2;
    for (let j = 0; j < hidden; j++) {
      const h = act(frozenW1[j][0] * x1 + frozenW1[j][1] * x2 + frozenB1[j]);
      logit += frozenW2[j] * h;
    }
    return sigmoid(logit);
  };

  const finalTrain = evaluate(train);
  const finalVal = evaluate(val);

  return {
    seed,
    lr,
    steps,
    activation,
    batchSize: effBatch,
    initialLoss: lossHistory[0] ?? 0,
    finalLoss: lossHistory[lossHistory.length - 1] ?? 0,
    lossHistory,
    valLossHistory,
    gradNormHistory,
    trainAcc: finalTrain.acc,
    valAcc: finalVal.acc,
    snapshots,
    trainSamples: train,
    valSamples: val,
    predict,
  };
}
