import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeGaussianRocPr,
  computeGdTrajectories,
  crossEntropySingle,
  gdStabilityRegime,
} from '../src/lib/labMath';
import {
  bceLossFromLogit,
  fitLogistic,
  fitOls,
  fitPca2D,
  generateGeometryDataset,
  generateLinearLogisticDataset,
  runKmeans,
  runNumpyMlpStepDemo,
} from '../src/lib/stage0Math';

test('Lab 1.1: default trajectory matches Code Lab 1.1 at step 40', () => {
  const res = computeGdTrajectories({ x: 2.0, y: 1.0 }, 25, 0.06, 0.65, 40);
  assert.equal(res.gdRegime, 'converging');
  assert.equal(res.overflowed, false);
  assert.ok(Math.abs(res.gdLossUnclamped[40] - 0.014166) < 1e-5, `gd loss was ${res.gdLossUnclamped[40]}`);
  assert.ok(Math.abs(res.momLossUnclamped[40] - 1e-6) < 5e-7, `mom loss was ${res.momLossUnclamped[40]}`);
});

test('Lab 1.1: critical oscillation at lr = 2/kappa maintains constant |y_t| = 1', () => {
  const kappa = 25;
  const lr = 2 / kappa;
  assert.equal(gdStabilityRegime(lr, kappa), 'critical-oscillation');

  const res = computeGdTrajectories({ x: 2.0, y: 1.0 }, kappa, lr, 0.0, 40);
  assert.equal(res.gdRegime, 'critical-oscillation');
  assert.equal(res.overflowed, false);
  for (let t = 0; t <= 40; t++) {
    const expectedSign = t % 2 === 0 ? 1 : -1;
    assert.ok(Math.abs(res.gd[t].y - expectedSign) < 1e-12, `step ${t}: y=${res.gd[t].y}`);
    assert.ok(Math.abs(Math.abs(res.gd[t].y) - 1) < 1e-12);
  }
});

test('Lab 1.1: diverging lr > 2/kappa grows unclamped past 1e5 and flags clipping', () => {
  const res = computeGdTrajectories({ x: 2.0, y: 1.0 }, 25, 0.085, 0.0, 50);
  assert.equal(res.gdRegime, 'diverging');
  assert.equal(res.anyDisplayClipped, true);
  assert.ok(res.gdLossUnclamped[40] > 1e5, `step 40 loss=${res.gdLossUnclamped[40]}`);
  assert.ok(res.gdLossUnclamped[50] > res.gdLossUnclamped[40]);
  assert.ok(Number.isFinite(res.gdLossUnclamped[40]));
});

test('Lab 1.1: extreme overflow is guarded cleanly without NaN crash', () => {
  const res = computeGdTrajectories({ x: 2.0, y: 1.0 }, 40, 0.11, 0.9, 60);
  assert.equal(res.gdRegime, 'diverging');
  assert.equal(res.overflowed, true);
  assert.equal(res.anyDisplayClipped, true);
  for (const pt of res.gd) {
    assert.ok(!Number.isNaN(pt.x) && !Number.isNaN(pt.y));
  }
  for (const pt of res.mom) {
    assert.ok(!Number.isNaN(pt.x) && !Number.isNaN(pt.y));
  }
});

test('crossEntropySingle is exact -log(p_true) and strictly decreasing', () => {
  assert.ok(crossEntropySingle(1) === 0);
  assert.ok(Math.abs(crossEntropySingle(0.5) - Math.LN2) < 1e-12);
  assert.ok(Math.abs(crossEntropySingle(0.01) - Math.log(100)) < 1e-12);
  assert.ok(Math.abs(crossEntropySingle(0.01) - 4.60517) < 1e-4);

  const ps = [0.99, 0.5, 0.1, 0.01, 1e-4, 1e-8];
  for (let i = 1; i < ps.length; i++) {
    assert.ok(crossEntropySingle(ps[i]) > crossEntropySingle(ps[i - 1]));
  }
  // Logarithmic divergence: multiplying p by 0.1 adds ln(10)
  const diff = crossEntropySingle(1e-8) - crossEntropySingle(1e-7);
  assert.ok(Math.abs(diff - Math.LN10) < 1e-10);
});

test('computeGaussianRocPr: random d\'=0 baseline and class skew invariance', () => {
  const randSkew = computeGaussianRocPr(0, 20, 0.5, 1, 10);
  assert.ok(Math.abs(randSkew.rocAuc - 0.5) < 0.01, `random rocAuc=${randSkew.rocAuc}`);
  assert.ok(
    Math.abs(randSkew.prAuc - randSkew.prevalence) < 0.02,
    `random prAuc=${randSkew.prAuc} vs prevalence=${randSkew.prevalence}`
  );

  const balanced = computeGaussianRocPr(1.6, 1, 1.0, 1, 10);
  const skewed = computeGaussianRocPr(1.6, 20, 1.0, 1, 10);
  assert.ok(
    Math.abs(balanced.rocAuc - skewed.rocAuc) < 0.02,
    `rocAuc shifted: ${balanced.rocAuc} vs ${skewed.rocAuc}`
  );
  assert.ok(skewed.prAuc < balanced.prAuc - 0.25, `prAuc did not drop sharply: ${balanced.prAuc} -> ${skewed.prAuc}`);
  assert.ok(skewed.fp > balanced.fp * 10, `expected FPs to rise sharply: ${balanced.fp} -> ${skewed.fp}`);
  // At threshold=1.0, FPR ≈ 0.159, FNR ≈ 0.274; with fpCost=1, fnCost=10:
  // balanced cost = 0.5*(10*0.274 + 1*0.159) ≈ 1.45, skewed cost = (1/21)*2.74 + (20/21)*0.159 ≈ 0.28.
  // When raising threshold costs or comparing per-positive / total FP burden with higher FP cost (fpCost=2):
  const balHighFp = computeGaussianRocPr(1.6, 1, 1.0, 2, 1);
  const skewHighFp = computeGaussianRocPr(1.6, 20, 1.0, 2, 1);
  assert.ok(
    skewHighFp.expectedCost > balHighFp.expectedCost,
    `expected cost under fpCost=2 should rise with more negatives: ${balHighFp.expectedCost} -> ${skewHighFp.expectedCost}`
  );
});

test('Stage 0: determinism, OLS recovery, stable BCE, monotonic K-means, exact PCA, MLP loss drop', () => {
  const ds1 = generateLinearLogisticDataset(42, 180, 0.25);
  const ds2 = generateLinearLogisticDataset(42, 180, 0.25);
  assert.deepEqual(ds1, ds2);

  const trainX = ds1.train.map((s) => [s.x1, s.x2]);
  const trainY = ds1.train.map((s) => s.y);
  const valX = ds1.val.map((s) => [s.x1, s.x2]);
  const valY = ds1.val.map((s) => s.y);
  const ols = fitOls(trainX, trainY, valX, valY);
  assert.ok(Math.abs(ols.w[0] - 1.4) < 0.15, `ols w0=${ols.w[0]}`);
  assert.ok(Math.abs(ols.w[1] - -0.8) < 0.15, `ols w1=${ols.w[1]}`);
  assert.ok(Math.abs(ols.b - 0.3) < 0.15, `ols b=${ols.b}`);
  assert.ok(ols.valMse < 0.2);

  // Numerically stable BCE for extreme logits (+/- 500)
  assert.ok(bceLossFromLogit(500, 1) >= 0 && bceLossFromLogit(500, 1) < 1e-12);
  assert.ok(bceLossFromLogit(-500, 0) >= 0 && bceLossFromLogit(-500, 0) < 1e-12);
  assert.ok(Math.abs(bceLossFromLogit(500, 0) - 500) < 1e-9);
  assert.ok(Math.abs(bceLossFromLogit(-500, 1) - 500) < 1e-9);
  assert.ok(Number.isFinite(bceLossFromLogit(500, 0)));
  assert.ok(Number.isFinite(bceLossFromLogit(-500, 1)));

  const trainZ = ds1.train.map((s) => s.z);
  const valZ = ds1.val.map((s) => s.z);
  const log = fitLogistic(trainX, trainZ, 0.3, 200, valX, valZ);
  assert.ok(log.trainLoss < log.lossHistory[0]);
  assert.ok(log.valAcc > 0.8);

  const clusters = generateGeometryDataset(42, 'clusters', 120, 0.2);
  const cX = clusters.train.map((s) => [s.x1, s.x2]);
  const km = runKmeans(cX, 3, 42, 12);
  assert.equal(km.wcssHistory.length, 12);
  for (let i = 1; i < km.wcssHistory.length; i++) {
    assert.ok(
      km.wcssHistory[i] <= km.wcssHistory[i - 1] + 1e-9,
      `WCSS increased at step ${i}: ${km.wcssHistory[i - 1]} -> ${km.wcssHistory[i]}`
    );
  }
  assert.ok(km.wcssHistory[km.wcssHistory.length - 1] < km.wcssHistory[0]);

  const pca = fitPca2D(trainX);
  const evrSum = pca.explainedVarianceRatio[0] + pca.explainedVarianceRatio[1];
  assert.ok(Math.abs(evrSum - 1) < 1e-12, `evrSum=${evrSum}`);
  assert.ok(
    Math.abs(pca.reconMse - pca.eigenvalues[1]) < 1e-12,
    `reconMse=${pca.reconMse} vs lam2=${pca.eigenvalues[1]}`
  );

  const mlp = runNumpyMlpStepDemo(7, 0.2, 60, 16, 'tanh');
  assert.ok(mlp.finalLoss < mlp.initialLoss * 0.5, `MLP loss ${mlp.initialLoss} -> ${mlp.finalLoss}`);
  assert.equal(mlp.snapshots.length, 60);
});
