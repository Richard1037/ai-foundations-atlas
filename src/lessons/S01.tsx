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
const probability = (wind: number, k: number, center: number) => 1 / (1 + Math.exp(k * (wind - center)));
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
    <p>还真有这么一天。顺着时间从左往右看，上午 7 点和 10 点的两次风速读数取平均，下午 1 点到 3 点再测臭氧。把手指放在竖虚线上，想一想，做预测时哪一边的数已经知道了？</p>
    <ObservationDay />
    <p>这是纽约 1973 年 5 月 2 日的真实记录。臭氧浓度的单位是 ppb，36 ppb 可以粗略理解为每十亿个空气分子里有 36 个臭氧分子。</p>
    <p>这一行就给了我们一个<strong>样本</strong>（sample）。拿来判断的风速叫<strong>特征</strong>（feature），希望猜中的浓度叫<strong>目标值</strong>（target）。把这样的输入和答案配成对，从中找出预测规则，就是<strong>监督学习</strong>（supervised learning）。</p>

    <h2>可明天的风速要是 9 呢？</h2>
    <p>把前四天全翻出来，你会发现，根本没有一行可以直接照抄。</p>
    <table>
      <thead><tr><th>日期</th><th>风速</th><th>臭氧浓度</th></tr></thead>
      <tbody>{train.map(d => <tr key={d.day}><td>5 月 {d.day} 日</td><td>{d.wind.toFixed(1)}</td><td>{d.ozone}</td></tr>)}</tbody>
    </table>
    <p>先不管风速，四天的浓度加起来是 107，平均 26.75。干脆每天都猜 27。这样就有了个参照。费劲看了风速，总得比它猜得准吧？</p>
    <p>在这四天里，风越大，浓度越低。我们知道风速为 8 时测到了 36，先大胆猜一下，风速每增加 1，浓度就下降 5。这样风速为 9 时，就能报出 31 了。</p>
    <p>把风速记成 <M tex="x" />，把猜出来的浓度记成 <M tex="\hat y" />。帽子提醒我们，它和实际读数可能有出入。</p>
    <Eq tex="\hat y=36-5(x-8)" />
    <p>这里的 36 和 −5 都能换，换了以后，这条规则给出的预测也会跟着变。这些可以调整的数叫<strong>参数</strong>（parameters）。把预测规则画出来是一条直线，用这样的线去预测一个连续的数，就叫<strong>线性回归</strong>（linear regression）。</p>

    <h2>怎样才算一条线画得好？</h2>
    <p>先拿 5 月 3 日试试。风速 12.6，代进去得到 13，实际是 12，多报了 1。再看 5 月 1 日，预测 39，实际是 41，少报了 2。</p>
    <p>如果直接加起来，少报的部分会抵消多报的部分。我们可以先把每次的偏差平方，再求平均。这个数越小越好，叫<strong>均方误差</strong>（mean squared error，MSE）。</p>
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
    <p>这两天太少，还不能宣布哪种方法以后一定会赢。不过，至少我们知道了，风速没能解释全部变化。把一部分记录先留出来，不让它参与拟合，专门用来比较方案，这部分数据叫<strong>验证集</strong>（validation set）。</p>

    <h2>如果只问会不会达到 30 呢？</h2>
    <p>这里的 30 是为了练习临时定的数。我们把达到 30 的日子记成 1，没达到的记成 0。答案只剩两种，这叫<strong>二分类</strong>（binary classification）。</p>
    <p>直接拿刚才的预测和 30 比一下，当然可以。可假如你得决定要不要安排人再测一次，刚好猜到 30 和远远超过 30，你心里会一样有底吗？</p>
    <p>不妨让模型再多说一点，给出它认为达到 30 的概率。先试一条简单规则，风速为 10 时给一半，每慢 1 就多给 25 个百分点。风速为 7 时就变成了 125%。这显然不行。</p>
    <p>问题出在两头。我们需要一条中间变化快、到了两头慢慢变平的曲线。先算一个分数，风速比 10 小就给正分，比 10 大就给负分。再把分数压进 0 和 1 之间。</p>
    <Eq tex="z=k(10-x),\qquad p=\frac{1}{1+e^{-z}}" />
    <p>这里 <M tex="k" /> 控制曲线有多陡。先取 1。风速为 10 时，分数是 0，分母正好是 2。风速降到 8 时，分数是 2，概率约为 88%。再怎么加分，分母也不会小于 1。</p>
    <p>这个把分数变成概率的 S 形函数叫 <strong>Sigmoid</strong>。先按直线打分，再用它给出概率，就是常说的<strong>逻辑回归</strong>（logistic regression）。</p>

    <h2>都猜对了，报 60% 和报 99% 有区别吗？</h2>
    <p>假设一天达到了 30，另一天没达到。你给两天报出的概率分别是 0.8 和 0.1。那么，你给实际发生的两个结果分别留了 0.8 和 0.9 的概率。</p>
    <p>暂时把每天的结果看成在给定风速后彼此独立。两项相乘就是 0.72。现在固定这两天的答案，改变参数，看看哪组参数能让这串答案出现的可能性最大。这个乘积作为参数的函数，叫<strong>似然</strong>（likelihood）。</p>
    <p>天数多了，很多小数连乘会小得难以表示。取自然对数可以把乘法变成加法，次序也不会变。再加个负号、除以天数，就能像之前一样挑损失最小的方案了。</p>
    <Eq tex="L=-\frac{\ln 0.8+\ln 0.9}{2}\approx 0.1643" />
    <p>这种损失叫<strong>二元交叉熵</strong>（binary cross-entropy）。只要有一天把实际发生的结果看得几乎不可能，那一天就会付出很大代价。</p>
    <p>先约定预测概率达到一半就判成 1。让曲线的中心风速保持在 10，看看「留点余地」和「很有把握」两组。它们都判对了前四天。评分也会一样吗？</p>
    <p>横轴仍是风速，纵轴换成概率。圆点是前四天，方块是留出的两天，实际结果落在 0 或 1。看左边的方块。曲线更陡时，模型给这一天实际结果的概率变大了还是变小了？</p>
    <ProbabilityLab />
    <p>风速为 8.6 的那天，实测只有 23。「很有把握」却给出了超过 99% 的概率。把分界往左移确实能救回这一天，可我们已经看过答案了。最后还要再找一批从没参与选择的日期，才能给选好的方案打分。</p>
    <details>
      <summary>再想一步，平方误差也能从似然推出来吗？</summary>
      <p>可以。假设给定风速以后，实测值在预测值附近对称地波动，小偏差常见，大偏差少见。具体取一条钟形的正态分布，宽度由固定的标准差 <M tex="\sigma" /> 决定。离中心越远，观测到附近读数的可能性越低。</p>
      <Eq tex="f(y\mid x)=\frac{1}{\sqrt{2\pi}\sigma}e^{-(y-\hat y)^2/(2\sigma^2)}" />
      <p>浓度是连续量，所以这里用的是概率密度。对它取负对数，指数上的平方项就落了下来。</p>
      <Eq tex="-\ln f(y\mid x)=\ln(\sqrt{2\pi}\sigma)+\frac{(y-\hat y)^2}{2\sigma^2}" />
      <p>各天在给定输入后独立时，把各项相加再取平均，只有均方误差会随预测值改变。最大化似然就等于最小化均方误差。要是有些天仪器的误差特别大，固定宽度这个假设就值得重新考虑。</p>
    </details>
    <blockquote lang="en">A good fit on the training data does not guarantee accurate predictions on new data.</blockquote>
    <p>这里的 <em>fit</em> 说的是模型和已有数据贴得有多近，<em>guarantee</em> 是保证。回头看那条报出 1.5 的直线，这句话就很具体了。</p>
    <details>
      <summary>核对原始观测和采样时间</summary>
      <p>数据取自 R 的 <a href="https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/airquality.html" target="_blank" rel="noopener noreferrer">New York Air Quality Measurements</a>。风速在拉瓜迪亚机场测得，臭氧在罗斯福岛测得。两处相隔一段距离，几天的变化也不足以证明因果关系。</p>
    </details>
    <Summary
      problem="上午拿到风速，下午才能核对答案。先想清要猜浓度，还是猜某件事发生的概率。"
      method="预测浓度可以先画直线，比较均方误差。预测事件可以把分数压成概率，比较模型给实际结果留下了多少概率。"
      limit="直线在前四天贴得很近，遇到更大的风却偏了 26.5。曲线调得很陡，也可能把一次判断错误放大。"
      transfer="换成早晨预测晚高峰，你会用哪些早晨已经知道的量？把下周的数据先留出来，看看模型能不能赢过每天都报平均车流量的办法。"
    />
  </>;
}
