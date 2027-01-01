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
  return (
    <Figure label="五格环形带的系数矩阵。每行读当前位置和前一格。第一行的前一格绕到最后一列。">
      <svg viewBox="0 0 320 214" style={fit} fontSize={14} fill={ink} textAnchor="middle">
        <text x="150" y="15" fill={dim}>输入格号</text>
        {slots.map(j => <text key={j} x={80 + j * 35} y={38}>{j}</text>)}
        {slots.map(i => (
          <g key={i} transform={'translate(0 ' + (60 + i * 33) + ')'}>
            <text x="28" y="5" fill={dim}>输出 {i}</text>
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
        <path d="M238 60h24v36" stroke={b} strokeWidth="1.4" fill="none" />
        <text x="268" y="113" fill={b}>首尾相接</text>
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
      <Figure label={'三条记录的权重依次为 ' + weights.map(w => (w * 100).toFixed(1) + '%').join('、')}>
        <svg viewBox="0 0 318 154" style={fit} fontSize="13" fill={ink}>
          <text x="6" y="15" fill={dim}>记录</text>
          <text x="60" y="15" textAnchor="middle" fill={dim}>得分</text>
          <text x="93" y="15" fill={dim}>分到的权重</text>
          {weights.map((w, i) => (
            <g key={keys[i]} transform={'translate(0 ' + (40 + 36 * i) + ')'}>
              <text x="14" y="5">{keys[i]}</text>
              <text x="60" y="5" textAnchor="middle">{[1, similarity, 0][i]}</text>
              <rect x="93" width="157" y="-7" height="14" fill={rule} rx="3" />
              <rect x="93" width={157 * w} y="-7" height="14" fill={[a, b, c][i]} rx="3" />
              <text x="311" y="5" textAnchor="end">{(w * 100).toFixed(1)}%</text>
            </g>
          ))}
          <text x="93" y="145" fill={dim}>0%</text>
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
      <p>把传送带分成八格，从 0 数到 7。每格有个传感器，被包裹盖住就报 1，空着就报 0。今天第一件包裹占了第 1、2 格。按格号从小到大的顺序扫描，你看到这么一排数。</p>
      <Eq tex="x=(0,1,1,0,0,0,0,0)" />
      <p>你希望第 1 格亮一下灯，告诉机器，这里开始有包裹了。第 2 格就别亮了，还是同一件。假设两件包裹之间至少空一格，你会怎么算？</p>

      <h2>一个看起来多余的加法</h2>
      <p>拿当前读数减去前一格的读数。刚从空地进入包裹，差是 1，走到中间是 0，离开时是 −1。只在差值为正时亮灯就好了。环上第 0 格的前一格是第 7 格。</p>
      <p>如果没把这个办法告诉模型，只给它看读数和正确的差值呢？最直接的做法，是让每一盏灯都能参考全部八格，分别给每个读数乘一个权重，再加起来。</p>
      <Eq tex="y_i=\sum_{j=0}^{7} W_{ij}x_j" />
      <p>这里的 <M tex="W_{ij}" /> 表示第 <M tex="j" /> 格对第 <M tex="i" /> 盏灯的影响。这样的连接叫<strong>全连接</strong>（dense）。八盏灯一共有 64 个权重。把这样的层叠起来，中间再加上非线性变换，就是常见的多层感知机（MLP）。</p>
      <p>它当然能学会刚才的减法。可假如拍训练照片时，第 4 格恰好一直是空的，下面两个算法在每张照片上都能拿满分。</p>
      <Eq tex="\begin{aligned}y_i&=x_i-x_{i-1}\\z_i&=x_i-x_{i-1}+x_4\end{aligned}" />
      <p>第二个算法偷偷给每盏灯都加了一次第 4 格的读数。现在让包裹向右走两格。你猜，空着的第 0 格会不会也亮起来？</p>
      <p>下面每一列对应一格。第一排是移动后的输入。后两排分别把原来的答案挪过去，和拿新读数重新算。要是模型真学会了找前沿，这两排应该完全相同。</p>
      <ShiftLab />
      <p>右移两格，包裹占了第 3、4 格。第 0 格和第 7 格都空着，相减本来是 0，加上额外那一项就成了 1。训练时看不出来的区别，转一下传送带就露出来了。</p>

      <h2>能不能只学一次减法？</h2>
      <p>有两个地方可以省。第一，每盏灯只接当前格和前一格。第二，这两根线上的权重，八盏灯共用。一下子从 64 个数缩到 2 个。前者叫局部连接（local connectivity），后者叫权重共享（weight sharing）。</p>
      <p>先把环缩到五格，画出那张权重表。列表示从哪一格读，行表示替哪盏灯算。顺着两条带颜色的斜线往下看，尤其留意第一行的 −1 跑到了哪里。</p>
      <Wiring />
      <p>第一行读第 0 格和第 4 格，往下每行都把上一行循环右移一格。这叫循环矩阵（circulant matrix）。沿每条平行于主对角线的斜线，数值都相同，所以它也是一种托普利茨矩阵（Toeplitz matrix）。</p>
      <p>把同一小组权重沿信号滑过去，每个位置都算一次，这就是这里的一维<strong>卷积</strong>（convolution）。把相邻两格的权重分别写成 <M tex="w_0,w_1" />，不管它们最后学成多少，都有一个保证。</p>
      <Eq tex="y_i=w_0x_i+w_1x_{i-1}" />
      <p>输入挪几格，输出也原样挪几格。这个性质叫<strong>平移等变性</strong>（translation equivariance）。把右移 <M tex="s" /> 格记为 <M tex="S_s" />，整层的运算记为 <M tex="f" />，就是刚才实验里比较的两排。</p>
      <Eq tex="f(S_s x)=S_s f(x)" />
      <details>
        <summary>用下标验证一次，顺便看看边界</summary>
        <p>右移后，第 i 格的读数来自原来的第 i−s 格。所有下标都绕回环内。代一次就有</p>
        <Eq tex="\begin{aligned}f(S_sx)_i&=w_0x_{i-s}+w_1x_{i-s-1}\\&=f(x)_{i-s}.\end{aligned}" />
        <p>换成直传送带，左边缺一格就补零。如果第 7、0 格同时被盖住，环上第 0 格的差值是 0，补零后却成了 1。把两端接起来移动的保证，不能直接搬到这里。</p>
      </details>
      <p>等变也有不方便的时候。要是第 4 格正好装了一个固定的称重器，我们只想知道它上面有没有货，位置就很重要了。这时可以先共享检测规则，最后单独读取第 4 格。</p>
      <p>设计连接时，你已经替模型决定了哪些规律值得优先考虑。这个选择就叫<strong>架构归纳偏置</strong>（architectural inductive bias）。</p>

      <h2>包裹已经离开扫描器了，提醒放哪儿？</h2>
      <p>现在把视线移到扫码口。扫码器发来一个 1，表示这件包裹到了岔口要人工复核。岔口还在四拍以后。只看最近两拍的话，到时候读到的已经是两个 0 了。</p>
      <p>如果永远恰好差四拍，直接把最近五个读数排成一队，取最老的那个就行。可要是传送带走走停停，我们只想先把提醒留着呢？</p>
      <p>给机器留一个数，叫作状态（state）。每拍先保留上一次状态的一部分，再加上这次新来的提醒。把保留系数记为 <M tex="r" />，这次的读数记为 <M tex="x_t" />。</p>
      <Eq tex="h_t=r h_{t-1}+x_t" />
      <p>假设初始收到 1，以后全是 0。如果每拍减半，四拍以后就只剩 <M tex="(1/2)^4=1/16" />。那把系数设成 1 岂不就解决了？</p>
      <p>图里横轴是过了几拍，纵轴是状态。柱子下半部分来自第一件，上面新增的部分来自第二件。试试「再来一件」，想一想，只知道总高度，能判断哪一件需要复核吗？</p>
      <MemoryLab />
      <p>假设两件包裹各有一次扫码机会。全部保留时，第一件需要复核、第二件不用，和第一件不用、第二件需要，最后都只存下一个 1。要是只问总共有几件待复核，倒是正合适。</p>
      <p>反复用同一条规则，把旧状态和新输入合成新状态，这种结构叫循环（recurrence）。每次只用到当前和过去的读数，叫作因果性（causality）。</p>
      <p>实际可以多留几个数，组成向量。让旧状态之间也能相互影响，用矩阵 A 描述这种变化，B 把新输入写进去，C 决定怎样从状态读出结果。这样就得到了一个简单的线性状态空间模型（state space model，SSM）。</p>
      <Eq tex="\begin{aligned}h_t&=A h_{t-1}+B x_t\\y_t&=C h_t\end{aligned}" />
      <p>如果合并完再经过一个非线性函数，就能写出常见的循环神经网络（RNN）更新。还可以让保留多少取决于当前输入，遇到关键提醒就多记一点。可有一件事，光改更新规则解决不了。</p>
      <details>
        <summary>状态有 3 比特，能记住 4 件包裹各自的去向吗？</summary>
        <p>每件只有复核、放行两个选择，四件就有 16 种记录。3 比特只能区分 8 种状态。总有两份不同的记录被压成同一个状态。挑它们答案不同的那件来问，机器至少有一次答错。</p>
        <p>同样地，要保证事后能精确回答任意一件，L 件彼此独立、每件 b 比特的记录，至少需要 <M tex="Lb" /> 比特。这个结论针对有限精度、没有外部账本的情形。它并不妨碍机器用很少的状态记好一个总数。</p>
      </details>

      <h2>既然最后要查单，为什么不保留原记录？</h2>
      <p>当然可以。单号清清楚楚时，直接查表就好。稍微改一下题目。条码磨损了，岔口的相机只读到一些局部花纹，得靠这些线索找出对应的那一件。</p>
      <p>把眼前的线索记成一串数，叫查询（query）。每条旧记录也留一串用来匹配的数，叫键（key），再附上要找的答案，叫值（value）。两个向量对应位置相乘再相加，就得到一个匹配分数。</p>
      <p>今天要找 A。假设查询是 (1, 0)，三条记录如下。因为第二个数是 0，算分时只看每个键的第一项就行。</p>
      <table>
        <thead><tr><th>记录</th><th>键</th><th>得分</th><th>复核</th></tr></thead>
        <tbody>
          <tr><td>A</td><td>(1, 0)</td><td>1</td><td>1</td></tr>
          <tr><td>B</td><td>(0.5, 1)</td><td>0.5</td><td>0</td></tr>
          <tr><td>C</td><td>(0, 1)</td><td>0</td><td>0</td></tr>
        </tbody>
      </table>
      <p>只拿最高分当然也行。可要是前两名只差一点点，轻微的读数波动就能把答案整个翻过来。我们试试按得分分配权重，再把答案加权平均。</p>
      <p>为了手算方便，把分数乘 2，再当作 2 的指数。三条记录就得到 4、2、1。除以总和 7，各自分到的权重加起来刚好是 1。只有 A 的答案是 1，最后读出的数是多少？</p>
      <Eq tex="\frac47\cdot1+\frac27\cdot0+\frac17\cdot0=\frac47" />
      <p>这种根据查询内容决定从哪些记录读多少的办法，叫<strong>注意力</strong>（attention）。下面每条横条的长度表示分到的权重。先放大分数间的差距，再让 B 和 A 同分，看看多给一点倍数还有没有用。</p>
      <LookupLab />
      <p>保持原来的分数，倍数调到 6，A、B、C 拿到的份数变成 64、8、1。A 的权重涨到了约 88%。但要是 B 得分更高，放大差距只会让机器更坚定地认错包裹。</p>
      <details>
        <summary>论文里为什么常看到 softmax 和一个根号？</summary>
        <p>把分数取指数，再除以所有指数之和，就叫 softmax。实验用 2 作底，相当于用自然常数 e 作底，把得分额外乘上 <M tex="\ln 2" />。常见的缩放点积注意力写成</p>
        <Eq tex="\alpha_i=\frac{\exp(q^\top k_i/\sqrt d)}{\sum_j\exp(q^\top k_j/\sqrt d)}" />
        <Eq tex="y=\sum_i\alpha_i v_i" />
        <p>这里 d 是参与点积的数对个数。假设每一项乘积相互独立，均值为零、方差为 1，加起来的方差就是 d。除以根号 d，把分数的标准差调回 1，避免仅仅因为向量变长，权重就过度集中。</p>
      </details>
      <p>还有个容易忽略的地方。把三条记录连同各自的值一起打乱顺序，这次的加权和完全不变。要问「最近一次扫码结果」就得再提供时间或位置信息。在线分拣还得挡住未来的记录，让当前位置只能查到当时已有的内容。</p>
      <p>最后算一下代价。固定状态大小，循环更新读 L 条记录只需做 L 次，在线只留一份状态。注意力保留每条记录的键和值，查一次要对照 L 条。如果每来一条都查一次，包括它自己，比较次数就成了</p>
      <Eq tex="1+2+\cdots+L=\frac{L(L+1)}{2}" />
      <p>把每条记录的长度看成常数，前者的总计算量是 <M tex="O(L)" />，后者是 <M tex="O(L^2)" />。不过整批记录到齐时，各对记录的分数可以并行算。普通 RNN 要先算出上一个状态，才能接着算下一个。</p>
      <p>所以也可以分工。用卷积找前沿，用状态跟踪待处理总量，把确实需要逐件查询的记录留下来。先问清楚以后究竟会问什么，再决定现在可以忘掉什么。</p>
      <blockquote>Weight sharing makes the detector equivariant to shifts.<br />这里的 equivariant 指输出跟着移动。要是只数一共有几件，移动后总数不变，才用 invariant。</blockquote>
      <Summary
        problem="前沿换了位置、提醒隔了几拍、包裹到了岔口，这三次判断需要保留的东西各不相同。"
        method="相同的局部规律可以共享权重。只用过去的摘要就能回答的问题，适合逐步更新状态。要按线索查旧记录，可以保留键和值，让查询决定权重。"
        limit="共享会限制位置特有的规律。有限状态会丢失细节。保留记录增加存储和比较次数，也不能保证匹配分数排对了顺序。"
        transfer="把传送带换成一段比赛录像。识别一次挥拍、统计总次数、找出和眼前动作最像的一次回合，你分别愿意保存哪些信息？"
      />
    </>
  );
}
