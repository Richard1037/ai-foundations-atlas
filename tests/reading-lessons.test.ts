import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LessonOutline } from '../src/components/navigation/LessonOutline';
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
import { collectOutline, currentSection, findSummary, jumpToSection, jumpToSummary, observeGuide } from '../src/lessons/readingLayout';

// Check concepts against the active lesson in each language, independently of item counts.
const core: Record<string, [string, string]> = {
  '0.1': ['特征 线性回归 均方误差 验证 Sigmoid 逻辑回归 似然 二元交叉熵', 'features residual MSE sigmoid validation cross-entropy'],
  '0.2': ['近邻 标准化 软间隔 决策树 K 均值 主成分分析', 'distance standardization margin tree K-means PCA'],
  '0.3': ['转置 广播 梯度 累积 softmax', 'stride broadcasting gradients batch'],
  '1.1': ['梯度下降 偏导数 学习率 动量 折返', 'loss gradient momentum vertical'],
  '1.2': ['过拟合 早停 权重衰减 惩罚 测试集', 'validation degree penalty weight decay'],
  '1.3': ['异或 归纳偏置 基尼 随机森林', 'XOR midpoint split trees'],
  '1.4': ['精确率 召回率 平均精确率 泄漏', 'precision recall ROC cost'],
  '2.1': ['偏导数 反向传播 雅可比 中心差分', 'gradient Jacobian reverse'],
  '2.2': ['初始化 批归一化 均方根', 'Xavier BatchNorm RMSNorm'],
  '2.3': ['偏差校正 AdamW 预热 余弦', 'AdamW decay warmup cosine'],
  '2.4': ['卷积 平移等变 状态 注意力', 'convolution state attention'],
  '3.1': ['因果掩码 旋转位置 混合专家', 'RoPE cache attention'],
  '3.2': ['分词 交叉熵 困惑度 缩放律', 'perplexity tokens budget'],
  '3.3': ['监督微调 偏好优化 组相对 pass@k', 'DPO GRPO pass@k'],
  '3.4': ['变分自编码器 流匹配 温度', 'ELBO diffusion Euler CLIP'],
  '4.1': ['贝尔曼 时序差分 经验回放', 'value Bellman replay'],
  '4.2': ['策略梯度 优势 近端策略优化', 'gradient advantage PPO'],
  '4.3': ['计算强度 检查点 FlashAttention', 'intensity roofline checkpoint'],
  '4.4': ['消融 置信区间 Bonferroni', 'paired confidence ablation'],
};

function checkCoverage(order: string, language: 'zh' | 'en', main: string, review: string) {
  const visible = main.replace(/<details\b[\s\S]*?<\/details>|<ExpandableBlock\b[\s\S]*?<\/ExpandableBlock>/g, '');
  for (const term of core[order][language === 'zh' ? 0 : 1].split(' ')) {
    for (const section of [visible, review]) {
      assert.ok(section.toLowerCase().includes(term.toLowerCase()), order + ' ' + language + ' ' + term);
    }
  }
  assert.doesNotMatch(review, /读作|念作|小尖角|y hat|pronounced|read as “/i);
  assert.doesNotMatch(main, /读作「约等于」|还记得刚才的|读作自然对数|means “approximately equal to|for “about\./);
}

function checkCard(order: string, html: string, main: string) {
  const count = html.match(/<dt>/g)?.length ?? 0;
  assert.equal(html.match(/<dd>/g)?.length, count, order);
  assert.equal(html.match(/<small lang="en">/g)?.length, count, order);
  const groups = [...html.matchAll(/class="concept-group"[\s\S]*?<dl>([\s\S]*?)<\/dl>/g)];
  assert.ok(groups.length >= 2 && groups.every(g => (g[1].match(/<dt>/g)?.length ?? 0) >= 2), order);
  checkCoverage(order, 'zh', main, html);
  if (order === '0.1') assert.doesNotMatch(html, /残差|最小二乘|高斯误差|Residual/i);
  assert.doesNotMatch(html, /换个场景想想|katex-error|<details|<dd><\/dd>/);
}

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
    const card = html.slice(html.indexOf('<section class="lesson-summary">'));
    assert.ok(card.endsWith('</section>'));
    checkCard(order, card, html.slice(0, html.length - card.length));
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
  inOrder(guide, ['损失</strong>', 'L(b)=', '向右 0.2', '导数</strong>', 'nabla', '学习率</strong>', '\\eta', '整组参数', '\\theta_{t+1}', '\\beta']);
  inOrder(guide, ['少报 1 元', '逐单计算', '\\mathrm{MSE}=', '权重改变量', '\\Delta w_', '惩罚强度', 'L2 正则化']);
  const lessons = guide.replace(/<section class="lesson-summary">[\s\S]*?<\/section>/g, '');
  assert.equal(lessons.match(/data-tex="/g)?.length, 55);
  assert.ok((guide.match(/data-tex="/g)?.length ?? 0) > 55);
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
    checkCard('1.' + id, parts[1].split('</section>')[0], parts[0]);
    assert.match(parts[1], /<\/section>[\s\S]*<button class="[^"]*next"[^>]*>[^<]+<\/button>\s*$/);
    assert.doesNotMatch(parts[1], /<h[12]\b|<details\b|class="lab"/);
  }
});

test('all 19 active English modules end in one substantive review', () => {
  const page = readFileSync('src/pages/ModulePage.tsx','utf8');
  const paths = [...page.matchAll(/import\('\.\.\/(content\/stage[0-4]\/[^']+\.mdx)'\)/g)].map(m=>m[1]);
  assert.equal(paths.length, 19);
  assert.equal(new Set(paths).size, 19);
  for (const file of paths) {
    const source = readFileSync('src/'+file, 'utf8');
    const [, stage, lesson] = file.match(/stage(\d)\/m(\d)/)!;
    const parts = source.split('<Summary english groups={');
    assert.equal(parts.length, 2, file);
    assert.ok(parts[1].trimEnd().endsWith('} />'));
    const groups: [string, [string, string][]][] = JSON.parse(parts[1].trimEnd().slice(0, -4));
    const entries = groups.flatMap(([, items]) => items);
    assert.ok(groups.length >= 2 && groups.every(([, rows]) => rows.length >= 2), file);
    checkCoverage(stage + '.' + lesson, 'en', parts[0], parts[1]);
    assert.equal(new Set(entries.map(([term]) => term)).size, entries.length);
    assert.ok(entries.every(([term, definition]) => term && definition.length > 30), file);
    assert.doesNotMatch(source, /^## What to take away|section-recap/m);
  }
});

test('0.1 distinguishes observation, prediction error sign and log-likelihood in the core lesson', () => {
  const [body, card] = renderToStaticMarkup(createElement(S01)).split('class="lesson-summary"');
  inOrder(body, ['预测值减去实测值', '多报就记正数', '似然', '最大似然估计', '下溢', '逐项取对数再求和', '严格递增', '二元交叉熵']);
  for (const key of ['实测值','预测值','多报为正','少报为负','互相抵消','阈值','固定已观测的数据',
    '不表示参数为真的概率','MLE','BCE','下溢']) assert.ok(card.includes(key), key);
  assert.match(card, /\\frac1n\\sum_i\(\\hat y_i-y_i\)\^2/);
  assert.match(body, /<details>[\s\S]*正态分布[\s\S]*<\/details>/);
  assert.doesNotMatch(card, /高斯|正态|最小二乘|概率密度/);
  assert.equal(.8 ** 4000, 0);
  assert.ok(Number.isFinite(4000 * Math.log(.8)));
  assert.equal((-(Math.log(.8) + Math.log(.9))/2).toFixed(4), '0.1643');
});

test('reviews stay within the visible lesson and keep the local decay convention', () => {
  const guide = readFileSync('public/stage1.html','utf8');
  const cards = [...guide.matchAll(/<section class="lesson-summary">([\s\S]*?)<\/section>/g)].map(m=>m[1]);
  assert.match(cards[0], /1-10\\eta/);
  assert.match(cards[1], /2\\eta\\lambda/);
  assert.doesNotMatch(cards[1], /岭回归|泛化差距/);
  const review = (id: string) => readFileSync('src/lessons/S' + id + '.tsx','utf8').split('<Summary groups={')[1];
  assert.ok(review('23').includes('\\\\lambda w^2/2'));
  assert.doesNotMatch(review('03'), /Log-sum-exp|NumPy 按字节/);
  assert.doesNotMatch(review('32'), /0\.8.*滑块|部署成本|预算幂律|部署开销/);
  const english = readFileSync('src/content/stage0/m1-data-objectives-linear.mdx','utf8').split('<Summary english groups={')[1];
  assert.match(english, /two sensors/i);
  assert.doesNotMatch(english, /normal equations|Gaussian MLE|0\.72|ozone/i);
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

test('the outline tracks a long lesson in parent coordinates and jumps without changing the hash', () => {
  let position = 0;
  const view = { scrollY: 300, scrollTo: (opts: ScrollToOptions) => { position = opts.top!; } };
  const page = { defaultView: view, querySelector: () => ({ getBoundingClientRect: () => ({ height: 88 }) }) };
  let origin = -1600;
  const frame = { ownerDocument: page, clientTop: 0, getBoundingClientRect: () => ({ top: origin }) } as unknown as HTMLIFrameElement;
  const entries = Array.from({ length: 18 }, (_, i) => {
    const target = { getBoundingClientRect: () => ({ top: i * 100 }), focus() {} } as unknown as HTMLElement;
    return { target, heading: target, lab: false, label: String(i) };
  });
  assert.equal(currentSection(entries, frame), 17);
  origin = -100;
  assert.equal(currentSection(entries, frame), 2);
  jumpToSection(entries[15].target, frame, entries[15].heading);
  assert.equal(position, 300 - 100 + 1500 - 88 - 16);
});

test('outline uses only the visible frame article and one label per experiment or review', () => {
  const node = (kind: string, label: string, visible = true) => ({
    matches: (selector: string) => selector.includes(kind),
    querySelector: () => node('h3', label),
    getClientRects: () => visible ? [{}] : [],
    closest: () => null,
    dataset: {},
    cloneNode: () => ({ querySelectorAll: () => [], textContent: label }),
  });
  const contents = [node('h1', '开篇'), node('h2', '隐藏', false), node('.lab', '01 / 调参'), node('.lesson-summary', '本节要点')];
  const frame = { contentDocument: { querySelector: (selector: string) => {
    assert.equal(selector, 'article:not([hidden])');
    return { querySelectorAll: (scope: string) => {
      assert.ok(scope.split(',').every(part => part.trim().startsWith(':scope >')));
      return contents;
    } };
  } } } as unknown as HTMLIFrameElement;
  const items = collectOutline({} as HTMLElement, frame);
  assert.deepEqual(items.map(item => item.label), ['开篇', '调参', '本节要点']);
  assert.equal(items[1].target, contents[2]);
  assert.equal(items[2].target, contents[3]);
});

test('desktop contents default to a docked column, while a mobile visit always starts closed', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  function render(desktop: boolean, saved: string | null, denied = false) {
    const browser = {
      matchMedia: (query: string) => ({ matches: query === '(min-width: 64rem)' && desktop }),
      localStorage: { getItem(key: string) {
        if (denied) throw new Error('Storage disabled');
        return key === 'atlas.lesson-outline.desktop' ? saved : null;
      } },
    };
    Object.defineProperty(globalThis, 'window', { configurable: true, value: browser });
    return renderToStaticMarkup(createElement(LessonOutline, { locale: 'zh' }));
  }
  try {
    for (const html of [render(true, null), render(true, 'expanded'), render(true, null, true)]) {
      assert.match(html, /data-expanded="true"/);
      assert.match(html, /aria-expanded="true"/);
      assert.match(html, /收起目录/);
      assert.doesNotMatch(html, /关闭目录/);
    }
    assert.match(render(true, 'collapsed'), /aria-expanded="false"/);
    for (const preference of ['expanded', 'collapsed', null]) {
      const html = render(false, preference);
      assert.match(html, /aria-expanded="false"/);
      assert.match(html, /关闭目录/);
    }
  } finally {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});
