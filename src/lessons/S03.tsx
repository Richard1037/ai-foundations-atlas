import { useState } from 'react'
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit'

const orders = [[1, 4], [1, 6], [2, 8]]
const ids = ['甲', '乙', '丙']
const ink = 'var(--ink)', dim = 'var(--dim)', a = 'var(--a)', b = 'var(--b)', c = 'var(--c)', rule = 'var(--rule)'
const fmt = (v: number) => String(+v.toFixed(3)).replace('-', '−')

function Layout() {
  return <Figure label="三行两列的订单表与转置后的表共享六个存储位置。每个小格左上角标注元素编号。">
    <svg viewBox="0 0 340 209" width="100%" fontSize="13" textAnchor="middle" fill={ink} aria-hidden="true">
      <text x="72" y="15">原表 · 按订单读</text>
      <text x="246" y="15">转置 · 按特征读</text>
      <text x="72" y="45" fill={a}>重量</text><text x="119" y="45" fill={b}>路程</text>
      {ids.map((id,i)=><g key={id}>
        <text x="25" y={71+29*i}>{id}</text>
        <text x={206+47*i} y="45">{id}</text>
      </g>)}
      <text x="248" y="128" fill={dim}>同一组数，换个读法</text>
      <text x="170" y="157" fill={dim}>底层存储 · 从编号 0 开始</text>
      {orders.flat().map((v,n)=>{
        const i=Math.floor(n/2), j=n%2, col=j===0?a:b
        return [[51+47*j,52+29*i],[185+47*i,52+29*j],[11+54*n,167]].map(([x,y],k)=>
          <g key={n*3+k} transform={'translate('+x+' '+y+')'}>
            <rect width="42" height={k===2?33:26} rx="5" stroke={col} fill={col} fillOpacity=".08"/>
            <text x="8" y="11" fontSize="9" fill={dim}>{n}</text>
            <text x="24" y={k===2?23:19} fontSize="15" fill={col}>{v}</text>
          </g>)
      })}
    </svg>
  </Figure>
}

const pairPresets = [
  {name:'只测甲单', n:1, cross:true, w:2},
  {name:'三单混算', n:3, cross:true, w:2},
  {name:'全对也扣分？', n:3, cross:true, w:3},
  {name:'逐单核对', n:3, cross:false, w:3}
]

function Pairing() {
  const [selection, setSelection] = useState(pairPresets[1])
  const {n,cross,w}=selection
  const active=pairPresets.findIndex(p=>p.n===n && p.cross===cross && p.w===w)
  const data=orders.slice(0,n)
  const predicted=data.map(([x,d])=>x*w+d), actual=data.map(([x,d])=>3*x+d)
  const pairs=predicted.map((v,i)=>(cross?actual:[actual[i]]).map(t=>v-t))
  const mse=pairs.flat().reduce((s,x)=>s+x*x,0)/pairs.flat().length
  const right=predicted.reduce((s,v,i)=>s+(v-actual[i])**2,0)/n
  return <Lab title="一笔订单，究竟扣了几次分？">
    <Choices items={pairPresets.map(p=>p.name)} active={active} onSelect={i=>setSelection(pairPresets[i])}/>
    <Slider label="每公斤单价（元）" value={w} min={1} max={4} step={.5} onChange={value=>setSelection({...selection,w:value})}/>
    <p>预测 <M tex={'('+n+',1)'}/> 减实收 <M tex={'('+n+(cross?',)':',1)')}/>，得到 <M tex={'('+n+','+(cross?n:1)+')'}/>。</p>
    <Figure label="误差配对表。逐行看报价减掉了谁的实收，带叉的格子用了另一单的实收。">
      <svg viewBox={n===1?"0 0 330 76":"0 0 330 164"} width="100%" fill={ink} fontSize="14" textAnchor="middle" aria-hidden="true">
        <text x="44" y="19" fill={dim}>报价 ↓</text>
        {cross?actual.map((v,i)=><text key={i} x={126+i*77} y="19">{ids[i]}收 {v}</text>):<text x="203" y="19">减本单实收</text>}
        {pairs.map((row,i)=><g key={i} transform={'translate(0 '+(30+i*44)+')'}>
          <text x="44" y="24">{ids[i]}报 {predicted[i]}</text>
          {row.map((err,j)=>{
            const wrong=cross && i!==j
            const col=wrong?c:a
            const width=cross?70:224
            return <g key={j} transform={'translate('+(91+77*j)+' 0)'}>
              <rect width={width} height="37" rx="6" stroke={col} fill={col} fillOpacity=".09"/>
              <text x={width/2} y="24" fill={col}>{wrong?'× ':''}{cross?fmt(err):predicted[i]+' − '+actual[i]+' = '+fmt(err)}</text>
            </g>
          })}
        </g>)}
      </svg>
    </Figure>
    <div className="metrics">
      <span>误差数 {pairs.flat().length}</span><span>算出的均方误差 {fmt(mse)}</span><span>正确值 {fmt(right)}</span>
    </div>
    <p className="readout" aria-live="polite">{n===1?'只有一单时，即便形状写错，比较对象也只可能是甲。':!cross?'现在每单只扣自己的分了。试着把单价改回 2，看看能否对上手算的结果。':w===3?'对角线上全是零。把均值拉高的六个数，全都来自跨订单的比较。':'看第一行。甲的报价还和乙、丙的实收各比了一遍。'}</p>
  </Lab>
}

function train(mode:number, steps:number) {
  let w=2, memory=0
  const path=[w]
  const rows=Array.from({length:steps},()=>{
    const current=w
    const grads=orders.map(([x,d])=>2*x*(x*w+d-(3*x+d)))
    const first=(grads[0]+grads[1])/2, last=grads[2]
    const fresh=mode===1?(2*first+last)/3:mode===2?(first+last)/2:grads.reduce((s,g)=>s+g,0)/3
    const old=mode===3?memory:0
    memory=old+fresh
    w-=.1*memory
    path.push(w)
    return {current,old,fresh,used:memory,w}
  })
  return {path,last:rows[steps-1]}
}

const modes=['整批更新','按单数累积','两组平分','忘清旧梯度']

function Training() {
  const [mode,setMode]=useState(0)
  const [steps,setSteps]=useState(3)
  const {path,last}=train(mode,steps)
  const baseline=train(0,steps)
  const X=(n:number)=>33+27*n, Y=(w:number)=>15+(4-w)*70
  const curve=(values:number[])=>values.map((v,i)=>X(i)+','+Y(v)).join(' ')
  return <Lab title="同一批数据，拆开算还能走到同一个位置吗？">
    <Choices items={modes} active={steps===3?mode:-1} onSelect={i=>{setMode(i);setSteps(3)}}/>
    <Slider label="更新次数" min={1} max={10} step={1} value={steps} onChange={setSteps}/>
    <Figure label="横轴为更新次数，纵轴为每公斤单价。虚线是整批更新，圆点是当前方案。">
      <svg viewBox="0 0 332 208" width="100%" textAnchor="middle" fill={dim} fontSize="12" aria-hidden="true">
        {[2,2.5,3,3.5,4].map(v=><g key={v}>
          <path d={'M33 '+Y(v)+' h270'} stroke={v===3?b:rule} strokeWidth={v===3?1.8:1}/>
          <text x="17" y={Y(v)+4}>{v}</text>
        </g>)}
        {[0,2,4,6,8,10].map(i=><text key={i} x={X(i)} y="178">{i}</text>)}
        <text x="169" y="199">更新次数</text>
        <polyline points={curve(path)} fill="none" stroke={a} strokeWidth="2.5"/>
        <polyline points={curve(baseline.path)} fill="none" stroke={ink} strokeWidth="1.8" strokeDasharray="5 4"/>
        {path.map((v,i)=><circle key={i} cx={X(i)} cy={Y(v)} r={i===steps?5:3} fill={a}/>)}
      </svg>
    </Figure>
    <div className="metrics"><span>本次方案 · {modes[mode]}</span><span>单价 {fmt(last.w)}</span><span>整批 {fmt(baseline.last.w)}</span></div>
    <p>第 {steps} 步，单价从 {fmt(last.current)} 元出发。新算的梯度为 {fmt(last.fresh)}，上一步留下 {fmt(last.old)}，这次用 {fmt(last.used)} 更新。</p>
    <p className="readout" aria-live="polite">{[
      '每次只听这三单的意见。换成按单数累积，看看圆点会不会离开虚线。',
      '甲乙合计占三分之二，丙占三分之一。按这个比例相加，圆点就落在虚线上。',
      '丙一个人占了一半。这里它恰好让单价更快靠近 3，但三笔订单已经不再等权。',
      '把步数拨到 3。单价已经超过 3，新梯度想把它拉回来，旧梯度却把它推得更远。'
    ][mode]}</p>
  </Lab>
}

const shifts=[0,1000,-1000]
function Dispatch() {
  const [shift,setShift]=useState(0)
  const u=shift+1,v=shift
  const num=Math.exp(u), den=num+Math.exp(v)
  const naive=num/den
  const first=Math.exp(u-Math.max(u,v)), second=Math.exp(v-Math.max(u,v))
  const p=first/(first+second)
  return <Lab title="两个站点始终只差一分">
    <Choices items={['原分数','都加 1000','都减 1000']} active={shifts.indexOf(shift)} onSelect={i=>setShift(shifts[i])}/>
    <Slider label="同时平移多少分" value={shift} min={-1000} max={1000} step={1} onChange={setShift}/>
    <div className="metrics"><span>东站 {u}</span><span>西站 {v}</span></div>
    <table>
      <thead><tr><th>算法</th><th>东站概率</th></tr></thead>
      <tbody>
        <tr><td>直接算</td><td>{Number.isFinite(naive)?(100*naive).toFixed(2)+'%':den===0?'0 ÷ 0':'∞ ÷ ∞'}</td></tr>
        <tr><td>先减最大值</td><td>{(100*p).toFixed(2)}%</td></tr>
      </tbody>
    </table>
    <p className="readout" aria-live="polite">{den===0?'两个很小的正数都舍入成了零，分母也变成了零。':!Number.isFinite(den)?'指数太大，分子和分母都溢出了。':Math.abs(naive-p)>.00005?'接近零时，能保留的有效数字变少了。':'分差始终是 1，减去最高分后始终得到 0 和 −1。'}</p>
  </Lab>
}

export default function Lesson() {
  return <>
    <p>你给快递站写了个报价器。只试第一单，结果和手算一样。三单一起跑，却出了件怪事。</p>
    <blockquote>逐笔核对，三单全对。可程序算出的平均误差居然不为零。</blockquote>
    <p>哪里出了问题？我们先把账算一遍。这家店按路程和重量收费，每公里 1 元，每公斤的单价还要根据账单来估。先猜每公斤 2 元。</p>
    <table>
      <thead><tr><th>订单</th><th>公斤</th><th>公里</th><th>报价</th><th>实收</th></tr></thead>
      <tbody>{orders.map(([x,d],i)=><tr key={i}><td>{ids[i]}</td><td>{x}</td><td>{d}</td><td>{2*x+d}</td><td>{3*x+d}</td></tr>)}</tbody>
    </table>
    <p>报价减实收，三单分别差了 −1、−1、−2 元。为了让多收和少收的错误不能互相抵消，我们把差额平方，再取平均。这个数叫均方误差，越小越好。</p>
    <Eq tex="\frac{(-1)^2+(-1)^2+(-2)^2}{3}=2"/>
    <p>把单价改成 3，误差就该变成零。记住这两个答案。</p>

    <h2>三十万笔订单，还要一笔一笔算吗？</h2>
    <p>当然可以。不过每笔都要做同样的乘法和加法。假如把重量拎出一整列，整列乘以单价，再加上路程那一列呢？</p>
    <p>下面每对方括号装着一整列数，也叫列向量（column vector）。从上到下依次是甲、乙、丙。括号外面的 2 乘到每一行，再把同一行的数加起来。</p>
    <Eq tex="2\begin{bmatrix}1\\1\\2\end{bmatrix}+\begin{bmatrix}4\\6\\8\end{bmatrix}=\begin{bmatrix}6\\8\\12\end{bmatrix}"/>
    <p>这样组织计算叫<strong>向量化</strong>（vectorization）。交给 NumPy 一次处理一组数，逐项运算就能在底层循环里完成，省下许多次 Python 解释执行的开销。一次送进去的这组订单叫一批（batch）。</p>
    <p>不过，要让一整列重量恰好加上对应的路程，计算机得知道哪些数属于同一单。原表只取重量和路程两列，有三行两列，我们说它的<strong>形状</strong>（shape）是 <M tex="(3,2)"/>。</p>
    <p>把行和列互换叫<strong>转置</strong>（transpose）。下面两张小表里，大字是数值，左上角的小字是它在底下那排存储格里的编号。找找路程为 6 的那一格。把行列互换以后，它的编号变了吗？</p>
    <Layout/>
    <p>假设这六个数按行连续存放。原表里向右挪一列，编号加 1，向下挪一行，编号加 2。现在把两个方向的走法换一下，第一列就成了第一行。编号 3 里仍然存着 6。</p>
    <p>沿着行或列这样的一个方向走，我们就说沿一个轴（axis）走。沿某个轴走一步，存储位置要挪多远，这就是<strong>步幅</strong>（stride）。只换形状和步幅，就能读出转置后的表。这种共享底层数据的读法叫视图（view）。通过可写视图把 6 改成 7，原表也跟着变。</p>
    <p>把行号、列号分别记成 <M tex="i,j" />，都从 0 开始。原表要跳过 i 整行，再向右走 j 格。例如第二行的第二项 6，原表与转置表都能在编号 3 找到它。再用第一行第二项 4 核对一遍，转置后它跑到了第二行第一项。</p>
    <Eq tex="\begin{aligned}\text{原表编号}&=2i+j\\\text{转置后编号}&=i+2j\end{aligned}" />
    <p>原来 (0,1) 对应编号 1，转置后 (1,0) 仍对应编号 1。元素没搬家，只是读法变了。</p>
    <details>
      <summary>两个工具查同一张表，为什么报的步幅不一样？</summary>
      <p>稍后我们会用到另一个常用来训练模型的工具 PyTorch。假设每个数用 4 字节保存。NumPy 按字节计，原表步幅是 <M tex="(8,4)"/>。PyTorch 按元素计，对应 <M tex="(2,1)"/>。转置后分别变成 <M tex="(4,8)"/> 和 <M tex="(1,2)"/>。如果接下来要求按新表逐行连续存放，才可能需要把数据重新排一遍。</p>
    </details>

    <h2>报价全对，扣的究竟是谁的分？</h2>
    <p>三笔报价放在三行一列的表里。实收从账单里取出，得到一维数组。两者的形状分别是 <M tex="(3,1)"/> 和 <M tex="(3,)"/>。前一个读作「三行一列」。后一个读作「长度为三的一维数组」，逗号后留空表示只有一个轴，和三行一列的表有区别。</p>
    <p>碰到形状不同的数组，NumPy 会从最右边开始对齐。长度相同就逐个配对，某边长度为 1 就反复使用那一个位置。缺少的轴也当作长度 1。这个规则叫<strong>广播</strong>（broadcasting）。两边长度不同又都大于 1，才会在这个轴上报错。</p>
    <p>所以一维实收对齐后像一行。每行报价都要减掉这一整行的实收！下面每行固定一笔报价，混算时每列对应一笔实收，叉号标出错配。先试一单，再让三单都报对。你觉得还能剩下几个非零的数？</p>
    <Pairing/>
    <p>拿甲单来说，报价是 7 元，减去丙单的 14 元，一个毫不相干的比较就贡献了 49。把实收也排成一列，或者把两边都整理成同样的一维数组，这六个多余的比较就消失了。</p>
    <p>报价都对时，三单各收 7、9、14 元。混算后九个格子中只有对角线上的三个零该留下。其余六个差额成对出现，这也解释了面板上那个奇怪的平均数。</p>
    <Eq tex="\frac{2(2^2+7^2+5^2)}{9}=\frac{156}9\approx17.33" />
    <p>以后检查这类结果时，除了看最后的平均值，还可以先问一句，<strong>取平均之前，每笔订单恰好对应一个误差吗？</strong></p>

    <h2>换成一大本账，怎么让程序自己调价？</h2>
    <p>刚才一眼就能猜出单价。要是订单里有折扣、补贴，可能没有一个数字能把所有账都算对。先试着降低均方误差。</p>
    <p>用 <M tex="w"/> 表示单价。甲和乙都重一公斤，单价少 1 元，报价就少 1 元。丙重两公斤，同样的单价偏差会被放大两倍。把均方误差记作 <M tex="L(w)" />，读作「单价为 w 时的损失」。三单的偏差各自平方，丙单的两倍就变成四倍。取平均得到</p>
    <Eq tex="L(w)=\frac{1+1+4}{3}(w-3)^2=2(w-3)^2"/>
    <p>单价从 2 往上挪一点，损失降得有多快？先加 0.1 元，损失从 2 降到 1.62。用损失的变化除以单价的变化，得到 <M tex="(1.62-2)/0.1=-3.8" />。再试试只加 0.01 元，得到 −3.98。</p>
    <p>如果把试探的距离不断缩小，刚才的比值会越来越接近 −4。这个极限叫<strong>导数</strong>（derivative），描述的是单价刚开始变动时，损失变得有多快。只有一个可调参数时，它也就是我们要用的<strong>梯度</strong>（gradient）。</p>
      <p>把单价的改变量记作 <M tex="h" />。从新损失里减去原损失，展开平方，再除以这次改动的大小。</p>
      <Eq tex="\frac{L(w+h)-L(w)}{h}=4(w-3)+2h"/>
      <p>当 h 趋近于零，最后一项也趋近于零。留下 <M tex="4(w-3)" />，代入 2 就是 −4。</p>
    <p>负号告诉我们，单价稍微增加一点有用。先取梯度的十分之一，沿反方向调一次。控制步长的 0.1 叫学习率。</p>
    <Eq tex="2-0.1\times(-4)=2.4"/>
    <p>像 PyTorch 这样的训练工具，把一批数按一个或多个轴排好，放进叫作<strong>张量</strong>（tensor）的容器里。刚才的一列重量和三行两列的订单表都可以这样存。给单价打开梯度跟踪，从它算出报价和损失，这一趟叫前向计算（forward pass）。框架记下沿途的运算，从损失往回推，就能算出刚才的 −4。这一趟叫反向传播（backward pass）。</p>
    <p>接着让负责调价的优化器（optimizer）走一步，单价到了 2.4。下一步还用 −4 吗？代入新单价一算，现在的梯度是 −2.4。前一次的意见已经过时了。</p>
    <p>这里有个容易漏掉的细节。PyTorch 默认会把反向传播得到的梯度<strong>加到</strong>参数已有的梯度上。清梯度、算报价、算损失、反向传播、更新参数。重复这五步，就有了一个训练循环（training loop）。</p>
    <p>顺着上排从左向右读，看看这次的损失从哪来。再沿下排往回走，注意哪一步才真的改了单价。</p>
    <Figure label="前向从单价 2 算出报价 6、8、12 和损失 2。反向算出梯度负四。更新时单价才变成 2.4。">
      <svg viewBox="0 0 308 133" fontSize="14" textAnchor="middle" fill={ink} aria-hidden="true">
        <path d="M47 43H263V95H47" stroke={dim} fill="none" strokeDasharray="4 3"/>
        {['单价 2','报价 6、8、12','损失 2','往回算','梯度 −4','更新到 2.4'].map((v,i)=>{
          const x=[46,154,262,262,154,46][i],y=i<3?43:95;
          return <g key={v}><rect x={x-(x===154?50:41)} y={y-17} width={x===154?100:82} height="34" rx="6" fill="var(--paper)" stroke={i<3?a:b}/><text x={x} y={y+5}>{v}</text></g>
        })}
        <text x="154" y="16">前向 →</text><text x="154" y="129">← 反向与更新</text>
        <path d="M257 67l5 6 5-6" fill="none" stroke={ink} strokeWidth="2"/>
      </svg>
    </Figure>

    <h2>既然旧的要清掉，为什么还要允许相加？</h2>
    <p>假设设备一次只装得下两笔订单。先算甲乙，再算丙，中间保持单价不动。单价取 2 时，甲乙各自的平方误差是 <M tex="(w-3)^2"/>，平均梯度为 −2。丙的平方误差是甲的四倍，梯度就成了 −8。</p>
    <p>直接把两个数平均，得到 −5。可刚才明明是 −4。想一想，甲和乙分走一半，丙单独拿走另一半，公平吗？</p>
    <p>每根长条代表这一步的全部发言权。上面两组平分，下面三单平分。盯着最右边的丙单，它的意见偏偏最强，哪种分法会让它把平均值拉得更远？</p>
    <Figure label="按组平分时甲乙各占四分之一，丙占一半，平均梯度负五。按订单平分时三单各占三分之一，平均梯度负四。">
      <svg viewBox="0 0 300 108" aria-hidden="true" fill={ink} fontSize="14" textAnchor="middle">
        {[[.25,.25,.5],[1/3,1/3,1/3]].map((shares,i) => <g key={i} transform={'translate(0 '+(18+52*i)+')'}>
          <text x="12" textAnchor="start">{i ? '按单平分' : '按组平分'}</text>
          <text x="288" textAnchor="end">平均梯度 {i ? '−4' : '−5'}</text>
          {shares.map((w,j) => <g key={j} transform={'translate('+(12+276*shares.slice(0,j).reduce((s,v)=>s+v,0))+',6)'}>
            <rect width={276*w-2} height="24" fill={j===2?b:a} opacity=".18" rx="3"/>
            <text x={138*w-1} y="17">{ids[j]} {i ? '1/3' : j===2 ? '1/2' : '1/4'}</text>
          </g>)}
        </g>)}
      </svg>
    </Figure>
    <Eq tex="\frac23(-2)+\frac13(-8)=-4"/>
    <p>把每一组的平均损失先乘上这组占总单数的比例，分别反向传播，等两组都算完再更新一次。这就是这里需要的<strong>梯度累积</strong>（gradient accumulation）。组间留着，更新完再清。</p>
    <p>下图横轴是更新次数，纵轴是每公斤单价，水平线标着 3 元。虚线是三单一起算的结果，圆点是你选的方案。每个按钮都从 2 元起跑三步。先猜猜，哪一种会在第二步就越过 3？</p>
    <Training/>
    <p>忘了清梯度，第二步用的就是 <M tex="-4-2.4=-6.4"/>，单价一下到了 3.04。只看这一步，甚至比正常训练更准。再多走一步，你就能看出问题。</p>
    <details>
      <summary>分组累积一定等价于整批更新吗？</summary>
      <p>这次能对上，是因为每单独立算分，期间参数没变，最后只更新一次。如果先用同组订单的平均重量来修正每单价格，分组本身就会改变预测。即使按单数加权，结果也未必相同。</p>
    </details>

    <h2>两个站点各加一千分，派单概率会变吗？</h2>
    <p>报价算好了，这笔订单该派给东站还是西站？假设系统给东站打 1 分，西站打 0 分。我们希望得分高的站更有机会接单，又希望低分站也有机会。可以像 0.1 那样，用分数作 e 的指数，变成正数，再看各自占总和的比例。这个方法叫 softmax。用 <M tex="p_{\rm E}" /> 记东站接单的概率，下标 E 取自 east。</p>
    <p>把各站分数记成 <M tex="s_j"/>，下标 j 给站点编号。要找第 i 站被选中的概率 <M tex="p_i"/>，就让它的那一份除以所有站的总份数。</p>
    <Eq tex="p_i=\frac{e^{s_i}}{\sum_j e^{s_j}}" />
    <Eq tex="p_{\rm E}=\frac{e^1}{e^1+e^0}\approx73.1\%"/>
    <p>现在给两个站各加 1000 分。分子分母同时多了一个相同的因子，约掉就行，概率应该不变。计算机存数的范围却有限。如果算出的数大到装不下，就叫溢出（overflow），表里的 ∞ 读作「无穷大」。下面两行都在算东站的概率，试试同时加分和同时减分，哪一行还能给出同样的结果？</p>
    <Dispatch/>
    <p>浏览器在这里用双精度浮点数，也就是用 64 位近似存一个数。加分后，两项都太大了。一起减分时，又可能小到都被当成零。这两种情况下，直接相除都算不出概率。</p>
    <p>既然同时平移不影响答案，我们可以先减去这一单的最高分。这样最大的指数项恰好为 1，分母至少为 1，又不会有哪一项大得装不下。</p>
    <Eq tex="\frac{e^{1001-1001}}{e^0+e^{1000-1001}}=\frac1{1+e^{-1}}"/>
    <p>要是一次处理三笔订单，别忘了沿每行的站点方向找最大值，保留成三行一列。现在广播恰好帮了忙，每单都能减去自己的最高分。</p>
    <blockquote>Gradients accumulate across backward passes.</blockquote>
    <p>这里的 accumulate 是“累加”。看到这句话时，想想分两组算同一次更新，和把上一次更新的意见也留着，差别就清楚了。</p>
    <Summary groups={[
      ["先把数据排对", [
        ["张量、轴与形状","张量把数按多个方向排好，每个方向是一条轴，形状依次列出各轴长度。$(n,1)$ 是一列，$(n,)$ 只有一条轴，两者运算规则不同。","Tensor · Axis · Shape"],
        ["向量化","把许多样本的同一种运算写成整列或整表运算。逐元素相加要保持样本配对，矩阵乘法则沿约定的公共轴求和。","Vectorization"],
        ["转置、视图与步幅","转置交换轴。视图共享底层存储，步幅说明沿一条轴走一步跨多远。NumPy 按字节报步幅，PyTorch 按元素报，转置后数据未必连续。","Transpose · View · Stride"],
        ["广播","从最右轴对齐，同一位置长度相等或一方为 1 才兼容，缺轴按 1 算。$(n,1)-(n,)$ 会得到 $n$ 行 $n$ 列，每笔预测都和所有目标配对。","Broadcasting"],
        ["归约与配对检查","求和或平均会把一组数汇成一个。先看归约前的误差形状，每个目标应只配一个预测。最终得到一个标量，并不能证明配对正确。","Reduction · Shape check"]
      ]],
      ["从损失到更新", [
        ["小批量与前向计算","一次取一组样本，按当前参数从输入算到预测，再算这组的平均损失。只用一小批估计整体方向会引入波动。","Mini-batch · Forward pass"],
        ["导数与梯度","导数衡量参数稍变时损失变多快。多个参数各自的变化率组成梯度。若 $L=2(w-3)^2$，在 $w=2$ 处导数是 $-4$。","Derivative · Gradient"],
        ["自动微分与反向传播","前向记录计算之间的依赖，反向从损失出发，按链式法则沿途乘局部导数、把多条路径的贡献相加，得到各参数的梯度。","Automatic differentiation · Backpropagation"],
        ["优化器与学习率","优化器按梯度改参数。普通梯度下降用正的学习率 $\\eta$ 控制步长，$w'=w-\\eta L'(w)$。算梯度和真正修改权重是两步。","Optimizer · Learning rate"],
        ["梯度累积与清零","反向传播会把梯度加到已有值上。开始一次独立更新前先清零。若分组累积，各组平均梯度按样本数加权，全部算完只更新一次。","Gradient accumulation · Reset"],
        ["整批等价条件","每个样本独立计分，分组期间参数不变，才能按上述权重还原整批平均。若一组中其他样本会改变本样本的输出，就要重新核对。","Full-batch equivalence"]
      ]],
      ["把分数换成概率", [
        ["归一化指数函数","同一样本各选项的分数 $s_i$ 变成概率 $p_i=e^{s_i}/\\sum_j e^{s_j}$，总和是 1。所有分数同加一个常数，概率不变。","Softmax"],
        ["浮点溢出与稳定计算","浮点数能表示的范围有限。每行先减去本行最大分数 $m$，再算指数，最大一项只到 1。要算对数和，再把移走的 $m$ 加回来。","Overflow · Log-sum-exp"]
      ]]
    ]} />
  </>
}
