import { useState } from 'react'
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit'

const ink='var(--ink)',dim='var(--dim)',a='var(--a)',b='var(--b)',c='var(--c)',grid='var(--rule)'
const fmt=(x:number)=>String(+x.toFixed(4)).replace('-','−')

function Route() {
  return <Figure label="路口有两条路。绕行得四分后结束。近道有一半概率得八分后结束，另一半扣两分回到原路口。">
    <svg width="100%" viewBox="0 0 340 176" fontSize="13" fill={ink} textAnchor="middle" aria-hidden="true">
      <path d="M45 73V30H253l-6 -5m6 5l-6 5" fill="none" stroke={a} strokeWidth="2"/>
      <text x="150" y="21" fill={a}>绕行 · 一定送达</text>
      <path d="M76 90H253l-6 -5m6 5l-6 5" fill="none" stroke={b} strokeWidth="2"/>
      <circle cx="147" cy="90" r="5" fill={b}/>
      <text x="112" y="79">近道</text><text x="201" y="79" fill={b}>一半 · 通</text>
      <path d="M147 96V137Q147 143 141 143H51Q45 143 45 137V110l-5 6m5 -6l5 6" fill="none" stroke={c} strokeWidth="2"/>
      <text x="227" y="132" fill={c}>一半 · 堵，扣 2 分</text>
      <text x="96" y="164" fill={c}>回到原路口</text>
      <rect x="12" y="73" width="64" height="34" rx="9" stroke={ink} fill="none"/>
      <text x="44" y="95">路口</text>
      {[4,8].map((v,i)=><g key={v}>
        <rect x="258" y={13+i*60} width="76" height="34" rx="9" stroke={i?b:a} fill="none"/>
        <text x="296" y={35+i*60}>终点 +{v}</text>
      </g>)}
    </svg>
  </Figure>
}

const roads=[[.5,0],[.5,.5],[.5,.8],[.3,.8]]
function Decision() {
  const [[p,g],set]=useState(roads[2])
  const now=10*p-2, continuation=(1-p)*g
  const repeated=now/(1-continuation), best=Math.max(4,repeated)
  const shortcut=now+continuation*best
  return <Lab title="还值得再试一次吗？">
    <Choices items={['只看当下','恰好打平','值得重试','经常堵车']} active={roads.findIndex(([x,y])=>p===x&&y===g)} onSelect={i=>set(roads[i])}/>
    <Slider label="近道畅通概率" min={0} max={1} step={.05} value={p} onChange={v=>set([v,g])}/>
    <Slider label="下一步的折扣系数" min={0} max={.95} step={.05} value={g} onChange={v=>set([p,v])}/>
    <div className="metrics"><span>本次近道均分 {fmt(now)}</span><span>未来贡献 {fmt(continuation*best)}</span></div>
    <Figure label={'横轴是期望总分。绕行得 4 分。近道本次平均 '+fmt(now)+' 分，再加未来贡献 '+fmt(continuation*best)+' 分，总分 '+fmt(shortcut)+'。'}>
      <svg viewBox="0 0 340 121" width="100%" fontSize="12" fill={dim} textAnchor="middle" aria-hidden="true">
        {[-2,0,2,4,6,8].map(v=><g key={v}>
          <path d={'M'+(115+26*v)+' 9v86'} stroke={v===0?dim:grid}/>
          <text x={115+26*v} y="111">{v}</text>
        </g>)}
        {[4,shortcut].map((v,i)=><g key={i}>
          <text x="25" y={37+i*43} fill={ink}>{i?'近道':'绕行'}</text>
          {!i?<rect x="115" y="19" height="24" width="104" rx="4" fill={a}/>:<>
            <rect x={115+26*Math.min(0,now)} y="58" height="12" width={26*Math.abs(now)} fill={b} rx="3"/>
            <path d={'M'+(115+26*now)+' 58v25'} stroke={ink} strokeWidth="1.5"/>
            <path d={'M'+(115+26*now)+' 80H'+(115+26*v)+'v-6'} stroke={c} strokeWidth="4" strokeLinecap="round" fill="none"/>
          </>}
          <circle cx={115+26*v} cy={31+i*43} r="4.5" fill={ink}/>
        </g>)}
      </svg>
    </Figure>
    <p className="readout" aria-live="polite">绕行得 4 分。先试近道的期望总分为 {fmt(shortcut)}。{Math.abs(shortcut-4)<1e-7?'两条路一样好。':shortcut>4?'堵了回到这里，仍值得继续试。':'要是已经试过一次又被堵回来，接下来应该绕行。'}</p>
  </Lab>
}

const runs=[[0,.8,6],[10,.8,6],[0,.95,6],[5,.8,6]]
function Iterate() {
  const [[start,g,n],set]=useState(runs[0])
  const optimal=Math.max(4,3/(1-.5*g))
  const values=[start]
  for(let i=0;i<n;i++)values.push(Math.max(4,3+.5*g*values[i]))
  const X=(i:number)=>31+24*i,Y=(v:number)=>170-v*15
  return <Lab title="从不同的猜测出发">
    <Choices items={['从零开始','过于乐观','更看重以后','正好猜中']} active={runs.findIndex(([x,y,z])=>x===start&&y===g&&z===n)} onSelect={i=>set(runs[i])}/>
    <Slider label="初始估分" min={0} max={10} step={.5} value={start} onChange={v=>set([v,g,n])}/>
    <Slider label="折扣系数" min={0} max={.95} step={.05} value={g} onChange={v=>set([start,v,n])}/>
    <Slider label="重算次数" min={1} max={12} step={1} value={n} onChange={v=>set([start,g,v])}/>
    <Figure label="横轴是重算次数，纵轴是当前估分，虚线是最优价值。">
      <svg viewBox="0 0 340 200" width="100%" fill={dim} textAnchor="middle" fontSize="12" aria-hidden="true">
        {[0,2,4,6,8,10].map(v=><g key={v}><path d={'M31 '+Y(v)+'H319'} stroke={grid}/><text x="13" y={Y(v)+4}>{v}</text></g>)}
        {[0,2,4,6,8,10,12].map(i=><text key={i} x={X(i)} y="191">{i}</text>)}
        <path d={'M31 '+Y(optimal)+'H319'} stroke={b} strokeDasharray="5 4" strokeWidth="2"/>
        <polyline points={values.map((v,i)=>X(i)+','+Y(v)).join(' ')} fill="none" stroke={a} strokeWidth="2"/>
        {values.map((v,i)=><circle key={i} cx={X(i)} cy={Y(v)} r={i===n?4.5:3} fill={a}/>)}
      </svg>
    </Figure>
    <div className="metrics"><span>估分 {fmt(values[n])}</span><span>最优值 {fmt(optimal)}</span><span>绝对误差 {Math.abs(values[n]-optimal).toPrecision(3)}</span></div>
    <p className="readout">本轮先把近道估为 {fmt(3+.5*g*values[n-1])} 分，再和绕行的 4 分取较大者。两份估计间的差距每轮至多保留 {fmt(50*g)}%。</p>
  </Lab>
}

const attempts=[[1,5,.25],[0,5,.25],[0,5,1],[0,2,.25]]
function Sample() {
  const [[success,q,alpha],set]=useState(attempts[0])
  const reward=success?8:-2, future=success?0:.8*Math.max(4,q)
  const target=reward+future, error=target-q
  return <Lab title="只拿到一次行程记录">
    <Choices items={['顺利送达','堵车返回','全信这次','原先低估']} active={attempts.findIndex(([x,y,z])=>x===success&&y===q&&z===alpha)} onSelect={i=>set(attempts[i])}/>
    <Slider label="原先对近道的估分" min={0} max={9} step={.5} value={q} onChange={v=>set([success,v,alpha])}/>
    <Slider label="采纳这次偏差的比例" min={.05} max={1} step={.05} value={alpha} onChange={v=>set([success,q,v])}/>
    <table><thead><tr><th>本次经历</th><th>即时得分</th><th>未来估计折现后</th></tr></thead>
      <tbody><tr><td>{success?'送达':'返回'}</td><td>{reward}</td><td>{fmt(future)}</td></tr></tbody>
    </table>
    <div className="metrics"><span>目标 {fmt(target)}</span><span>偏差 {fmt(error)}</span><span>新估分 {fmt(q+alpha*error)}</span></div>
    <p className="readout" aria-live="polite">{success?'已经送达，这一单没有下一步。':q<4?'回到路口时绕行有 4 分，比当前近道估分高，所以下一步按 4 估。':'又回到了路口，所以下一步的估分也要算进来。'}{alpha===1?'一次观察就完全替换掉了原来的估计。':''}</p>
  </Lab>
}

export default function Lesson() {
  return <>
    <p>一台配送机器人到了路口。绕行一定送到，得 4 分。近道有一半的机会畅通，送到得 8 分。另一半时间门禁关着，白跑一趟扣 2 分。</p>
    <p>如果只能选一次，把两种等可能的结果相加再除以二。近道平均得 <M tex="(8-2)/2=3"/> 分，绕行稳拿 4 分，选绕行。</p>
    <p>不过，白跑一趟之后，机器人手里的包裹还在。它回到了原来的路口，又能选一次。刚才那 3 分，漏掉了什么？</p>
    <p>从左边的路口沿箭头看，到右边就结束。留意下面这条回来的线。每次再试，门禁都有独立的一半概率打开。</p>
    <Route/>
    <h2>先试一次，不通再绕行</h2>
    <p>如果第一次没送到，至少还有绕行的 4 分。不过顾客在等，晚一步拿到的分数要打八折。畅通和堵车各占一半，把两种结果各乘上出现的概率，再加起来，就是重复很多次时的长期平均分，数学上叫<strong>期望</strong>（expectation）。</p>
    <Eq tex="\frac12(8)+\frac12(-2+0.8\times4)=4.6"/>
    <p>特别留意第二个括号。门禁关着才会有第二步，这条路的折后得分是 <M tex="-2+0.8\times4=1.2"/>。如果把这 4 分加到两条路上，就给已经送达的机器人多算了一次送货。</p>
    <p>这已经比直接绕行好了。可再想一下，既然在这个路口试一次比直接绕行好，回来以后，为什么不再试一次呢？</p>
    <p>先让机器人每次回来都选当时最划算的路。下一步还能拿几成分数，就叫折扣系数，打八折就填 0.8。下面横轴是期望总分。上面绕行稳拿 4 分。下面从零出发，先看近道这次的均分落在哪里，再沿竖线往下看，向右多出的那段是回来以后还能贡献的分数。圆点标最终总分。</p>
    <p>先选「只看当下」，再试「值得重试」。哪一段把近道的圆点推过了 4？如果晚一步只能拿一半分数，结果会怎样？</p>
    <Decision/>
    <p>畅通概率是一半、折扣是 0.8 时，眼前的 3 分加上未来贡献的 2 分，居然有 5 分。那 2 分从哪儿来？得先说清楚，回来时我们还算不算面对同一道题。</p>
    <p>做动态规划时，我们会问，接下来怎么算，得知道前面哪些事？把这些信息留下来，得到的就是<strong>状态</strong>（state）。机器人可以选近道或绕行，这叫动作（action）。这一步拿到的分数叫奖励（reward）。</p>
    <p>这里记录「在路口」或「已送达」就够了。比如选近道，每次都有一半机会送达，哪怕前面已被堵回来三次。到了哪儿、做了什么一旦确定，下一步的去向和奖励各有多大概率，就不用再翻旧账。这叫马尔可夫性质。把状态、动作、到达各个下一站的概率和奖励合在一起，就能描述这道决策题，叫<strong>马尔可夫决策过程</strong>（Markov decision process，MDP）。</p>
    <p>试着改一句条件。如果门禁每逢整点才开放，刚才的状态就不够用了。还要记下离整点有多久，否则同样的“在路口”可能需要完全不同的选择。</p>
    <h2>式子里怎么又出现了自己？</h2>
    <p>把眼前这一步编号为 <M tex="t"/>，这一步的奖励记成 <M tex="r_t"/>，下一步就是 <M tex="r_{t+1}"/>。每晚一步多打一次折，把刚才的折扣系数写成希腊字母 <M tex="\gamma"/>（gamma）表示，打八折就是 0.8。</p>
    <p>把实际走过的这一串奖励折算成今天的分数，加到送达为止，叫<strong>回报</strong>（return）。从第 <M tex="t"/> 步开始算的回报写作 <M tex="G_t"/>。比如晚两步才拿到的分数，就乘两次 0.8。</p>
    <Eq tex="G_t=r_t+\gamma r_{t+1}+\gamma^2r_{t+2}+\cdots"/>
    <p>比如先堵两次才送到。下表每列是一次尝试，上行是当场得分，下行把它折回出发那一刻。找找最后的 8 分被打了几次折。</p>
    <table><thead><tr><th>经历</th><th>堵</th><th>再堵</th><th>送达</th></tr></thead>
      <tbody><tr><th>当场</th><td>−2</td><td>−2</td><td>8</td></tr>
      <tr><th>折后</th><td>−2</td><td>−1.6</td><td>5.12</td></tr></tbody></table>
    <Eq tex="G_t=-2-0.8\times2+0.8^2\times8=1.52"/>
    <p>这趟只拿了 1.52 分。要评价一套走法，还得把一次送达、堵一次、堵两次等各种可能都考虑进来。</p>
    <p>规定在每种状态下如何选动作，就有了策略（policy）。比如「每次都绕行」就是一种策略。按某个策略从这里出发，回报的期望叫这个状态的价值（value）。允许我们挑最好的策略，能得到的最高期望就记成 <M tex="V^*"/>，星号表示最优。</p>
    <p>还可以多加一句条件，第一步必须选近道，之后才允许自由选。这样的最高期望叫<strong>最优动作价值</strong>（optimal action value），记成 <M tex="Q^*_{\rm short}"/>，下标 short 指近道。先选绕行就已经送到了，拿 4 分。</p>
    <p>设门禁畅通的概率为 <M tex="p"/>，堵车的概率就是 <M tex="1-p"/>。只有堵车才会回到原处，还能拿到打折后的路口价值。算出近道这一项，再用 <M tex="\max"/> 选两项里较大的分数。</p>
    <Eq tex="Q^*_{\rm short}=8p+(1-p)(-2+\gamma V^*)"/>
    <Eq tex="V^*=\max(4,Q^*_{\rm short})"/>
    <p>这就是这个路口的<strong>贝尔曼最优方程</strong>（Bellman optimality equation）。先对每个动作可能遇到的结果取平均，再挑分数高的动作。要是把次序调过来，就等于允许机器人先看见门禁开没开，再决定去不去。</p>
    <p>代回最初的数字。前面已经找到 4.6 分的办法，所以最优值一定高于 4。两项取大，取到的只能是近道。现在把路口价值移到同一边，就能解出来。</p>
    <Eq tex="V^*=3+0.4V^*\quad\Rightarrow\quad V^*=5"/>
    <p>现在能对上刚才的图了。近道当下平均得 3 分。只有一半机会回来，回来以后的 5 分还要打八折。所以多出来的那一段正好是 <M tex="0.5\times0.8\times5=2"/> 分。</p>
    <p>试着不看图，自己算算「恰好打平」这一组。假如回来后绕行拿 4 分，未来那一段会有多长？</p>
    <p>取 <M tex="\gamma=0.5"/> 时，代入 4，近道恰好也是 4 分。要是门禁常年不开，即使将来那 4 分一点都不打折，也不值得先白跑一趟。</p>
    <h2>没有办法直接解方程怎么办？</h2>
    <p>一个路口还可以手算。城市里成千上万个路口互相连着，要是每次都等下一站算完再算本站，遇到一个环，大家就会互相等下去。能不能先给所有路口随便填一个数，再用相邻路口上一轮的估分重算？</p>
    <p>把第 <M tex="k"/> 轮路口的估分记作 <M tex="V_k"/>。把刚才等式右边的未知答案换成上一轮的估分，左边就得到下一轮的估分。这种反复重算整张表的方法叫价值迭代（value iteration）。</p>
    <Eq tex="V_{k+1}=\max(4,3+0.4V_k)"/>
    <p>从零出发，第一轮绕行胜出。第二轮近道才开始受益于「就算失败也有 4 分可拿」这个新消息。</p>
    <Eq tex="V_0=0\ \to\ V_1=4\ \to\ V_2=3+0.4\times4=4.6"/>
    <p>所以第三轮得到 <M tex="3+0.4\times4.6=4.84"/>。图里第 0 次指填初值，往后每个点都只用前一个点来算。</p>
    <p>这次把畅通概率固定为一半。下面横轴是重算次数，纵轴是路口的估分，水平虚线是解方程得到的答案。「绝对误差」就是估分和这条虚线之间差了几分，不管偏高还是偏低。假如一开始就估到 10 分，曲线还会走向同一个位置吗？</p>
    <Iterate/>
    <p>把折扣调回 0.8，拿两份初值相差 10 分的估计来比。绕行的分数不会变，近道那边的差距却要先乘折扣，再乘回到路口的概率。这里最多剩下 4 分。最后和同一个 4 取最大值，只可能把差距再缩小，或者保持不变。</p>
    <p>把两份估分的差距记作 <M tex="D_k"/>，这一个路口满足 <M tex="D_{k+1}\le0.4D_k"/>。即使每轮都留下最多的差距，三轮后也只剩 <M tex="10\times0.4^3=0.64"/> 分。有限路网、奖励有界、折扣小于 1 时，这种不断缩小差距的性质能保证精确迭代走向同一个答案。</p>
    <p>换成多个路口，还能像刚才那样保证估分之间的距离越来越小吗？要比较两张表，得先约定怎样量它们之间的距离。</p>
    <p>比如两张表在甲路口分别写了 4 和 5，在乙路口写了 7 和 3。逐项相减，一个差 1 分，一个差 4 分。我们就盯住最坏的那个 4 分。</p>
      <p>拿两张估分表 <M tex="U,V"/>，逐个路口算两表相差几分，挑出其中最大的差距，写作 <M tex="\|U-V\|_\infty"/>。两条竖线和右下角的无穷号合起来，就表示这种取最大绝对值的量法，叫无穷范数。</p>
      <p>把「整张表重算一轮」记作 <M tex="T"/>，那么 <M tex="TU"/> 就是用 U 重算出的新表。固定一个动作，下一站价值的加权平均之差不会超过原来最大的差距。两边用相同的奖励规则，未来部分还要乘折扣。最后挑最大值也不会放大差距。</p>
      <Eq tex="\|TU-TV\|_\infty\le\gamma\|U-V\|_\infty"/>
      <p>只要状态和动作有限、奖励大小有上限，而且折扣在 0 到 1 之间又不等于 1，重算就会把任意两张不同的表拉近，叫压缩映射（contraction）。再算一次也不变的表叫不动点（fixed point）。压缩映射定理保证这样的表只有一张，从任何初值反复重算都能逼近它，这就叫收敛。</p>
      <p>折扣若等于 1，这个证明就不够了。例如只有一个状态，每步得 1 分又回到自己，估分就会一直增加。</p>
    <p>回到刚才相差 4 分的两张表。如果折扣是 0.8，重算一轮后最坏的差距也不超过 <M tex="0.8\times4=3.2"/> 分。刚才单路口还有「只有一半机会回来」这个条件，所以能给出更紧的上限。</p>
    <h2>如果没人告诉你门禁打开的概率呢？</h2>
    <p>如果只能边走边学，机器人没法事先对所有结果取平均。它只知道刚才试了近道，没过去，扣了 2 分。假如原来对近道的估分是 5，绕行是 4，回到这里仍会选近道。于是把实际拿到的 −2 和下一步估分的八折加起来，作为这次更新要靠近的目标 <M tex="y"/>。</p>
    <Eq tex="y=-2+0.8\max(4,5)=2"/>
    <p>它比原先的估计低 3 分。一次堵车就把 5 改成 2，有点草率。先采纳差距的四分之一，得到 4.25。这个用一步经历修正估计的办法叫时序差分学习（temporal difference，TD）。拿已有估计去构造新目标，叫自举（bootstrapping）。</p>
    <p>下面从同一个 5 分出发，比较送达和堵车。先想想，假如这次已经送到，目标里还该不该加下一步的 5 分？</p>
    <Sample/>
    <p>如果送达，目标就是 8。两个目标 8 和 2 各以一半概率出现，平均正好是 5。哪怕估计已经正确，单次偏差也未必是零。</p>
    <p>把刚才的做法写成通用规则。<M tex="Q(s,a)"/> 是表里对「在状态 s 先选动作 a」的当前估分，没加星号，因为还在学。用 <M tex="r"/> 表示这一步的奖励。右上角加一撇的 <M tex="s',a'"/> 分别指下一站和到站后可以选的动作。还没送达时，遍历下一站的动作，拿最大的估分算目标。送达了就只取奖励。</p>
    <Eq tex="y=\begin{cases}r&\text{送达}\\ r+\gamma\max_{a'}Q(s',a')&\text{未送达}\end{cases}"/>
    <p>方括号里是目标减旧估分，也叫 TD 误差。用 <M tex="\alpha"/>（alpha）表示采纳的比例，刚才取的是 0.25。下面的左箭头读成「用右边算出的新数，替换左边那一格」。</p>
    <Eq tex="Q(s,a)\gets Q(s,a)+\alpha[y-Q(s,a)]"/>
    <p>套回这次堵车的记录。旧估分到目标的偏差是负的，所以只向下调一点。若换成送达，方向会反过来。</p>
    <Eq tex="5+0.25(2-5)=4.25"/>
    <Eq tex="5+0.25(8-5)=5.75"/>
    <p>这种用下一站最高估分更新动作价值的办法，叫 Q-learning。还得偶尔试试当前看起来不划算的动作。否则把近道低估成 2 分之后，机器人可能永远只走绕行，根本没有机会纠正自己。这样靠行动、观察奖励来学决策，就是强化学习（reinforcement learning）。</p>
    <h2>路口多到表里放不下呢？</h2>
    <p>如果状态是一整张路况图，两张几乎一样的图也会占两格。可以训练一个网络，输入图像，输出每个动作的估分。让选中动作的输出接近刚才的目标，就有了深度 Q 网络（deep Q-network，DQN）的基本思路。</p>
    <p>具体看看这条记录是怎样用掉的。假设每张图有 64 行、64 列，每个像素只有一个亮度值。按箭头从上往下读，留意哪一个输出被拿去和目标比较。</p>
    <Figure label="一张六十四行六十四列的灰度图经过同一网络得到两个动作分数。本次走近道，只用近道的五分计算误差。">
      <svg viewBox="0 0 310 167" fill={ink} fontSize="14" textAnchor="middle" aria-hidden="true">
        <rect x="42" y="4" width="226" height="32" rx="5" fill="none" stroke={dim}/>
        <text x="155" y="25">路况图 · 64 行 × 64 列</text>
        <path d="M155 36v12l-4-4m4 4 4-4M155 75v11H76v9l-4-4m4 4 4-4M155 86h79v9l-4-4m4 4 4-4" stroke={dim} fill="none"/>
        <text x="155" y="67">同一个网络</text>
        {['绕行 4','近道 5'].map((s,i)=><g key={s} transform={'translate('+(76+158*i)+' 96)'}>
          <rect x="-64" width="128" height="32" rx="6" stroke={i?b:dim} fill="none"/>
          <text y="21">{s}</text><text y="55" fill={i?b:dim}>{i?'对照目标 2':'这次没走'}</text>
        </g>)}
      </svg>
    </Figure>
    <p>网络把一张图变成两个数。用平方误差来衡量偏离，记本次选中的输出为 <M tex="q"/>，损失为 <M tex="L"/>。</p>
    <Eq tex="L=(q-y)^2=(5-2)^2=9"/>
    <p>这条记录只给近道提供了目标。两个输出共用一部分参数，更新后绕行的预测也可能跟着变。这就解释了为什么网络训练和填表会有不同的麻烦。</p>
    <p>连续几帧画面太像，训练时可以把过去的经历存起来，随机抽一批重看，这叫经验回放。还有个麻烦，更新现在的估分，也会改变用来算目标的下一站估分。于是再留一份更新较慢的网络，专门算参考值，叫目标网络。每次调整当前网络时，先把这个参考值当成常数，只改负责预测的那一边。</p>
    <p>这些办法能帮助稳定训练。前面压缩映射的证明针对整张表的精确更新，换成网络拟合和有限样本后，不能直接搬过来保证收敛。</p>
    <blockquote>The agent bootstraps from its estimate of the next state's value.</blockquote>
    <p>agent 指这里做决定的机器人。读到 bootstraps from，可以想想堵车时的那 2 分。其中 −2 是亲身经历，另外 4 分来自对下一步的估计。</p>
    <Summary groups={[
      ["怎样描述一次决策", [
        ["强化学习与智能体","机器人是做决定的智能体。它选路，环境返回得分和下一站。用这些经历改进以后的选择，目标是提高期望回报。","Reinforcement learning (RL) and agent"],
        ["状态、动作与奖励","状态 $s$ 概括当前局面，动作 $a$ 是现在能做的选择，奖励 $r$ 是这一步的得分。在路口选近道，开门得 8 分，堵车扣 2 分。","State, action and reward"],
        ["马尔可夫性质","给定当前状态和动作，过去的经历不再改变下一状态与奖励的联合分布。若门只在整点开，光记路口不够，还要记时间。","Markov property"],
        ["马尔可夫决策过程","用满足马尔可夫性质的状态、可选动作、转移概率和奖励规则来描述序贯决策。$P(s'\\mid s,a)$ 是在 $s$ 选 $a$ 后到达下一站 $s'$ 的概率。折扣决定如何评价晚些拿到的分数。","Markov decision process (MDP)"],
        ["转移噪声与终止","走格子时若有 40% 的概率滑向两侧，正走占 60%，左右各占 20%。撞墙原地付步费。进入终点的一步照拿奖励，终止后剩余价值为零。","Transition noise and termination"]
      ]],
      ["一趟得分和一套走法", [
        ["期望","把每种可能的分数乘它出现的概率，再相加。门开概率是 $p$ 时，近道的即时均分是 $8p-2(1-p)=10p-2$。概率各半时只有 3 分。","Expectation"],
        ["折扣与回报","从第 $t$ 步起，这趟行程的总分满足 $G_t=r_t+\\gamma G_{t+1}$。每晚一步多乘一次折扣 $\\gamma$。两次堵车再送达，打八折后共 $-2-1.6+5.12=1.52$ 分。","Discount and return"],
        ["策略与状态价值","策略 $\\pi$ 指定各状态如何选动作。$V^\\pi(s)$ 是从 $s$ 起照这套办法走的期望回报。先试一次再绕行，堵车那条分支值 $-2+0.8\\times4=1.2$，两种结果平均得 4.6。","Policy and state value"],
        ["动作价值与最优选择","$Q^*(s,a)$ 固定第一步做 $a$，此后按最优策略走。$\\max_a Q^*(s,a)$ 给出状态的最优分数 $V^*(s)$，$\\arg\\max$ 给出能拿到这个分数的动作。","Action value and greedy choice"]
      ]],
      ["怎样把下一站算进来", [
        ["贝尔曼更新","给每个动作算 $Q(s,a)=\\mathbb E[r+\\gamma V(s')\\mid s,a]$，再选最高分。先平均再取最大，因为选路时还不知道门开不开。","Bellman backup"],
        ["贝尔曼最优方程","最优估值经一次更新应保持不变。路口有一半概率回来，打八折后 $V^*=\\max(4,3+0.4V^*)$。试一次已值 4.6，所以近道胜出，解得 5。折扣降到 0.5 时两路同为 4。","Bellman optimality equation"],
        ["价值迭代与扫描","先猜一张表，每轮只用旧表重算所有状态，写成 $V_{k+1}=TV_k$。路口从零依次得到 4、4.6、4.84。同步扫描时，终点的影响每轮最多向前传一格。","Value iteration and sweeps"],
        ["无穷范数与残差","$\\|U-V\\|_\\infty$ 是两表对应格中最大的绝对差。比较相邻两轮得到更新残差 $\\Delta$，比较当前表和真值才得到实际误差。变化很小不代表已算到精确值。","Supremum norm and residual"],
        ["压缩映射","对同一环境，取平均和取最大都不会放大最坏差距，未来项还要打折，所以 $\\|TU-TV\\|_\\infty\\le\\gamma\\|U-V\\|_\\infty$。单路口只一半机会回来，初差 10 经三轮最多剩 $10(0.4)^3=0.64$。","Contraction"],
        ["不动点与收敛","若 $TV=V$，这张表就是不动点。有限状态和动作、奖励有界且 $0\\le\\gamma<1$ 时，精确迭代从任意初值都趋向唯一的 $V^*$。折扣等于 1 时，每步得 1 又原地返回可使估分无限增长。","Fixed point and convergence"]
      ]],
      ["概率未知时如何学习", [
        ["自举与时序差分误差","用已有的下一站估值构造目标叫自举。堵车这次的目标 $y=-2+0.8\\times5=2$，减去旧估分 5 得 TD 误差 $-3$。哪怕长期均分准确，单次偏差也可能很大。","Bootstrapping and temporal-difference (TD) error"],
        ["Q 学习与学习率","未结束时取 $y=r+\\gamma\\max_{a'}Q(s',a')$，结束时只取 $r$。按 $Q\\gets Q+\\alpha(y-Q)$ 修正选中格。学四分之一，堵车后 5 变成 4.25，送达则变成 5.75。","Q-learning and learning rate"],
        ["探索与利用","利用是照当前最高估分走。若把近道误估成 2，永远选 4 分的绕行就无法纠错。探索让暂时落后的动作也有机会提供证据。","Exploration and exploitation"]
      ]],
      ["从表格到神经网络", [
        ["深度 Q 网络","把 $64\\times64$ 灰度图映成绕行、近道两个预测值 $[4,5]$。只走了近道，就只算它与目标 2 的损失 $(5-2)^2=9$。参数共享仍可能让两个预测都变。","Deep Q-network (DQN)"],
        ["经验回放","存下状态、动作、奖励、下一状态和终止标记，再从中随机抽批训练。这样能重用经历，也能减少连续画面过于相似造成的样本相关性。","Experience replay"],
        ["目标网络","保留一份更新较慢的网络来估计下一站。训练当前网络时把目标视为常数，减缓目标随预测一起变动。网络拟合和抽样更新没有直接沿用精确表格迭代的收敛保证。","Target network"]
      ]]
    ]} />
  </>
}
