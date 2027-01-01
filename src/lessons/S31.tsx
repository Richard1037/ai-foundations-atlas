import { useState } from 'react';
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit';

const ink = 'var(--ink)', dim = 'var(--dim)', a = 'var(--a)', b = 'var(--b)', c = 'var(--c)';
const rule = 'var(--rule)';
const fit = { width: '100%', maxWidth: 470, height: 'auto', margin: 'auto', display: 'block' };
const percent = (x: number) => (100 * x).toFixed(1) + '%';
const labels = ['A 复核', 'B 放行', 'A 放行', '查 A'];

function Mask() {
  return (
    <Figure label="下三角表示各位置能读到哪些记录。第三行看不到最后的查询，最后一行能看见前三行和自己。">
      <svg viewBox="0 0 320 211" style={fit} fill={ink} fontSize="13" textAnchor="middle">
        <text x="190" y="16" fill={dim}>能读哪些位置</text>
        {labels.map((label, j) => <text key={label} x={104 + j * 57} y="40">{label}</text>)}
        {labels.map((label, i) => (
          <g key={label} transform={'translate(0 ' + (65 + 36 * i) + ')'}>
            <text x="39" y="4">{label}</text>
            {labels.map((key, j) => (
              <g key={key} transform={'translate(' + (104 + j * 57) + ' 0)'}>
                <rect x="-26" y="-15" width="52" height="30" rx="4"
                  fill={j <= i ? a : dim} opacity={j <= i ? 0.16 : 0.05} />
                <text y="5" fill={j <= i ? a : dim}>{j <= i ? '可读' : '遮住'}</text>
              </g>
            ))}
          </g>
        ))}
        <text x="160" y="205" fill={dim}>从上往下，时间推进</text>
      </svg>
    </Figure>
  );
}

function rotated(degrees: number, offset: number) {
  const theta = degrees * Math.PI / 180;
  const q = (offset + 3) * theta;
  const scores = [offset, offset + 2].map(i =>
    4 * (Math.cos(q) * Math.cos(i * theta) + Math.sin(q) * Math.sin(i * theta)) / Math.sqrt(2));
  const recent = 1 / (1 + Math.exp(scores[0] - scores[1]));
  return { scores, recent, theta };
}

const turns = [[0, 0], [45, 0], [45, 9], [120, 0]];
function Rotation() {
  const [degrees, setDegrees] = useState(0);
  const [offset, setOffset] = useState(0);
  const { scores, recent, theta } = rotated(degrees, offset);
  return (
    <Lab title="转过一个角度，就能认出新记录吗？">
      <Choices items={['不旋转', '每步 45°', '整体右移 9 格', '每步 120°']}
        active={turns.findIndex(([d, o]) => d === degrees && o === offset)}
        onSelect={i => { setDegrees(turns[i][0]); setOffset(turns[i][1]); }} />
      <Figure label={'查询在位置 ' + (offset + 3) + '，新记录权重为 ' + percent(recent)}>
        <svg viewBox="0 0 324 215" style={fit} textAnchor="middle" fill={ink} fontSize={13}>
          <text x="162" y="15" fill={dim}>查询 · 位置 {offset + 3}</text>
          {[0, 2].map((slot, i) => {
            const x = 51 * Math.cos((offset + slot) * theta);
            const y = -51 * Math.sin((offset + slot) * theta);
            const tone = i ? b : a;
            return (
              <g key={slot} transform={'translate(' + (82 + i * 160) + ' 84)'}>
                <circle r="56" stroke={rule} fill="none" />
                <path d="M-56 0H56M0 -56V56" stroke={rule} />
                <line x2={x} y2={y} stroke={tone} strokeWidth="4" />
                <circle cx={x} cy={y} r="5" fill={tone} />
                <g transform={'rotate(' + (-(offset + 3) * degrees) + ')'}>
                  <path d="M0 0H51" stroke={ink} strokeDasharray="4 3" strokeWidth="2" />
                  <path d="M43 -6L51 0L43 6" stroke={ink} fill="none" strokeWidth="2" />
                </g>
                <text y="78" fill={tone}>{i ? '新单' : '旧单'} · 位置 {slot + offset}</text>
                <text y="99">缩放得分 {Math.abs(scores[i]) < 0.005 ? '0.00' : scores[i].toFixed(2)}</text>
                <text y="119">权重 {percent(i ? recent : 1 - recent)}</text>
              </g>
            );
          })}
        </svg>
      </Figure>
      <Slider label="每隔一格旋转几度" value={degrees} onChange={setDegrees} min={0} max={180} step={15} />
      <Slider label="所有位置一起右移几格" value={offset} onChange={setOffset} min={0} max={12} step={1} />
      <p className="readout" aria-live="polite">
        {Math.abs(recent - 0.5) < 1e-8 ? '两个夹角的余弦相同，权重对半分。'
          : recent > 0.5 ? '这次新单更对得上。只动第二个滑块，看箭头一起转，权重会不会变。'
          : '旧单和查询的方向反而更接近。角度可以绕一圈回来，距离却还在增加。'}
      </p>
    </Lab>
  );
}

function update(scale: number, gate: number, norm: number) {
  const input = norm ? scale / Math.sqrt((scale ** 2 + scale ** 2) / 2) : scale;
  const g = gate * input;
  const activation = g / (1 + Math.exp(-g));
  const change = input * activation;
  return { input, activation, change, total: scale + change };
}
const gates = [[1, 1, 1], [4, 1, 1], [4, 1, 0], [4, -1, 1]];
function GatedBranch() {
  const [scale, setScale] = useState(1);
  const [gate, setGate] = useState(1);
  const [norm, setNorm] = useState(1);
  const { input, activation, change, total } = update(scale, gate, norm);
  const extent = Math.max(5, total, Math.abs(change), scale);
  const width = (x: number) => Math.abs(x) * 152 / extent;
  return (
    <Lab title="把输入放大四倍，新增的部分呢？">
      <Choices items={['输入 1', '放大到 4', '移除归一化', '门取负值']}
        active={gates.findIndex(([s, g, n]) => s === scale && g === gate && n === norm)}
        onSelect={i => { setScale(gates[i][0]); setGate(gates[i][1]); setNorm(gates[i][2]); }} />
      <Figure label={'原值 ' + scale + '，改变量 ' + change.toFixed(3) + '，相加后 ' + total.toFixed(3)}>
        <svg viewBox="0 0 320 131" style={fit} fontSize="13" fill={ink}>
          <line x1="91" y1="19" x2="91" y2="125" stroke={dim} />
          <text x="91" y="13" textAnchor="middle" fill={dim}>0</text>
          {[scale, change, total].map((v, i) => (
            <g key={i} transform={'translate(0 ' + (35 + 37 * i) + ')'}>
              <text x="5" y="5">{['原值', '改变量', '相加后'][i]}</text>
              <rect x={v < 0 ? 91 - width(v) : 91} y="-7" width={width(v)} height="14" rx="2" fill={[a, b, c][i]} />
              <text x="315" y="5" textAnchor="end">{v.toFixed(3)}</text>
            </g>
          ))}
        </svg>
      </Figure>
      <div className="metrics"><span>分支输入 {input}</span><span>门的输出 {activation.toFixed(3)}</span></div>
      <Slider label="原值 s" min={1} max={5} step={1} value={scale} onChange={setScale} />
      <Slider label="门的权重" min={-2} max={2} step={0.25} value={gate} onChange={setGate} />
      <Slider label="分支前归一化（0 关，1 开）" min={0} max={1} step={1} value={norm} onChange={setNorm} />
      <p className="readout" aria-live="polite">
        {gate < 0 ? '门给出负数，新增的一项会从原值里减掉一点。'
          : gate === 0 ? '分支没有贡献，原值仍然传到了下一层。'
          : norm ? '这组输入只改变整体大小。分支看到的仍然是 1，原值却会原样传过去。'
          : '去掉归一化，两条相乘的路径都受输入大小影响。注意横条会随最大值缩放，跨组比较看数字。'}
      </p>
    </Lab>
  );
}

const cacheMiB = (tokens: number, heads: number) => 2 * 32 * tokens * heads * 128 * 2 / (1024 ** 2);
const sizes = [[4, 5], [4, 3], [4, 0], [32, 3]];
function Cache() {
  const [length, setLength] = useState(4);
  const [power, setPower] = useState(5);
  const heads = 2 ** power;
  const used = cacheMiB(length * 1024, heads);
  return (
    <Lab title="同一段对话，缓存能省多少？">
      <Choices items={['各存一份', '四头共享', '全部共享', '长对话 · 四头共享']}
        active={sizes.findIndex(([n, p]) => n === length && p === power)}
        onSelect={i => { setLength(sizes[i][0]); setPower(sizes[i][1]); }} />
      <Figure label={'32 个查询头，共用 ' + heads + ' 组键和值，共 ' + used + ' MiB'}>
        <svg viewBox="0 0 320 137" style={fit} fontSize={13} fill={ink}>
          <text x="8" y="16">32 个查询头</text>
          <text x="312" y="16" textAnchor="end" fill={dim}>每 {32 / heads} 个一组</text>
          {Array.from({ length: 32 }, (_, i) => {
            const index = Math.floor(i * heads / 32);
            return (
              <g key={i}>
                <line x1={16 + (i + 0.5) * 9} y1="45" x2={16 + (index + 0.5) * 288 / heads} y2="88"
                  stroke={[a, b, c][index % 3]} opacity="0.65" />
                <rect x={17 + i * 9} y="29" width="7" height="16" rx="1" fill={[a, b, c][index % 3]} />
              </g>
            );
          })}
          {Array.from({ length: heads }, (_, i) =>
            <rect key={i} x={17 + i * 288 / heads} y="88" width={288 / heads - 2} height="16" rx="2" fill={[a, b, c][i % 3]} />)}
          <text x="8" y="128">{heads} 组键和值</text>
          <text x="312" y="128" textAnchor="end">{used} MiB</text>
        </svg>
      </Figure>
      <div className="metrics"><span>{length * 1024} 个位置</span><span>缓存 {used / 1024} GiB</span></div>
      <Slider label="序列长度（每格 1024 个位置）" value={length} onChange={setLength} min={1} max={32} step={1} />
      <Slider label="键值组数是 2 的几次方" value={power} onChange={setPower} min={0} max={5} step={1} />
      <p className="readout" aria-live="polite">相同长度下，占各头单独缓存的 {percent(heads / 32)}。{heads === 1
        ? '只剩一组，每个查询仍可以有自己的匹配分数。' : '保持分组不变，把长度加倍看看。'}</p>
    </Lab>
  );
}

const logits = [[4, 2, 0, 1], [2, 4, 1, 0], [0, 1, 4, 2], [1, 0, 2, 4], [2, 4, 0, 1], [0, 1, 4, 2]];
function route(k: number, bonus: number) {
  const counts = [0, 0, 0, 0];
  for (const row of logits) {
    const scores = row.map((v, i) => ({ i, v: v + (i === 0 ? bonus : 0) }));
    scores.sort((p, q) => q.v - p.v || p.i - q.i);
    for (const { i } of scores.slice(0, k)) counts[i]++;
  }
  return counts;
}
const routes = [[1, 0], [2, 0], [2, 5], [4, 0]];
function Experts() {
  const [k, setK] = useState(1);
  const [bonus, setBonus] = useState(0);
  const counts = route(k, bonus);
  const peak = Math.max(...counts);
  return (
    <Lab title="算的总次数一样，为什么有人得等？">
      <Choices items={['只选一个', '各选两个', '都偏向一号', '全部参与']}
        active={routes.findIndex(([n, s]) => n === k && s === bonus)}
        onSelect={i => { setK(routes[i][0]); setBonus(routes[i][1]); }} />
      <Figure label={'四个分支分别接到 ' + counts.join('、') + ' 次计算'}>
        <svg viewBox="0 0 320 145" fill={ink} style={fit} fontSize={13}>
          {counts.map((n, i) => (
            <g key={i} transform={'translate(0 ' + (20 + i * 34) + ')'}>
              <text x="4" y="5">专家 {i + 1}</text>
              {Array.from({ length: 6 }, (_, j) =>
                <rect key={j} x={65 + j * 34} width="30" y="-9" height="18"
                  rx="3" fill={j >= n ? rule : n === peak ? b : a} />)}
              <text x="314" y="5" textAnchor="end">{n} 次</text>
            </g>
          ))}
        </svg>
      </Figure>
      <div className="metrics"><span>共 {6 * k} 次</span><span>最忙的要算 {peak} 次</span></div>
      <Slider label="每个位置选几个专家" value={k} onChange={setK} min={1} max={4} step={1} />
      <Slider label="给一号专家额外加几分" value={bonus} onChange={setBonus} min={0} max={5} step={1} />
      <p className="readout" aria-live="polite">假设四个专家各用一台设备，每次耗时相同，忽略通信，最少需要 {peak} 轮。{peak > 6 * k / 4
        ? '有设备已经空闲，其他设备还在忙。' : '这次正好同时做完。'}</p>
      <details>
        <summary>核对六个位置的原始分数</summary>
        <p>每行从左到右对应一至四号专家。一号的加分另算，同分选编号较小的。</p>
        {logits.map((row, i) => <div key={i}>位置 {i + 1}　{row.join('，')}</div>)}
      </details>
    </Lab>
  );
}

export default function Lesson() {
  return (
    <>
      <p>上次我们在分拣站查到，包裹 A 要人工复核。现在我给你一份更新过的记录。</p>
      <blockquote>A，复核。B，放行。A，改为放行。<br />现在查 A，应该怎么处理？</blockquote>
      <p>我会直接看最后一次更新，包裹应该放行。可我们在 2.4 里做的那个查询，恰好有个麻烦。前后两次的单号都是 A。只拿单号去比，两条记录的分数一模一样。</p>
      <p>干脆把两条 A 的处理结果对调。现在正确答案变了，原来的加权平均却一点都没变。碰到这种情况，多给匹配分数乘个 10、乘个 100，都没用。</p>

      <h2>先确定它能看见什么</h2>
      <p>为了看清楚过程，暂时把一条记录当作一个位置，查询也占一个位置。我们从零开始编号。每个位置带着一串数，表示它目前知道的内容。读完其他位置的信息，它就有机会改写这串数。</p>
      <p>横着看下图的一行，行首是发问的位置，列名是它打算去读的位置。假如我们在读到第一条时就让模型猜接下来会发生什么，右上角那些格子能打开吗？</p>
      <Mask />
      <p>不能。否则把整页记录一起送进去训练，答案也提前送进去了。这块三角形的遮挡，就是<strong>因果掩码</strong>（causal mask）。计算时把不能看的分数设为负无穷，取指数后它们的权重就为零。</p>
      <p>同一批位置既发问也提供信息，这叫<strong>自注意力</strong>（self-attention）。每个位置用三套不同的权重，从自己的表示里算出查询 q、键 k 和值 v。查询和键决定去哪里读，值才是实际带回来的内容。</p>
      <p>把能看的键和查询逐个做点积，再用 2.4 讲过的 softmax 分配权重。这就是缩放点积注意力（scaled dot-product attention）。把第 i 项的分数记为 <M tex="s_i" />，它分到的份额记为 <M tex="\alpha_i" />。</p>
      <Eq tex="s_i=\frac{q^\top k_i}{\sqrt d},\quad \alpha_i=\frac{e^{s_i}}{\sum_j e^{s_j}}" />
      <Eq tex="\text{读回的向量}=\sum_i \alpha_i v_i" />
      <p>为什么要除以根号 d？点积把 d 个乘积加在一起。假设这些项彼此独立，每项的均值为 0、方差为 1，累加后的标准差就是 <M tex="\sqrt d" />。如果不缩放，仅仅增大维度，就可能把分数差距拉得很开，让其中一条几乎独占权重。</p>
      <p>不过，遮挡和缩放都没有回答最初那个问题。站在最后一行看，两条 A 还是都能读，分数也仍然一样。</p>

      <h2>让单号相同的两条记录，留下不同的位置线索</h2>
      <p>假设我给每条记录写一个绝对编号。你当然可以学会「优先看 2 号位置」。可如果我在前面粘贴了九条旧记录，真正要看的就变成 11 号了。</p>
      <p>倒是有个数始终没变。新单离查询只差一格，旧单差三格。有没有办法让点积自己体现这个差别？</p>
      <p>拿最简单的二维向量来试。让查询和两把键一开始都指向右边，长度都是 2。每走一格，就把对应位置的箭头逆时针转 45°。查询在第 3 格，新单在第 2 格，旧单在第 0 格。</p>
      <p>两根箭头的点积，等于长度相乘再乘夹角的余弦。新单只差 45°，旧单差 135°。除以根号 2 之后，两项得分正好是</p>
      <Eq tex="\frac{4\cos45^\circ}{\sqrt2}=2,\qquad\frac{4\cos135^\circ}{\sqrt2}=-2" />
      <p>下面暂时只让两条 A 参加比较。两幅图里，虚线箭头都是查询，带圆点的实线是各自的键。先看夹角，再让整段记录右移九格。你猜两边分到的权重会变吗？</p>
      <Rotation />
      <p>一起转，夹角当然没变。假设每格转过的角度是 <M tex="\theta" />，把位置 i、j 的两根箭头同时往回转 <M tex="i\theta" />，它们的点积不变，只剩下相对位置。</p>
      <Eq tex="(R_i q)^\top(R_j k)=q^\top R_{j-i}k" />
      <p>这里 <M tex="R_i" /> 表示转过 <M tex="i\theta" />。这就是<strong>旋转位置编码</strong>（rotary position embedding，RoPE）。实际会把向量的分量两两配对，让各对用不同的转速。</p>
      <p>为什么不只用一种转速？回去点「每步 120°」。隔三格恰好转一圈，旧单又和查询对齐了。多种转速能提供不同尺度的线索，至于该找最近一次还是第一次，仍得靠训练学会。</p>

      <h2>把消息取回来之后，还差一步</h2>
      <p>假如我既要查单号，又要查有没有撤销指令，两件事想看的位置可能根本不一样。可以让同一个位置同时发出几组查询，各自计算权重，再把各自带回来的向量拼起来、做一次线性变换。每一组独立的计算叫一个注意力头（head）。</p>
      <p>得到消息后，每个位置还要单独加工它。比如查到「放行」这条线索，该不该让它影响结果，还得看它是不是针对眼前这一单。一个自然的想法是让一条路径提供内容，另一条路径控制它能通过多少。</p>
      <p>我们先把第二条路径算出的数记作 g，用下面这个平滑函数处理它。g 是零时输出零，g 很大且为正时，输出接近 g。</p>
      <Eq tex="\operatorname{SiLU}(g)=\frac{g}{1+e^{-g}}" />
      <p>让处理后的结果和第一条路径对应位置的数相乘，再把结果映回原来的维度。这个逐位置加工的模块叫前馈层（feed-forward network）。里面的这种门控叫 <strong>SwiGLU</strong>。式子里的小圆点表示对应分量逐个相乘。</p>
      <Eq tex="F(u)=W_o\big[(W_v u)\odot\operatorname{SiLU}(W_g u)\big]" />
      <p>可是两条路径都吃同一个输入。输入放大四倍，内容变大了，门也可能开得更大。还记得之前把原值直接加回去的残差连接吗？如果新算出来的量一下涨了十几倍，原值就很容易被淹没。</p>
      <p>一种做法是让原值照常往前走，只在进入分支之前把输入的大小调到相近的范围。这叫<strong>前置归一化</strong>（Pre-Norm）。下面这两行就是我们一路搭出来的一层 Transformer。注意力先交换消息，前馈层再逐个位置处理。</p>
      <Eq tex="\begin{aligned}h&=x+\operatorname{Attn}(\operatorname{Norm}(x))\\y&=h+F(\operatorname{Norm}(h))\end{aligned}" />
      <p>把第二行单独拿出来。输入取 <M tex="(s,-s)" />，s 为正。用两个数的平方平均再开根号，恰好是 s。两项都除以它，就成了 (1, −1)。这是省略了学习系数和防止除零小量的 RMSNorm。</p>
      <p>实验只看第一个分量。分支拿到的第一个数记作 u，另一条路径把 u 乘上门的权重。横条从零向右表示增加，向左表示减少。先把 s 从 1 调到 4，猜猜哪一条长度不变。</p>
      <GatedBranch />
      <p>门的权重为 1 时，原值从 1 变成 4，新增的量还是约 0.731。关掉归一化，新增量变成了 <M tex="4\times\operatorname{SiLU}(4)\approx15.71" />。这次变化特别明显，因为我们只放大了整条向量。若两个分量的比例也变了，归一化后依然能看出差别。</p>

      <h2>读过的订单，为什么还要再算一次？</h2>
      <p>模型现在可以逐个位置往后写了。写到第 4097 个位置，如果每次都把前 4096 个位置的键和值重新算一遍，实在有点浪费。</p>
      <p>回看开头那张三角形的图。旧位置根本看不到后来追加的内容。只要前缀、位置和模型都没变，普通因果模型在推理时就可以把每层旧的键和值留下来，下次只补新的。这份存储叫 <strong>KV Cache</strong>。旧的查询用完就可以丢掉，新位置会自己发问。</p>
      <p>省下的计算要拿显存来换。算一条序列，假设有 32 层，每层有 32 个查询头，各自保留一套键和值。每个向量 128 个数，每个数 2 字节。一个位置在所有层占了多少？</p>
      <Eq tex="2\times32\times32\times128\times2=524\,288\ \mathrm{B}" />
      <p>最前面的 2 是键和值各一份。一个位置就占半个 MiB，4096 个位置正好 2 GiB。能不能让四个查询头共用同一套键和值？它们的问题仍然各不相同，只是查同一份记录。</p>
      <p>这叫<strong>分组查询注意力</strong>（grouped-query attention，GQA）。上排每个小格是一个查询头，下排每块是一组键和值，连线表示谁和谁共用。先估一下，改为四个头一组，能省掉多少？</p>
      <Cache />
      <p>同样 4096 个位置，四头共享降到 0.5 GiB。但如果对话变成八倍长，还是会涨到 4 GiB。这里还没算模型参数和临时张量。共享也会限制各个头分别表示信息的自由度，通常需要在训练时就考虑这种分组。</p>
      <p>尤其别把缓存理解成查表只需一步。它省下的是重算旧键和值的工作。一次新查询仍要逐一和能看到的旧键打分。</p>

      <h2>前馈层也有一笔账</h2>
      <p>如果想给模型更多参数，把前馈层加宽就行。问题是每读一个位置，计算量也跟着涨。另一种办法是备好四套不同的前馈层，每次只选其中一两套来算。</p>
      <p>每套叫一个专家（expert）。有个小网络替每个位置给四个专家打分，称为路由器（router）。挑分数最高的几位，再把它们的输出按权重合起来，就是稀疏的<strong>混合专家模型</strong>（mixture of experts，MoE）。</p>
      <p>下图处理六个位置，一行对应一个专家，亮一格表示接到一次计算。先选「各选两个」，再让路由器偏向一号。总任务量都是十二次，哪次要等得更久？</p>
      <Experts />
      <p>原来各算三次，现在一号独自接了六次。即使总计算量不变，也可能被最忙的设备拖慢。训练时常给分配过于集中的情况加一点代价，实际运行还得考虑设备之间搬运数据的时间。</p>
      <blockquote>The cache avoids recomputing past keys and values.<br />注意 recomputing。省掉的是重新计算，读取旧记录的成本还在。</blockquote>
      <Summary
        problem="两条同号记录的结果相反。既要找对那一次，又想让模型在记录越来越多时算得动。"
        method="掩码限定能读的范围，旋转给点积加入相对位置。多个头分别取回消息，前馈分支经过门控再把改变量加回原值。"
        limit="缓存要占空间，分组要共享表示，专家分工还得看最忙的那一位。节省一种开销，常常会碰到另一种限制。"
        transfer="如果店员把第 10 条记录改了一个字，已有一千条记录的缓存还能从哪儿开始复用？想想三角形里哪些行可能读过第 10 列。"
      />
    </>
  );
}
