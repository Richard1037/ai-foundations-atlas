import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import S01 from '../src/lessons/S01';
import S02 from '../src/lessons/S02';
import S03 from '../src/lessons/S03';

for (const [order, Component, experiments, choices] of [
  ['0.1', S01, 2, 7], ['0.2', S02, 3, 11], ['0.3', S03, 3, 11],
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
