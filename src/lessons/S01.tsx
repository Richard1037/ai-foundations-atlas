import { useState } from 'react';
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit';

type Reading = { day: number; wind: number; ozone: number };
const train: Reading[] = [
  { day: 1, wind: 7.4, ozone: 41 },
  { day: 2, wind: 8.0, ozone: 36 },
  { day: 3, wind: 12.6, ozone: 12 },
  { day: 4, wind: 11.5, ozone: 18 },
];
const heldOut: Reading[] = [
  { day: 6, wind: 14.9, ozone: 28 },
  { day: 7, wind: 8.6, ozone: 23 },
];
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const estimate = (wind: number, slope: number, atEight: number) => atEight + slope * (wind - 8);
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const probability = (wind: number, k: number, center: number) => sigmoid(k * (center - wind));
const event = (ozone: number) => Number(ozone >= 30);
const mse = (days: Reading[], slope: number, atEight: number) =>
  mean(days.map(({wind, ozone}) => (estimate(wind, slope, atEight) - ozone) ** 2));
const logLoss = (days: Reading[], k: number, center: number) =>
  mean(days.map(({wind, ozone}) => {
    const p = probability(wind, k, center);
    return event(ozone) ? -Math.log(p) : -Math.log1p(-p);
  }));
const a = 'var(--a)', b = 'var(--b)', c = 'var(--c)', ink = 'var(--ink)', dim = 'var(--dim)', rule = 'var(--rule)';

function ObservationDay() {
  return <Figure label="5 月 2 日，上午两次风速读数取平均得到 8 英里每小时，下午一点至三点臭氧均值为 36 ppb。">
    <svg viewBox="0 0 320 122" width="100%" role="img" aria-label="先测风速做预测，下午再对照臭氧读数">
      <path d="M24 55 H296" stroke={rule} strokeWidth="2" />
      <path d="M24 55 H126" stroke={a} strokeWidth="3" />
      <path d="M228 55 H296" stroke={b} strokeWidth="8" strokeLinecap="round" />
      <path d="M126 14 V110" stroke={dim} strokeDasharray="3 4" />
      {[7,10,13,15].map(t => <g key={t} transform={'translate(' + (24+34*(t-7)) + ',55)'}>
        <circle r="4" fill={t < 12 ? a : b} />
        <text y="23" fontSize="13" textAnchor="middle" fill={dim}>{t} 时</text>
      </g>)}
      <g fontSize="14" textAnchor="middle" fill={ink}>
        <text x="73" y="29">平均风速 8</text>
        <text x="236" y="29">臭氧均值 36</text>
        <text x="67" y="107" fill={a}>拿到输入</text>
        <text x="225" y="107" fill={b}>这时才能核对答案</text>
      </g>
    </svg>
  </Figure>;
}

function ForecastPlot({binary, predict}: {binary: boolean; predict: (x: number) => number}) {
  const xMax = binary ? 15.5 : 13;
  const x = (n: number) => 37 + (n - 7) * 266 / (xMax - 7);
  const y = (n: number) => binary ? 181 - n * 146 : 181 - (n + 20) * 146 / 70;
  const points = Array.from({length: 161}, (_, i) => {
    const u = 7 + i / 160 * (xMax - 7);
    return x(u) + ',' + y(predict(u));
  }).join(' ');
  const unit = binary ? '达到 30 的概率' : '臭氧浓度（ppb）';
  const ticks = binary ? [0, .25, .5, .75, 1] : [-20, 0, 20, 40];
  return <Figure label={unit + '随风速变化。圆点为前四天，实线为预测。' + (binary ? '方块为留出的两天。' : '竖线为预测误差。')}>
    <svg width="100%" viewBox="0 0 320 229" role="img" aria-label={unit + '与上午风速的关系'}>
      <text x="4" y="15" fontSize="13" fill={dim}>{unit}</text>
      {ticks.map(v => <g key={v}>
        <path d={'M37 ' + y(v) + ' H303'} stroke={rule} />
        <text x="29" y={y(v)+4} textAnchor="end" fontSize="12" fill={dim}>{v}</text>
      </g>)}
      {(binary ? [7,9,11,13,15] : [7,9,11,13]).map(v => <g key={v}>
        <path d={'M' + x(v) + ' 35 V181'} stroke={rule} />
        <text x={x(v)} y="201" textAnchor="middle" fontSize="13" fill={dim}>{v}</text>
      </g>)}
      <text x="170" y="224" textAnchor="middle" fontSize="13" fill={dim}>上午风速（英里/小时）</text>
      <polyline points={points} fill="none" stroke={b} strokeWidth="2.5" />
      {(binary ? [...train, ...heldOut] : train).map(({day, wind, ozone}) => {
        const dataY = y(binary ? event(ozone) : ozone);
        return <g key={day}>
          <line x1={x(wind)} x2={x(wind)} y1={dataY} y2={y(predict(wind))}
            stroke={c} strokeWidth="1.8" strokeDasharray="3 2" />
          {day < 5 ? <circle cx={x(wind)} cy={dataY} r="4.5" fill={a} /> :
            <rect x={x(wind)-5} y={dataY-5} width="10" height="10" fill={c} />}
        </g>;
      })}
    </svg>
  </Figure>;
}

const linePresets = [[0, 27], [-5, 36], [-8, 36]];
function LinearLab() {
  const [[slope, atEight], setLine] = useState(linePresets[0]);
  const predict = (x: number) => estimate(x, slope, atEight);
  const risk = mse(train, slope, atEight);
  return <Lab title="四天里，哪条线猜得更准？">
    <Choices items={['每天猜 27', '每快 1 降 5', '每快 1 降 8']}
      active={linePresets.findIndex(([s,t]) => s === slope && t === atEight)}
      onSelect={i => setLine(linePresets[i])} />
    <ForecastPlot binary={false} predict={predict} />
    <div className="metrics" aria-live="polite">
      <span>5 月 3 日预测 {predict(12.6).toFixed(2)}</span>
      <span>均方误差 {risk.toFixed(4)}</span>
    </div>
    <Slider label="风速每增加 1，预测值的变化" min={-8} max={1} step={0.25} value={slope} onChange={s => setLine([s, atEight])} />
    <Slider label="风速为 8 时的预测值" min={24} max={40} step={0.25} value={atEight} onChange={t => setLine([slope, t])} />
    <p className="readout">{predict(12.6) < 0
      ? '5 月 3 日竟然算出了负浓度。直线只会按固定幅度往下走，它不知道哪里应该停。'
      : slope === 0 ? '一条水平线给每天都报了同一个数。试试把右端往下压。'
      : risk < 2 ? '竖线已经很短了。用它去猜风更大的那一天，你还会有这么大把握吗？'
      : '留意风速为 8 的那个点。只调第一个滑块，直线会绕着风速为 8 的位置转动。'}</p>
  </Lab>;
}

export function ScoreCurve({english=false}: {english?:boolean}) {
  const X=(z:number)=>169+24*z, Y=(p:number)=>178-146*p;
  const points=Array.from({length:201},(_,i)=>{
    const z=-5+i/20;
    return X(z)+','+Y(sigmoid(z));
  }).join(' ');
  return <Figure label={english ? 'Sigmoid rises from left to right. At scores −2, 0 and 2 its outputs are about 12%, 50% and 88%. The middle is steepest.' : '横轴是分数 z，纵轴是概率。Sigmoid 从左向右上升，分数为负二、零、二时分别约为百分之十二、五十、八十八。中间最陡，两端变平。'}>
    <svg viewBox="0 0 308 228" aria-hidden="true" fontSize="14" fill={ink}>
      <text x="12" y="18">{english?'Probability':'概率'} σ(z)</text>
      {[0,.5,1].map(p=><g key={p}>
        <path d={'M49 '+Y(p)+'h240'} stroke={dim} opacity=".45" />
        <text x="43" y={Y(p)+5} textAnchor="end">{100*p}%</text>
      </g>)}
      <polyline points={points} fill="none" stroke={a} strokeWidth="3.2"/>
      {[-4,-2,0,2,4].map(z=><text key={z} x={X(z)} y="198" textAnchor="middle">{z}</text>)}
      {[-2,0,2].map(z=>{
        const p=sigmoid(z);
        return <g key={z}>
          <path d={'M'+X(z)+' '+Y(p)+'V178'} stroke={dim} strokeDasharray="3 3"/>
          <circle cx={X(z)} cy={Y(p)} r="4.5" fill={b} stroke="var(--paper)"/>
          <text x={X(z)+(z===2?9:-10)} y={Y(p)+(z===2?20:-12)}
            textAnchor={z===2?'start':'end'} fontWeight="bold">{Math.round(100*p)}%</text>
        </g>;
      })}
      <text x="169" y="220" textAnchor="middle">{english?'Score':'分数'} z</text>
    </svg>
  </Figure>;
}

export const windChance = (x: number, k: number) => probability(x, k, 10);
const steepness = [.4, 1, 2];
function WindComparison() {
  const [k, setK] = useState(1);
  const X = (x: number) => 52 + (x - 7) * 39;
  const Y = (p: number) => 166 - 128 * p;
  const pct = (p: number) => Math.round(p * 100) + '%';
  const curve = Array.from({length: 121}, (_, i) => {
    const x = 7 + i / 20;
    return X(x) + ',' + Y(windChance(x, k));
  }).join(' ');
  const left = pct(windChance(8, k)), right = pct(windChance(12, k));
  return <Lab title="换成风速做横轴，曲线为什么掉头了？">
    <Choices items={['平缓 0.4', '原样 1', '更陡 2']} active={steepness.indexOf(k)} onSelect={i => setK(steepness[i])} />
    <Figure label={'风速从 7 增到 13，概率下降。风速 8 时为 ' + left + '，10 时为 50%，12 时为 ' + right}>
      <svg viewBox="0 0 306 224" aria-hidden="true" fontSize="14" fill={ink}>
        <text x="10" y="20">达到 30 的概率 p</text>
        {[1, .5, 0].map(p => <g key={p}>
          <line x1={X(7)} x2={X(13)} y1={Y(p)} y2={Y(p)} stroke={p === 0 || p === 1 ? dim : rule} />
          <text textAnchor="end" x="46" y={Y(p) + 5}>{pct(p)}</text>
        </g>)}
        <polyline points={curve} stroke={a} fill="none" strokeWidth="3" />
        {[7,8,9,10,11,12,13].map(x => <text key={x} x={X(x)} y="197" textAnchor="middle">{x}</text>)}
        {[8,10,12].map(x => <g key={x}>
          <line stroke={dim} strokeDasharray="2 3" x1={X(x)} x2={X(x)} y1={Y(windChance(x,k))} y2="182" />
          <circle cx={X(x)} cy={Y(windChance(x,k))} r="4" fill={a} stroke="var(--paper)" />
        </g>)}
        <text x="169" y="218" textAnchor="middle">风速（英里 / 小时）</text>
      </svg>
    </Figure>
    <div className="metrics" aria-live="polite">
      <span>风速 8 · {left}</span><span>风速 10 · 50%</span><span>风速 12 · {right}</span>
    </div>
    <Slider label="风速每增加 1，分数减少多少（k）" min={.2} max={2} step={.1} value={k} onChange={setK} />
    <p className="readout" aria-live="polite">风速 8 → 分数 {Number((2*k).toFixed(1))} → 概率 {left}。风速 12 → 分数 −{Number((2*k).toFixed(1))} → 概率 {right}。{k===1?'试着增大 k。哪一点始终没动？':k>1?'同样偏离中心 2，分数拉得更开，两端的概率也更接近 0 或 1。':'每英里带来的分差缩小，两边的预测都往一半靠。'}</p>
  </Lab>;
}

function DensityShape() {
  const points = Array.from({length: 121}, (_, i) => {
    const t = (i - 60) / 20;
    return (30 + i * 2) + ',' + (102 - 84 * Math.exp(-t*t / 2));
  });
  return <Figure label="预测为 36，标准差为 5 时，正态曲线以 36 为中心，31 至 41 这段曲线下的面积约为总面积的 68%。">
    <svg viewBox="0 0 300 138" aria-hidden="true" fill={ink} fontSize="14">
      <polygon points={['110,102', ...points.slice(40,81), '190,102'].join(' ')} fill={a} opacity=".24" />
      <path d="M30 10 V102 H275" fill="none" stroke={dim} />
      <polyline points={points.join(' ')} stroke={a} fill="none" strokeWidth="2.5" />
      <text x="38" y="22">密度</text>
      {[31,36,41].map((y,i) => <text key={y} x={110+i*40} y="122" textAnchor="middle">{y}</text>)}
      <text x="254" y="122" textAnchor="middle">浓度</text>
    </svg>
  </Figure>;
}

const chancePresets = [[0,10], [.5,10], [4,10], [4,8.3]];
function ProbabilityLab() {
  const [[k, center], setCurve] = useState(chancePresets[1]);
  const predict = (x: number) => probability(x, k, center);
  const old = logLoss(train, k, center), recent = logLoss(heldOut, k, center);
  return <Lab title="同样都猜对了，有必要再肯定一点吗？">
    <Choices items={['各一半', '留点余地', '很有把握', '分界左移']}
      active={chancePresets.findIndex(([s,t]) => s === k && t === center)}
      onSelect={i => setCurve(chancePresets[i])} />
    <ForecastPlot binary predict={predict} />
    <div className="metrics" aria-live="polite">
      <span>四天损失 {old.toFixed(4)}</span><span>留出两天 {recent.toFixed(4)}</span>
      <span>5 月 7 日预测 {(100 * predict(8.6)).toFixed(2)}%</span>
    </div>
    <Slider label="曲线陡峭程度" min={0} max={4} step={.1} value={k} onChange={s => setCurve([s, center])} />
    <Slider label="中心风速" min={8} max={12} step={.1} value={center} onChange={t => setCurve([k, t])} />
    <p className="readout">{k === 0 ? '全报一半，分界移到哪里都没用。试着增加陡峭程度。'
      : predict(8.6) > .95 ? '左边的方块落在 0，你却几乎断定它会达到 30。单这一天就让留出数据的平均损失增加了 ' + (-Math.log1p(-predict(8.6))/2).toFixed(3) + '。'
      : center < 8.6 ? '左边的方块现在也判对了。可我们已经看过这天的答案，得再找没看过的日期检验。'
      : '左边的方块是 5 月 7 日。保持中心风速不变，只把曲线变陡，看那一段离 0 是近了还是远了。'}</p>
  </Lab>;
}

export default function Lesson() {
  return <>
    <p>现在是上午十点。机场刚发来今天的平均风速，8 英里每小时。你要替城里另一头的观测站猜一个数，今天下午的臭氧浓度大概是多少？</p>
    <p>手边有一本旧记录。最省事的办法当然是翻一翻，上次风速也是 8 的时候，下午测到了多少。</p>
    <p>还真有这么一天。记录里的臭氧浓度用 ppb（parts per billion，十亿分之一）作单位。顺着时间从左往右看，上午 7 点和 10 点的两次风速读数取平均，下午 1 点到 3 点再测臭氧。把手指放在竖虚线上，想一想，做预测时哪一边的数已经知道了？</p>
    <ObservationDay />
    <p>这是纽约 1973 年 5 月 2 日的真实记录。36 ppb 可以粗略理解为每十亿个空气分子里有 36 个臭氧分子。</p>
    <p>这一行就给了我们一个<strong>样本</strong>（sample）。拿来判断的风速叫<strong>特征</strong>（feature），希望猜中的浓度叫<strong>目标值</strong>（target）。把这样的输入和答案配成对，从中找出预测规则，就是<strong>监督学习</strong>（supervised learning）。</p>

    <h2>可明天的风速要是 9 呢？</h2>
    <p>把前四天全翻出来，你会发现，根本没有一行可以直接照抄。</p>
    <table>
      <thead><tr><th>日期</th><th>风速</th><th>臭氧浓度</th></tr></thead>
      <tbody>{train.map(d => <tr key={d.day}><td>5 月 {d.day} 日</td><td>{d.wind.toFixed(1)}</td><td>{d.ozone}</td></tr>)}</tbody>
    </table>
    <p>先不管风速，四天的浓度加起来是 107，平均 26.75。干脆每天都猜 27。这样就有了个参照。费劲看了风速，总得比它猜得准吧？</p>
    <p>拿 5 月 2 日核对一下。下午仪器<strong>实测了 36</strong>，要是早上用刚才的办法，我们会<strong>预测 27</strong>。同一天有两个数，写算式时怎么分清哪个是仪器给的，哪个是我们猜的？</p>
    <p>把实测的浓度记作 <M tex="y" />。写预测值时，在字母 y 上方加一个小尖角，像给它戴了顶帽子。这个符号 <M tex="\hat y" /> 读作 <em lang="en">y hat</em>。帽子只告诉你这个数是预测出来的。哪怕恰好猜中 36，帽子也还在。</p>
    <p>怎么利用风速把 27 改得准一点？这四天里，风越大，浓度越低。先从刚才那一天出发，风速为 8 时就猜 36，风速每增加 1，预测浓度就减去 5。这样风速为 9 时，就能报出 31。</p>
    <p>把风速记作 <M tex="x" />，那么 <M tex="x-8" /> 就是比那天快了多少。把这句规则压成一行，等号左边放我们要报的预测值。</p>
    <Eq tex="\hat y=36-5(x-8)" />
    <p>把风速画在横轴，预测浓度画在纵轴，这条规则就成了一条直线。每往右走 1，预测浓度都下降 5。这个变化量 −5 就是直线的<strong>斜率</strong>（slope）。斜率能改，风速为 8 时的预测 36 也能改。这些可以调整的数叫<strong>参数</strong>（parameters）。这条根据输入给出预测的规则，就是我们的第一个<strong>模型</strong>（model）。用这样的直线去预测一个连续的数，就叫<strong>线性回归</strong>（linear regression）。</p>

    <h2>怎样才算一条线画得好？</h2>
    <p>先拿 5 月 3 日试试。风速 12.6，代进去得到 13，实际是 12，多报了 1。再看 5 月 1 日，预测 39，实际是 41，少报了 2。</p>
    <p>让预测值减去实测值，多报就记正数，少报就记负数。如果直接加起来，少报的部分会抵消多报的部分。我们可以先把每次的偏差平方，再求平均。这个数越小越好，叫<strong>均方误差</strong>（mean squared error，MSE）。</p>
    <p>如果有 <M tex="n" /> 天，用下标 <M tex="i" /> 配对同一天的预测和实测。大写的 <M tex="\sum" />（Sigma）表示把第 1 天到第 n 天的结果加起来。先写通用算法，再代入这四天。</p>
    <Eq tex="\mathrm{MSE}=\frac1n\sum_{i=1}^{n}(\hat y_i-y_i)^2" />
    <Eq tex="\frac{(-2)^2+0^2+1^2+0.5^2}{4}=1.3125" />
    <p>图里横轴是风速，纵轴是浓度。圆点是实测值，实线是预测值，竖虚线连起两者。先猜一猜，每快 1 就降 8，会不会比降 5 更好？比较时别只盯着第一天。</p>
    <LinearLab />
    <p>第一天的预测从 39 变成了 40.8，的确更准了。但第三天呢？一路减下去，竟然得到了 −0.8。只照顾一个点，其他点就可能吃亏。</p>
    <p>刚才我们定了一种衡量错误的办法，也就是<strong>损失函数</strong>（loss function）。按这个标准在旧数据上挑参数，这件事就叫<strong>训练</strong>（training）。至于怎么让计算机自己找参数，1.1 会从一个更简单的例子讲起。</p>

    <h2>这条线比每天猜 27 好了多少？</h2>
    <p>前四天的均方误差从 145.75 降到了 1.3125。不过，我们刚才就是看着这四个点调的线。要是明天照样好用，才真有意思。</p>
    <p>先把规则定在「每快 1 降 5」。5 月 5 日没有臭氧读数，缺测不能当成 0。往后顺延，看看接下来两个有记录的日子。</p>
    <table>
      <thead><tr><th>日期</th><th>风速</th><th>预测</th><th>实测</th></tr></thead>
      <tbody>{heldOut.map(d => <tr key={d.day}><td>5 月 {d.day} 日</td><td>{d.wind}</td><td>{Number(estimate(d.wind,-5,36).toFixed(1))}</td><td>{d.ozone}</td></tr>)}</tbody>
    </table>
    <p>5 月 6 日的风比前四天都大，直线顺着原来的方向延伸，报出了 1.5。一下子就差了 26.5。两天算下来，直线的均方误差是 401.125，每天猜 27 却只有 8.5。</p>
    <p>这两天太少，还不能宣布哪种方法以后一定会赢。不过，至少我们知道了，风速没能解释全部变化。把一部分记录先留出来，不拿它来调直线的位置和斜率，专门用来比较方案，这部分数据叫<strong>验证集</strong>（validation set）。</p>

    <h2>如果只问会不会达到 30 呢？</h2>
    <p>这里的 30 是为了练习临时定的数。我们把达到 30 的日子记成 1，没达到的记成 0。答案只剩两种，这叫<strong>二分类</strong>（binary classification）。</p>
    <p>直接拿刚才的预测和 30 比一下，当然可以。可假如你得决定要不要安排人再测一次，刚好猜到 30 和远远超过 30，你心里会一样有底吗？</p>
    <p>想让它报个概率。风速为 10 时给一半，每慢 1 就多给 25 个百分点，慢到 7 就报出了 125%。问题出在两头。概率到了 100% 得收住，往下也不能低于 0。</p>
    <p>不妨先打分。越有把握会达到 30，分数越高。觉得两种结果各一半就给 0 分，觉得多半达不到就给负分。分数可以任意大或小，最后再把它换成概率。</p>
    <p>先只看这最后一步。横轴是<strong>分数</strong> <M tex="z" />，纵轴是概率，记作 <M tex="\sigma(z)" />，读作「sigma 作用在 z 上」。这条从左往右上升的 S 形曲线叫 <strong>Sigmoid</strong>。从 −2 走到 0，再从 2 走到 4，同样加两分，哪次概率涨得多？</p>
    <ScoreCurve />
    <p>中间最陡。加两分能从约 12% 涨到 50%。到了右边，约 88% 再往上只到 98% 左右。两头越走越平，这种现象叫<strong>饱和</strong>（saturation）。怎样写出这条曲线呢？</p>
    <p>让 1 除以一个始终大于 1 的数，结果就不会越界。要让分数越高、概率越大，分母还得越变越小。取 <M tex="e" /> 为约 2.718 的常数，<M tex="e^{-z}" /> 读作「e 的负 z 次方」。它始终为正，又会随分数上升而减小。于是有</p>
    <Eq tex="\sigma(z)=\frac{1}{1+e^{-z}}" />
    <p>下面的 <M tex="\approx" /> 读作「约等于」。代入 0，分母是 2。再代入 2，分母只剩约 1.135。把结果和图上三个点核对一下。</p>
    <Eq tex="\begin{aligned}\sigma(-2)&=\frac1{1+e^2}\approx 0.119\\\sigma(0)&=\frac1{1+1}=0.5\\\sigma(2)&=\frac1{1+e^{-2}}\approx 0.881\end{aligned}" />
    <h2>从风速到概率，中间还有一步</h2>
    <p>现在接回上午的风速 <M tex="x" />。照着前四天的记录，我们让风越大，分数越低。以 10 为中心，每快 1 就扣 <M tex="k" /> 分，规定 <M tex="k&gt;0" />。把最后报出的概率记作 <M tex="p" />。</p>
    <Eq tex="z=k(10-x),\qquad p=\sigma(z)" />
    <p>先取 <M tex="k=1" />。风速从 8 增加到 12，分数就从 2 降到 −2。你在上一张图上其实是<strong>从右往左</strong>走，概率自然从 88% 降到了 12%。</p>
    <p>下面横轴是风速，纵轴仍是浓度达到 30 的概率。看着风速 8、10 和 12 这三处，试着只调每次扣多少分。</p>
    <WindComparison />
    <p>风速为 10 时，扣分和加分都无从谈起，概率始终是一半。把输入按直线规则打分，再用 Sigmoid 报出概率，这就是<strong>逻辑回归</strong>（logistic regression）。</p>

    <h2>都猜对了，报 60% 和报 99% 有区别吗？</h2>
    <p>假设一天达到了 30，另一天没达到。你给两天报出的概率分别是 0.8 和 0.1。第二天报的 0.1 是「会达到」的概率，那「没达到」就占剩下的 0.9。两天实际发生的结果各自分到了 0.8 和 0.9。</p>
    <p>知道两天的风速后，先假设再得知第一天的结果，也不会改变我们给第二天的概率。我们称这两天的结果在给定风速后彼此独立。两项相乘就是 0.72。现在固定这两天的答案，改变参数，看看哪组参数能让这串答案出现的可能性最大。这个乘积作为参数的函数，叫<strong>似然</strong>（likelihood）。</p>
    <p>天数多了，很多小数连乘会小得难以表示。还记得刚才的 <M tex="e" /> 吗？反过来问「e 的多少次方等于 0.8」，答案就叫 0.8 的<strong>自然对数</strong>，写作 <M tex="\ln 0.8" />，读作「0.8 的自然对数」。</p>
    <p>同底的幂相乘，指数相加。所以取对数能把连乘改成连加，还能保留大小顺序。我们希望这个和越大越好，加个负号就变成越小越好。再除以天数，得到每天的平均损失，用 <M tex="L" /> 表示。</p>
    <p>记第 <M tex="i" /> 天分给实际结果的概率为 <M tex="q_i" />，共 <M tex="n" /> 天。实际达到就用当天报出的概率，没达到就用它的补数。比如刚才那两天，分别取 0.8 和 0.9。</p>
    <Eq tex="L=-\frac1n\sum_{i=1}^{n}\ln q_i" />
    <Eq tex="L=-\frac{\ln 0.8+\ln 0.9}{2}\approx 0.1643" />
    <p>这种损失叫<strong>二元交叉熵</strong>（binary cross-entropy）。只要有一天把实际发生的结果看得几乎不可能，那一天就会付出很大代价。</p>
    <p>先约定预测概率达到一半就判成 1。曲线给出一半概率时的风速，就是滑块里的「中心风速」。让它保持在 10，看看「留点余地」和「很有把握」两组。它们都判对了前四天。评分也会一样吗？</p>
    <p>横轴仍是风速，纵轴换成概率。圆点是前四天，方块是留出的两天，实际结果落在 0 或 1。看左边的方块。曲线更陡时，模型给这一天实际结果的概率变大了还是变小了？</p>
    <ProbabilityLab />
    <p>比如实测没达到，却报了 99%，只给真结果留下 1%。光这一天的损失就有 <M tex="-\ln(0.01)\approx4.61" />。报 60% 时同样判错，损失却只有 <M tex="-\ln(0.4)\approx0.92" />。</p>
    <p>风速为 8.6 的那天，实测只有 23。「很有把握」却给出了超过 99% 的概率。把分界往左移确实能救回这一天，可我们已经看过答案了。最后还要再找一批从没参与选择的日期，才能给选好的方案打分。</p>
    <details>
      <summary>再想一步，平方误差也能从似然推出来吗？</summary>
      <p>可以。先想象把风速相同的日子挑出来，看实测浓度多半落在哪里。假设实测值在预测值附近对称地波动，小偏差常见，大偏差少见。画成一条中间高、两边低的钟形曲线，这里选用<strong>正态分布</strong>（normal distribution）。</p>
      <p>表示读数通常散得多开的量叫<strong>标准差</strong>，记作 <M tex="\sigma" />，读作 sigma（西格玛）。先把它固定。它越大，钟形曲线就越宽。</p>
      <p>曲线在某处的高度叫概率密度。一小段区间下的面积才是读数落在那段的概率。横轴是实测浓度，纵轴是密度。假如预测为 36，标准差为 5，看看从 31 到 41 涂出的面积，占整座小山的多少？</p>
      <DensityShape />
      <p>大约占 68%。下面的 <M tex="f(y\mid x)" /> 读作「给定 x 时，y 处的密度」，竖线左边放读数，右边放已知的风速。先看指数里的差值，预测越接近实测，它的平方就越小。</p>
      <Eq tex="f(y\mid x)=\frac{1}{\sqrt{2\pi}\sigma}e^{-(y-\hat y)^2/(2\sigma^2)}" />
      <p>前面那一串只负责把曲线下的总面积调成 1，其中 <M tex="\pi" /> 是圆周率，读作 pi（派）。现在取负对数，指数上的平方项就落了下来。</p>
      <Eq tex="-\ln f(y\mid x)=\ln(\sqrt{2\pi}\sigma)+\frac{(y-\hat y)^2}{2\sigma^2}" />
      <p>各天在给定输入后独立时，把各项相加再取平均，只有均方误差会随预测值改变。最大化似然就等于最小化均方误差。要是有些天仪器的误差特别大，固定宽度这个假设就值得重新考虑。</p>
    </details>
    <blockquote lang="en">A good fit on the training data does not guarantee accurate predictions on new data.</blockquote>
    <p>这里的 <em>fit</em> 说的是模型和已有数据贴得有多近，<em>guarantee</em> 是保证。回头看那条报出 1.5 的直线，这句话就很具体了。</p>
    <details>
      <summary>核对原始观测和采样时间</summary>
      <p>数据取自 R 的 <a href="https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/airquality.html" target="_blank" rel="noopener noreferrer">New York Air Quality Measurements</a>。风速在拉瓜迪亚机场测得，臭氧在罗斯福岛测得。两处相隔一段距离，几天的变化也不足以证明因果关系。</p>
    </details>
    <Summary groups={[
      ["从观测到预测", [
        ["样本与监督学习","一行样本把输入 $x$ 和已知答案 $y$ 配在一起。用许多这样的配对学出预测规则，就是监督学习。","Sample · Supervised learning"],
        ["特征与目标","特征是预测时已经能获得的输入，如上午的风速。目标是希望预测的量，如下午的浓度。缺测表示不知道，不能直接填零。","Feature · Target"],
        ["实测与预测","$y$ 记实测值，$\\hat y$ 上方的小尖角读作 hat，整个符号读 y hat，表示模型的预测。两者可以相等。","Observation · Prediction"],
        ["模型、参数与基线","模型把输入变成预测，参数是规则中可调的数。用训练集均值作固定预测，就是一条可以拿来比较的简单基线。","Model · Parameter · Baseline"]
      ]],
      ["预测一个数", [
        ["线性回归","回归要估计连续数值。在线性模型 $\\hat y=wx+b$ 中，斜率 $w$ 表示 $x$ 每增一单位预测改变多少，截距 $b$ 是 $x=0$ 时的预测。","Linear regression"],
        ["残差与平方误差","残差常写成 $y-\\hat y$。正文按“多报为正”记 $\\hat y-y$。正负号相反，平方后一样，大偏差因此付出更高代价。","Residual · Squared error"],
        ["损失函数与均方误差","损失函数给预测扣分。对 $n$ 个样本，$\\mathrm{MSE}=\\frac1n\\sum_i(\\hat y_i-y_i)^2$。先平方再平均，正负误差不会抵消，单位是原单位的平方。","Loss function · Mean squared error (MSE)"],
        ["最小二乘","选参数使残差平方和最小，样本数固定时也就让 MSE 最小。若只允许报一个常数，最优值是训练目标的平均数。","Least squares"]
      ]],
      ["怎样知道换一天还准不准", [
        ["训练、验证与测试","训练集用来拟合参数，验证集用来比较方案。根据验证结果改过模型后，要用未参与任何选择的测试集做最后评估。","Training · Validation · Test"],
        ["泛化与外推","泛化看模型对新样本是否仍然有效。输入超出训练范围叫外推，原来的趋势未必延续。留下很少几条记录，结论也容易受偶然因素影响。","Generalization · Extrapolation"]
      ]],
      ["预测一件事会不会发生", [
        ["二分类与阈值","二分类在两种标签中选一个。浓度达到 30 定义了真实标签。把预测概率与 0.5 比较则是在做决定，这两条线作用不同。","Binary classification · Threshold"],
        ["分数与逻辑回归","先用输入的加权和加截距得到分数 $z$，再输出正类概率 $p=\\sigma(z)$。分数可以是任意实数，$z=0$ 对应 $p=0.5$。","Score (logit) · Logistic regression"],
        ["S 形函数与饱和","$\\sigma(z)=1/(1+e^{-z})$ 随分数上升，两端逐渐变平，叫饱和。若 $z=k(10-x)$ 且 $k>0$，风速增大反而使分数降低，概率也降低。","Sigmoid · Saturation"]
      ]],
      ["用观测比较参数", [
        ["条件独立与似然","给定输入和参数后，若各条结果互不影响，就能把它们的概率或密度相乘。固定已观测的数据，把这个乘积看成参数的函数，就是似然。它不表示参数为真的概率。","Conditional independence · Likelihood"],
        ["概率和似然的区别","固定模型，问某组结果有多大可能，用概率。固定两次真实结果，模型给它们的概率为 $0.8$ 和 $0.9$，独立时这组参数的似然就是 $0.8\\times0.9=0.72$。","Probability vs likelihood"],
        ["最大似然估计","在候选参数里，选让观测数据似然最大的一组。自然对数 $\\ln$ 保留大小顺序，把连乘变成连加。取负号后，目标改为最小化负对数似然。","Maximum likelihood estimation (MLE)"],
        ["二元交叉熵","把分给真实标签的概率记为 $q_i$，正例取 $p_i$，负例取 $1-p_i$。平均负对数似然就是 $-\\frac1n\\sum_i\\ln q_i$。自信地猜错会受到重罚。","Binary cross-entropy (BCE)"],
        ["正态误差与概率密度","假设误差围绕零呈钟形，标准差 $\\sigma$ 描述散布宽度。连续读数落在区间内的概率是曲线下的面积。曲线高度叫密度。","Gaussian error · Probability density"],
        ["高斯误差下的等价条件","若给定输入后误差独立、服从零均值正态分布且方差相同并固定，平均负对数似然就是常数加 $\\mathrm{MSE}/(2\\sigma^2)$。最大化似然与最小化 MSE 会选出相同的回归参数。","Gaussian MLE and MSE"]
      ]]
    ]} />
  </>;
}
