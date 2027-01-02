import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import S01, { windLine, windChance } from '../src/lessons/S01';
import S02 from '../src/lessons/S02';
import S03 from '../src/lessons/S03';
import S13, { voteError } from '../src/lessons/S13';
import S14, { atThreshold, ranking } from '../src/lessons/S14';
import S21 from '../src/lessons/S21';
import S22 from '../src/lessons/S22';
import S23, { purePenalty, schedule, turn } from '../src/lessons/S23';
import S24, { compare, trace, retrieve } from '../src/lessons/S24';
import S31 from '../src/lessons/S31';
import S32 from '../src/lessons/S32';
import S33 from '../src/lessons/S33';
import S34 from '../src/lessons/S34';
import S41 from '../src/lessons/S41';
import S42 from '../src/lessons/S42';
import S43, { budget, roof, tiled } from '../src/lessons/S43';
import S44, { familyRisk, resample } from '../src/lessons/S44';

for (const [order, Component, experiments, choices] of [
  ['0.1', S01, 3, 10], ['0.2', S02, 3, 11], ['0.3', S03, 3, 11],
  ['1.3', S13, 3, 12], ['1.4', S14, 3, 12],
  ['2.1', S21, 3, 11], ['2.2', S22, 3, 12],
  ['2.3', S23, 3, 12], ['2.4', S24, 3, 12],
  ['3.1', S31, 4, 16], ['3.2', S32, 4, 16],
  ['3.3', S33, 4, 16], ['3.4', S34, 4, 16],
  ['4.1', S41, 3, 12], ['4.2', S42, 3, 12],
  ['4.3', S43, 3, 12], ['4.4', S44, 3, 12],
] as const) {
  test(`${order} renders its figures, experiments, math and final recap`, () => {
    const html = renderToStaticMarkup(createElement(Component));
    assert.match(html, /<figure role="img"/);
    assert.match(html, /class="katex"/);
    assert.doesNotMatch(html, /katex-error|>NaN<|<pre\b/);
    assert.equal(html.match(/class="experiment"/g)?.length, experiments);
    assert.equal(html.match(/aria-pressed=/g)?.length, choices);
    assert.match(html, /type="range"/);
    assert.match(html, /class="lesson-summary"/);
  });
}

test('independent votes help only if the individual voter beats chance', () => {
  assert.ok(Math.abs(voteError(3, .2) - .104) < 1e-10);
  assert.equal(voteError(9, .5), .5);
  assert.ok(voteError(9, .7) > .7);
});

test('GD overshoots a sensitive dial while Adam keeps the two dials together', () => {
  const fast = turn(100, .021, false);
  assert.equal(fast[1], 2.1);
  assert.ok(Math.abs(fast[2] + .21) < 1e-10);
  const x = turn(1, .021, true);
  turn(100, .021, true).forEach((y, i) => assert.ok(Math.abs(y - x[i]) < 1e-7));
});

test('first-step shrinkage and the 24-step schedule agree with the worked examples', () => {
  for (const w of [1, 4]) {
    assert.ok(Math.abs(purePenalty(w, .5, 1, true)[1] - (w - .1)) < 1e-7);
    assert.equal(purePenalty(w, .5, 1, false)[1], w * .95);
  }
  assert.ok(purePenalty(1, .5, 16, true)[16] < 0);
  assert.ok(purePenalty(1, .5, 16, false)[16] > 0);
  const runs = [[0, 0], [4, 0], [4, 1], [12, 1]].map(([warm, tail]) => schedule(.3, warm, tail));
  assert.deepEqual(runs.map(r => +r.values[24].toFixed(3)), [1.563, 1.491, .558, .993]);
  assert.equal(runs[2].rates[23], 0);
});

test('a rare failure is sensitive to base rates and top-rank changes', () => {
  const none = atThreshold(100);
  assert.equal(none.accuracy, .995);
  assert.equal(none.precision, null);
  assert.equal(atThreshold(78).precision, .75);
  assert.equal(atThreshold(78, 10).precision, 3 / 13);
  assert.equal(atThreshold(78, 10).recall, .6);
  assert.equal(atThreshold(38).fn, 0);
  assert.equal(atThreshold(0, 10).fp, 9950);
  assert.equal(ranking(false).reversed, 9);
  assert.ok(Math.abs(ranking(false).ap - ranking(true).ap - .1) < 1e-10);
});

test('shift, state decay and content lookup on the sorting line', () => {
  for (let n = -4; n <= 4; n++) assert.equal(compare(n, 0).difference, 0);
  assert.equal(compare(2, 1).difference, 1);
  assert.equal(trace(.5, 4, 0)[4], .0625);
  assert.equal(trace(.5, 4, 1)[4], .3125);
  assert.equal(retrieve(.5, 2)[0], 4 / 7);
  assert.equal(retrieve(.5, 6)[0], 64 / 73);
  assert.ok(retrieve(1.25, 6)[0] < .5);
});

test('retrieval lower bounds and storage estimates agree with the examples', () => {
  assert.equal(roof(120, 6, 120, 1.5).ms, 4);
  assert.equal(roof(120, 6, 240, 1.5).ms, 4);
  assert.equal(roof(120, 6, 120, 3).ms, 2);
  assert.equal(roof(240, 1.5, 120, 1.5).ms, 2);
  assert.equal(roof(120, 6, 120, 1.5).ridge, 80);
  assert.equal(budget(1, 8, 2048, 4).total.toFixed(2), '22.44');
  assert.ok(budget(1, 16, 2048, 4).total > 24);
  assert.ok(budget(1, 16, 2048, 1).total < 24);
  assert.ok(budget(7, 1, 2048, 1).total > 112);
});

test('rescaled tile sums reproduce a stable whole row, even after direct overflow', () => {
  assert.equal(tiled(2, 0).output, 8.4);
  assert.equal(tiled(0, 0).output, 6);
  assert.ok(!Number.isFinite(tiled(2, 1100).raw));
  for (let gap = -8; gap <= 8; gap++) {
    for (let shift = 0; shift <= 1100; shift += 100) {
      const { output, reference } = tiled(gap, shift);
      assert.ok(Math.abs(output - reference) < 1e-12);
      assert.equal(output, tiled(gap, 0).output);
    }
  }
});

test('the paired bootstrap counts all ordered samples without losing ties', () => {
  const { count, rows, mean, lo, hi } = resample(0, 8);
  assert.equal(count, 3125);
  assert.equal(rows.reduce((sum, row) => sum + row.f, 0), count);
  assert.deepEqual([mean, lo, hi], [.2, -.2, .6]);
  assert.equal(resample(0, 18).hi, 1.16);
  assert.equal(resample(0, -2).mean, 0);
  assert.equal(resample(8, 8).lo, .6);
});

test('independent comparisons inflate the probability of a false alarm', () => {
  assert.equal(familyRisk(20, 5, false).any.toFixed(4), '0.6415');
  for (let n = 1; n <= 40; n++) {
    for (let level = 1; level <= 10; level++) {
      const corrected = familyRisk(n, level, true);
      assert.ok(corrected.any <= level / 100 + 1e-12);
      assert.ok(corrected.any <= familyRisk(n, level, false).any);
    }
  }
});

function inOrder(source: string, milestones: string[]) {
  let offset = 0;
  for (const mark of milestones) {
    const i = source.indexOf(mark, offset);
    assert.ok(i >= 0, 'Missing or out of order: ' + mark);
    offset = i + mark.length;
  }
}

test('0.1 gives the observed and predicted readings before the hat and equation', () => {
  const html = renderToStaticMarkup(createElement(S01));
  inOrder(html, ['实测了 36', '预测 27', '实测的浓度', '上方加一个小尖角', 'y hat', '恰好猜中', '\\hat y=36-5(x-8)']);
  inOrder(html, ['问题出在两头', '横轴是风速', '两头都能留在范围里吗', '风速 8 · 88%', '风速 10 · 50%', '风速 12 · 12%', 'z=k(10-x)']);
  assert.match(html, /class="katex-mathml"><math/);
  assert.match(html, /class="katex-html" aria-hidden="true"/);
});

test('wind presets agree with the displayed percentages, range and direction', () => {
  assert.deepEqual([7, 10, 13].map(windLine), [1.25, .5, -.25]);
  assert.deepEqual([.4, 1, 2].map(k => Math.round(100 * windChance(8,k))), [69, 88, 98]);
  for (let i = 2; i <= 20; i++) {
    const k = i / 10;
    assert.equal(windChance(10,k), .5);
    for (let j = 0; j <= 120; j++) {
      const x = 7 + j / 20, p = windChance(x,k);
      assert.ok(p > 0 && p < 1 && p > windChance(x+.05,k));
      assert.ok(Math.abs(p + windChance(20-x,k) - 1) < 1e-12);
    }
  }
});

test('the embedded lessons explain symbols before use and keep the KaTeX semantic layer', () => {
  const guide = readFileSync('public/stage1.html','utf8');
  inOrder(guide, ['损失</strong>', 'L(b)=', '向右 0.2', '导数</strong>', 'nabla', 'eta（伊塔）', 'theta，西塔', 'beta（贝塔）']);
  inOrder(guide, ['少报 1 元', '大写的 Σ', '\\mathrm{MSE}=', 'delta w', '\\Delta w_', 'lambda（', 'L two']);
  assert.equal(guide.match(/data-tex="/g)?.length, 51);
  for (const source of [guide, readFileSync('src/lessons/lessons.css','utf8')]) {
    assert.match(source, /\.katex-mathml[^{}]*\.vlist-s\s*\{[^}]*user-select:\s*none/);
    assert.doesNotMatch(source, /\.katex-mathml[^{}]*\{[^}]*display:\s*none/);
  }
});

test('visual anchors in the advanced lessons precede the formal calculations', () => {
  const read = (id:string) => readFileSync('src/lessons/S' + id + '.tsx','utf8').split('export default')[1];
  inOrder(read('21'), ['<Boxes', '(2+h)^2', '\\partial z']);
  inOrder(read('31'), ['<Mask', 'q^\\top k_i']);
  inOrder(read('32'), ['<Targets', '3\\ln p']);
  inOrder(read('41'), ['<Decision', 'Q^*_{\\rm short}']);
  inOrder(read('43'), ['<Timelines', '120\\times10^9']);
  inOrder(read('44'), ['<Match', '\\bar d=']);
});
