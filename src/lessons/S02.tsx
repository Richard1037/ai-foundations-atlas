import { useState, type ReactNode } from 'react';
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit';

type Point = { x: number; y: number };
const days = [
  { name: 'A', x: 1, y: 3, busy: false },
  { name: 'B', x: 3, y: 5, busy: false },
  { name: 'C', x: 5, y: 3, busy: false },
  { name: 'D', x: 5, y: 7, busy: true },
  { name: 'E', x: 7, y: 5, busy: true },
  { name: 'F', x: 9, y: 7, busy: true },
];
const today = { x: 8, y: 1 };
const distance2 = (p: Point, q: Point, scale = 1) =>
  ((p.x - q.x) * scale) ** 2 + (p.y - q.y) ** 2;

function nearest(k: number, scale: number) {
  const ranked = days.map(d => ({ ...d, d2: distance2(d, today, scale) }));
  ranked.sort((p, q) => p.d2 - q.d2 || p.name.localeCompare(q.name));
  const votes = ranked.slice(0, k);
  return { votes, yes: votes.filter(d => d.busy).length, tied: ranked[k - 1].d2 === ranked[k].d2 };
}

const seeds = [[0, 5], [0, 1], [1, 2]];
function groupDays(seed: number, rounds: number) {
  let centers: Point[] = seeds[seed].map(i => days[i]);
  function assign() {
    return days.map(p => distance2(p, centers[0]) <= distance2(p, centers[1]) ? 0 : 1);
  }
  let group = assign();
  for (let i = 0; i < rounds; i++) {
    centers = centers.map((old, g) => {
      const members = days.filter((_, j) => group[j] === g);
      if (!members.length) return old;
      const n = members.length;
      return {
        x: members.reduce((sum, p) => sum + p.x, 0) / n,
        y: members.reduce((sum, p) => sum + p.y, 0) / n,
      };
    });
    group = assign();
  }
  const cost = days.reduce((sum, p, i) => sum + distance2(p, centers[group[i]]), 0);
  return { group, cost, centers };
}

function project(t: number) {
  const shadows = days.map(({ x, y }) => {
    const dx = ((x - 5) + t * (y - 5)) / (1 + t * t);
    return { x: 5 + dx, y: 5 + t * dx };
  });
  const error = days.reduce((sum, p, i) => sum + distance2(p, shadows[i]), 0);
  const total = days.reduce((sum, p) => sum + distance2(p, { x: 5, y: 5 }), 0);
  return { shadows, error, kept: 100 * (1 - error / total) };
}

const X = (x: number) => 32 + 23 * x;
const Y = (y: number) => 252 - 23 * y;
const ink = 'var(--ink)', dim = 'var(--dim)', a = 'var(--a)', b = 'var(--b)', c = 'var(--c)';
const ticks = [0, 2, 4, 6, 8, 10];

function Plane({ label, children, groups, query = false, plain = false }: {
  label: string;
  children: ReactNode;
  groups?: number[];
  query?: boolean;
  plain?: boolean;
}) {
  return (
    <Figure label={label}>
      <svg viewBox="0 0 290 297" role="img" aria-label={label}
        style={{ display: 'block', width: '100%', maxWidth: 440, margin: 'auto', height: 'auto' }}
        fontSize={13} fill={ink}>
        <text x="8" y="14" fill={dim}>咖啡（壶）</text>
        <text x="271" y="291" fill={dim} textAnchor="end">面包（袋）</text>
        {ticks.map(t => (
          <g key={t}>
            <path d={'M32 ' + Y(t) + 'h230 M' + X(t) + ' 22v230'} stroke="var(--rule)" />
            <text x={X(t)} y="270" textAnchor="middle" fill={dim}>{t}</text>
            <text x="23" y={Y(t) + 4} textAnchor="end" fill={dim}>{t}</text>
          </g>
        ))}
        {children}
        {days.map((p, i) => {
          const second = groups ? groups[i] === 1 : p.busy;
          return (
            <g key={p.name} transform={'translate(' + X(p.x) + ' ' + Y(p.y) + ')'}>
              {plain || !second
                ? <circle r="5" fill={plain ? dim : a} />
                : <path d="M0 -7L7 0L0 7L-7 0Z" fill={b} />}
              <text textAnchor="middle" y={p.y === 3 ? 23 : -14}
                stroke="var(--paper)" strokeWidth="3" paintOrder="stroke">{p.name}</text>
            </g>
          );
        })}
        {query && (
          <g transform={'translate(' + X(8) + ' ' + Y(1) + ')'}>
            <path d="M-7 0H7M0 -7V7" stroke={c} strokeWidth="3" />
            <text x="-12" y="5" textAnchor="end">今天</text>
          </g>
        )}
      </svg>
    </Figure>
  );
}

const neighborCases = [[1, 1], [3, 1], [1, 4]];
function Neighbors() {
  const [k, setK] = useState(1);
  const [scale, setScale] = useState(1);
  const { votes, yes, tied } = nearest(k, scale);
  return (
    <Lab title="今天像哪一天？">
      <Choices items={['按袋 · 1 票', '按袋 · 3 票', '按个 · 1 票']}
        active={neighborCases.findIndex(([n, s]) => n === k && s === scale)}
        onSelect={i => { setK(neighborCases[i][0]); setScale(neighborCases[i][1]); }} />
      <Plane query label={'今天与 ' + votes.map(d => d.name).join('、') + ' 相连。圆点不用加人，菱形要加人。'}>
        {votes.map(d => (
          <line key={d.name} x1={X(today.x)} y1={Y(today.y)} x2={X(d.x)} y2={Y(d.y)}
            stroke={d.busy ? b : a} strokeWidth={2} strokeDasharray={d.busy ? '5 3' : undefined} />
        ))}
      </Plane>
      <Figure label={['距离平方', ...[days[2], days[4]].map(d => d.name + ' 为 ' + distance2(d, today, scale))].join('，')}>
        <svg viewBox="0 0 300 74" fill={ink} fontSize="15" aria-hidden="true">
          {[days[2], days[4]].map((day,i) => {
            const size = distance2(day,today,scale);
            return <g key={day.name} transform={'translate(0 '+(21+32*i)+')'}>
              <text x="10" y="5">{day.name}</text>
              <rect x="35" y="-7" width={size * 1.4} height="14" rx="3" fill={i ? b : a} />
              <text x={44+size*1.4} y="5">{size}</text>
            </g>;
          })}
        </svg>
      </Figure>
      <div className="metrics">
        <span>要加人 {yes} 票</span><span>不用加 {k - yes} 票</span>
        <span>预测{yes * 2 > k ? '加人' : '不加人'}</span>
      </div>
      <Slider label="请几天投票" value={k} min={1} max={5} step={2} onChange={setK} />
      <Slider label="计算距离时，面包数量乘几倍" value={scale} min={1} max={4} step={1} onChange={setScale} />
      <p className="readout" aria-live="polite">按距离从近到远，括号里是距离的平方。
        {votes.map(d => d.name + '（' + d.d2 + '）').join('、')}。
        {tied && '最后一票同距，按字母顺序取靠前的一天。'}
        {scale > 1 ? '点的位置仍按袋画。横向差距放大了，连线看起来最短的点未必排第一。'
          : k === 1 ? '只问了 C。现在多问两天，结论还一样吗？' : 'C 的意见没变。看看后来加入的几票投给了谁。'}
      </p>
    </Lab>
  );
}

const starts = [[0, 0], [0, 2], [1, 2], [2, 2]];
function Clusters() {
  const [seed, setSeed] = useState(0);
  const [rounds, setRounds] = useState(0);
  const { group, centers, cost } = groupDays(seed, rounds);
  const members = (g: number) => days.filter((_, i) => group[i] === g).map(p => p.name).join('');
  return (
    <Lab title="两个中心从哪里出发？">
      <Choices items={['A、F 起点', 'A、F 两轮', 'A、B 两轮', 'B、C 两轮']}
        active={starts.findIndex(([s, r]) => s === seed && r === rounds)}
        onSelect={i => { setSeed(starts[i][0]); setRounds(starts[i][1]); }} />
      <Plane groups={group} label={'两组分别是 ' + members(0) + ' 和 ' + members(1) + '，空心圈标出中心。'}>
        {days.map((p, i) => (
          <line key={p.name} x1={X(p.x)} y1={Y(p.y)}
            x2={X(centers[group[i]].x)} y2={Y(centers[group[i]].y)}
            stroke={group[i] ? b : a} strokeWidth="1.6" />
        ))}
        {centers.map((p, i) => (
          <circle key={i} cx={X(p.x)} cy={Y(p.y)} r="10" fill="none" stroke={i ? b : a} strokeWidth="2.5" />
        ))}
      </Plane>
      <div className="metrics"><span>圆点 {members(0)}</span><span>菱形 {members(1)}</span>
        <span>距离平方和 {cost.toFixed(2)}</span></div>
      <Slider label="已更新的轮数" min={0} max={4} step={1} value={rounds} onChange={setRounds} />
      <p className="readout" aria-live="polite">从 {seeds[seed].map(i => days[i].name).join('、')} 出发。
        {rounds === 0 ? '现在只分了组。往前走一轮，哪些点换组了？' :
          seed === 1 ? 'A 自己占了一组。再走几轮也没用，换成 A、F 出发试试。' :
          seed === 2 ? '把轮数拨回零再逐步前进。第一轮，连 C 自己都换组了。' :
          '两边都各有三天。试试让两个中心从相邻的 A、B 出发。'}
      </p>
    </Lab>
  );
}

const slopes = [0, 1, 0.5, -2];
function Compression() {
  const [t, setT] = useState(0);
  const { shadows, error, kept } = project(t);
  const span = 5 / Math.max(1, Math.abs(t));
  return (
    <Lab title="一条线能留下多少信息？">
      <Choices items={['只留横坐标', '斜率 1', '斜率 0.5', '斜率 −2']}
        active={slopes.indexOf(t)} onSelect={i => setT(slopes[i])} />
      <Plane plain label={'投影到斜率 ' + t + ' 的直线，保留 ' + kept.toFixed(1) + '% 的总离散程度。'}>
        <line x1={X(5 - span)} y1={Y(5 - span * t)} x2={X(5 + span)} y2={Y(5 + span * t)}
          stroke={a} strokeWidth="2" />
        {days.map((p, i) => (
          <g key={p.name}>
            <line x1={X(p.x)} y1={Y(p.y)} x2={X(shadows[i].x)} y2={Y(shadows[i].y)}
              stroke={c} strokeWidth="1.8" strokeDasharray="4 3" />
            <circle cx={X(shadows[i].x)} cy={Y(shadows[i].y)} r="7" fill="none" stroke={b} strokeWidth="2" />
          </g>
        ))}
      </Plane>
      <div className="metrics"><span>还原误差 {error.toFixed(2)}</span>
        <span>保留 {kept.toFixed(1)}%</span></div>
      <Slider label="直线斜率" min={-2} max={2} step={0.1} value={t} onChange={setT} />
      <p className="readout" aria-live="polite">
        {t === 0 ? 'C 和 D 的面包销量相同，投影后它们叠在一起了。'
          : t === 0.5 ? '只剩 8 的误差了。留意 A 和 F，它们恰好都在线上。'
          : t === -2 ? '这条线与斜率 0.5 的线垂直。A 和 F 都落到了正中心。'
          : '比较虚线长度的平方和。只让某一天的虚线消失，未必对其他几天有利。'}
      </p>
    </Lab>
  );
}

export default function Lesson() {
  return (
    <>
      <p>早餐店有个挺麻烦的决定。早上七点半，得给隔壁分店回个电话，告诉他们八点要不要派个人来帮忙。喊早了，人家也忙。等门口排起长队才喊，又来不及了。</p>
      <p>你翻出六天的记录。前两列是开门半小时卖掉的面包和咖啡，最后一列是事后根据高峰期订单量判断的。</p>
      <table>
        <thead><tr><th>哪天</th><th>面包（袋）</th><th>咖啡（壶）</th><th>需要加人</th></tr></thead>
        <tbody>{days.map(d => (
          <tr key={d.name}><td>{d.name}</td><td>{d.x}</td><td>{d.y}</td><td>{d.busy ? '是' : '否'}</td></tr>
        ))}</tbody>
      </table>
      <p>今天卖了 8 袋面包、1 壶咖啡。面包卖得接近 F，咖啡却比哪天都少。该听谁的？</p>

      <h2>找个最像今天的日子</h2>
      <p>先别想得太复杂。把面包和咖啡销量当成横坐标和纵坐标，每天就是平面上的一个点。找距离今天最近的那个点，照着它的答案做。</p>
      <p>比如 C 和今天横向差 3，纵向差 2。勾股定理告诉我们，距离的平方是 <M tex="3^2+2^2=13" />。E 呢？面包销量更像今天，可咖啡差了 4 壶，算下来是 <M tex="1^2+4^2=17" />。要排个先后，连根号都不用开。</p>
      <p>六天里 C 最近。可万一那天正好下大雨，八点没人来呢？干脆把距离排在前面的几天一起请来投票。把参与投票的天数记作 <M tex="k" />。这就是<strong>近邻分类</strong>（k-nearest neighbors，KNN）。</p>
      <p>下面的加号是今天，圆点表示不用加人，菱形表示要加人。连线指向有投票权的那几天。「按袋」直接用袋数算，另一个选项「按个」把一袋换成 4 个再算，图上的坐标仍然按袋标。先猜猜，从一票改成三票，电话还打不打？</p>
      <p>换单位时点不会动。再看下方两根横条，它们画的是今天到 C、E 的距离平方，越短越近。先按袋，再按个，哪根条长得更快？</p>
      <Neighbors />
      <p>排第三的是 F，距离平方是 37。于是 C 说不用，E、F 都说要。多听几个人的意见能减小一次偶然事件的影响，可代价是离得挺远的 F 也有一票。</p>
      <p>再看「按个」那一组。改一下记账单位，同样只看最近的一天，竟然轮到 E 说了算。哪里变了？</p>
    <p>下面把今天到 C 那天的距离写作 <M tex="d_C" />，读作「d 下标 C」。右下角的字母告诉你在跟哪天比，右上角的 2 才表示平方。按个数记，和 C 差 12 个，和 E 差 4 个。</p>
      <Eq tex="d_C^2=12^2+2^2=148" />
      <Eq tex="d_E^2=4^2+4^2=32" />
      <p>面包的数量差放大到原来的四倍，对距离平方的贡献就放大到十六倍。原来直接把两个平方加起来，已经替店长做了一个决定，差一袋面包和差一壶咖啡同样重要。</p>
      <p>如果只是担心数字大小受单位影响，可以把每一列减去它的平均值，再除以这列通常波动的大小，也就是<strong>标准差</strong>（standard deviation）。要算这六天的标准差，把每天偏离平均值的差平方，六个数取平均，再开平方。面包改按个算，分子分母就都乘 4，约掉了。这个做法叫<strong>标准化</strong>（standardization）。</p>
      <p>均值和标准差都只用训练记录来算。某一列每天完全一样，标准差是零，先去掉它。至于两种销量究竟谁更有用，还得留几天没参与选规则的记录来检验。</p>

      <h2>能不能每天只做一次判断？</h2>
      <p>等存了十年的账本，每天从头比一遍有点费劲。回到按袋、按壶的表，把两列相加看看。前三天的和最多是 8，后三天最少是 12。</p>
      <p>那就以 9 为界，超过 9 就加人。六天全对。换成 10 或 11 也全对。要是明天的记录可能差一点，你会把分界线放在哪里？</p>
      <p>下面还是刚才的坐标。斜实线表示两项之和等于 10，旁边两条细线分别经过最靠近它的两排点。虚折线用另一套规则分，面包达到 6 袋或咖啡达到 6 壶就加人。先看两边留出的空隙，再看看折线和斜线把今天分到了哪一边。</p>
      <Figure label="实线按销量之和分，虚折线按单项阈值分。六个历史点的分类相同，今天的判断相反。">
        <svg viewBox="0 0 300 277" role="img" aria-label="横轴是面包袋数，纵轴是咖啡壶数。斜实线上两项之和为十，决策树以六为界。" style={{ display: 'block', width: '100%', maxWidth: 440, margin: 'auto' }} fill={ink} fontSize="13">
          <text x="8" y="14" fill={dim}>咖啡（壶）</text>
          <path d="M32 22V252H262" fill="none" stroke={dim} />
          {ticks.map(t => (
            <g key={t}>
              <text x={X(t)} y="269" textAnchor="middle">{t}</text>
              <text x="23" y={Y(t)+4} textAnchor="end">{t}</text>
            </g>
          ))}
          <path d="M32 68L216 252H262V206L78 22H32Z" fill={a} opacity="0.1" />
          <path d="M32 68L216 252M78 22L262 206" stroke={a} strokeWidth="1" opacity="0.7" />
          <path d="M32 22L262 252" stroke={a} strokeWidth="2.5" />
          <path d="M32 114H170V252" fill="none" stroke={c} strokeWidth="2.5" strokeDasharray="6 4" />
          {days.map(p => (
            <g key={p.name} transform={'translate(' + X(p.x) + ' ' + Y(p.y) + ')'}>
              {p.busy ? <path d="M0 -7L7 0L0 7L-7 0Z" fill={b} /> : <circle r="5" fill={a} />}
              <text x={p.busy ? 9 : -9} y={p.busy ? -8 : 16} textAnchor={p.busy ? 'start' : 'end'}>{p.name}</text>
            </g>
          ))}
          <path d="M209 229H223M216 222V236" stroke={ink} strokeWidth="3" />
          <text x="207" y="244" textAnchor="end">今天</text>
          <text x="296" y="247" textAnchor="end" fill={dim}>袋</text>
        </svg>
      </Figure>
      <p>在这几条平行线里，放在 10 正中间最稳妥。所有点到分界线的垂直距离中，最小的一个叫作<strong>间隔</strong>（margin）。假如连线的角度也允许你选，在能把两类完全分开的直线里，挑间隔最大的一条，就得到了硬间隔的<strong>线性支持向量机</strong>（linear support vector machine，SVM）。</p>
      <details>
        <summary>把斜线转一转，间隔还能更大吗？</summary>
        <p>B、C 在同一侧，连线中点是 (4, 4)。D、E 的中点是 (6, 6)，在另一侧。同侧两点的中点到直线的距离，恰好是这两点到直线距离的平均值。因此，两个中点各自到分界线的距离也不会小于间隔。</p>
        <p>所以两个中点之间的距离，至少得容得下两份间隔。它们相距 <M tex="2\sqrt{2}" />，间隔最多就是 <M tex="\sqrt{2}" />。正中间那条斜线恰好达到了上限。B、C、D、E 这些把间隔卡住的点叫作支持向量（support vectors）。</p>
      </details>
      <p>如果再来一天，销量和 C 一模一样，却需要加人呢？任何一条直线都没法把这两天分开。可以允许一些点挤进间隔，甚至分错，再把违反要求的程度计入代价。这就是软间隔（soft margin）的思路。</p>
      <p>店长倒是想了个更方便的办法。面包卖到 6 袋了吗？到了就加人。没到再问，咖啡卖到 6 壶了吗？到了也加人。这样按答案分支、一路问到结论，就是一棵<strong>决策树</strong>（decision tree）。图上的虚折线正是这两问画出来的。</p>
      <p>今天两项相加只有 9，斜线说不用。可第一问就过了 6 袋，树说要。两套规则都能解释过去的六天，却给出了相反的预报。你现在最想补哪类数据？我会去找面包卖得多、咖啡却卖得少的日子。</p>

      <h2>要是账本上根本没有最后一列呢？</h2>
      <p>刚才我们手上有答案，也就是<strong>标签</strong>（label），可以拿它来教模型做判断。这叫监督学习（supervised learning）。要是老账本只记了销量，谁也不知道当时忙不忙，连投票都没法投。</p>
      <p>不过，店里正想准备两套备货方案。能不能找出两个有代表性的早晨，让每天都能选到一套跟当天销量相近的方案？这件事只看销量就能做，属于无监督学习（unsupervised learning）。</p>
      <p>先拿 A、F 两天的销量当作两套方案，也叫两个中心。每一天选离自己更近的中心，同距就选第一个。这样 A、B、C 分到了第一组。照搬 A 显然有点偏，换成三天的平均值怎么样？括号里的两个数，左边算平均卖出几袋面包，右边算平均卖出几壶咖啡。</p>
      <Eq tex="\left(\frac{1+3+5}{3},\frac{3+5+3}{3}\right)=\left(3,\frac{11}{3}\right)" />
      <p>中心一动，原来分好的组也许就不合适了。那就再分一次组，再算一次平均值。如此反复，就是 <strong>K 均值聚类</strong>（K-means）。这里的 K 是想分几组，近邻里的 k 是票数。</p>
      <p>坐标没变。这次圆点和菱形只表示分组，空心圈是中心。每条线连向当天选中的中心。比较所有连线的长度平方和，越小，说明这两套方案对这六天的销量概括得越好。</p>
      <Clusters />
      <p>从 A、F 出发，平方和从 48 降到了约 21.33。从 A、B 出发却停在 32。怎么不继续降了？A 自己就是一组，组内平均值刚好是它自己。其他五天也各自更靠近第二个中心。再重复多少次，分组和中心都不会动了。</p>
      <p>固定分组时，平均值让平方和最小。固定中心时，选最近的那个也让平方和最小。每一步都很合理，合起来却可能错过更好的分法。所以实际做时常换几个起点，留下平方和较小的一次。</p>

      <h2>只许存一个数，怎么把两列销量尽量还原出来？</h2>
      <p>还有个办法。每天只记一个数，用它在一条事先约好的直线上定位，读出这个位置的两个坐标，当作两列销量的近似值。</p>
      <p>六天的平均销量是 (5, 5)。先过它画一条水平线。记下面包销量，咖啡一律猜 5 壶。C 和 D 就都变成了 (5, 5)，明明相差 4 壶，却再也分不出来。</p>
      <p>试着把线转一转。每个实心点向直线作垂线，垂足就是线上离它最近的点，叫作<strong>投影</strong>（projection）。只要记住垂足从中心沿线走了多远、往哪边走，就能把它找回来。</p>
      <p>横纵轴依旧是面包和咖啡。空心点是还原结果，虚线是丢掉的距离。我们把这些距离的平方加起来，就得到还原误差。线往右走 1 格要升几格，就说斜率是几，负数表示往下走。先猜猜斜率从 0 换到 0.5，误差会变大还是变小？图里的保留比例表示原来六个点散开的程度还有多少留在线上，待会儿一起算。</p>
      <Compression />
      <p>斜率取 0.5，只损失了 8。为什么图里说保留了 85.7%？把每一天连到中心，再画出刚才的垂足，恰好拼成直角三角形。勾股定理又派上了用场。</p>
      <Eq tex="\underbrace{56}_{\text{总量}}=\underbrace{48}_{\text{沿线}}+\underbrace{8}_{\text{垂直}}" />
      <p>这里的 56 是原来六个点到中心的距离平方和，48 是投影后六个点到中心的距离平方和。用 48 除以 56 就得到保留的比例。沿线的平方和除以 6，得到的就是沿线的方差（variance）。同样地，原来的 56 除以 6 是两列的方差之和。</p>
      <p>让垂直方向损失最小，也就让沿线的方差最大。找出这样一个方向，用它把两列压成一列，就是<strong>主成分分析</strong>（principal component analysis，PCA）在这里做的事。</p>
      <details>
        <summary>怎么知道 0.5 正好最优？</summary>
      <p>把斜率记作 <M tex="t" />，还原误差记作 <M tex="E(t)" />。用 <M tex="i" /> 给六天编号，<M tex="x_i" /> 和 <M tex="y_i" /> 是第 i 天的面包袋数和咖啡壶数。下标的作用和刚才的 C、E 一样。</p>
      <p>先算一天。过中心的直线从 5 壶出发，横向走了 <M tex="x_i-5" /> 格，就要升高 <M tex="t(x_i-5)" /> 格。实测和这条线的竖直差，除以 <M tex="\sqrt{1+t^2}" /> 就是带正负号的垂直距离。平方后正负号不再重要。</p>
      <p><M tex="\sum_i" /> 读作「对 i 求和」，这个求和号来自大写希腊字母 Sigma（西格玛）。把后面那一项按六天各算一遍，再加起来。</p>
        <Eq tex="E(t)=\sum_i\frac{[y_i-5-t(x_i-5)]^2}{1+t^2}" />
      <p>把表中的六对数代进去，展开分子，再配成平方，就能读出下界。</p>
        <Eq tex="E(t)=8+\frac{8(2t-1)^2}{1+t^2}" />
        <p>第二项不可能小于零，恰好在斜率为 0.5 时消失。还有一条竖线没算进去，它把面包销量全猜成 5，误差是 40。</p>
      </details>
      <p>别忘了，PCA 从头到尾都没看过加不加人的标签。假如决定忙不忙的恰好是销量里那一点很小的差异，哪怕保留了 99% 的方差，也可能刚好把它丢了。</p>
      <blockquote>The nearest neighbor depends on how we measure distance.<br />这里的 measure 是动词。换一种度量距离的方式，最近的邻居就可能换人。</blockquote>
      <Summary
        problem="只有六天销量，能不能判断今天要不要加人？先看看有没有记录过去的答案。"
        method="有答案时，可以请近邻投票、找间隔最大的分界线，或让决策树逐项提问。只看销量时，K 均值能找出几组典型日子，PCA 能找出最能保留变化的方向。"
        limit="换单位会改变距离，换起点可能改变分组。六天全猜对，也不能替今天那通电话作保证。"
        transfer="换成食堂备餐，想想你要预测缺不缺菜、拟出两套备菜量，还是把多列销量压成一个数。哪件事一定要先记下过去是否缺菜？"
      />
    </>
  );
}
