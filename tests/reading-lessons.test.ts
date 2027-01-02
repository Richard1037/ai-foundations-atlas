import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import S01, { sigmoid, ScoreCurve, windChance } from '../src/lessons/S01';
import S02, { breadStats, marginCase } from '../src/lessons/S02';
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
import { findSummary, jumpToSummary, observeGuide } from '../src/lessons/readingLayout';

for (const [order, Component, experiments, choices] of [
  ['0.1', S01, 3, 10], ['0.2', S02, 4, 15], ['0.3', S03, 3, 11],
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
    assert.doesNotMatch(html, /section-recap|回头看这道题|Key point/);
    assert.equal(html.match(/class="lesson-summary"/g)?.length, 1);
    assert.equal(html.match(/<h2>本节要点<\/h2>/g)?.length, 1);
    assert.match(html, /<section class="lesson-summary"><h2>本节要点<\/h2>(?:<p>[^<]+<\/p>){3}<blockquote><strong>换个场景想想<\/strong><p>[^<]+<\/p><\/blockquote><\/section>$/);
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
  inOrder(html, ['问题出在两头', '横轴是分数 z', '12%', '50%', '88%', '\\sigma(z)=\\frac', 'z=k(10-x)', '横轴是风速', '换成风速做横轴', '风速 8 · 88%', '风速 10 · 50%', '风速 12 · 12%']);
  assert.match(html, /class="katex-mathml"><math/);
  assert.match(html, /class="katex-html" aria-hidden="true"/);
});

test('wind presets agree with the displayed percentages, range and direction', () => {
  assert.deepEqual([-2,0,2].map(z => Math.round(100*sigmoid(z))), [12,50,88]);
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
  assert.equal(guide.match(/data-tex="/g)?.length, 55);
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

test('the score plot rises with z and the wind plot reverses the direction', () => {
  const plot = renderToStaticMarkup(createElement(ScoreCurve));
  const points = /<polyline points="([^"]+)"/.exec(plot)![1].split(' ').map(pair=>pair.split(',').map(Number));
  assert.equal(points.length,201);
  for (let i=1;i<points.length;i++) {
    assert.ok(points[i][0]>points[i-1][0] && points[i][1]<points[i-1][1]);
  }
  assert.ok(sigmoid(0)-sigmoid(-2)>sigmoid(4)-sigmoid(2));
  for (const k of [.2,.4,1,2]) for (const x of [7,8,10,12,13]) {
    assert.equal(windChance(x,k),sigmoid(k*(10-x)));
  }
});

test('bakery standardization fits the six training days and ignores a unit change', () => {
  const bags=breadStats(1), pieces=breadStats(4);
  assert.deepEqual([bags.mean,pieces.mean],[5,20]);
  assert.equal(bags.sd,Math.sqrt(40/6));
  assert.equal(pieces.sd,4*bags.sd);
  assert.deepEqual(bags.scores,pieces.scores);
  assert.equal(bags.scores[5].toFixed(2),'1.55');
  assert.equal(bags.scores[6].toFixed(2),'1.16');
});

test('each bakery cut has a perpendicular foot, an accurate margin and unchanged labels', () => {
  for (let u=10;u<=20;u++) for(let v=-10;v<=10;v++){
    const w=u/10, shift=v/10;
    const {rows,near,t,norm}=marginCase(w,shift);
    assert.ok(Math.abs(near-(2-Math.abs(shift))/norm)<1e-10);
    for(const {x,y,busy,foot,distance} of rows) {
      assert.equal(w*x+y>t,busy);
      assert.ok(Math.abs(w*foot.x+foot.y-t)<1e-10);
      assert.ok(Math.abs((foot.x-x)-w*(foot.y-y))<1e-10);
      assert.ok(Math.abs(Math.hypot(foot.x-x,foot.y-y)-distance)<1e-10);
    }
  }
  assert.deepEqual(marginCase(1,0).contacts.map(p=>p.name),['B','C','D','E']);
  assert.deepEqual(marginCase(2,0).contacts.map(p=>p.name),['C','D']);
  assert.ok(Math.abs(marginCase(1,0).near*2-2*Math.sqrt(2))<1e-10);
  const lesson=renderToStaticMarkup(createElement(S02)).replace(/<details\b[\s\S]*?<\/details>/g,'');
  inOrder(lesson,['标准化','1.55','三条平行线','单边间隔 1.414','带宽 2.828','支持向量机','C 和新增的 C′','软间隔','决策树','今天在台阶右侧']);
});

test('each embedded Chinese module has one final summary before navigation', () => {
  const guide = readFileSync('public/stage1.html','utf8');
  const entries = [...guide.matchAll(/<article id="lesson(\d)"[^>]*>([\s\S]*?)<\/article>/g)];
  assert.deepEqual(entries.map(m => m[1]), ['1','2']);
  for (const [,id,body] of entries) {
    assert.doesNotMatch(body, /section-recap|回头看这道题|Key point/);
    assert.equal(body.match(/<h2>本节要点<\/h2>/g)?.length, 1);
    const parts = body.split(/<section class="lesson-summary">\s*<h2>本节要点<\/h2>/);
    assert.equal(parts.length, 2, '1.' + id);
    assert.match(parts[0], /class="lab"/);
    assert.match(parts[1], /<p>[^<]{20,}<\/p>[\s\S]*换个场景想想[\s\S]*<\/section>[\s\S]*<button class="[^"]*next"[^>]*>[^<]+<\/button>\s*$/);
    assert.doesNotMatch(parts[1], /<h[123]\b|<details\b|class="lab"/);
  }
});

test('all 19 active English modules end in one substantive review', () => {
  const page = readFileSync('src/pages/ModulePage.tsx','utf8');
  const paths = [...page.matchAll(/import\('\.\.\/(content\/stage[0-4]\/[^']+\.mdx)'\)/g)].map(m=>m[1]);
  assert.equal(paths.length, 19);
  assert.equal(new Set(paths).size, 19);
  for (const file of paths) {
    const source = readFileSync('src/'+file,'utf8');
    assert.doesNotMatch(source, /section-recap|本节要点|Key point/);
    const parts = source.split(/^## What to take away[ \t]*\r?$/m);
    assert.equal(parts.length, 2, file);
    assert.ok(parts[0].trim().length > 100 && parts[1].trim().length > 80, file);
    assert.doesNotMatch(parts[1], /^#{1,6}\s|<ExpandableBlock\b|<\w+Lab\b/m, file);
  }
});

test('jump precedes the reading and the companion follows it in one column', () => {
  const page = readFileSync('src/pages/ModulePage.tsx', 'utf8');
  const css = readFileSync('src/lessons/lessons.css', 'utf8');
  assert.match(page, /Jump to takeaways', '直达本节要点'[\s\S]*<article ref=[\s\S]*<\/article>\s*<aside id="lesson-companion"/);
  assert.doesNotMatch(page, /lg:sticky|lg:col-span|lg:grid-cols-12|85vh/);
  assert.doesNotMatch(css, /\.lesson-page aside\s*\{[^}]*\b(?:max-height|overflow-y|position):/);
  for (const tab of ['resources', 'questions', 'notes']) assert.ok(page.includes('id="companion-tab-' + tab + '"'));
});

test('guide grows and shrinks after math, font and disclosure changes', async () => {
  let resize!: () => void;
  const main = { getBoundingClientRect: () => ({ bottom: 9210.5 }) };
  class Observer {
    constructor(fit: () => void) { resize = fit; }
    observe(node: unknown) { assert.equal(node, main); }
  }
  const doc = { querySelector: () => main, documentElement: { style: {} }, body: { scrollHeight: 9000 }, fonts: { ready: Promise.resolve() } };
  const frame = { ownerDocument: { defaultView: { ResizeObserver: Observer } }, contentDocument: doc, style: { height: '' } };
  observeGuide(frame as unknown as HTMLIFrameElement, doc as unknown as Document);
  assert.equal(frame.style.height, '9213px');
  doc.body.scrollHeight = 10600;
  await doc.fonts.ready;
  assert.equal(frame.style.height, '10602px');
  doc.body.scrollHeight = 9211;
  resize();
  assert.equal(frame.style.height, '9213px');
});

test('jump uses the visible lesson and clears the parent toolbar on desktop and mobile', () => {
  for (const embedded of [true, false]) for (const height of [54, 95]) {
    let top = 0;
    const view = { scrollY: 45, scrollTo: (p: ScrollToOptions) => { top = p.top!; } };
    const page = { defaultView: view, querySelector: () => ({ getBoundingClientRect: () => ({ height }) }) };
    const heading = { tabIndex: 0, focus: (options: FocusOptions) => assert.ok(options.preventScroll) };
    const card = { ownerDocument: embedded ? {} : page, querySelector: () => heading, getBoundingClientRect: () => ({ top: 8000 }) };
    const doc = { querySelector: (selector: string) => selector === 'article:not([hidden]) .lesson-summary' ? card : null };
    const frame = embedded ? { ownerDocument: page, contentDocument: doc, clientTop: 0, getBoundingClientRect: () => ({ top: 172 }) } as unknown as HTMLIFrameElement : null;
    const article = { querySelector: () => embedded ? null : card } as unknown as HTMLElement;
    const target = findSummary(article, frame);
    assert.ok(target);
    jumpToSummary(target, frame);
    assert.equal(heading.tabIndex, -1);
    assert.equal(top, 45 + (embedded ? 172 : 0) + 8000 - height - 16);
  }
});
