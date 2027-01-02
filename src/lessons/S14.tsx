import { useState } from 'react';
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit';

// Each pair is [score, number of failures at this score]. All other machines scored zero.
const top = [[96,1],[90,0],[84,1],[78,1],[70,0],[63,0],[55,1],[45,0],[38,1],[20,0]];
const total = 1000;
const failures = top.reduce((n, [,bad]) => n + bad, 0);
const healthy = total - failures;
const ink = 'var(--ink)', dim = 'var(--dim)', a = 'var(--a)', b = 'var(--b)', c = 'var(--c)', rule = 'var(--rule)';
const pct = (x: number, places = 1) => (x * 100).toFixed(places) + '%';
const fmt = (v: number | null) => v === null ? '无报警' : pct(v);

function counts(tp: number, fp: number, copies = 1) {
  const fn = failures - tp, tn = healthy * copies - fp;
  return {
    tp, fp, fn, tn,
    accuracy: (tp + tn) / (failures + healthy * copies),
    precision: tp + fp === 0 ? null : tp / (tp + fp),
    recall: tp / failures,
    fpr: fp / (healthy * copies),
  };
}

export function atThreshold(t: number, copies = 1) {
  const alarms = top.filter(([score]) => score >= t);
  const tp = alarms.reduce((n, [,bad]) => n + bad, 0);
  const fp = t === 0 ? healthy : alarms.length - tp;
  return counts(tp, fp * copies, copies);
}

function Scores() {
  return <Figure label="按分数从高到低，故障设备得分 96、84、78、55、38。正常设备得分 90、70、63、45、20，另有 990 台为零分。虚线圈出分数不低于 78 的四台。">
    <svg viewBox="0 0 324 248" width="100%" aria-hidden="true">
      <g fill={dim} fontSize="13">
        <text x="5" y="15">排名</text><text x="52" y="15">振动越界次数</text><text x="288" y="15">次日</text>
      </g>
      {top.map(([score,bad],i) => <g key={score} transform={'translate(0 ' + (33+i*22) + ')'}>
        <text x="18" y="5" textAnchor="middle" fill={dim} fontSize="13">{i+1}</text>
        <path d="M45 0 H245" stroke={rule} strokeWidth="5" />
        <path d={'M45 0 h'+2*score} stroke={bad ? c : a} strokeWidth="6" />
        <text x={53+2*score} y="5" fill={ink} fontSize="13">{score}</text>
        <text x="302" y="5" textAnchor="middle" fill={bad ? c : a} fontSize="13">{bad ? '故障' : '正常'}</text>
      </g>)}
      <rect x="2" y="21" width="320" height="90" rx="6" fill="none" stroke={ink} strokeDasharray="4 3" />
    </svg>
  </Figure>;
}

const thresholdPresets = [[100,1],[78,1],[38,1],[38,10]];
function ThresholdLab() {
  const [[t, cost], set] = useState(thresholdPresets[0]);
  const u = atThreshold(t);
  const loss = u.fp + cost * u.fn;
  const other = t === 78 ? 38 : 78;
  const v = atThreshold(other);
  const alternate = v.fp + cost * v.fn;
  return <Lab title="多派几次人，值不值得？">
    <Choices items={['全不报', '78 分', '38 分', '漏报贵十倍']}
      active={thresholdPresets.findIndex(([x,y]) => x === t && y === cost)}
      onSelect={i => set(thresholdPresets[i])} />
    <table>
      <thead><tr><th>单位为台</th><th>真的坏了</th><th>实际正常</th></tr></thead>
      <tbody>
        <tr><th>报警</th><td style={{color:b}}>找对 {u.tp}</td><td style={{color:c}}>误报 {u.fp}</td></tr>
        <tr><th>没报警</th><td style={{color:c}}>漏报 {u.fn}</td><td>放对 {u.tn}</td></tr>
      </tbody>
    </table>
    <div className="metrics" aria-live="polite">
      <span>准确率 {pct(u.accuracy)}</span><span>精确率 {fmt(u.precision)}</span>
      <span>召回率 {pct(u.recall)}</span><span>总代价 {loss}</span>
    </div>
    <Slider label="达到多少分就报警" min={0} max={100} step={1} value={t} onChange={x => set([x,cost])} />
    <Slider label="漏报一次相当于几次误报" min={1} max={20} step={1} value={cost} onChange={y => set([t,y])} />
    <p className="readout">{u.fp} 次误报，{u.fn} 次漏报。保持代价不变，改到 {other} 分，总代价会
      {alternate === loss ? '保持在 ' : alternate < loss ? '降到 ' : '升到 '}{alternate}。
      {u.tp + u.fp === 0 ? '没人收到报警，精确率的分母是零。' :
        t === 0 ? '连零分都要查，故障一台没漏，却几乎把所有人都叫出去了。' :
        '试着只挪一分。没跨过任何一台设备的分数时，四个格子都不会变。'}</p>
  </Lab>;
}

// A second ranking exchanges the first two machines. All remaining 990 scores tie at zero.
export function ranking(swapped: boolean) {
  const order = top.map(([,bad]) => bad);
  if (swapped) [order[0], order[1]] = [order[1], order[0]];
  let tp = 0, fp = 0, reversed = 0, sum = 0;
  const path = [counts(0,0)];
  for (const bad of order) {
    if (bad) {
      tp++;
      reversed += fp;
      sum += tp / (tp + fp);
    } else fp++;
    path.push(counts(tp,fp));
  }
  return { path, reversed, auc: 1 - reversed / (failures * healthy), ap: sum / failures };
}

function Curve({pr, path, take}: {pr: boolean; path: ReturnType<typeof counts>[]; take: number}) {
  const rows = pr ? path.slice(1) : path;
  const x = (p: typeof rows[number]) => 46 + 248 * (pr ? p.recall : p.fp / 5);
  const y = (p: typeof rows[number]) => 136 - 105 * (pr ? p.precision ?? 0 : p.recall);
  const current = path[take];
  const xticks = pr ? [0, .2, .4, .6, .8, 1] : [0,.4,.8,1];
  const name = pr ? 'PR' : 'ROC';
  const horizontal = pr ? '召回率' : '误报率';
  const vertical = pr ? '精确率' : '召回率';
  return <Figure label={name+' 曲线，前 '+take+' 名的'+horizontal+pct(pr ? current.recall : current.fpr,2)+'，'+vertical+(pr ? fmt(current.precision) : pct(current.recall))}>
    <svg viewBox="0 0 328 183" width="100%" aria-hidden="true">
      <text x="4" y="16" fill={ink} fontSize="14">{name} · {vertical}</text>
      {[0,.5,1].map(v => <g key={v}>
        <path d={'M46 ' + (136-105*v) + ' h248'} stroke={rule} />
        <text textAnchor="end" x="41" y={140-105*v} fill={dim} fontSize="12">{pct(v,0)}</text>
      </g>)}
      {xticks.map(v => <g key={v}>
        <path d={'M' + (46+248*v) + ' 31 V136'} stroke={rule} />
        <text textAnchor="middle" x={46+248*v} y="154" fill={dim} fontSize="12">{pr ? pct(v,0) : pct(5*v/healthy,2)}</text>
      </g>)}
      <text x="170" y="177" textAnchor="middle" fill={dim} fontSize="13">{horizontal}</text>
      <polyline points={rows.map(p => x(p)+','+y(p)).join(' ')} stroke={a} strokeWidth="2" fill="none" />
      {rows.map((p,i) => <circle key={i} cx={x(p)} cy={y(p)} r="3" fill={a} />)}
      <circle cx={x(current)} cy={y(current)} r="7" strokeWidth="3" stroke={c} fill="none" />
    </svg>
  </Figure>;
}

const rankPresets = [[1,0],[1,1],[4,0],[4,1]];
function RankingLab() {
  const [[take, swap], set] = useState(rankPresets[0]);
  const {path, auc, ap, reversed} = ranking(swap === 1);
  const p = path[take];
  return <Lab title="一天只能检查几台？">
    <Choices items={['原榜前 1', '对调前 1', '原榜前 4', '对调前 4']}
      active={rankPresets.findIndex(([k,s]) => k === take && s === swap)}
      onSelect={i => set(rankPresets[i])} />
    <Slider label="从榜首往下查几台" min={1} max={10} step={1} value={take} onChange={k => set([k,swap])} />
    <div className="metrics" aria-live="polite">
      <span>{swap ? '前两名对调' : '原榜'} · 找到 {p.tp} 台</span>
      <span>召回率 {pct(p.recall)}</span><span>精确率 {fmt(p.precision)}</span><span>误报率 {pct(p.fpr,2)}</span>
    </div>
    <Curve pr={false} path={path} take={take} />
    <Curve pr path={path} take={take} />
    <p className="readout">故障机和正常机两两比较，有 {reversed} 对排反了，排对的比例是 {auc.toFixed(4)}。每找到一台故障机就记一次精确率，平均是 {ap.toFixed(4)}。
      {take === 1 ? (swap ? '唯一的名额给了一台正常设备。' : '唯一的名额用对了。') :
        '前两名都查到了，所以互换它们不影响你现在找到的故障数。试试只查一台。'}</p>
  </Lab>;
}

const basePresets = [[1,78],[10,78],[100,78],[10,96]];
function BaseRateLab() {
  const [[copies,t], set] = useState(basePresets[0]);
  const p = atThreshold(t,copies);
  const width = 286 * (p.precision ?? 0);
  const n = p.tp + p.fp;
  return <Lab title="规则没变，怎么突然到处都是误报？">
    <Choices items={['原车间', '正常机 ×10', '正常机 ×100', '十倍 · 96 分']}
      active={basePresets.findIndex(([k,s]) => k === copies && s === t)}
      onSelect={i => set(basePresets[i])} />
    <Figure label={n+' 次报警，找对 '+p.tp+' 台，误报 '+p.fp+' 台。'}>
      <svg width="100%" viewBox="0 0 320 84" aria-hidden="true">
        <text x="17" y="19" fill={b} fontSize="14">找对 {p.tp}</text>
        <text x="303" y="19" textAnchor="end" fill={c} fontSize="14">误报 {p.fp}</text>
        <rect x="17" y="31" width={width} height="18" fill={b} />
        <rect x={17+width} y="31" width={286-width} height="18" fill={c} />
        <text x="160" y="73" textAnchor="middle" fontSize="13" fill={ink}>共 {n} 次报警</text>
      </svg>
    </Figure>
    <div className="metrics" aria-live="polite">
      <span>故障占比 {pct(failures / (failures + healthy * copies),3)}</span>
      <span>误报率 {pct(p.fpr,2)}</span><span>召回率 {pct(p.recall)}</span><span>精确率 {fmt(p.precision)}</span>
    </div>
    <Slider label="正常设备数量变为原来的几倍" min={1} max={100} step={1} value={copies} onChange={k => set([k,t])} />
    <Slider label="报警分数线" min={1} max={96} step={1} value={t} onChange={s => set([copies,s])} />
    <p className="readout">{p.fp === 0 ?
      '原来的正常设备里没有这么高的分数。把它们重复再多遍也不会误报，但新车间可能出现更高分的正常设备。' :
      '每组 995 台正常设备贡献 '+p.fp/copies+' 次误报。现在有 '+copies+' 组，真正坏掉的却一直只有 5 台。'}</p>
  </Lab>;
}

function Cutoff() {
  return <Figure label="在今晚八点发出预测。之前可见的是历史振动，次日的故障和维修工单只能在预测后看到。">
    <svg viewBox="0 0 322 110" width="100%" aria-hidden="true">
      <path d="M12 54 H310 l-7 -5 m7 5 l-7 5" stroke={dim} fill="none" />
      <path d="M130 7 V101" stroke={ink} strokeDasharray="3 3" />
      <path d="M15 54 H117" stroke={b} strokeWidth="6" />
      <circle cx="188" cy="54" r="5" fill={c} /><circle cx="271" cy="54" r="5" fill={c} />
      <g fontSize="13" fill={ink} textAnchor="middle">
        <text x="65" y="33">最近 100 次读数</text><text x="130" y="96">今晚 8 点预测</text>
        <text x="188" y="33">次日故障</text><text x="271" y="33">生成工单</text>
        <text x="65" y="76" fill={b}>可以用</text><text x="232" y="76" fill={c}>当时还不知道</text>
      </g>
    </svg>
  </Figure>;
}

export default function Lesson() {
  return <>
    <p>明天工厂有 1000 台机器要开工。你做了个预警系统，今晚八点把可能出故障的设备报给检修班。第二天核对记录，猜对了 995 台。</p>
    <p>把猜对的 995 台除以全部 1000 台，准确率（accuracy）是 99.5%。检修班却说，这套系统一次忙都没帮上。</p>
    <p>原来，那天只有 5 台出了故障。你甚至不用打开传感器，直接给所有设备填上「正常」，就能拿到这个成绩。那五台真正需要人去看的机器，恰好全猜错了。</p>
    <Eq tex="\text{准确率}=\frac{\text{猜对的台数}}{\text{总台数}}=\frac{995}{1000}=99.5\%" />
    <p>哪里出了问题？我们想帮检修班找到这五台，打分时却给了另外 995 台这么大的话语权。</p>

    <h2>报得勤一点，能不能解决问题？</h2>
    <p>先换个确实用了传感器的办法。每台机器取最近 100 次振动读数，每超出正常范围一次就加一分。拿到 96 分，说明有 96 次越界。它可不代表明天有 96% 的概率出故障。</p>
    <p>下面用一组练习数据回放当时的情况，只模拟报警，不实际检修。按分数从高到低排好，横条越长，越界次数越多。其余 990 台都是零分，次日也都正常。先遮住最右一列，假如今晚只查前四台，明天会发现什么？</p>
    <Scores />
    <p>虚线框里的四台，三台真的坏了，一台白跑一趟。再往下找，还有两台坏的没进名单。以后约定，<strong>分数达到某个数就报警</strong>。这个数叫<strong>阈值</strong>（threshold）。刚才取的是 78，恰好 78 也要查。</p>
    <p>这次一共错了三台。但要告诉检修班错在哪里，光说「三台」就不够了。</p>
    <p>把报警的放在上面，没报警的放在下面。再把真的坏了的放在左边，正常的放在右边。得到的四格表叫<strong>混淆矩阵</strong>（confusion matrix）。</p>
    <p>要找的故障叫正类（positive），正常设备叫负类（negative）。表里每个格子都有两个字母。先看第二个，P 是报故障，N 是报正常。再看第一个，T 来自 true，表示判断对了，F 来自 false，表示判断错了。</p>
    <p>比如右上角，报了故障却白跑一趟，写成 FP（false positive），也叫假正例。左下角把故障机当作正常机放过了，就是 FN（false negative），也叫假负例。剩下两个判断正确的格子，分别是真正例 TP 和真负例 TN。</p>
    <table>
      <caption>分数线定在 78 时的 1000 台设备</caption>
      <thead><tr><th scope="col">判断</th><th scope="col">真的坏了</th><th scope="col">实际正常</th></tr></thead>
      <tbody>
        <tr><th scope="row">报警</th><td>TP　3</td><td>FP　1</td></tr>
        <tr><th scope="row">没报警</th><td>FN　2</td><td>TN　994</td></tr>
      </tbody>
    </table>
    <p>现在就能回答两个人各自关心的问题了。</p>
    <p>检修员问，收到的报警里，有多少真的值得跑？他只看上面一行。这个比例叫<strong>精确率</strong>（precision）。</p>
    <Eq tex="\frac{\mathrm{TP}}{\mathrm{TP}+\mathrm{FP}}=\frac{3}{4}=75\%" />
    <p>厂长问，明天会坏的设备，有多少提前找到了？他只看左边一列。这个比例叫<strong>召回率</strong>（recall）。</p>
    <Eq tex="\frac{\mathrm{TP}}{\mathrm{TP}+\mathrm{FN}}=\frac{3}{5}=60\%" />
    <p>两个分子都是 3，只是拿来除的那一群机器变了。至于开头的<strong>准确率</strong>（accuracy），把左上和右下猜对的都算进去，再除以总数，这次是 99.7%。</p>

    <h2>还差两台，为什么不干脆查到 38 分？</h2>
    <p>当然可以。先想想，为了多找出这两台，要白跑几趟？</p>
    <p>把一次误报造成的额外损失记为 1，一次漏报算几份，先由你决定。用小写 c 记这笔单价，大写 C 记所有误报和漏报的总代价。暂时只算判断错误带来的额外损失，不考虑人手限制。</p>
    <Eq tex="C=\mathrm{FP}+c\,\mathrm{FN}" />
    <p>在下面的表里盯着右上角和左下角。先点「78 分」和「38 分」，让两种错一样贵。再点「漏报贵十倍」，这时只拖动分数线，回到 78 试试。</p>
    <ThresholdLab />
    <p>从 78 降到 38，要多查五台。两台确实有问题，另外三台是新增的误报。两种错一样贵时，总代价从 3 变成了 4。可一旦漏报一次算 10 份，代价就从 21 降到了 4。</p>
    <p>把漏报单价留成变量，刚才两次试验就变成两笔可以直接比的账。下面的下标是分数线。</p>
    <Eq tex="C_{78}=1+2c,\qquad C_{38}=4+0c" />
    <p>甚至可以直接算出什么时候值得换。少漏两台，省了 <M tex="2c" />，代价是多跑三趟。只比较这两种方案，<M tex="c&gt;1.5" /> 时就值得。</p>

    <h2>如果今晚只能派一个人去查一台呢？</h2>
    <p>这时，即使漏报再贵，你也没法查完九台。最要紧的事变成了，排在第一名的究竟是谁？</p>
    <p>拿两份名单来比。第一份就是原榜，第二份由另一套打分规则给出，恰好只把前两台的名次对调了。查前四台，结果完全相同。只查一台，结果却截然相反。</p>
    <p>有没有办法一眼看出，在不同的检查名额下，哪份名单更好用？我们就从榜首往下扫，每多查一台，记一次成绩。</p>
    <p>第一张图的纵轴还是召回率。横轴要换个问法，995 台正常设备中，被我们错叫去检修的占多少？这叫<strong>误报率</strong>（false positive rate，FPR）。</p>
    <Eq tex="\mathrm{FPR}=\frac{\mathrm{FP}}{\mathrm{FP}+\mathrm{TN}}" />
    <p>扫到一台故障机，纵向就上升五分之一。扫到一台正常机，横向就向右挪 <M tex="1/995" />。沿途走出的路线就是 <strong>ROC 曲线</strong>。ROC 来自 receiver operating characteristic，按三个字母分别读。记住每走一步，多找出多少故障、又多报错多少正常设备，就知道这张图在比什么了。越早往上走越好。</p>
    <p>第二张图更贴近检修员的处境。横轴是召回率，纵轴是精确率，这叫<strong>精确率与召回率曲线</strong>（precision–recall curve，PR）。同样是第二名那台正常机，第一张图里只向右挪了约 0.1 个百分点，第二张图里却把精确率从 100% 拉到了 50%。</p>
    <p>下面只画有分数的前十台，第一张图把最左边约 0.5% 的范围放大了。圆环标出当前查到的位置。先比较两份榜单只查一台的结果，再各查四台。尚未报警时精确率没有定义，所以第二张图从第一名开始画。连线只帮你看顺序，落在点上才是实际能选的名额。</p>
    <p>先手算原榜第二步。第一台真坏了，第二台是误报。一个点的横纵坐标按两张图的次序分别是</p>
    <Eq tex="\mathrm{ROC}:\left(\frac1{995},\frac15\right),\quad \mathrm{PR}:\left(\frac15,\frac12\right)" />
    <RankingLab />

    <h2>两条曲线能不能各用一个数概括？</h2>
    <p>从 5 台故障机和 995 台正常机里各挑一台。故障机排在前面，这一对就算排对了。依次试遍所有配对，算出排对的比例，同分各算半分。这个数正好等于完整 ROC 曲线下的面积，叫 <strong>ROC AUC</strong>。AUC 取自 area under the curve，也就是曲线下的面积。</p>
    <p>原榜里，五台故障机前面分别有 0、1、1、3、4 台正常机，合计排反了 9 对。还有那 990 台零分设备，它们都排在五台故障机之后，这些配对全得分。</p>
    <Eq tex="1-\frac{9}{5\times995}\approx 0.9982" />
    <p>对调榜首后只多错一对，面积依然接近 1。可只有一个名额时，能找到的故障从一台变成了零台。面积很大，没法替你保证第一名就对。</p>
    <p>换个算法。每次新找到一台故障机，就把当时的精确率记下来，五次取平均。在这组没有正负同分的数据上，这就是<strong>平均精确率</strong>（average precision，AP）。</p>
      <p>横着读原榜前十名。方框里的「坏」是每次停下来记分的位置，正下方写着「已找到的故障数 / 查过的总台数」。看看为什么第二笔会记成三分之二。</p>
      <Figure label="原榜在第 1、3、4、7、9 名找到故障，分别记下 1/1、2/3、3/4、4/7、5/9。">
        <svg viewBox="0 0 310 94" fontSize="14" textAnchor="middle" fill={ink} aria-hidden="true">
          {ranking(false).path.slice(1).map(({tp},i) => {
            const hit = top[i][1] === 1;
            return <g key={i} transform={'translate('+(20+i*30)+' 0)'}>
              <text y="17">{i+1}</text>
              <rect x="-13" y="25" width="26" height="27" rx="4" fill={hit ? a : dim} fillOpacity={hit ? .22 : .07} stroke={hit ? a : 'none'}/>
              <text y="44">{hit?'坏':'好'}</text>
              {hit && <><path d="M0 54V65" stroke={a} strokeWidth="2"/><text y="82">{tp}/{i+1}</text></>}
            </g>;
          })}
        </svg>
      </Figure>
    <Eq tex="\mathrm{AP}=\frac{1}{5}\left(1+\frac23+\frac34+\frac47+\frac59\right)" />
    <p>第一项由 1 变成了二分之一，平均下来 AP 就降了 0.1。这个算法对榜首的变化敏感得多。它按召回率的增量加权，和直接把图中相邻的点连成梯形算面积有区别。</p>

    <h2>同一套系统，为什么换个厂就老是误报？</h2>
    <p>回到 78 分。假设新厂仍然只有那 5 台故障机，却有十倍的正常设备。为了单独看清比例的作用，假设每组 995 台正常设备的分数分布都和原来一样。</p>
    <p>现在每组仍然只误报一次，误报率丝毫没变。可十组合起来就是十次。检修员收到的十三条消息里，只有三条是真的。</p>
    <p>让 <M tex="m" /> 表示有几组正常设备。只要阈值仍是 78，就固定命中 3 台，每组新增一条误报。把 m 换成 10 就能看清检修员为什么忙了。</p>
    <Eq tex="\text{精确率}=\frac{3}{3+m}" />
    <Eq tex="\frac{3}{3+10}\approx23.1\%" />
    <p>下面整根横条代表全部报警，左边是真有故障的部分，右边是误报。先把正常机数量调到原来的一百倍，再保持这个数量，手动把分数线提到 96。找对的比例和找对的台数会一起上升吗？</p>
    <BaseRateLab />
    <p>在一百组正常机里，78 分时有 103 条报警，3 条是真的。提到 96 分时，唯一一条报警确实命中了，可也有 4 台故障机被漏掉了。只看误报率，很难猜出检修员会白跑几次。以后看到一份评估报告写着精确率 75%，不妨追问一句，评估时每一千台里有几台真的会坏？</p>

    <h2>最后一种情况，五台全中，一次也没误报</h2>
    <p>同事给每台机器多加了一列「次日有没有故障维修工单」。假设坏了才开单，而且坏了必开单。这下连模型都不用了，看这一列就知道答案。</p>
    <p>顺着时间往右看。把手指按在预测时刻的竖线上，右边的记录有哪一项能在今晚交给系统？</p>
    <Cutoff />
    <p>我们拿今天整理好的整张表去模拟昨天的预测，很容易顺手用到当时根本拿不到的信息。这叫<strong>数据泄漏</strong>（data leakage）。把表随机分成训练集和测试集也救不了它，每一行都带着答案。</p>
    <p>比较可靠的做法是先定好预测时刻，只拿当时已经到达的记录做特征。用较早的日期训练，接着留一段日期选分数线，最后再用更晚、从未参与调整的日期检验。连计算「正常振动范围」这一步，都得避免偷看后面的读数。</p>
    <blockquote lang="en">At a fixed threshold, precision depends on the prevalence of the positive class.</blockquote>
    <p><em>At a fixed threshold</em> 是把分数线固定住。这里的 <em>prevalence</em> 指真正的故障设备在全部设备中的占比。回想那十组正常设备，这句话就容易读懂了。</p>
    <Summary groups={[
      ["一条报警怎样计分", [
        ["正负类与类别不平衡","要找的事件叫正类，其余为负类。正类占全部样本的比例叫基率。故障只有千分之五时，全部报正常也有 99.5% 准确率。","Positive class · Class imbalance"],
        ["混淆矩阵","把真实类别和预测类别交叉计数。TP 是报对的故障，FP 是误报，FN 是漏报，TN 是判对的正常设备。四格合计就是样本总数。","Confusion matrix"],
        ["准确率与精确率","准确率是全体中猜对的比例。精确率只看报出的正类，$P=\\mathrm{TP}/(\\mathrm{TP}+\\mathrm{FP})$。四次报警有三台真坏，精确率就是 75%。","Accuracy · Precision"],
        ["召回率与误报率","召回率 $R=\\mathrm{TP}/(\\mathrm{TP}+\\mathrm{FN})$ 看真正故障中找到了多少。误报率 $\\mathrm{FP}/(\\mathrm{FP}+\\mathrm{TN})$ 看正常设备中误报了多少。","Recall (TPR) · False positive rate (FPR)"]
      ]],
      ["阈值与资源限制", [
        ["分数阈值","分数达到指定门槛就报警。降低门槛会扩大报警集合，召回率不会下降，但可能带来更多误报。用同一条分数线不代表代价相同。","Decision threshold"],
        ["错误成本","若一次误报计 1，一次漏报计 $c$，总成本就是 $\\mathrm{FP}+c\\,\\mathrm{FN}$。比较额外误报和挽回的漏报，找代价较低的阈值。","Misclassification cost"],
        ["排序与前几名","只够检查 $k$ 台时按得分取前 $k$ 名。前 $k$ 名里的命中数除以 $k$，就是这次名额限制下的精确率。整体排名好不保证榜首正确。","Ranking · Top-k"]
      ]],
      ["换遍所有门槛", [
        ["受试者工作特征曲线","每个阈值得到一个点，横轴误报率，纵轴召回率。越靠左上越好。若两类各自的得分分布不变，只换类别比例不会改变理论 ROC。","Receiver operating characteristic (ROC)"],
        ["曲线下面积","随机抽一个正例和一个负例，正例分数更高的概率加上一半打平概率，就是 ROC-AUC。随机排序期望为 0.5。极少数榜首失误可能几乎不改变面积。","ROC area under the curve (ROC-AUC)"],
        ["精确率与召回率曲线","横轴召回率，纵轴精确率。正类越稀少，同样的误报率也会带来更多相对误报，精确率就会下降。随机排序的参考精确率是正类基率。","Precision–recall curve (PR)"],
        ["平均精确率","按召回率每次增加的幅度给精确率加权。无并列时，就是每碰到一个真阳性记下当时的精确率，再取平均。它和用直线连接 PR 点算面积的结果可能不同。","Average precision (AP)"]
      ]],
      ["可信的评估", [
        ["数据泄漏","把预测时拿不到的信息带进特征、预处理或模型选择，成绩就会虚高。只在训练数据上拟合预处理，按时间或实体隔离相关记录，用没碰过的测试集报告最终成绩。","Data leakage"]
      ]]
    ]} />
  </>;
}
