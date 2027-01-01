import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import S01 from '../src/lessons/S01';
import S02 from '../src/lessons/S02';
import S03 from '../src/lessons/S03';
import S13, { voteError } from '../src/lessons/S13';
import S14, { atThreshold, ranking } from '../src/lessons/S14';
import S21 from '../src/lessons/S21';
import S22 from '../src/lessons/S22';
import S23, { purePenalty, schedule, turn } from '../src/lessons/S23';
import S24, { compare, trace, retrieve } from '../src/lessons/S24';

for (const [order, Component, experiments, choices] of [
  ['0.1', S01, 2, 7], ['0.2', S02, 3, 11], ['0.3', S03, 3, 11],
  ['1.3', S13, 3, 12], ['1.4', S14, 3, 12],
  ['2.1', S21, 3, 11], ['2.2', S22, 3, 12],
  ['2.3', S23, 3, 12], ['2.4', S24, 3, 12],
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
