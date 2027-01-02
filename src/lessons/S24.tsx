import { useState } from 'react';
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit';

const ink = 'var(--ink)', dim = 'var(--dim)', a = 'var(--a)', b = 'var(--b)', c = 'var(--c)';
const rule = 'var(--rule)';
const fit = { display: 'block', width: '100%', maxWidth: 480, height: 'auto', margin: 'auto' };
const compact = (v: number) => String(Number(v.toFixed(3)));
const belt = [0, 1, 1, 0, 0, 0, 0, 0];
function shift(x: number[], n: number) {
  return x.map((_, i) => x[((i - n) % x.length + x.length) % x.length]);
}
function response(x: number[], extra: number) {
  return x.map((v, i) => v - x[(i + x.length - 1) % x.length] + extra * x[4]);
}
export function compare(n: number, extra: number) {
  const moved = shift(belt, n);
  const first = shift(response(belt, extra), n);
  const last = response(moved, extra);
  const difference = Math.max(...last.map((v, i) => Math.abs(v - first[i])));
  return { moved, first, last, difference };
}

function Wiring() {
  const slots = [0, 1, 2, 3, 4];
  const readings = [1, 0, 0, 0, 1];
  const outputs = response(readings, 0);
  return (
    <Figure label="五格环形带，第 0 格和第 4 格都有货。第 0 行算 1 减 1 等于 0，第 4 行算 1 减 0 等于 1。只有第 4 格是前沿。">
      <svg viewBox="0 0 320 239" style={fit} fontSize={14} fill={ink} textAnchor="middle" aria-hidden="true">
        <text x="29" y="18" fill={dim}>格号</text>
        <text x="29" y="45" fill={dim}>读数</text>
        <text x="277" y="45" fill={dim}>差值</text>
        {slots.map(j => <g key={j}>
          <text x={80+j*35} y="18" fill={dim}>{j}</text>
          <rect x={64+j*35} y="25" width="32" height="27" rx="5" fill={readings[j]?c:rule} opacity={readings[j] ? .24 : .3} />
          <text x={80+j*35} y="45" fill={readings[j]?c:ink}>{readings[j]}</text>
        </g>)}
        {slots.map(i => (
          <g key={i} transform={'translate(0 ' + (78 + i * 34) + ')'}>
            <text x="28" y="5" fill={dim}>输出 {i}</text>
            <path d="M241 0h15m-5 -4l5 4 -5 4" stroke={dim} strokeWidth="1.6" fill="none" />
            <text x="276" y="5" fontWeight="bold" fill={outputs[i]===1?a:ink}>{outputs[i]}</text>
            {outputs[i]===1&&<circle cx="303" cy="0" r="6" fill={a}/>}
            {slots.map(j => {
              const w = i === j ? 1 : j === (i + 4) % 5 ? -1 : 0;
              const tone = w > 0 ? a : w < 0 ? b : dim;
              return (
                <g key={j} transform={'translate(' + (80 + 35 * j) + ' 0)'}>
                  <rect x="-16" y="-14" width="32" height="28" rx="4" fill={tone} opacity={w ? 0.17 : 0.05} />
                  <text y="5" fill={tone}>{w === 1 ? '+1' : w === -1 ? '−1' : '0'}</text>
                </g>
              );
            })}
          </g>
        ))}
        <path d="M63 56H237" stroke={rule} />
        <path d="M63 60H237" stroke={rule} />
      </svg>
    </Figure>
  );
}

const moves = [[0, 1], [2, 1], [2, 0], [-2, 0]];
function ShiftLab() {
  const [n, setN] = useState(0);
  const [extra, setExtra] = useState(1);
  const { moved, first, last, difference } = compare(n, extra);
  const rows = [moved, first, last];
  return (
    <Lab title="挪完以后，两排答案还一样吗？">
      <Choices items={['原位置', '右移两格', '去掉额外项', '向左跨过零']}
        active={moves.findIndex(([m, e]) => m === n && e === extra)}
        onSelect={i => { setN(moves[i][0]); setExtra(moves[i][1]); }} />
      <Figure label={'移动后输入为 ' + moved.join('、') + '，两种顺序的最大差值为 ' + difference}>
        <svg viewBox="0 0 330 151" style={fit} fill={ink} textAnchor="middle" fontSize="13">
          <text x="38" y="17" fill={dim}>格号</text>
          {belt.map((_, i) => <text key={i} x={88 + 30 * i} y="17" fill={i === 4 ? c : dim}>{i}</text>)}
          {rows.map((row, j) => (
            <g key={j} transform={'translate(0 ' + (43 + j * 40) + ')'}>
              <text x="36" y="5">{['新读数', '先算再移', '先移再算'][j]}</text>
              {row.map((v, i) => {
                const tone = j === 0 ? (v ? c : dim) : j === 2 && v !== first[i] ? b : a;
                return (
                  <g key={i} transform={'translate(' + (88 + 30 * i) + ' 0)'}>
                    <rect x="-14" y="-16" width="28" height="32" fill={tone} opacity={v ? 0.18 : 0.06} rx="3" />
                    <text y="5" fill={v ? tone : dim}>{v}</text>
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      </Figure>
      <div className="metrics"><span>4 号格读数 {moved[4]}</span><span>最大差值 {difference}</span></div>
      <Slider label="移动格数，负数向左" value={n} min={-4} max={4} step={1} onChange={setN} />
      <Slider label="额外加上几倍的 4 号格读数" value={extra} min={0} max={1} step={0.5} onChange={setExtra} />
      <p className="readout" aria-live="polite">
        {difference ? '新位置盖住了 4 号格，每个输出都多了 ' + difference + '。看看有多少空格也报出了正数。'
          : !extra ? '只比较相邻两格。哪怕包裹横跨首尾，两种顺序的结果仍然一致。'
          : '额外项还在，只是这次 4 号格没被盖住。试试右移两格。'}
      </p>
    </Lab>
  );
}

export function trace(keep: number, delay: number, again: number) {
  const states = [1];
  for (let i = 1; i <= delay; i++) {
    states.push(keep * states[i - 1] + (i === 2 ? again : 0));
  }
  return states;
}
const traces = [[0.5, 4, 0], [1, 4, 0], [1, 4, 1], [1.1, 8, 0]];
function MemoryLab() {
  const [keep, setKeep] = useState(0.5);
  const [delay, setDelay] = useState(4);
  const [again, setAgain] = useState(0);
  const states = trace(keep, delay, again);
  const last = states[delay];
  const X = (i: number) => 30 + 33 * i;
  const Y = (v: number) => 175 - 35 * v;
  return (
    <Lab title="包裹走到岔口，还记得多少？">
      <Choices items={['每拍减半', '全部保留', '再来一件', '每拍放大']}
        active={traces.findIndex(([k, n, x]) => k === keep && n === delay && x === again)}
        onSelect={i => { setKeep(traces[i][0]); setDelay(traces[i][1]); setAgain(traces[i][2]); }} />
      <Figure label={'经过 ' + delay + ' 拍，第一件的贡献为 ' + keep ** delay + '，总状态为 ' + last}>
        <svg viewBox="0 0 320 207" style={fit} fontSize="13" fill={dim}>
          <text x="5" y="15">状态</text>
          {[0, 1, 2, 3, 4].map(v => (
            <g key={v}>
              <line x1="30" y1={Y(v)} x2="294" y2={Y(v)} stroke={rule} />
              <text x="16" y={Y(v) + 4} textAnchor="middle">{v}</text>
            </g>
          ))}
          {states.map((v, i) => (
            <g key={i}>
              <rect x={X(i) - 9} width="18" y={Y(keep ** i)} height={35 * keep ** i} fill={a} />
              {i >= 2 && again === 1 && <rect x={X(i) - 9} width="18" y={Y(v)} height={35 * keep ** (i - 2)} fill={b} />}
              <text x={X(i)} y="193" textAnchor="middle">{i}</text>
            </g>
          ))}
          <text x="315" y="193" textAnchor="end">拍</text>
        </svg>
      </Figure>
      <div className="metrics">
        <span>第一件 {(keep ** delay).toFixed(4)}</span>
        <span>第二件 {(again ? keep ** (delay - 2) : 0).toFixed(4)}</span>
        <span>合计 {last.toFixed(4)}</span>
      </div>
      <Slider label="每拍把旧状态乘以" min={0} max={1.1} step={0.05} value={keep} onChange={setKeep} />
      <Slider label="到岔口一共走几拍" min={2} max={8} step={1} value={delay} onChange={setDelay} />
      <Slider label="第 2 拍再来一件待复核包裹（0 无，1 有）" min={0} max={1} step={1} value={again} onChange={setAgain} />
      <p className="readout" aria-live="polite">
        {again ? '为了看清来源，图上把柱子拆开了。机器实际只存合计这一个数。'
          : keep > 1 ? '没有新的提醒，旧值自己却越滚越大了。'
          : keep === 1 ? '一条提醒能原样留下。再来一件时，能区分两件吗？'
          : '旧提醒每过一拍就打一次折。等得越久，能留下的就越少。'}
      </p>
    </Lab>
  );
}

const keys = ['A', 'B', 'C'];
export function retrieve(similarity: number, power: number) {
  const scores = [1, similarity, 0].map(s => 2 ** (power * s));
  const sum = scores.reduce((x, y) => x + y, 0);
  return scores.map(score => score / sum);
}
const lookups = [[0.5, 2], [0.5, 6], [1, 6], [1.25, 6]];
function LookupLab() {
  const [similarity, setSimilarity] = useState(0.5);
  const [power, setPower] = useState(2);
  const weights = retrieve(similarity, power);
  const result = weights[0];
  return (
    <Lab title="把分数拉开，检索一定更准吗？">
      <Choices items={['先算一遍', '放大差距', '两单同分', '认错了单']}
        active={lookups.findIndex(([s, p]) => s === similarity && p === power)}
        onSelect={i => { setSimilarity(lookups[i][0]); setPower(lookups[i][1]); }} />
      <Figure label={'三条记录的份数依次为 '+[1, similarity, 0].map(s=>compact(2**(power*s))).join('、')+'，权重依次为 ' + weights.map(w => (w * 100).toFixed(1) + '%').join('、')}>
        <svg viewBox="0 0 318 154" style={fit} fontSize="13" fill={ink} aria-hidden="true">
          <text x="6" y="15" fill={dim}>记录</text>
          <text x="5" y="15" fill={dim}>记录</text>
          <text x="92" y="15" fill={dim}>份数</text>
          <text x="154" y="15" fill={dim}>分到的权重</text>
          {weights.map((w, i) => (
            <g key={keys[i]} transform={'translate(0 ' + (40 + 36 * i) + ')'}>
              <text x="14" y="5">{keys[i]}</text>
              <text x="60" y="5" textAnchor="middle">{[1, similarity, 0][i]}</text>
              <text x="108" y="5" textAnchor="middle">{compact(2**(power*[1,similarity,0][i]))}</text>
              <rect x="147" width="105" y="-7" height="14" fill={rule} rx="3" />
              <rect x="147" width={105 * w} y="-7" height="14" fill={[a,b,c][i]} rx="3" />
              <text x="311" y="5" textAnchor="end">{(w * 100).toFixed(1)}%</text>
            </g>
          ))}
          <text x="147" y="145" fill={dim}>0%</text>
          <text x="250" y="145" textAnchor="end" fill={dim}>100%</text>
        </svg>
      </Figure>
      <div className="metrics">
        <span>读出值 {compact(result)}</span>
        <span>按 0.5 划分，{result >= 0.5 ? '复核' : '放行'}</span>
      </div>
      <Slider label="B 的匹配分数" min={0} max={1.5} step={0.25} value={similarity} onChange={setSimilarity} />
      <Slider label="放大倍数 m" min={0} max={8} step={1} value={power} onChange={setPower} />
      <p className="readout" aria-live="polite">
        {!power ? '得分全乘零，三条记录平分权重。'
          : similarity > 1 ? 'B 的分数超过了 A。继续放大，读到的反而更接近 B 的答案。'
          : similarity === 1 ? 'A 和 B 同分，怎么放大都分不到不同的权重。'
          : 'A 排第一。把倍数拉大一些，留意 B 和 C 分走了多少。'}
      </p>
    </Lab>
  );
}

export default function Lesson() {
  return (
    <>
      <p>分拣站刚换了一条环形传送带。先别管包裹要寄到哪里，光是让机器认出包裹的前沿，就遇到了一个挺奇怪的问题。</p>
      <p>把传送带分成八格，从 0 数到 7。每格有个传感器，被包裹盖住就报 1，空着就报 0。今天第一件包裹占了第 1、2 格。把这一排读数叫作 <M tex="x" />，按格号从小到大写下来。</p>
      <p>把八个读数从左往右排成一行。上方标的是灯的编号，下面一排是这盏灯脚下的传感器读数。找一找，从哪里开始连着两格都不是空的？</p>
      <Figure label="八格传送带读数依次是 0、1、1、0、0、0、0、0。第 1 格是包裹的前沿。">
        <svg viewBox="0 0 308 100" width="100%" fill={ink} textAnchor="middle" fontSize="14" aria-hidden="true">
          {belt.map((v,i)=><g key={i} transform={'translate('+(21+38*i)+' 0)'}>
            <text y="17" fill={dim}>{i}</text><rect x="-16" y="25" width="32" height="34" rx="4" stroke={v?a:rule} fill={v?a:rule} fillOpacity={v ? .22 : .08}/><text y="47">{v}</text>
          </g>)}
          <path d="M43 66v6h70v-6" stroke={a} fill="none"/><text x="78" y="92" fill={a}>同一件</text>
          <path d="M21 63v12H0M287 63v12h21" fill="none" stroke={dim} strokeDasharray="3 2"/>
          <text x="214" y="92" fill={dim}>7 往后接回 0</text>
        </svg>
      </Figure>
      <p>这八个数按顺序组成一个长度为 8 的向量。</p>
      <Eq tex="x=(0,1,1,0,0,0,0,0)"/>
      <p>你希望第 1 格亮一下灯，告诉机器，这里开始有包裹了。第 2 格就别亮了，还是同一件。假设两件包裹之间至少空一格，你会怎么算？</p>
      <h2>一个看起来多余的加法</h2>
      <p>拿当前读数减去前一格的读数。刚从空地进入包裹，差是 1，走到中间是 0，离开时是 −1。只在差值为正时亮灯就好了。环上第 0 格的前一格是第 7 格。</p>
      <p>如果没把这个办法告诉模型，只给它看读数和正确的差值呢？最直接的做法，是让每一盏灯都能参考全部八格，分别给每个读数乘一个权重，再加起来。</p>
      <p>假设正在替第 <M tex="i" /> 盏灯算一个分数 <M tex="y_i" />。第 <M tex="j" /> 格的读数 <M tex="x_j" /> 要乘哪个数？在权重表里先找第 <M tex="i" /> 行，再找第 <M tex="j" /> 列，那一格就是 <M tex="W_{ij}" />。下面的 <M tex="\sum" /> 表示从 0 到 7，把每格的贡献都加起来。</p>
      <Eq tex="y_i=\sum_{j=0}^{7} W_{ij}x_j" />
      <p>现在把读数竖过来写成一列。左边的权重表有 8 行，每行看 8 个输入。每行算完只留下一个数，最后得到 8 个分数。</p>
      <Eq tex="\underbrace{W}_{8\times8}\underbrace{x}_{8\times1}=\underbrace{y}_{8\times1}"/>
      <p>拿第 1 行试试，只给第 0 格和第 1 格放上 −1、+1，其他格都乘零。点亮第一盏该亮的灯只要</p>
      <Eq tex="y_1=(-1)\times0+1\times1=1"/>
      <p>这样每个输出都连着全部输入，叫<strong>全连接</strong>（dense）。八盏灯一共有 64 个权重。把这样的层叠起来，中间加上像上一节 ReLU 那样把负数截成零的非线性变换，就得到常见的多层感知机（multilayer perceptron，MLP）。</p>
      <p>它当然能学会刚才的减法。可假如拍训练照片时，第 4 格恰好一直是空的，下面两个算法就都能拿满分。第一排 <M tex="y_i" /> 是原来的减法，第二排 <M tex="z_i" /> 多用了一格。下标 <M tex="i-1" /> 表示前一格，越过零就绕回第 7 格。</p>
      <Eq tex="\begin{aligned}y_i&=x_i-x_{i-1}\\z_i&=x_i-x_{i-1}+x_4\end{aligned}" />
      <p>第二个算法给每盏灯都加了一次第 4 格的读数。实验里还允许只加一半，或者完全不加。把加几倍记作 <M tex="c"/>，规则就是 <M tex="z_i=y_i+c x_4"/>。现在让包裹向右走两格。你猜，空着的第 0 格会不会也亮起来？</p>
      <p>下面每一列对应一格。第一排是移动后的输入。后两排分别把原来的答案挪过去，和拿新读数重新算。“最大差值”是这两排对应格子相差最多的那一次，数值取绝对值。要是模型真学会了找前沿，这个数应该是多少？</p>
      <ShiftLab />
      <p>右移两格，包裹占了第 3、4 格。第 0 格和第 7 格都空着。按原来的减法，和拿第 4 格再加一次，分别得到</p>
      <Eq tex="y_0=0-0=0,\quad z_0=0-0+1=1"/>
      <p>最大差值从 0 变成了 1。训练时看不出来的区别，转一下传送带就露出来了。</p>
      <h2>能不能只学一次减法？</h2>
      <p>有两个地方可以省。第一，每盏灯只接当前格和前一格。第二，这两根线上的权重，八盏灯共用。一下子从 64 个数缩到 2 个。前者叫局部连接（local connectivity），后者叫权重共享（weight sharing）。</p>
      <p>先别急着把两步混在一起。假如只改连接，每盏灯仍能自己选两个权重，就还有 <M tex="8\times2=16"/> 个数。只有再让这八对权重完全相同，才会剩下两个。</p>
      <p>把环缩到五格，让同一件货横跨第 4、0 格。看表头的读数，下面每一行替一盏灯算。遇到 +1 就把上方的读数加进来，遇到 −1 就减掉，0 直接跳过。答案写在最右边，亮灯的行还会多一个圆点。第一行的两个 1 会不会抵消？</p>
      <Wiring />
      <p>第 0 格减去第 4 格，算出 0。第 4 格减去空着的第 3 格，算出 1。原来跨过首尾时也只会亮一盏灯。</p>
      <p>再顺着有颜色的斜线看，每一行都把上一行循环右移一格。这样排出的权重表叫循环矩阵（circulant matrix）。从左上到右下那条线叫主对角线。沿着任何一条和它平行的斜线读，数值都相同。有这个特点的表叫托普利茨矩阵（Toeplitz matrix），眼前这张也符合。</p>
      <p>把同一小组权重沿一排读数滑过去，每个位置都算一次，这就是这里的一维<strong>卷积</strong>（convolution）。给当前格的权重叫 <M tex="w_0" />，给前一格的叫 <M tex="w_1" />。下标表示往前数几格。无论这两个数最后学成多少，都有一个保证。</p>
      <Eq tex="y_i=w_0x_i+w_1x_{i-1}" />
      <p>把图中的 <M tex="w_0=1,w_1=-1"/> 代回去，取跨边界的那一行，得到 <M tex="y_0=1\times1+(-1)\times1=0"/>。把包裹右移一格，前沿从第 4 格来到第 0 格，这一行就成了 <M tex="1\times1+(-1)\times0=1"/>。</p>
      <p>输入挪几格，输出也原样挪几格。这个性质叫<strong>平移等变性</strong>（translation equivariance）。把右移 <M tex="s" /> 格的操作记为 <M tex="S_s" />，这层卷积记为 <M tex="f" />。从括号里面开始读，左边先移再算，右边先算再移，就是图里的两排答案。</p>
      <Eq tex="f(S_s x)=S_s f(x)" />
      <p>注意一个条件。图中的首尾相接，所以从最后一格移出来的读数能转回第 0 格。如果移出边界就丢弃，结论还得重新检查。</p>
      <details>
        <summary>用下标验证一次，顺便看看边界</summary>
        <p>右移后，第 <M tex="i" /> 格的读数来自原来的第 <M tex="i-s" /> 格。<M tex="f(x)_i" /> 读作“算完以后取第 i 格”。所有下标都绕回环内，代一次就有</p>
        <Eq tex="\begin{aligned}f(S_sx)_i&=w_0x_{i-s}+w_1x_{i-s-1}\\&=f(x)_{i-s}.\end{aligned}" />
        <p>换成直传送带，左边缺一格就补零。如果第 7、0 格同时被盖住，环上第 0 格的差值是 0，补零后却成了 1。把两端接起来移动的保证，不能直接搬到这里。</p>
      </details>
      <p>等变也有不方便的时候。要是第 4 格正好装了一个固定的称重器，我们只想知道它上面有没有货，位置就很重要了。这时可以先共享检测规则，最后单独读取第 4 格。</p>
      <p>设计连接时，你已经替模型决定了哪些规律值得优先考虑。这个选择就叫<strong>架构归纳偏置</strong>（architectural inductive bias）。</p>
      <h2>包裹已经离开扫描器了，提醒放哪儿？</h2>
      <p>现在把视线移到扫码口。机器每隔一段固定时间读一次，我们把这段时间叫一拍。扫码器发来一个 1，表示这件包裹到了岔口要人工复核。岔口还在四拍以后。只看最近两拍的话，到时候读到的已经是两个 0 了。</p>
      <p>如果永远恰好差四拍，直接把最近五个读数排成一队，取最老的那个就行。可要是传送带走走停停，我们只想先把提醒留着呢？</p>
      <p>让机器存一个数，代表到目前还记得多少提醒。这个数叫状态（state）。第 <M tex="t" /> 拍先把上一拍的状态 <M tex="h_{t-1}" /> 乘上系数 <M tex="r" />，再加上本拍新读到的 <M tex="x_t" />，得到新状态 <M tex="h_t" />。这里的下标换成了时间。</p>
      <Eq tex="h_t=r h_{t-1}+x_t" />
      <p>把刚收到第一件提醒的时刻算作第 0 拍，状态为 1，此后没有新的提醒。如果每拍减半，四拍后就只剩 <M tex="(1/2)^4=1/16" />。那把系数设成 1 岂不就解决了？</p>
      <p>图里横轴是过了几拍，纵轴是状态。柱子下半部分来自第一件，上面新增的部分来自第二件。试试「再来一件」，想一想，只知道总高度，能判断哪一件需要复核吗？</p>
      <MemoryLab />
      <p>调整到每拍减半，再让第二件在第 2 拍进来。四拍后的柱子就有两段，第一件经历四次减半，第二件只经历两次。</p>
      <Eq tex="h_4=1\times0.5^4+1\times0.5^2=0.3125"/>
      <p>如果全部保留，第一件要复核、第二件不用，和第一件不用、第二件要复核，最后都只存下一个 1。要是只问总共有几件待复核，倒是正合适。</p>
      <p>反复用同一条规则，把旧状态和新输入合成新状态，这种结构叫循环（recurrence）。每次只用到当前和过去的读数，叫作因果性（causality）。</p>
      <p>还可以多留几个数，按顺序排成一列，也就是一个向量。像给灯接线那样，用一张权重表，也就是矩阵 <M tex="A" /> 混合旧状态里的读数，另一张表 <M tex="B" /> 决定新输入分别加到哪里。更新完，再用表 <M tex="C" /> 从新状态读出这一拍的结果 <M tex="y_t" />。这就得到一个简单的线性状态空间模型（state space model，SSM）。</p>
      <Eq tex="\begin{aligned}h_t&=A h_{t-1}+B x_t\\y_t&=C h_t\end{aligned}" />
      <p>假如只想记住最近两拍，状态可以留两个格。第一个格存最新提醒，第二个格存上一拍的提醒。下表每一行表示一次更新，看看旧的 1 经过几拍会被挤出去。</p>
      <table><thead><tr><th>拍</th><th>新读数</th><th>最新</th><th>上一拍</th></tr></thead><tbody><tr><td>0</td><td>1</td><td>1</td><td>0</td></tr><tr><td>1</td><td>0</td><td>0</td><td>1</td></tr><tr><td>2</td><td>0</td><td>0</td><td>0</td></tr></tbody></table>
      <p>这里 <M tex="A"/> 是两行两列，负责把第一格移到第二格。<M tex="B"/> 是两行一列，只往第一格写。要读上一拍，<M tex="C"/> 只需一行两列，挑出第二格。代入第 1 拍的读数 0 就得到</p>
      <Eq tex="h_1=\begin{bmatrix}0&0\\1&0\end{bmatrix}\begin{bmatrix}1\\0\end{bmatrix}+\begin{bmatrix}1\\0\end{bmatrix}0=\begin{bmatrix}0\\1\end{bmatrix}"/>
      <Eq tex="y_1=\begin{bmatrix}0&1\end{bmatrix}\begin{bmatrix}0\\1\end{bmatrix}=1"/>
      <p>如果合并完再经过一个非线性函数，就得到常见的循环神经网络（recurrent neural network，RNN）更新。也可以让保留多少取决于当前输入，遇到关键提醒就多记一点。可有一件事，光改更新规则解决不了。</p>
      <details>
        <summary>只存三个 0 或 1，能记住四件包裹各自的去向吗？</summary>
        <p>一个只能存 0 或 1 的位置叫一比特（bit）。每件包裹只有复核、放行两个选择，四件就有 16 种记录。3 比特只能区分 8 种状态。总有两份不同的记录被压成同一个状态。挑它们答案不同的那件来问，机器至少有一次答错。</p>
        <p>同样地，假设有 <M tex="L" /> 件包裹，每件有一份 <M tex="b" /> 比特的独立记录，任意比特组合都可能出现。要保证事后能精确回答任意一件，又没有外部账本，就至少得存 <M tex="Lb" /> 比特。要是只问待复核的总数，用很少的状态就够了。</p>
      </details>
      <h2>既然最后要查单，为什么不保留原记录？</h2>
      <p>当然可以。单号清清楚楚时，直接查表就好。稍微改一下题目。条码磨损了，岔口的相机只读到一些局部花纹，得靠这些线索找出对应的那一件。</p>
      <p>把眼前的线索记成一串数，叫查询（query）。每条旧记录也留一串用来匹配的数，叫键（key），再附上要找的答案，叫值（value）。把查询和键对应位置的数相乘再相加，就得到一个匹配分数。这种算法叫点积（dot product）。</p>
      <p>今天要找的是编号 A 的包裹。表里的 A、B、C 是三条记录的编号。查询是 <M tex="(1,0)" />，第二个数为 0，算分时只看每个键的第一项就行。最后一列就是要读的值，1 表示复核，0 表示放行。</p>
      <table>
        <thead><tr><th>记录</th><th>键</th><th>得分</th><th>复核</th></tr></thead>
        <tbody>
          <tr><td>A</td><td>(1, 0)</td><td>1</td><td>1</td></tr>
          <tr><td>B</td><td>(0.5, 1)</td><td>0.5</td><td>0</td></tr>
          <tr><td>C</td><td>(0, 1)</td><td>0</td><td>0</td></tr>
        </tbody>
      </table>
      <p>把三个键沿行排好，得到三行两列的表 <M tex="K"/>。查询 <M tex="q"/> 是两行一列，每个键都和它算一次点积，得到一列三个分数 <M tex="s"/>。</p>
      <Eq tex="s=Kq=\begin{bmatrix}1&0\\0.5&1\\0&1\end{bmatrix}\begin{bmatrix}1\\0\end{bmatrix}=\begin{bmatrix}1\\0.5\\0\end{bmatrix}"/>
      <p>只拿最高分当然也行。可要是前两名只差一点点，轻微的读数波动就能把答案整个翻过来。我们试试按得分分配权重，再把答案加权平均。</p>
      <p>用 <M tex="m"/> 放大分差，第 <M tex="i"/> 条记录的分数是 <M tex="s_i"/>，把 <M tex="ms_i"/> 当作 2 的指数。要算它分到的权重 <M tex="\alpha_i"/>，就用它的份数除以总份数。</p>
      <Eq tex="\alpha_i=\frac{2^{ms_i}}{\sum_j2^{ms_j}}"/>
      <p>先让 <M tex="m=2"/>，比如 B 的 0.5 变成 <M tex="2^{2\times0.5}=2"/>。三条记录分别得到 4、2、1。除以总和 7，各自的权重加起来刚好是 1。只有 A 的答案是 1，最后读出的数是多少？</p>
      <Eq tex="\frac47\cdot1+\frac27\cdot0+\frac17\cdot0=\frac47" />
      <p>这种根据查询内容决定从哪些记录读多少的办法，叫<strong>注意力</strong>（attention）。这次约定，读出值达到 0.5 就复核。下图从左往右，先看分数变成多少份，再看横条占总份数的百分之几。份数显示到小数点后三位以内。试着先放大分数间的差距，再让 B 和 A 同分，看看多给一点倍数还有没有用。</p>
      <LookupLab />
      <p>保持原来的分数，倍数调到 6，A、B、C 拿到的份数变成 64、8、1。A 的权重涨到了约 88%。但要是 B 得分更高，放大差距只会让机器更坚定地认错包裹。</p>
      <p>实验把分数放大后再分配权重。实际模型还常做一个方向相反的调整，先把点积缩小。</p>
        <p>把分数取指数，再除以所有指数之和，就叫 softmax。通常用自然常数 <M tex="e" /> 作底，<M tex="\exp(s)" /> 就是 <M tex="e^s" />。实验用 2 作底，等价于把指数再乘上 2 的自然对数 <M tex="\ln 2" />，然后用 <M tex="e" /> 作底。</p>
        <p>把查询写成 <M tex="q" />，第 <M tex="i" /> 条记录的键和值分别写成 <M tex="k_i,v_i" />。<M tex="q^\top k_i" /> 读作“查询和第 i 个键的点积”，小小的 <M tex="\top" /> 把一列数转成一行。假如两边各有 <M tex="d" /> 个数，先把点积分数除以 <M tex="\sqrt d" /> 再做 softmax，就叫缩放点积注意力。</p>
        <p>分母里的 <M tex="\sum_j" /> 要把所有记录的指数加起来。第 <M tex="i" /> 条分到的权重叫 <M tex="\alpha_i" />（alpha 下标 i），所有值按权重相加，得到读出值 <M tex="y" />。</p>
        <Eq tex="\alpha_i=\frac{\exp(q^\top k_i/\sqrt d)}{\sum_j\exp(q^\top k_j/\sqrt d)}" />
        <Eq tex="y=\sum_i\alpha_i v_i" />
      <p>拿 B 试一下，<M tex="d=2"/>，它的点积 0.5 要先除以 <M tex="\sqrt2"/>，得到约 0.354。对 A、C 同样处理，这一次 A 分到的权重就是</p>
      <Eq tex="\frac{e^{1/\sqrt2}}{e^{1/\sqrt2}+e^{0.5/\sqrt2}+1}\approx0.456"/>
      <p>这和上面用 2 作底、倍数取 2 的 <M tex="4/7"/> 不同。查的记录完全相同，改变分数的尺度就足以改变最后的判断。</p>
        <p>为什么要除以根号？假设点积里的各项乘积互相独立，均值为零、方差为 1。加起来的方差就是 <M tex="d" />。除以 <M tex="\sqrt d" />，把分数的标准差调回 1，避免仅仅因为向量变长，权重就过度集中。</p>
      <p>还有个容易忽略的地方。把三条记录连同各自的值一起打乱顺序，这次的加权和完全不变。要问「最近一次扫码结果」就得再提供时间或位置信息。在线分拣还得挡住未来的记录，让当前位置只能查到当时已有的内容。</p>
      <p>最后算一下代价。假设共收到 <M tex="L" /> 条记录。固定状态大小，循环更新只需做 <M tex="L" /> 次，在线只留一份状态。注意力保留每条记录的键和值，到最后查一次要对照全部 <M tex="L" /> 条。如果每来一条都查一次，包括它自己，比较次数就成了</p>
      <Eq tex="1+2+\cdots+L=\frac{L(L+1)}{2}" />
      <p>今天这三条记录依次需要 1、2、3 次比较，合计 <M tex="3\times4/2=6"/> 次。若只在最后读一次，就只需 3 次。</p>
      <p>把每条记录的长度看成常数。记录数翻倍，循环更新的总计算量跟着翻倍，注意力逐条回查的比较次数却接近四倍。只看增长速度，这两种代价分别写成 <M tex="O(L)" /> 和 <M tex="O(L^2)" />。不过整批记录到齐时，各对记录的分数可以并行算。普通 RNN 要先算出上一个状态，才能接着算下一个。</p>
      <p>所以也可以分工。用卷积找前沿，用状态跟踪待处理总量，把确实需要逐件查询的记录留下来。先问清楚以后究竟会问什么，再决定现在可以忘掉什么。</p>
      <blockquote>Weight sharing makes the detector equivariant to shifts.<br />这里的 equivariant 指输出跟着移动。要是只数一共有几件，移动后总数不变，才用 invariant。</blockquote>
      <Summary groups={[
        ["先看每个输出能读到哪里", [
          ["架构归纳偏置","连接方式和参数共享会让某些规则更容易学到。找包裹前沿时，同一个规则应能到处用。如果只关心第 4 格的称重器，最后还得把这个位置单独读出来。","Architectural inductive bias"],
          ["连接掩码与感受野","表的第 $i$ 行对应输出，第 $j$ 列对应输入。掩码标出允许连通的位置，感受野是能影响这个输出的输入集合。英文图的活跃感受野只数权重大于 0.03 的格子，更小的权重未必为零。","Connection mask and receptive field (RF)"],
          ["全连接层与多层感知机","一行独立权重算一个输出，$y_i=\\sum_j W_{ij}x_j$。八个输入连八盏灯，需要 64 个权重。把全连接层叠起来，层间加入非线性激活，就得到多层感知机。","Dense layers and multilayer perceptrons (MLPs)"],
          ["训练集分不出的规则","若训练中第 4 格总是空的，$x_i-x_{i-1}$ 与额外加上 $x_4$ 的规则完全吻合。把包裹移到第 3、4 格，后一条会让空着的第 0 格也亮。改变位置就能检验学到的规律。","Rules that fit the same observations"]
        ]],
        ["从局部检测到平移等变", [
          ["局部连接与权重共享","只看当前格和前一格，八盏灯各学一对权重，共 16 个。再让八盏灯沿用同一对权重，就只剩 2 个。局部性限制看哪里，共享限制各处怎么算。","Local connectivity and weight sharing"],
          ["一维卷积与卷积核","把同一小组权重沿序列滑动。用卷积核 $(1,-1)$ 算 $y_i=x_i-x_{i-1}$，从空到有是 1，内部是 0，离开是 −1。只在正值亮灯，紧挨且没有空隙的两件货会被当成一件。","One-dimensional convolution and kernel"],
          ["托普利茨矩阵与循环矩阵","相同相对偏移用同一权重，矩阵中平行于主对角线的每条斜线各自恒定，称为托普利茨矩阵。环上每行还由上一行循环右移一格得到，这种特殊情况叫循环矩阵。","Toeplitz and circulant matrices"],
          ["平移等变与边界","若 $f(S_sx)=S_sf(x)$，输入挪几格，输出也跟着挪。五格环上第 4、0 格同被盖住，前沿检测在第 0 格算 $1-1=0$，直带左侧补零却算 $1-0=1$。","Translation equivariance and boundaries"]
        ]],
        ["把历史放进状态", [
          ["循环、因果性与保留系数","每一拍复用同一规则 $h_t=rh_{t-1}+x_t$。只看当前和过去就是因果的。一次提醒隔四拍还剩 $r^4$，取 $r=0.5$ 只剩 $1/16$，取 1 能累计总量，超过 1 可能越积越大。","Recurrence, causality and retention"],
          ["线性状态空间模型","$h_t=Ah_{t-1}+Bx_t$，$y_t=Ch_t$。矩阵 $A$ 搬动旧记忆，$B$ 写入新读数，$C$ 选出要看的部分。两格状态可保存本拍和上拍的提醒，再早的会被挤出去。","Linear state-space model (SSM)"],
          ["循环神经网络与选择性记忆","常见循环神经网络在合并旧状态和新输入后再做非线性变换。选择性状态空间层还可以根据当前输入调整保留和写入的强度，给关键提醒留更多空间。","Recurrent neural networks (RNNs) and selective state updates"],
          ["状态容量与精确回查","四件包裹各有两种去向，共 16 种记录，3 比特只能分出 8 种。若 $L$ 件各有 $b$ 比特，所有组合都可能出现，又要随时精确查询任意一件，内部至少得存 $Lb$ 比特，除非另有外部记录。","State capacity and exact recall"]
        ]],
        ["按内容检索原记录", [
          ["查询、键、值与点积","查询描述现在找什么，键用来匹配，值才是要取出的内容。点积把对应坐标相乘再求和。三条二维键排成 $3\\times2$ 的表，乘查询列向量 $(1,0)^\\top$，就读出每行的第一项。","Query, key and value (Q, K, V)"],
          ["按分数分配权重","先把分数取指数，再除以总和，得到非负且总和为 1 的权重。读出 $y=\\sum_i\\alpha_i v_i$。中文实验用 $2^{2s_i}$，分数 $(1,0.5,0)$ 变成 4、2、1 份。只有第一条值为 1，结果是 $4/7$。","Softmax and weighted readout"],
          ["分数尺度与误匹配","按 $2^{ms}$ 给分数 $s$ 分份数。三条记录得分为 1、0.5、0，取 $m=6$，第一条占 $64/73$。提高倍数无法打破同分。若错误记录得分更高，它反而会占得更多。","Sharpness and matching errors"],
          ["缩放点积注意力","若点积的 $d$ 项独立、均值为零、方差为 1，和的标准差为 $\\sqrt d$。用 $q^\\top k/\\sqrt d$ 做分数。二维点积 1、0.5、0 这样缩放再取 softmax，第一条只占约 0.456。","Scaled dot-product attention"],
          ["全注意力、因果掩码与位置","全注意力能看两边，因果掩码挡住未来。没有位置线索时，固定查询并将键值成对重排，读出值不变。全序列一同重排，输出也跟着重排，这叫置换等变。","Full attention, causal masking and position"]
        ]],
        ["保留记录要付出什么", [
          ["参数量与计算量","序列长 $N$，每处 $d$ 个特征。混合所有位置的稠密层用 $N^2d^2$ 个权重。宽 $k$ 的卷积只学 $kd^2$ 个权重，但要沿序列重复用，乘加量约 $Nkd^2$。","Parameter count versus work"],
          ["计算量与串行深度","固定状态和特征宽度时，循环处理 $L$ 条记录需 $O(L)$ 次更新。最后检索一次比较 $L$ 次，每拍都回查则共比较 $L(L+1)/2$ 次。整批到齐后，许多点积可并行，普通循环要等上一步。","Work and sequential depth"],
          ["键值缓存与稀疏注意力","生成时把旧键和值留下来可以免去重复计算，内存随记录增加。稀疏注意力只比较一部分位置，可能漏掉要找的那条。也可以用状态保存总量，用注意力回查关键记录。","Key–value (KV) cache and sparse attention"]
        ]]
      ]} />
    </>
  );
}
