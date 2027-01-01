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
    <Figure label="横轴是从现在开始的期望总分。上面是绕行，下面是先走近道再做最佳选择。">
      <svg viewBox="0 0 340 121" width="100%" fontSize="12" fill={dim} textAnchor="middle" aria-hidden="true">
        {[-2,0,2,4,6,8].map(v=><g key={v}>
          <path d={'M'+(115+26*v)+' 9v86'} stroke={v===0?dim:grid}/>
          <text x={115+26*v} y="111">{v}</text>
        </g>)}
        {[4,shortcut].map((v,i)=><g key={i}>
          <text x="25" y={37+i*43} fill={ink}>{i?'近道':'绕行'}</text>
          <rect x={115+26*Math.min(v,0)} y={19+i*43} height="24" width={26*Math.abs(v)} rx="4" fill={i?b:a}/>
          <circle cx={115+26*v} cy={31+i*43} r="4" fill={i?b:a}/>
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
    <p>如果只能选一次，答案很快就出来了。近道平均得 <M tex="(8-2)/2=3"/> 分，绕行有 4 分，选绕行。</p>
    <p>不过，白跑一趟之后，机器人手里的包裹还在。它回到了原来的路口，又能选一次。刚才那 3 分，漏掉了什么？</p>
    <p>从左边的路口沿箭头看，到右边就结束。留意下面这条回来的线。每次再试，门禁都有独立的一半概率打开。</p>
    <Route/>

    <h2>先试一次，不通再绕行</h2>
    <p>这样想马上就有了新办法。如果第一次没送到，至少还有绕行的 4 分。不过顾客在等，晚一步拿到的分数要打八折。这条路线的期望总分是</p>
    <Eq tex="\frac12(8)+\frac12(-2+0.8\times4)=4.6"/>
    <p>这已经比直接绕行好了。可再想一下，既然在这个路口试一次比直接绕行好，回来以后，为什么不再试一次呢？</p>
    <p>这和做动态规划时遇到的情况很像。后面还有多少分可以拿，取决于我们现在站在哪里。能概括接下来决策所需信息的描述叫<strong>状态</strong>（state）。从这里可以做的选择叫动作（action），这一趟拿到的分数叫奖励（reward）。</p>
    <p>这里记录“在路口”或“已送达”就够了，因为给定当前状态和动作，下一步的去向与奖励怎样分布，和之前走过的路无关。这叫马尔可夫性质。把这些状态、动作、转移概率和奖励放在一起，就得到了一个马尔可夫决策过程（MDP）。</p>
    <p>试着改一句条件。如果门禁每逢整点才开放，刚才的状态就不够用了。还要记下离整点有多久，否则同样的“在路口”可能需要完全不同的选择。</p>

    <h2>式子里怎么又出现了自己？</h2>
    <p>我们关心从现在到送达能拿到的总分。每晚一步多打一次折，折扣系数记作 <M tex="\gamma"/>。把实际走过的一串奖励这样加起来，叫回报（return）。</p>
    <Eq tex="G_t=r_t+\gamma r_{t+1}+\gamma^2r_{t+2}+\cdots"/>
    <p>规定在每种状态下如何选动作，就有了策略（policy）。按某个策略从这里出发，回报的期望叫这个状态的价值。把所有策略中能达到的最高期望记作 <M tex="V^*"/>。</p>
    <p>如果先选定一个动作，再按最好的办法继续走，得到的期望叫最优动作价值，记作 <M tex="Q^*"/>。绕行的动作价值就是 4。门禁畅通的概率记作 <M tex="p"/>，近道那一项就要多想一步。</p>
    <Eq tex="Q^*_{\rm short}=8p+(1-p)(-2+\gamma V^*)"/>
    <Eq tex="V^*=\max(4,Q^*_{\rm short})"/>
    <p>这就是这个路口的<strong>贝尔曼最优方程</strong>（Bellman optimality equation）。先对每个动作可能遇到的结果取平均，再挑分数高的动作。要是把次序调过来，就等于允许机器人先看见门禁开没开，再决定去不去。</p>
    <p>代回最初的数字。前面已经找到 4.6 分的办法，所以最优值一定高于 4。于是可以放心去掉取最大值的符号。</p>
    <Eq tex="V^*=3+0.4V^*\quad\Rightarrow\quad V^*=5"/>
    <p>下面横轴是期望总分，两条横条分别表示绕行和先试近道，后续都按最优选择估算。先猜猜，门禁还是一半概率打开，但下一步只能拿一半分数，刚才那 1 分的优势还在吗？</p>
    <Decision/>
    <p>取 <M tex="\gamma=0.5"/> 时，代入 4，近道恰好也是 4 分。要是门禁常年不开，即使将来那 4 分一点都不打折，也不值得先白跑一趟。</p>

    <h2>没有办法直接解方程怎么办？</h2>
    <p>一个路口还可以手算。城市里成千上万个路口互相连着，想按拓扑序做一遍动态规划，却发现图上有环。能不能先给所有路口随便填一个数，再用相邻路口上一轮的估分重算？</p>
    <p>回到最初的路口。从零开始，第一轮取 4 和 3 中较大的 4。第二轮近道变成 4.6。第三轮又变成 4.84。这种反复更新整张价值表的方法叫价值迭代（value iteration）。</p>
    <p>下面横轴是重算次数，纵轴是路口的估分，水平虚线是解方程得到的答案。假如一开始把路口估到 10 分，曲线还会走向同一个位置吗？</p>
    <Iterate/>
    <p>拿两份初值相差 10 分的估计来比。绕行的分数不会变，近道那边的差距却要先乘折扣，再乘回到路口的概率。这里最多剩下 4 分。最后和同一个 4 取最大值，只可能把差距再缩小，或者保持不变。</p>
    <details>
      <summary>换成任意多个路口，为什么还能收敛？</summary>
      <p>把一轮更新记作 <M tex="T"/>。两张表 <M tex="U,V"/> 在所有路口的最大绝对差叫作无穷范数距离，记作 <M tex="\|U-V\|_\infty"/>。固定一个动作，下一站价值的加权平均之差不会超过这个距离。奖励相同，未来部分还要乘折扣。最后挑最大值也不会放大差距。</p>
      <Eq tex="\|TU-TV\|_\infty\le\gamma\|U-V\|_\infty"/>
      <p>对有限状态、有限动作和有界奖励，折扣小于 1 且非负时，这个更新是压缩映射（contraction）。压缩映射定理保证唯一的不动点，反复重算会收敛到它。折扣若等于 1，这个证明就不够了。例如只有一个状态，每步得 1 分又回到自己，估分就会一直增加。</p>
    </details>

    <h2>如果没人告诉你门禁打开的概率呢？</h2>
    <p>机器人只知道刚才试了近道，没过去，扣了 2 分。假如原来对近道的估分是 5，绕行是 4，回到这里仍会选近道。于是这次经历给出的新参考值是</p>
    <Eq tex="y=-2+0.8\max(4,5)=2"/>
    <p>它比原先的估计低 3 分。一次堵车就把 5 改成 2，有点草率。先采纳差距的四分之一，得到 4.25。这个用一步经历修正估计的办法叫时序差分学习（temporal difference，TD）。拿已有估计去构造新目标，叫自举（bootstrapping）。</p>
    <p>下面从同一个 5 分出发，比较送达和堵车。先想想，假如这次已经送到，目标里还该不该加下一步的 5 分？</p>
    <Sample/>
    <p>如果送达，目标就是 8。两个目标 8 和 2 各以一半概率出现，平均正好是 5。哪怕估计已经正确，单次偏差也未必是零。</p>
    <p>把刚才的做法写成通用规则。当前状态和动作记作 <M tex="s,a"/>，下一个状态记作 <M tex="s'"/>，目标减当前估分就是 TD 误差。未结束时，用下一步所有可选动作里最大的估分构造目标。</p>
    <Eq tex="y=r+\gamma\max_{a'} Q(s',a')"/>
    <Eq tex="Q(s,a)\gets Q(s,a)+\alpha[y-Q(s,a)]"/>
    <p>这叫 Q-learning。还得偶尔试试当前看起来不划算的动作。否则把近道低估成 2 分之后，机器人可能永远只走绕行，根本没有机会纠正自己。</p>

    <h2>路口多到表里放不下呢？</h2>
    <p>如果状态是一整张路况图，两张几乎一样的图也会占两格。可以训练一个网络，输入图像，输出每个动作的估分。让选中动作的输出接近刚才的目标，就有了深度 Q 网络（DQN）的基本思路。</p>
    <p>连续几帧画面太像，训练时可以把过去的经历存起来，随机抽一批重看，这叫经验回放。还有个麻烦，改动网络会连下一步的目标一起改。于是再留一份更新较慢的目标网络，专门算参考值，本次更新不沿目标回传梯度。</p>
    <p>这些办法能帮助稳定训练。前面压缩映射的证明针对整张表的精确更新，换成网络拟合和有限样本后，不能直接搬过来保证收敛。</p>
    <blockquote>The agent bootstraps from its estimate of the next state's value.</blockquote>
    <p>读到 bootstraps from，可以想想堵车时的那 2 分。其中 −2 是亲身经历，另外 4 分来自对下一步的估计。</p>
    <Summary problem="近道只看本次均分不如绕行，算上堵车后还能再选，答案却反了。" method="先算每种动作的即时奖励与折现后的未来价值，再选较高者。概率未知时，用采到的一步修正估分。" limit="状态要保留影响未来的信息。精确价值迭代的收敛保证不能照搬给 DQN。" transfer="如果每次堵车后门禁必定开放，原来那一个路口状态应该怎样拆成两个？"/>
  </>
}
