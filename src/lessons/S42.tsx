import { useState } from 'react'
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit'

const a='var(--a)',b='var(--b)',c='var(--c)',ink='var(--ink)',dim='var(--dim)',grid='var(--rule)'
const fmt=(v:number)=>String(+v.toFixed(5)).replace('-','−')

function Outcomes() {
  return <Figure label="旧策略各有一半概率选近道或绕行。近道一半送达一半堵车。三种经历的总概率分别是四分之一、四分之一、二分之一。">
    <svg viewBox="0 0 340 159" width="100%" textAnchor="middle" fontSize="13" fill={ink} aria-hidden="true">
      <text x="54" y="16" fill={dim}>机器人选</text>
      <text x="175" y="16" fill={dim}>实际遇到</text>
      <text x="284" y="16" fill={dim}>总概率</text>
      <path d="M97 64H115V42H134 M115 64V86H134 M97 130H134" stroke={dim} fill="none"/>
      {['近道 ½','绕行 ½'].map((t,i)=><g key={i}>
        <rect x="12" y={47+i*66} width="85" height="34" rx="6" stroke={i?a:b} fill="none"/>
        <text x="54" y={69+i*66}>{t}</text>
      </g>)}
      {['送达 +8','堵车 −2','送达 +4'].map((v,i)=><g key={i} transform={'translate(0 '+(42+i*44)+')'}>
        <text x="175" y="5">{v}</text>
        <rect x="228" y="-9" height="18" width={i===2?68:34} fill={[b,c,a][i]} rx="4"/>
        <text x="316" y="5">{i===2?'½':'¼'}</text>
      </g>)}
    </svg>
  </Figure>
}

const levels=[0,4.375,8,-2]
const probs=[.25,.25,.5]
const targets=[8,1.5,4]

function Variance() {
  const [base,setBase]=useState(0)
  const samples=targets.map((v,i)=>(i===2?-.5:.5)*(v-base))
  const avg=samples.reduce((acc,x,i)=>acc+x*probs[i],0)
  const variance=samples.reduce((acc,x,i)=>acc+(x-avg)**2*probs[i],0)
  return <Lab title="三种经历，减去同一个参考分">
    <Choices items={['不减','减状态价值','估得过高','估得过低']} active={levels.indexOf(base)} onSelect={i=>setBase(levels[i])}/>
    <Slider label="共同基线" min={-2} max={8} step={.125} value={base} onChange={setBase}/>
    <Figure label="每行是一次经历给出的更新信号。点在零右边代表增加近道倾向，左边代表减少。虚线是平均信号。">
      <svg viewBox="0 0 340 156" width="100%" fill={ink} fontSize="12" textAnchor="middle" aria-hidden="true">
        {[-4,-2,0,2,4,5].map(v=><g key={v}>
          <path d={'M'+(190+v*26)+' 10v120'} stroke={v===0?dim:grid}/>
          <text x={190+26*v} y="148" fill={dim}>{v}</text>
        </g>)}
        {samples.map((v,i)=><g key={i} transform={'translate(0 '+(24+41*i)+')'}>
          <text x="35" y="-1">{['近道通','近道堵','绕行'][i]}</text>
          <text x="35" y="14" fill={dim}>{fmt(v)}</text>
          <path d={'M190 0h'+v*26} stroke={[b,c,a][i]} strokeWidth="3"/>
          <circle cx={190+v*26} r="5" fill={[b,c,a][i]}/>
        </g>)}
        <path d={'M'+(190+26*avg)+' 8v122'} stroke={ink} strokeDasharray="3 3"/>
      </svg>
    </Figure>
    <div className="metrics"><span>期望 {fmt(avg)}</span><span>方差 {fmt(variance)}</span></div>
    <p className="readout" aria-live="polite">{base===4.375?'在这里，两种动作等概率，得分方向的绝对值也一样大。减去状态价值恰好让方差最小。':base===0?'绕行明明比当前策略的平均表现差，仍在推动你多绕行。':'虚线没有移动。参考分选得不合适，单次信号可能反而波动得更厉害。'}</p>
  </Lab>
}

const runs=[[0,4.375],[.5,4.375],[1,4.375],[1,2]]
function Trace() {
  const [[l,v],set]=useState(runs[1])
  const first=-2+.8*v-v, second=8-v, correction=.8*l*second
  const result=first+correction
  const X=(v:number)=>14+(v+4)*32
  return <Lab title="第一次堵车，该不该算上第二次送达？">
    <Choices items={['只看一步','保留一半','看到送达','评论家低估']} active={runs.findIndex(([x,y])=>x===l&&y===v)} onSelect={i=>set(runs[i])}/>
    <Slider label="后续误差的保留系数 λ" min={0} max={1} step={.05} value={l} onChange={x=>set([x,v])}/>
    <Slider label="评论家对路口的估分" min={0} max={8} step={.125} value={v} onChange={y=>set([l,y])}/>
    <Figure label={'从零向左，堵车贡献 '+fmt(first)+' 分。再向右加上送达带回的 '+fmt(correction)+' 分。第一步优势估计为 '+fmt(result)+' 分。'}>
      <svg viewBox="0 0 316 172" width="100%" fontSize="13" textAnchor="middle" fill={ink} aria-hidden="true">
        {[-4,-2,0,2,4,5].map(v=><g key={v}>
          <path d={'M'+X(v)+' 29V144'} stroke={v===0?ink:grid} strokeDasharray={v===0?'4 3':undefined}/>
          <text x={X(v)} y="163">{v}</text>
        </g>)}
        <text x="158" y="18">先堵车，向左走 {fmt(-first)}</text>
        <path d={'M'+X(0)+' 42H'+X(first)} stroke={c} strokeWidth="6" strokeLinecap="round"/>
        <path d={'M'+(X(first)+7)+' 35l-9 7 9 7'} stroke={c} strokeWidth="2" fill="none"/>
        <path d={'M'+X(first)+' 48V101'} stroke={dim} strokeDasharray="3 3"/>
        <text x="190" y="78">{correction?'送达后，向右走 '+fmt(correction):'送达没有带回分数'}</text>
        <path d={'M'+X(first)+' 101H'+X(result)} stroke={b} strokeWidth="6" strokeLinecap="round"/>
        <circle cx={X(result)} cy="101" r="5" fill={ink}/>
        <text x="158" y="132" fontWeight="600">第一步优势估计 {fmt(result)}</text>
      </svg>
    </Figure>
    <table>
      <thead><tr><th>经历</th><th>TD 误差</th><th>计入第一步</th></tr></thead>
      <tbody>
        <tr><td>堵车</td><td>{fmt(first)}</td><td>{fmt(first)}</td></tr>
        <tr><td>送达</td><td>{fmt(second)}</td><td>{fmt(correction)}</td></tr>
      </tbody>
    </table>
    <div className="metrics"><span>第一步优势 {fmt(result)}</span><span>整趟回报 {fmt(-2+.8*8)}</span></div>
    <p className="readout" aria-live="polite">{Math.abs(result)<1e-8?'两项刚好抵消，这一步不给方向。':result>0?'这段经历会鼓励第一次选近道。':'这段经历会降低第一次选近道的倾向。'}{l===1?' 现在等于整趟回报减掉出发时的估分。':''}</p>
  </Lab>
}

const updates=[[.7,3.625,.2],[.3,3.625,.2],[.3,-2.875,.2],[.7,-2.875,.2]]
function Clip() {
  const [[p,adv,eps],set]=useState(updates[0])
  const ratio=p/.5
  const raw=(r:number)=>r*adv
  const surrogate=(r:number)=>Math.min(raw(r),raw(Math.max(1-eps,Math.min(1+eps,r))))
  const X=(r:number)=>33+144*r, Y=(v:number)=>110-v*12
  const flat=adv>0?ratio>1+eps+1e-8:ratio<1-eps-1e-8
  return <Lab title="这一次，继续推高概率还有奖励吗？">
    <Choices items={['好 · 提高','好 · 降低','差 · 降低','差 · 提高']} active={updates.findIndex(([x,y,z])=>x===p&&y===adv&&z===eps)} onSelect={i=>set(updates[i])}/>
    <Slider label="新策略选近道的概率" min={.05} max={.95} step={.05} value={p} onChange={x=>set([x,adv,eps])}/>
    <Slider label="裁剪宽度 ε" min={.05} max={.5} step={.05} value={eps} onChange={e=>set([p,adv,e])}/>
    <Figure label="横轴为近道概率比，纵轴为单个样本的代理目标。实线是裁剪后的目标，虚线是未裁剪的目标。">
      <svg viewBox="0 0 340 230" width="100%" fontSize="12" textAnchor="middle" fill={dim} aria-hidden="true">
        <rect x={X(1-eps)} y="12" width={eps*288} height="182" fill={b} fillOpacity=".11"/>
        {[-6,-3,0,3,6].map(y=><g key={y}>
          <path d={'M33 '+Y(y)+'H321'} stroke={y===0?dim:grid}/>
          <text x="16" y={Y(y)+4}>{y}</text>
        </g>)}
        {[0,.5,1,1.5,2].map(r=><g key={r}>
          <path d={'M'+X(r)+' 12V194'} stroke={grid}/>
          <text x={X(r)} y="212">{r}</text>
        </g>)}
        <path d={'M33 '+Y(0)+'L321 '+Y(raw(2))} stroke={dim} strokeWidth="2" strokeDasharray="4 4"/>
        <polyline points={[0,1-eps,1+eps,2].map(r=>X(r)+','+Y(surrogate(r))).join(' ')} stroke={a} strokeWidth="2.8" fill="none"/>
        <circle cx={X(ratio)} cy={Y(surrogate(ratio))} r="5.5" fill={c}/>
      </svg>
    </Figure>
    <div className="metrics"><span>优势 {fmt(adv)}</span><span>概率比 {fmt(ratio)}</span><span>原目标 {fmt(raw(ratio))}</span><span>取小后 {fmt(surrogate(ratio))}</span></div>
    <p className="readout" aria-live="polite">{flat?'点落在平台上。只看这个样本，沿当前方向再推也不会得到更多好处。':(ratio-1)*adv<0?'朝不利的方向走了，原来的惩罚还在。即使走出色带，也没有平台保护。':'这时两项取小后的值仍等于原目标。'}</p>
  </Lab>
}

export default function Lesson() {
  return <>
    <p>还是那台配送机器人。绕行稳拿 4 分，近道一半机会得 8 分，另一半扣 2 分回到路口。晚一步拿到的分数打八折。</p>
    <p>上次我们给每条路估分，再挑分高的。这回先把估分表拿走，只给你一个旋钮。往右拧，机器人更常选近道，往左拧，它更常绕行。</p>
    <p>今天第一单试了近道，顺利拿到 8 分。该不该把旋钮一下拧到最右边？要是下一单堵车，又该往回拧多少？</p>
    <p>想象把同一单重放两遍。第一次你选近道，门开了。第二次你也选近道，门却关了。动作一模一样，结果相差 10 分。要判断旋钮值不值得动，我们得先把「选了什么」和「选完碰到了什么」分开。</p>
    <h2>先分清是谁在掷硬币</h2>
    <p>旋钮现在停在正中间，机器人选近道的概率是 0.5。选了近道以后，门禁恰好也有一半概率打开。从左往右读图，先看机器人怎么选，再看它遇到了什么。最右边是整条分支发生的概率。比如先选近道再送达，两次一半相乘，就只占四分之一。哪一个概率是你能改的？</p>
    <Outcomes/>
    <p>我们能调整的是机器人在某个状态下选各个动作的概率。这套概率叫策略（policy）。把旋钮位置记作 <M tex="\theta"/>（theta），用小写的 π（pi）表示策略。写成 <M tex="\pi_\theta(a\mid s)"/>，就读作「旋钮调到这里时，机器人在状态 s 下选动作 a 的概率」。竖线右边是已知的情况。门禁开不开由环境决定，不能当作机器人选的动作。</p>
    <p>照着图算一遍。记选近道的概率为 <M tex="p"/>，门禁打开的条件概率为 <M tex="u"/>。先选近道再送达的概率是 <M tex="pu=0.5\times0.5=0.25"/>。把旋钮调到 <M tex="p=0.8"/>，这条分支变成 0.4，门禁依旧只有一半机会打开。</p>
    <p>先算一下当前策略从路口出发平均能得几分。这个平均分就是当前策略的状态价值，记作 <M tex="V"/>。送到的两种情况直接计分，堵车后还要按同样的策略继续，所以未来还能拿到的分数要算进八折的 V。</p>
    <Eq tex="V=\tfrac12(4)+\tfrac14(8)+\tfrac14(-2+0.8V)"/>
    <p>把本轮拿到的三笔分数相加，得到 <M tex="2+2-0.5=3.5"/>。只有四分之一的订单还要继续走，打八折后，未来这一项就是 <M tex="0.25\times0.8V=0.2V"/>。</p>
    <Eq tex="V=3.5+0.2V\quad\Rightarrow\quad V=\frac{3.5}{0.8}"/>
    <p>解出来是 4.375。上一节最优策略能拿 5 分，这里还有一半机会绕行，所以低一点。堵车这一次如果算上未来，参考分就是 <M tex="-2+0.8(4.375)=1.5"/>。</p>
    <h2>抽到的是一条路，怎么对它求导？</h2>
    <p>先把回到路口以后的策略固定住，只动眼前这一次选择。走近道的平均参考分是 <M tex="(8+1.5)/2=4.75"/>，绕行是 4。把这次走近道的概率记作 <M tex="p"/>，随这个概率变化的平均分记作 <M tex="F(p)"/>。</p>
    <Eq tex="F(p)=4.75p+4(1-p)"/>
    <p>概率每增加 0.01，平均分就多 0.0075。把增加的分数除以概率的改变量，这条直线的斜率就是 0.75，也就是平均分对概率的导数。这里能直接算，是因为两边的结果全知道。实际跑一次，只能看见选中的那条路。能不能把导数也写成某个量的平均值，让机器人用走过的路来估计？</p>
    <p>我们想让旋钮能随意转，概率却始终在 0 和 1 之间。还记得把任意实数压到这个区间里的 S 形函数吗？取 <M tex="p=1/(1+e^{-\theta})"/>，旋钮在零时恰好各选一半。</p>
    <p>先固定一个动作，把它的概率简写成 <M tex="\pi"/>。下面的 <M tex="\nabla_\theta"/> 读作「对旋钮参数求导」，这里就一个旋钮，多个旋钮时就一起求梯度。<M tex="\log"/> 取自然对数。概率先取对数再求导，会多出一个概率作分母。把它乘回去，就得到</p>
    <Eq tex="\nabla_\theta\pi=\pi\,\nabla_\theta\log\pi"/>
    <p>这个看似绕远的变形很有用。把选动作 a 的概率简写成 <M tex="\pi_a"/>，选中之后能拿到的平均参考分写成 <M tex="q_a"/>。平均分就是每个动作的概率乘参考分，再把所有动作的贡献加起来，求和号下面的 a 表示把两条路都算上。</p>
    <p>现在对旋钮求导。后续策略没有变，所以这一次只需要对概率求导。用上面那一步把概率拆出来，我们就能按它抽样了。</p>
    <Eq tex="\nabla_\theta F=\sum_a\pi_a q_a\nabla_\theta\log\pi_a"/>
    <p>这就是策略梯度（policy gradient）的关键。抽到哪个动作，就拿这次的分数乘那个动作的对数概率导数。我们要提高平均分，所以沿着这个信号的方向调。</p>
    <p>旋钮动一点，近道概率的变化率是 <M tex="p(1-p)"/>。再除以 p，得到选近道时的对数概率导数 <M tex="1-p"/>。绕行概率是 <M tex="1-p"/>，这样算出来的导数就是 <M tex="-p"/>。</p>
    <p>把三条分支按图里的顺序排好。表里「变化率」指对数概率随旋钮变化的快慢。先把它乘上分数得到单次信号，最后才按整条分支的概率求平均。</p>
    <table><thead><tr><th>经历</th><th>概率</th><th>变化率</th><th>分数</th></tr></thead>
      <tbody><tr><th>近道通</th><td>¼</td><td>+0.5</td><td>8</td></tr>
      <tr><th>近道堵</th><td>¼</td><td>+0.5</td><td>1.5</td></tr>
      <tr><th>绕行</th><td>½</td><td>−0.5</td><td>4</td></tr></tbody></table>
    <p>近道通时信号是 <M tex="0.5\times8=4"/>，堵车是 <M tex="0.5\times1.5=0.75"/>，绕行是 <M tex="-0.5\times4=-2"/>。记这一次选择的平均信号为 <M tex="g"/>。</p>
    <Eq tex="g=\tfrac14(4)+\tfrac14(0.75)+\tfrac12(-2)=0.1875"/>
    <p>直接对平均分求导也行。先看概率每变一点能多拿多少分，再乘旋钮对概率的影响，得到 <M tex="0.75p(1-p)=0.1875"/>。两条路算到了同一个数。别忘了，这里只动第一次选择。</p>
    <p>如果不只动第一次选择，而是每次回来都用同一个旋钮，整趟的梯度还是 0.1875 吗？</p>
    <p>试着照时间顺序，把每一次选择的贡献都写下来。后面的路口未必能走到，还要多打一次折。</p>
      <p>这里只算了第一次选择的贡献。把从出发到送达这一连串经历叫一条轨迹（trajectory）。整条轨迹发生的概率是各步条件概率的乘积，对数会把连乘变成加法。环境规则不随旋钮变化，求导后留下的是各次动作的对数导数。每次乘从那时起的回报，再按到达时刻折现，最后相加。</p>
      <p>这里每次有四分之一机会回到路口，还要打八折，下一次的平均贡献是上一次的 0.2 倍。把等比级数加起来，整趟起点价值的导数是 <M tex="0.1875/(1-0.2)=0.234375"/>。</p>
    <Eq tex="0.1875(1+0.2+0.2^2+\cdots)=0.234375"/>
    <h2>堵车了，为什么还鼓励走近道？</h2>
    <p>问题就在那个 0.75。明明堵了，参考分还有 1.5，是正数。按刚才的算法，这一次仍在鼓励走近道。把几次结果平均当然能算对方向，可单次的信号未免太飘了。</p>
    <p>试试每次都减去同一个参考分，叫基线（baseline）。这里近道和绕行各占一半，对数导数正好相反。减同一个数，一边少掉的恰好由另一边补上。</p>
    <p>换成不一样的概率也行。所有动作的概率加起来总是 1，怎么拧都不会变，导数自然是零。下面的 <M tex="\nabla"/> 仍然是对旋钮求导。</p>
    <Eq tex="\sum_a\pi_a\nabla\log\pi_a=\nabla\sum_a\pi_a=0"/>
    <p>所以基线可以看当前状态，只要对不同动作一视同仁，计算这项梯度时把它看作常数，平均方向就不会变。要是为每个动作都减掉它自己的期望分，连想学的差别也一起减没了。</p>
    <p>下面每行是一种经历。点在零的右边表示鼓励近道，左边表示减少近道。虚线是按出现概率算的平均信号，也就是期望。把各点与虚线的距离平方，再按概率取平均，就是<strong>方差</strong>（variance）。它越大，单次更新就越容易偏离平均方向。试着减掉 4.375，然后故意把基线估低。</p>
    <Variance/>
    <p>拿堵车那一行核对。设共同基线是 <M tex="b"/>，这一行的信号就是 <M tex="0.5(1.5-b)"/>。把它从 0 调到 4.375，信号由 +0.75 变成 <M tex="0.5(1.5-4.375)=-1.4375"/>。</p>
    <p>把第 <M tex="i"/> 种经历的信号记成 <M tex="g_i"/>，它的概率记成 <M tex="w_i"/>。方差就是图里各点离虚线多远的平方，再按出现的机会加权。拿未减基线的三个点验算。</p>
    <Eq tex="\operatorname{Var}=\sum_i w_i(g_i-g)^2"/>
    <Eq tex="\begin{aligned}&\tfrac14(4-0.1875)^2+\tfrac14(0.75-0.1875)^2\\&+\tfrac12(-2-0.1875)^2\approx6.11\end{aligned}"/>
    <p>减去状态价值后，堵车的参考分比预期少 2.875，终于给出了负信号。方差也从约 6.11 降到 1.32。换个问题，状态价值未必是方差最小的基线，但它给了我们一个很自然的比较对象。</p>
    <h2>这次堵车，下一次却送到了</h2>
    <p>让一个模型负责选动作，叫演员（actor）。再让另一个模型估计按当前策略走通常能拿几分，叫评论家（critic）。评论家也能像上一节那样，一步一步地修正估分。区别是它估计当前策略的表现，回到路口就用当前策略的估分，不再挑动作里的最大值。</p>
    <p>演员关心的是，指定第一步选 a，比平时按策略选，平均能多拿几分？前者记作 <M tex="Q^\pi(s,a)"/>，后者记作 <M tex="V^\pi(s)"/>。右上角的 <M tex="\pi"/> 是提醒我们，接下来都按同一套策略走。两者的差就是<strong>优势</strong>（advantage），用 A 表示。</p>
    <Eq tex="A^\pi(s,a)=Q^\pi(s,a)-V^\pi(s)"/>
    <p>近道的真实优势是 <M tex="4.75-4.375=0.375"/>。可一次经历只给得出估计。假设先堵车，第二次走近道送达。用这一步的奖励加上折现后的下一站估分，再减去当前估分，这就是上一节的时序差分（TD）误差。第 <M tex="t"/> 步的误差写作 <M tex="\delta_t"/>，读作「第 <M tex="t"/> 步的 delta」。</p>
    <p>用 <M tex="s_t"/> 表示这一步的出发状态，<M tex="r_t"/> 表示这一步实际得到的奖励，<M tex="\gamma=0.8"/> 仍是折扣。送达后没有下一步，约定终点价值为零。评论家按当前策略估算，用 <M tex="V"/> 简写它的估分。</p>
    <Eq tex="\delta_t=r_t+\gamma V(s_{t+1})-V(s_t)"/>
    <p>第一步是 <M tex="-2+0.8(4.375)-4.375=-2.875"/>。第二步已经结束，误差是 <M tex="8-4.375=3.625"/>。</p>
    <p>堵车这一笔是负的，送达那一笔是正的。要不要把后来的好消息带回来，修正对第一步的判断？晚一步先打八折，再决定保留几成。把这个保留比例记作 <M tex="\lambda"/>（lambda）。取 0 就只看堵车，取 1 就把打过折的好消息全带回来。</p>
    <p>下面横轴是分数。上面一段从零向左，记下堵车的误差。沿竖线往下，下面一段从刚才停下的地方向右加回送达的贡献。表里的 TD 误差是每一步的时序差分误差，最后一列才是实际计入第一步的分数。圆点落在零的哪一侧，决定我们会鼓励还是抑制第一次选近道。先试「只看一步」，再试「看到送达」。能跨过零吗？</p>
    <Trace/>
    <p>把评论家的估分放回 4.375，保留全部后续误差，第一步的估计就是 <M tex="-2.875+0.8\times3.625=0.025"/>。圆点刚刚越过零。试试「评论家低估」，同一趟经历怎么就显得好得多了？</p>
    <p>如果还要继续走，每多看一步就多乘一次时间折扣 <M tex="\gamma"/> 和保留比例 <M tex="\lambda"/>。把这些贡献加起来，就是第 <M tex="t"/> 步的优势估计 <M tex="\hat A_t"/>。字母上的小帽子表示它是估出来的。</p>
    <Eq tex="\hat A_t=\delta_t+\gamma\lambda\delta_{t+1}+(\gamma\lambda)^2\delta_{t+2}+\cdots"/>
    <p>这种合并多步误差的做法叫广义优势估计（generalized advantage estimation，GAE）。刚才只走了两步，式子里只有前两项，正好对应表格最后一列的两个数。</p>
    <p>如果评论家只估了 2 分，整趟实际回报还是 4.4，减去低估的 2 分却剩下 2.4 分。表现看起来特别好，有时是因为预期太低。</p>
    <p>只看一步，更依赖评论家对下一站的判断。看到送达，减少了对中间估值的依赖，却把后面几次开门的运气也带了进来。这就是选择保留比例时要权衡的两件事。</p>
    <h2>一次好运，值得把概率推多远？</h2>
    <p>机器人跑一趟很费时间，想用同一批经历多练几次。可记录是旧策略收集的，旋钮已经动过了。先拿新策略（new）给当时那个动作的概率，除以旧策略（old）给同一个动作的概率。把这个比值记作 <M tex="r"/>。这次 r 表示概率比，跟上一节的奖励是两回事。</p>
    <Eq tex="r=\frac{\pi_{\rm new}(a\mid s)}{\pi_{\rm old}(a\mid s)}"/>
    <p>旧策略有一半概率选近道，新策略改成 0.7，比值就是 1.4。把旧样本的优势乘上这个比值，相当于在这个状态下按新动作概率重新加权。要是优势为正，一味提高比值就能让这项得分越来越高。</p>
    <p>近端策略优化（proximal policy optimization，PPO）给这种好处加了一道限制。取裁剪宽度 <M tex="\epsilon=0.2"/>（epsilon 等于 0.2），也就是从 1 往两边各走 0.2。<M tex="\operatorname{clip}"/> 把超出区间的比值拉回最近的端点，区间里的保持原样。比如 1.4 会变成 1.2。</p>
    <p>分别拿原比值和裁剪后的比值乘同一个优势估计，再用 <M tex="\min"/> 取两项里较小的。我们希望把这个分数提高，用它来间接改善长期回报，所以叫代理目标（surrogate objective）。</p>
    <Eq tex="\min\{r\hat A,\;\operatorname{clip}(r,1-\epsilon,1+\epsilon)\hat A\}"/>
    <p>横轴是概率比，纵轴是这条记录贡献的得分。色带是裁剪区间，虚线是原目标，实线是取小之后的目标。按钮里的「好」和「差」分别用送达的 3.625 和堵车的 −2.875 当作优势估计，「提高」和「降低」指新策略选近道的概率。换成负优势，水平的平台会跑到哪一侧？</p>
    <Clip/>
    <p>先用「好 · 提高」核对图里的点。优势估计为 3.625，概率比为 1.4。裁剪后按 1.2 算，较小的那项是 4.35。</p>
    <Eq tex="\min(1.4\times3.625,1.2\times3.625)=4.35"/>
    <p>只把经历换成「差 · 提高」。比值没变，可乘上负数后，较小的反倒是未裁剪那项。</p>
    <Eq tex="\min(-4.025,-3.45)=-4.025"/>
    <p>把裁剪宽度调回 0.2。正优势时，比值超过 1.2 就不再多得分。负优势时，比值低于 0.8 才不再多得分。方向走反了，损失仍然算数。注意，别的样本也会改变同一批参数，裁剪并没有强制概率比留在色带里。</p>
    <blockquote>Clipping removes the incentive to move further in the improving direction.</blockquote>
    <p>incentive 指继续这么做能得到的好处。看图里那段水平线，沿它再走一点，这个样本也不会给出额外奖励。</p>
    <Summary groups={[
      ["机器人能改变哪个概率", [
        ["参数化随机策略","$\\pi_\\theta(a\\mid s)$ 给出参数为 $\\theta$ 时在状态 $s$ 选择动作 $a$ 的概率。直接调这个分布，可以处理转向角度这类难以逐个列举的动作。","Parameterized stochastic policy"],
        ["动作概率与环境概率","选近道的概率是 $p$，选后开门的概率是 $u$，两件事都发生的概率才是 $pu$。把 $p$ 从 0.5 改到 0.8，若 $u=0.5$，顺利走近道的机会从 0.25 增至 0.4。","Action probability and environment dynamics"],
        ["当前策略价值","两条路等概率，门有一半机会开。平均即时奖励 3.5，四分之一的行程还要继续，所以 $V=3.5+0.2V=4.375$。这套走法仍会绕行，低于最优的 5 分。","On-policy value"]
      ]],
      ["从抽中的动作估计梯度", [
        ["概率参数化","用 $p=1/(1+e^{-\\theta})$ 把任意旋钮位置变成概率。斜率是 $p(1-p)$，在 $\\theta=0$ 时概率是 0.5，斜率是 0.25。","Sigmoid parameterization"],
        ["对数导数技巧","对正概率有 $\\nabla\\pi=\\pi\\nabla\\log\\pi$。把概率留在求和里，就能靠抽样做加权平均。近道和绕行的对数概率导数分别是 $1-p$ 和 $-p$。","Log-derivative trick"],
        ["策略梯度","策略梯度指期望回报对策略参数的导数。只改第一次选路，近道均值 4.75，绕行 4。于是 $F(p)=4+0.75p$，当 $p=0.5$ 时，对旋钮的导数是 $0.75\\times0.25=0.1875$。","Policy gradient"],
        ["采样回报法","抽到动作 $a$ 后，用从这一步起的实际回报 $G$ 乘 $\\nabla_\\theta\\log\\pi_\\theta(a\\mid s)$。沿平均信号方向提高回报，无需对门禁求导。若改用下一站估值，信号还会受估值误差影响。","REINFORCE"],
        ["轨迹与多步贡献","一趟轨迹包含沿途的状态、动作和奖励。环境规则不随参数变时，轨迹概率的对数导数拆成各步策略项之和。回来的概率乘折扣是 $0.25\\times0.8=0.2$。每次都用同一旋钮，出发价值的导数变成 $0.1875/(1-0.2)=0.234375$。","Trajectories and repeated decisions"]
      ]],
      ["减少更新信号的波动", [
        ["基线与无偏性","同一状态下，各动作都用 $g=(G-b(s))\\nabla\\log\\pi$，其中基线 $b(s)$ 视为常数。因为 $\\sum_a\\pi_a\\nabla\\log\\pi_a=0$，平均信号不变。若各减各的期望分，动作间的差异也会消失。","Baseline and unbiasedness"],
        ["奖励偏移与方差","方差是信号偏离均值的平方的期望。基线从 0 调到 4.375，堵车信号从 0.75 变成 $-1.4375$，总体方差约从 6.11 降至 1.32（两路等概率）。参考分偏得太远反而会增大波动。","Reward offset and variance"],
        ["标准差与抽样误差","标准差是方差的平方根，单位与信号相同。比较两组标准差时，比值平方才是方差比。按概率算出的期望固定，有限次抽样的均值却会变。","Standard deviation and sampling error"],
        ["演员与评论家","演员按策略选动作。评论家估计照当前策略继续能拿多少分，给演员一个比较基准。堵车后它用路口的 4.375 分，换成下一步的最高估分就换了评价对象。","Actor–critic"]
      ]],
      ["这一步比平时好多少", [
        ["优势函数","$A^\\pi(s,a)=Q^\\pi(s,a)-V^\\pi(s)$。指定第一步走近道，此后照旧，平均比平时多 $4.75-4.375=0.375$ 分。单趟算出的 $\\hat A$ 仍可能为负。","Advantage function"],
        ["一步时序差分","$\\delta_t=R_t+\\gamma V(s_{t+1})-V(s_t)$ 比较这步实际奖励加未来估值与原先预期，终点价值取零。先堵后通，两步误差分别是 $-2.875$ 和 $3.625$。","One-step TD error"],
        ["广义优势估计","用 $\\hat A_t=\\delta_t+\\gamma\\lambda\\hat A_{t+1}$ 从终点往回算，终止后不再加。时间折扣 $\\gamma$ 取 0.8，后续误差保留比例 $\\lambda$ 取 0.5，第一步得到 $-2.875+0.4(3.625)=-1.425$。","Generalized advantage estimation (GAE)"],
        ["蒙特卡洛回报与偏差、方差","$\\lambda=0$ 只看一步，容易受下一站估值偏差影响。完整行程取 $\\lambda=1$，中间估值抵消，剩 $G_t-V(s_t)=4.4-4.375=0.025$。看得越远，也会带入更多后续运气。","Monte Carlo returns and the bias–variance trade-off"]
      ]],
      ["如何复用旧策略的记录", [
        ["动作概率比","$r=\\pi_{\\rm new}(a\\mid s)/\\pi_{\\rm old}(a\\mid s)$ 给同一状态下已选的动作重新加权。近道从 0.5 调到 0.7，若记录是近道，比值是 1.4，若是绕行则是 $0.3/0.5=0.6$。","Action probability ratio"],
        ["近端策略优化与代理目标","先把比值限制在区间里得到 $c=\\operatorname{clip}(r,1-\\epsilon,1+\\epsilon)$，再对每条记录取 $\\min(r\\hat A,c\\hat A)$。提高这批分数的平均值，间接改进策略。裁剪宽度 $\\epsilon=0.2$ 时，两个端点是 0.8 和 1.2。","Proximal policy optimization (PPO)"],
        ["裁剪方向与限制","正优势在上界外不再加分，负优势在下界外不再加分。$r=1.4$ 时，优势 3.625 得 4.35，优势 $-2.875$ 仍得 $-4.025$。别的记录还会改动参数，概率比依然能越界。","One-sided clipping and its limits"],
        ["组相对策略优化","对同一问题采样多个答案，用组内相对得分估计优势，可以省去独立评论家。$[2,4,6]$ 减均值得 $[-2,0,2]$。全同分就没有偏好信号。组均值包含本答案时，不能照搬固定基线的证明。","Group relative policy optimization (GRPO)"]
      ]]
    ]} />
  </>
}
