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
      <Figure label={'查询在位置 ' + (offset + 3) + '，旧单权重为 ' + percent(1 - recent) + '，新单权重为 ' + percent(recent)}>
        <svg viewBox="0 0 324 244" style={fit} aria-hidden="true" textAnchor="middle" fill={ink} fontSize={13}>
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
          <rect x="12" y="218" width={300 * (1 - recent)} height="15" fill={a} />
          <rect x={312 - 300 * recent} y="218" width={300 * recent} height="15" fill={b} />
          <path d="M162 215v22" stroke={ink} strokeDasharray="3 2" strokeWidth="1.5" />
          <path d={'M' + (312 - 300 * recent) + ' 217v17'} stroke={ink} strokeWidth="2" />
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
      <Figure label={'原值 ' + scale + '，分支拿到 ' + input + '，乘门的输出 ' + activation.toFixed(3) + '，得到改变量 ' + change.toFixed(3) + '，相加后 ' + total.toFixed(3)}>
        <svg viewBox="0 0 320 212" style={fit} aria-hidden="true" fontSize="13" fill={ink}>
          <g textAnchor="middle">
            <text x="42" y="17">内容</text><text x="149" y="17">门的输出</text><text x="267" y="17">改变量</text>
            {[input, activation, change].map((n, i) => (
              <g key={i} transform={'translate(' + [42, 149, 267][i] + ' 42)'}>
                <rect x="-39" y="-16" width="78" height="32" rx="5" fill={[a,c,b][i]} fillOpacity=".14" />
                <text y="5">{n.toFixed(3)}</text>
              </g>
            ))}
            <text x="95" y="47" fontSize="18">×</text><text x="208" y="47" fontSize="18">=</text>
          </g>
          <path d="M267 63v10H155" stroke={b} fill="none" strokeDasharray="4 3" />
          <text x="5" y="78">再把改变量加回原值</text>
          <g transform="translate(0 83)">
          <line x1="91" y1="19" x2="91" y2="125" stroke={dim} />
          <text x="91" y="13" textAnchor="middle" fill={dim}>0</text>
          {[scale, change, total].map((v, i) => (
            <g key={i} transform={'translate(0 ' + (35 + 37 * i) + ')'}>
              <text x="5" y="5">{['原值', '改变量', '相加后'][i]}</text>
              <rect x={v < 0 ? 91 - width(v) : 91} y="-7" width={width(v)} height="14" rx="2" fill={[a, b, c][i]} />
              <text x="315" y="5" textAnchor="end">{v.toFixed(3)}</text>
            </g>
          ))}
          </g>
        </svg>
      </Figure>
      <div className="metrics"><span>分支输入 {input}</span><span>门的输入 {(input * gate).toFixed(2)}</span></div>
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
      <p>先只看两张 A 单。把复核记为 0、放行记为 1。下面每行从左往右读，两张单各占一半。哪一列会随顺序变化？</p>
      <table><thead><tr><th>旧单</th><th>新单</th><th>平均</th><th>应执行</th></tr></thead>
        <tbody><tr><td>复核</td><td>放行</td><td>0.5</td><td>放行</td></tr>
          <tr><td>放行</td><td>复核</td><td>0.5</td><td>复核</td></tr></tbody></table>
      <Eq tex="\tfrac12(0+1)=\tfrac12(1+0)=0.5" />

      <h2>先确定它能看见什么</h2>
      <p>先把一条记录当作一个位置，查询也占一个位置，从 0 开始编号。真实的文本会切成一个个小单元，叫词元（token），一个词元占一个位置。怎么切，下一节再试。眼下只需记住，每个位置都带着一串数，叫向量，读过其他位置后可以改写它。</p>
      <p>横着看下图的一行，行首是发问的位置，列名是它打算去读的位置。假如我们在读到第一条时就让模型猜接下来会发生什么，右上角那些格子能打开吗？</p>
      <Mask />
      <p>不能。否则把整页记录一起送进去训练，答案也提前送进去了。这块三角形的遮挡，就是<strong>因果掩码</strong>（causal mask）。被挡住的位置不参加分配，权重直接算作零。</p>
      <p>同一批位置既发问也提供信息，这叫<strong>自注意力</strong>（self-attention）。每个位置用三套不同的权重，把自己的向量变成三份。查询 <M tex="q" />（query）说「我要找 A」，键 <M tex="k" />（key）说「我这条是 A 的记录」，值 <M tex="v" />（value）才是要带回的「放行」或「复核」。</p>
      <p>怎么给每条记录分配权重？先计算查询和第 <M tex="i" /> 条记录的键的点积 <M tex="q^\top k_i" />。两串数各有 <M tex="d" /> 项，先把点积除以 <M tex="\sqrt d" />，得到缩放后的分数 <M tex="s_i" />。</p>
      <p>接着把每个分数取指数，再除以所有可读位置的指数之和。这就是 2.4 里的 softmax。分到的份额记作 <M tex="\alpha_i" />，拿它乘这条记录的值，再把各条加起来。合在一起就是<strong>缩放点积注意力</strong>（scaled dot-product attention）。</p>
      <Eq tex="s_i=\frac{q^\top k_i}{\sqrt d},\quad \alpha_i=\frac{e^{s_i}}{\sum_j e^{s_j}}" />
      <Eq tex="\text{读回的向量}=\sum_i \alpha_i v_i" />
      <p>把图里四个位置的查询排成四行，每行两个数，就有一张 <M tex="4\times2" /> 的表 <M tex="Q" />。键也照样排成 <M tex="K" />。把后者行列对调，每行查询就能与每列键配对，得到的分数表恰好和刚刚的遮挡图一样大。</p>
      <Eq tex="\underbrace{Q}_{4\times2}\ \underbrace{K^\top}_{2\times4}\ \longrightarrow\ 4\times4" />
      <p>只算一个格子。假设查询和旧单的键都是 (2, 0)，第二个数都为零，缩放分数就能直接算出来。要是新单的键也一样，哪怕两条都得高分，各自拿到的份额还是一样。</p>
      <Eq tex="s_{\rm old}=\frac{2\times2+0\times0}{\sqrt2}\approx2.83" />
      <p>为什么除以根号 <M tex="d" />？假设点积里各项彼此独立，平均值为 0，方差为 1。相加时方差也相加，得到 <M tex="d" />。开根号就是标准差 <M tex="\sqrt d" />，它告诉我们分数通常离平均值有多远。如果不缩放，光增加分量个数就可能把分数差拉得很大，让一条记录几乎独占权重。</p>
      <p>不过，遮挡和缩放都没有回答最初那个问题。站在最后一行看，两条 A 还是都能读，分数也仍然一样。</p>

      <h2>让单号相同的两条记录，留下不同的位置线索</h2>
      <p>假设我给每条记录写一个绝对编号。你当然可以学会「优先看 2 号位置」。可如果我在前面粘贴了九条旧记录，真正要看的就变成 11 号了。</p>
      <p>倒是有个数始终没变。新单离查询只差一格，旧单差三格。有没有办法让点积自己体现这个差别？</p>
      <p>拿最简单的二维向量来试。让查询和两把键一开始都指向右边，长度都是 2。每走一格，就把对应位置的箭头逆时针转 45°。查询在第 3 格，新单在第 2 格，旧单在第 0 格。</p>
      <p>下面只让两条 A 参加比较。左边是旧单，右边是新单，虚线箭头是查询，带圆点的实线是键。最下方一整条代表全部权重，左段给旧单，右段给新单，虚线刻在一半处。先从「不旋转」切换到「每步 45°」，看看哪边分到的更多。再把整段记录右移九格，你猜分界线会动吗？</p>
      <Rotation />
      <p>从几何上看，点积等于两个向量的长度之积乘以夹角的余弦。新单只差 45°，旧单差 135°。这里每根箭头有两个分量，点积除以根号 2 后，得分正好是</p>
      <Eq tex="\frac{4\cos45^\circ}{\sqrt2}=2,\qquad\frac{4\cos135^\circ}{\sqrt2}=-2" />
      <p>新单比旧单高 4 分。下面把两项都取指数，看看新单能拿走多少。旧单只剩约 1.8%，对应图里左端很短的那一段。</p>
      <Eq tex="\alpha_{\rm new}=\frac{e^2}{e^2+e^{-2}}\approx0.982" />
      <p>一起转，夹角不变。把每格的转角记成 <M tex="\theta" />，<M tex="R_i" /> 就表示「旋转 <M tex="i" /> 格」，也就是转过 <M tex="i\theta" />。查询在位置 <M tex="i" />，键在位置 <M tex="j" />。把它们一起往回转 <M tex="i" /> 格，查询回到起点，键只剩下 <M tex="j-i" /> 格的转动，负数就往反方向转。</p>
      <Eq tex="(R_i q)^\top(R_j k)=q^\top R_{j-i}k" />
      <p>这种把位置信息放进旋转角度的办法叫<strong>旋转位置编码</strong>（rotary position embedding，RoPE）。实际会把向量的分量两两配对，让各对用不同的转速。</p>
      <p>为什么不只用一种转速？回去点「每步 120°」。隔三格恰好转一圈，旧单又和查询对齐了。多种转速能提供不同尺度的线索，至于该找最近一次还是第一次，仍得靠训练学会。</p>

      <h2>把消息取回来之后，还差一步</h2>
      <p>假如既要查单号，又要查有没有撤销指令，两件事想看的位置可能完全不同。可以让同一位置发出几组查询，各自算权重、取消息。每组独立的计算叫一个<strong>注意力头</strong>（head）。把几组结果拼起来，再用一组学到的权重把它们重新组合，得到和原来一样长的向量。</p>
      <p>得到消息后，每个位置还要单独加工它。比如查到「放行」这条线索，该不该让它影响结果，还得看它是不是针对眼前这一单。一个自然的想法是让一条路径提供内容，另一条路径控制它能通过多少。</p>
      <p>先做个能看见每一步的小实验。取一串只有两个数的输入 <M tex="(s,-s)" />，其中 <M tex="s" /> 是正数。保留原值，让分支去算需要加上多少，这就是残差连接。担心分支被过大的输入带偏，可以先把输入按同一比例缩放到合适的大小，这叫归一化。它只影响分支，保留的原值不变。</p>
      <p>怎么缩放？把两个数平方、取平均，再开根号，得到的均方根（root mean square）就是 <M tex="s" />。两项都除以它，分支就会拿到 (1, −1)。这就是均方根归一化（RMSNorm）的核心，暂时省略可学习的缩放系数和防止除零的小量。</p>
      <Eq tex="\operatorname{RMS}(4,-4)=\sqrt{\frac{4^2+(-4)^2}{2}}=4" />
      <p>把控制内容的路径叫作「门」。它先算出一个数 <M tex="g" />，再把它乘以 0 到 1 之间的一个比例。比例取自 0.1 里那条 S 形曲线 Sigmoid。这样得到的函数叫 <strong>SiLU</strong>（Sigmoid Linear Unit）。输入为 0 时输出 0，输入很大且为正时几乎原样通过，输入为负时也可能输出小负数。</p>
      <p>实验只看向量的第一个数。分支拿到的数记作 <M tex="u" />，内容就取它本身，门的输入则是它乘上门的权重。先顺着上排从左往右看乘法，再看下面三条是怎么相加的。竖线是零，向右为正，向左为负。刻度随最大值变化。先把原值从 1 调到 4，猜猜乘法里哪些数字会保持不变。</p>
      <GatedBranch />
      <p>门的权重为 1 时，原值从 1 变成 4，新增的量还是约 0.731。关掉归一化，新增量变成了 <M tex="4\times\operatorname{SiLU}(4)\approx15.71" />。这次变化特别明显，因为我们只放大了整条向量。若两个分量的比例也变了，归一化后依然能看出差别。</p>
      <p>先核对图里门的输出。输入为 1 时，分母约为 1.368，除完正是图里的 0.731。</p>
      <Eq tex="\operatorname{SiLU}(g)=\frac{g}{1+e^{-g}}" />
      <p>让门的输出和内容逐项相乘，式子里的 <M tex="\odot" /> 就是这个意思。整个过程在每个位置单独进行，叫前馈层（feed-forward network）。用上面这个函数做门控的版本常叫 <strong>SwiGLU</strong>，其中 Swi 来自 SiLU 的另一个名字 Swish，GLU 指门控线性单元。</p>
      <p>下面从里往外读。输入向量 <M tex="u" /> 分成两路，各有一张权重表。<M tex="W_v" /> 算内容，<M tex="W_g" /> 算门的输入。两路相乘后，<M tex="W_o" /> 把结果变回原来的长度。这整条分支给出的改变量记作 <M tex="F(u)" />。</p>
      <Eq tex="F(u)=W_o\big[(W_v u)\odot\operatorname{SiLU}(W_g u)\big]" />
      <p>为什么最后还要变回原来的长度？举个例子，输入有两个分量，两路各扩成三个。下面上、下两行是两条并行路径。箭头两端的数表示向量长度。对应分量相乘后还有三个数，无法直接加回两个数的原值。</p>
      <Eq tex="\begin{array}{c}2\xrightarrow{W_v}3\\2\xrightarrow{W_g,\ \mathrm{SiLU}}3\end{array}\ \longrightarrow\ \underbrace{3}_{\text{逐项乘}}\xrightarrow{W_o}2" />
      <p>像实验里那样，在进入分支之前就把输入的大小调到相近的范围。这叫<strong>前置归一化</strong>（Pre-Norm）。现在可以把刚才搭的一层 Transformer 写下来了。</p>
      <p>从输入 <M tex="x" /> 开始，先调整大小（Norm），让注意力（Attn）交换消息，把结果加回原值，得到中间状态 <M tex="h" />。再照样让前馈层加工一次，得到输出 <M tex="y" />。两处加号就是原值走的捷径。</p>
      <Eq tex="\begin{aligned}h&=x+\operatorname{Attn}(\operatorname{Norm}(x))\\y&=h+F(\operatorname{Norm}(h))\end{aligned}" />

      <h2>读过的订单，为什么还要再算一次？</h2>
      <p>模型现在可以逐个位置往后写了。写到第 4097 个位置，如果每次都把前 4096 个位置的键和值重新算一遍，实在有点浪费。</p>
      <p>回看开头那张三角形的图。旧位置看不到后来追加的内容。只要前面那段文字、位置和模型都没变，生成时就可以把每层旧的键和值留下来，下次只补新的。这份存储叫<strong>键值缓存</strong>（Key–Value Cache，简称 KV Cache）。旧的查询用完就可以丢掉，新位置会自己发问。</p>
      <p>省下的计算要拿显卡上的存储空间，也就是显存来换。只算一段文字，假设有 32 层，每层有 32 个查询头，各自保留一套键和值。每个向量 128 个数，每个数 2 字节（byte，记作 B）。一个位置在所有层占了多少？</p>
      <Eq tex="2\times32\times32\times128\times2=524\,288\ \mathrm{B}" />
      <p>最前面的 2 是键和值各一份。这里每 1024 字节算 1 KiB，1024 KiB 是 1 MiB，1024 MiB 是 1 GiB。一个位置占半个 MiB，4096 个位置正好 2 GiB。能不能让四个查询头共用同一套键和值？它们的问题仍然各不相同，只是查同一份记录。</p>
      <p>这叫<strong>分组查询注意力</strong>（grouped-query attention，GQA）。上排每格是一个查询头，下排每块是一组键和值，连线表示谁和谁共用。第二个滑块每加 1，组数就翻倍。比如调到 3，有 <M tex="2^3=8" /> 组。32 个头分成 8 组，猜猜能省下多少显存？</p>
      <Cache />
      <p>把一段对话拆成五个因子。层数记作 <M tex="L" />，位置数记作 <M tex="T" />，每层保留 <M tex="H" /> 组键值，每个向量有 <M tex="d" /> 个数，每个数占 <M tex="b" /> 字节。把两种向量都算上，缓存字节数就是</p>
      <Eq tex="B_{\rm KV}=2LTHdb" />
      <Eq tex="2\cdot32\cdot4096\cdot8\cdot128\cdot2=2^{29}" />
      <p>同样 4096 个位置，四头共享降到 0.5 GiB。但如果对话变成八倍长，还是会涨到 4 GiB。这里还没算模型参数和中间计算结果占的空间。共享也会限制各个头分别表示信息的自由度，通常需要在训练时就考虑这种分组。</p>
      <p>尤其别把缓存理解成查表只需一步。它省下的是重算旧键和值的工作。一次新查询仍要逐一和能看到的旧键打分。</p>

      <h2>前馈层也有一笔账</h2>
      <p>如果想给模型更多参数，把前馈层加宽就行。问题是每读一个位置，计算量也跟着涨。另一种办法是备好四套不同的前馈层，每次只选其中一两套来算。</p>
      <p>每套叫一个专家（expert）。有个小网络替每个位置给四个专家打分，称为路由器（router）。挑分数最高的几位，再把它们的输出按权重合起来，就是<strong>混合专家模型</strong>（mixture of experts，MoE）。每次只动用一部分专家，所以这种选法叫稀疏路由。</p>
      <p>拿第一个位置试算。四个分数依次是 4、2、0、1。选前两位，就把这一条发给一号和二号。若用 softmax 只在选中的两位之间分配权重，一号占多少？</p>
      <Eq tex="w_1=\frac{e^4}{e^4+e^2}\approx0.881" />
      <p>假如这两个专家分别输出 10 和 0，合起来就是 <M tex="0.881\times10+0.119\times0=8.81" />。可二号只占一成多，也得完整算一次。下面只统计各专家接到几次任务。</p>
      <p>下图处理六个位置，一行对应一个专家，亮一格表示接到一次计算。先选「各选两个」，再让路由器偏向一号。总任务量都是十二次，哪次要等得更久？</p>
      <Experts />
      <p>把位置数记作 <M tex="T" />，每个位置挑 <M tex="k" /> 位专家，第 <M tex="i" /> 位接到 <M tex="n_i" /> 次。如果四位并行，每位一次只做一件事，各任务耗时相同，就要等最忙的那位做完。下面左右两组分别对应「各选两个」和让路由器偏向一号。</p>
      <Eq tex="\sum_i n_i=Tk=6\times2=12" />
      <Eq tex="\max(3,3,3,3)=3,\quad\max(6,3,2,1)=6" />
      <p>原来各算三次，现在一号独自接了六次。即使总计算量不变，也可能被最忙的设备拖慢。训练时常给分配过于集中的情况加一点代价，实际运行还得考虑设备之间搬运数据的时间。</p>
      <blockquote>The cache avoids recomputing past keys and values.<br />注意 recomputing。省掉的是重新计算，读取旧记录的成本还在。</blockquote>
      <Summary groups={[
        ["一个词元能读到哪些信息", [
          ["自注意力","同一串词元既发出查询 $q$，又提供用于匹配的键 $k$ 和要取回的值 $v$。每个位置各算一组权重，读回值向量的加权和。","Self-attention"],
          ["因果掩码","分数表的行是查询位置，列是键的位置。第 $i$ 行只让 $j\\le i$ 的列参与分配，整句一起训练也看不到后面的答案。","Causal mask"],
          ["缩放点积注意力","对可见位置的分数 $s_i=q^\\top k_i/\\sqrt d$ 做 softmax，按权重读回 $\\sum_i\\alpha_i v_i$。若点积各项独立且方差都为 1，缩放后分数方差为 1。","Scaled dot-product attention"],
          ["旋转位置编码","给查询和键的成对分量按位置旋转。点积取决于相对转角，一起平移不改变得分。转角有周期，距离近未必得分高。","Rotary position embedding (RoPE)"]
        ]],
        ["一层 Transformer 如何更新表示", [
          ["多头注意力","不同头各自查询、分配权重，可以同时关注不同位置。把各头取回的向量拼接后，再投影到输入的宽度。","Multi-head attention"],
          ["残差连接与前置归一化","注意力和前馈分支都先对输入做归一化，再把算出的改变量加回原值。简化的 RMSNorm 将非零向量除以均方根，消去整体正比例缩放的影响。","Residual connection and Pre-Norm"],
          ["门控前馈层","每个位置单独算内容和门。门输出 $\\operatorname{SiLU}(g)=g/(1+e^{-g})$，可为负。两路逐项相乘，再投影回原宽度，才能与原值相加。","Feed-forward network with SwiGLU"]
        ]],
        ["生成和计算的开销", [
          ["键值缓存","因果掩码下，前缀、位置与模型不变时可复用每层的旧键和值。省下了重算，新查询仍要和过去的键逐个打分。","KV cache"],
          ["分组查询注意力","多个查询头共用一套键和值。32 个查询头每四个一组，各头仍可独立查询。其他条件不变，缓存占用降至原来的四分之一。","Grouped-query attention (GQA)"],
          ["混合专家与稀疏路由","路由器为每个位置选出得分最高的 $k$ 个前馈网络，按权重合并输出。即使某位专家权重很小，选中后也得完整计算。","Mixture of experts (MoE)"],
          ["负载均衡","$T$ 个位置一共分配 $Tk$ 次任务。若设备等速并行、每台串行处理一位专家的任务，忽略通信，耗时由接单最多的专家决定。","Load balancing"]
        ]]
      ]} />
    </>
  );
}
