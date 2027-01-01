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
  return <Lab title="第一次堵车，该不该算上第二次送达？">
    <Choices items={['只看一步','保留一半','看到送达','评论家低估']} active={runs.findIndex(([x,y])=>x===l&&y===v)} onSelect={i=>set(runs[i])}/>
    <Slider label="后续误差的保留系数 λ" min={0} max={1} step={.05} value={l} onChange={x=>set([x,v])}/>
    <Slider label="评论家对路口的估分" min={0} max={8} step={.125} value={v} onChange={y=>set([l,y])}/>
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

    <h2>先分清是谁在掷硬币</h2>
    <p>旋钮现在停在正中间，机器人选近道的概率是 0.5。选了近道以后，门禁恰好也有一半概率打开。看图时，从左往右把两次选择分开。哪一个概率是你能改的？</p>
    <Outcomes/>
    <p>我们能调整的是机器人在某个状态下选动作的概率。把这个分布叫策略，记作 <M tex="\pi_\theta(a\mid s)"/>。其中 <M tex="\theta"/> 是旋钮位置。门禁是否打开由环境决定，不能拿它当作机器人自己选的动作。</p>
    <p>先算一下当前策略从路口出发平均能得几分。送到的两种情况直接计分，堵车后还要按同样的策略继续。这个平均分记作 <M tex="V"/>。</p>
    <Eq tex="V=\tfrac12(4)+\tfrac14(8)+\tfrac14(-2+0.8V)"/>
    <p>解出来是 4.375。上一节最优策略能拿 5 分，这里还有一半机会绕行，所以低一点。堵车这一次如果算上未来，参考分就是 <M tex="-2+0.8(4.375)=1.5"/>。</p>

    <h2>抽到的是一条路，怎么对它求导？</h2>
    <p>先把回到路口以后的策略固定住，只动眼前这一次选择。走近道的平均参考分是 <M tex="(8+1.5)/2=4.75"/>，绕行是 4。把这次走近道的概率记作 <M tex="p"/>，平均分就很好写了。</p>
    <Eq tex="F(p)=4.75p+4(1-p)"/>
    <p>概率每增加 0.01，平均分就多 0.0075。这里能直接算，是因为两边的结果全知道。实际跑一次，只能看见选中的那条路。能不能把刚才的导数也写成某个量的平均值，让机器人用走过的路来估计？</p>
    <p>先让旋钮能随意转，概率却始终在 0 和 1 之间。取 <M tex="p=1/(1+e^{-\theta})"/>，旋钮在零时恰好各选一半。对一个正概率取对数再求导，会多出一个概率作分母。把它乘回去，就得到</p>
    <Eq tex="\nabla_\theta\pi=\pi\,\nabla_\theta\log\pi"/>
    <p>这个看似绕远的变形很有用。平均分对参数求导后，每项里本来是概率的导数。现在露出了一个概率，正好可以用来抽样。用 <M tex="q_a"/> 表示选中动作后能拿到的平均参考分。</p>
    <Eq tex="\nabla_\theta F=\sum_a\pi_a q_a\nabla_\theta\log\pi_a"/>
    <p>这就是策略梯度（policy gradient）的关键。抽到哪个动作，就拿这次的分数乘那个动作的对数概率导数。我们要提高平均分，所以沿着这个信号的方向调。</p>
    <p>对上面的概率函数求导，选近道时，对数导数是 <M tex="1-p"/>，绕行时是 <M tex="-p"/>。现在两者分别是 0.5 和 −0.5。三种经历给出的信号依次是 4、0.75、−2。按图里的概率加权，得到 0.1875。直接对刚才的平均分求导，也得到 <M tex="0.75p(1-p)=0.1875"/>。</p>
    <details>
      <summary>同一个旋钮在后面还要用，整趟的梯度也是这个数吗？</summary>
      <p>这里只算了第一次选择的贡献。把整条轨迹的概率写成连乘，对数就把各次选择拆成了和。环境规则不随旋钮变化，留下的是各次动作的对数导数。每次乘从那时起的回报，再按到达时刻折现，最后相加。</p>
      <p>这里每次有四分之一机会回到路口，还要打八折，下一次的平均贡献是上一次的 0.2 倍。把等比级数加起来，整趟起点价值的导数是 <M tex="0.1875/(1-0.2)=0.234375"/>。</p>
    </details>

    <h2>堵车了，为什么还鼓励走近道？</h2>
    <p>问题就在那个 0.75。明明堵了，参考分还有 1.5，是正数。按刚才的算法，这一次仍在鼓励走近道。把几次结果平均当然能算对方向，可单次的信号未免太飘了。</p>
    <p>试试每次都减去同一个参考分，叫基线（baseline）。这里近道和绕行各占一半，对数导数正好相反。减同一个数，一边少掉的恰好由另一边补上。</p>
    <Eq tex="\sum_a\pi_a\nabla\log\pi_a=\nabla\sum_a\pi_a=0"/>
    <p>所以基线可以看当前状态，只要对不同动作一视同仁，计算这项梯度时把它看作常数，平均方向就不会变。要是为每个动作都减掉它自己的期望分，连想学的差别也一起减没了。</p>
    <p>下面每行是一种经历。点在零的右边表示鼓励近道，左边表示减少近道。虚线是按出现概率算的平均信号。方差衡量这些点离平均值有多散。试着减掉 4.375，然后故意把基线估低。</p>
    <Variance/>
    <p>减去状态价值后，堵车的参考分比预期少 2.875，终于给出了负信号。方差也从约 6.11 降到 1.32。换个问题，状态价值未必是方差最小的基线，但它给了我们一个很自然的比较对象。</p>

    <h2>这次堵车，下一次却送到了</h2>
    <p>让一个模型负责选动作，叫演员（actor）。再让另一个模型估计按当前策略走通常能拿几分，叫评论家（critic）。评论家可以用时序差分学习。这里估的是当前策略的价值，下一步用它自己的估分，不再挑动作里的最大值。演员关心的是，选这个动作比平时好多少。这份期望差叫优势（advantage）。</p>
    <Eq tex="A^\pi(s,a)=Q^\pi(s,a)-V^\pi(s)"/>
    <p>近道的真实优势是 <M tex="4.75-4.375=0.375"/>。可一次经历给出的只是估计。假设先堵车，第二次走近道送达。用这一步的奖励加折现后的下一站估分，减去当前估分，得到时序差分误差 <M tex="\delta_t"/>。第一步是 <M tex="-2+0.8(4.375)-4.375=-2.875"/>。第二步已经结束，误差是 <M tex="8-4.375=3.625"/>。</p>
    <p>把第二步的误差打八折带回来，第一步的估计就成了 0.025。也可以只带回一部分。用 <M tex="\lambda"/> 控制保留比例，每往后多看一步，就再乘一次折扣和这个比例。</p>
    <Eq tex="\hat A_t=\delta_t+\gamma\lambda\delta_{t+1}+(\gamma\lambda)^2\delta_{t+2}+\cdots"/>
    <p>这叫广义优势估计（GAE）。下面最后一列是每步对第一步的贡献。先猜猜，如果评论家低估了路口的价值，同一趟经历会显得更好还是更差？</p>
    <Trace/>
    <p>只看一步，更依赖评论家对下一站的判断。看到送达，减少了对中间估值的依赖，却把后面几次开门的运气也带了进来。这就是选择保留比例时要权衡的两件事。</p>

    <h2>一次好运，值得把概率推多远？</h2>
    <p>机器人跑一趟很费时间，想用同一批经历多练几次。可记录是旧策略收集的，旋钮已经动过了。先算新旧策略对当时那个动作给出的概率比。</p>
    <Eq tex="r=\frac{\pi_{\rm new}(a\mid s)}{\pi_{\rm old}(a\mid s)}"/>
    <p>旧策略有一半概率选近道，新策略改成 0.7，比值就是 1.4。把旧样本的优势乘上这个比值，相当于在这个状态下按新动作概率重新加权。要是优势为正，一味提高比值就能让这项得分越来越高。</p>
    <p>近端策略优化（PPO）给这种好处加了一道限制。取裁剪宽度 <M tex="\epsilon=0.2"/>。把比值夹到 0.8 和 1.2 之间，再乘优势，最后和原来的得分取较小者。这是一个用来代替直接优化长期回报的代理目标，我们希望把它提高。</p>
    <Eq tex="\min\{r\hat A,\;\operatorname{clip}(r,1-\epsilon,1+\epsilon)\hat A\}"/>
    <p>横轴是概率比，纵轴是这条记录贡献的得分。色带是裁剪区间，虚线是原目标，实线是取小之后的目标。好与差分别取送达和堵车的一步误差。换成负优势，平台会跑到哪一侧？</p>
    <Clip/>
    <p>正优势时，比值超过 1.2 就不再多得分。负优势时，比值低于 0.8 才不再多得分。方向走反了，损失仍然算数。注意，别的样本也会改变同一批参数，裁剪并没有强制概率比留在色带里。</p>
    <blockquote>Clipping removes the incentive to move further in the improving direction.</blockquote>
    <p>incentive 指继续这么做能得到的好处。看图里那段水平线，沿它再走一点，这个样本也不会给出额外奖励。</p>
    <Summary problem="一次成功可能只是运气，但机器人每次只能观察选中的那条路。" method="用对数概率导数估计更新方向，减去基线，结合多步误差估计优势，再用裁剪目标限制单条记录的激励。" limit="基线不合适会增大方差，长轨迹会带入后面的运气。PPO 裁剪也不保证实际更新幅度。" transfer="若记录里选的是绕行，新策略把近道概率从 0.5 调到 0.7，这条记录的概率比是多少？"/>
  </>
}
