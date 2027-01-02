import { useState } from 'react'
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit'

const ink='var(--ink)', dim='var(--dim)', a='var(--a)', b='var(--b)', c='var(--c)', grid='var(--rule)'
const num=(x:number)=>String(+x.toFixed(3)).replace('-','−')
const contrasts=[-2,-1,1,2]

function Cascade() {
  const stages=[0,1,2,3,4]
  return <Figure label="同一条亮痕，连续四次乘以零点五、一或二。条高用同一尺度表示对比度。">
    <svg width="100%" viewBox="0 0 342 224" fill={ink} textAnchor="middle" fontSize="12" aria-hidden="true">
      {stages.map(i=><text key={i} x={83+i*56} y="16" fill={dim}>{i?'第 '+i+' 层':'输入'}</text>)}
      {[.5,1,2].map((scale,j)=>{
        const col=[a,b,c][j]
        return <g key={scale} transform={'translate(0 '+(75+j*70)+')'}>
          <text x="25" y="-6" fill={col}>× {scale}</text>
          <path d="M52 0H335" stroke={grid}/>
          {stages.map(i=>{
            const v=scale**i
            return <g key={i} transform={'translate('+(83+i*56)+' 0)'}>
              <rect x="-16" y={-v*2.65} width="32" height={v*2.65} fill={col}/>
              <text y="-46" fill={ink}>{v}</text>
            </g>
          })}
        </g>
      })}
    </svg>
  </Figure>
}

const offsets=[0,-1.5,-3,3]
function Gate() {
  const [bias,setBias]=useState(0)
  const values=contrasts.map(x=>Math.max(0,x+bias))
  const count=values.filter(v=>v>0).length
  const before=contrasts.map(x=>x+bias)
  const meanSquare=(row:number[])=>row.reduce((s,v)=>s+v*v,0)/row.length
  const original=meanSquare(before), passed=meanSquare(values)
  return <Lab title="四块样品，有几块还能传回梯度？">
    <Choices items={['不偏移','只留最亮','全部关掉','全部通过']} active={offsets.indexOf(bias)} onSelect={i=>setBias(offsets[i])}/>
    <Slider label="加在输入上的偏置" min={-3} max={3} step={.5} value={bias} onChange={setBias}/>
    <Figure label={'原读数为负二、负一、一、二。偏置后输入为 '+before.join('、')+'，输出为 '+values.join('、')+'。输出保留了输入平均平方的 '+num(100*passed/original)+'%。'}>
      <svg viewBox="0 0 342 253" width="100%" fill={ink} fontSize="14" textAnchor="middle" aria-hidden="true">
        <text x="26" y="16" fill={dim}>原值</text>
        {[-5,-3,-1,0,1,3,5].map(x=><g key={x}>
          <text x={190+x*27} y="16" fill={dim}>{x}</text>
          <path d={'M'+(190+x*27)+' 22v136'} stroke={x===0?dim:grid}/>
        </g>)}
        {contrasts.map((x,i)=>{
          const u=x+bias, left=190+27*u, right=190+27*values[i]
          return <g key={i} transform={'translate(0 '+(40+i*34)+')'}>
            <text x="26" y="4">{x}</text>
            <path d={'M55 0H325'} stroke={grid}/>
            <path d={'M'+left+' 0 H'+right} stroke={c} strokeWidth="2" strokeDasharray="3 3"/>
            <circle cx={left} cy="0" r="8" fill="none" stroke={a} strokeWidth="2"/>
            <circle cx={right} cy="0" r="4" fill={b}/>
          </g>
        })}
        <text x="185" y="179" fill={dim}>空心圈为输入，实心点为输出</text>
        {[original,passed].map((v,i)=><g key={i} transform={'translate(0 '+(204+31*i)+')'}>
          <text x="11" y="5" textAnchor="start">{i?'输出':'输入'}平均平方</text>
          <rect x="110" y="-7" width="159" height="14" rx="4" fill={grid}/>
          {v>0&&<rect x="110" y="-7" width={159*v/original} height="14" rx="4" fill={i?b:a}/>}
          <text x="336" y="5" textAnchor="end">{num(v)}</text>
        </g>)}
      </svg>
    </Figure>
    <p className="readout" aria-live="polite">平均平方留下了 {num(100*passed/original)}%。局部导数为 1 的有 {count} 个，另 {4-count} 个为 0。{!count?'这四块样品都没法通过这一单元更新前面的权重。':count===4?'这批样品都在正半轴上，经过这一层只多了同一个偏移量。':'负值都落在零点，正值原样保留。'}</p>
  </Lab>
}

const configs=[
  {label:'线性 · Xavier',relu:false,s:1},
  {label:'ReLU · Xavier',relu:true,s:1},
  {label:'ReLU · He',relu:true,s:2},
  {label:'ReLU · 方差偏大',relu:true,s:4}
]

function Depth() {
  const [setup,setSetup]=useState(configs[1])
  const [depth,setDepth]=useState(20)
  const {relu,s}=setup
  const active=configs.findIndex(v=>depth===20&&v.relu===relu&&v.s===s)
  const factor=Math.sqrt(s/(relu?2:1)), end=factor**depth
  const X=(x:number)=>49+x*8.5,Y=(e:number)=>115-e*9.5
  return <Lab title="二十层后，还剩下多少信号？">
    <Choices items={configs.map(v=>v.label)} active={active} onSelect={i=>{setSetup(configs[i]);setDepth(20)}}/>
    <Slider label="输入数 × 权重方差" min={.5} max={4} step={.1} value={s} onChange={v=>setSetup({...setup,s:v})}/>
    <Slider label="层数" min={1} max={32} step={1} value={depth} onChange={setDepth}/>
    <Figure label={(relu?'ReLU':'线性')+'，每层均方根乘 '+factor.toFixed(3)+'，起点是 1，第 '+depth+' 层估计值为 '+end.toPrecision(4)+'。'}>
      <svg viewBox="0 0 342 246" width="100%" fill={dim} fontSize="12" textAnchor="middle" aria-hidden="true">
        {[-10,-5,0,5,10].map(e=><g key={e}>
          <path d={'M49 '+Y(e)+'H321'} stroke={e===0?b:grid} strokeDasharray={e===0?'4 4':undefined}/>
          <text x="42" y={Y(e)+4} textAnchor="end">{e===0?'1':'10'}{e!==0&&<tspan dy="-5" fontSize="10">{num(e)}</tspan>}</text>
        </g>)}
        {[0,8,16,24,32].map(i=><g key={i}>
          <path d={'M'+X(i)+' 20V210'} stroke={grid}/>
          <text x={X(i)} y="230">{i}</text>
        </g>)}
        <path d={'M49 115 L'+X(depth)+' '+Y(Math.log10(end))} stroke={a} strokeWidth="2.7" fill="none"/>
        <circle cx={X(depth)} cy={Y(Math.log10(end))} r="5" fill={a}/>
      </svg>
    </Figure>
    <div className="metrics"><span>{relu?'ReLU':'线性'} · 权重标准差 {Math.sqrt(s/64).toFixed(4)}</span><span>每层乘 {factor.toFixed(3)}</span></div>
    <p className="readout" aria-live="polite">第 {depth} 层，均方根约为 <M tex={end.toPrecision(4).replace(/e([+-]?\d+)/,'\\times 10^{$1}')}/>。{factor===1?'在这个估算里，信号大小保持不变。':factor>1?'层数越多，放大越明显。':'越往后，最后一层接收到的信号越微弱。'}</p>
  </Lab>
}

const norms=[
  {label:'同批较亮',mode:0,shift:2},
  {label:'同批较暗',mode:0,shift:-2},
  {label:'换成层归一化',mode:1,shift:-2},
  {label:'推理时的批归一化',mode:2,shift:-2}
]
const modeNames=['训练时的批归一化','层归一化','推理时的批归一化']

function Normalize() {
  const [setup,setSetup]=useState(norms[0])
  const {shift,mode}=setup
  const data=[[1,2,3],[1+shift,2+shift,3+shift]]
  const selected=mode===0?data.map(row=>row[1]):mode===1?data[0]:[]
  const mean=mode===2?3:selected.reduce((s,x)=>s+x,0)/selected.length
  const variance=mode===2?1:selected.reduce((s,x)=>s+(x-mean)**2,0)/selected.length
  const output=(2-mean)/Math.sqrt(variance+1e-5)
  return <Lab title="同一张照片，只换旁边那张">
    <Choices items={norms.map(v=>v.label)} active={norms.findIndex(v=>v.mode===mode&&v.shift===shift)} onSelect={i=>setSetup(norms[i])}/>
    <Slider label="乙相对甲的亮度偏移" min={-4} max={4} step={.5} value={shift} onChange={v=>setSetup({...setup,shift:v})}/>
    <p>{modeNames[mode]} · {mode===2?'使用保存的统计量，不从表中现算。':'有底色的格子一起算平均值和方差。'}</p>
    <table>
      <thead><tr><th>照片</th><th>左</th><th>中</th><th>右</th></tr></thead>
      <tbody>{data.map((row,i)=><tr key={i}>
        <th>{i?'乙':'甲'}</th>
        {row.map((x,j)=>{
          const used=mode===0?j===1:mode===1&&i===0
          return <td key={j} style={{background:used?'color-mix(in srgb,var(--a) 16%,transparent)':undefined,color:i===0&&j===1?b:ink}}>{x}</td>
        })}
      </tr>)}</tbody>
    </table>
    <div className="metrics"><span>均值 {num(mean)}</span><span>方差 {num(variance)}</span><span>甲中间的输出 {num(output)}</span></div>
    <p className="readout" aria-live="polite">{mode===2?'均值 3 和方差 1 已经固定，乙换成谁都不影响甲。':mode===1?'甲自己的三个值均值为 2，中间恰好等于均值。':!shift?'两张照片的中间值相同。分母里有个很小的正数，所以仍然可以计算。':shift>0?'甲的 2 低于这批的平均值，输出为负。':'甲没变，却高于这批的平均值，输出变成了正数。'}</p>
  </Lab>
}

export default function Lesson() {
  return <>
    <p>工厂想用相机挑出有划痕的金属片。照片要经过二十道计算，每一道接收上一道的读数，再把新读数交给下一道。这样的一道计算就是网络里的一层。奇怪的是，第一层还能清楚地区分亮痕和背景，到了最后一层，读数几乎全是零。</p>
    <p>你怀疑训练时步子迈得太大。可第一张照片送进去，还没更新过参数，问题就出现了。先把训练暂停，沿着下面三处查同一条划痕。哪一次读数变化最值得追？</p>
    <Figure label="依次检查输入处的亮度差、每层加权后的读数和最后送给分类器的读数。">
      <svg viewBox="0 0 330 104" fill={ink} textAnchor="middle" fontSize="14" aria-hidden="true">
        {[0,1,2].map((j)=><g key={j} transform={'translate('+(50+115*j)+' 0)'}>
          <text y="20">{['原始照片','中间各层','最后一层'][j]}</text>
          {[-2,-1,0,1,2].map(i=><rect key={i} x={i*15-6} y="33" width="12" height="30" rx="2" fill={i===0?a:dim} fillOpacity={i===0?[1,.48,.16][j]:.16}/>)}
          <text y="86">{['看得清','逐渐变弱','几乎一样'][j]}</text>
        </g>)}
        <path d="M94 48h24l-6 -5m6 5 -6 5 M209 48h24l-6 -5m6 5 -6 5" stroke={dim} strokeWidth="2" fill="none"/>
      </svg>
    </Figure>
    <p>每组中间那一条代表划痕，两边是背景。图里只画了现象。既然还没开始学，先看看每一层究竟把这点差别放大还是缩小了。</p>
    <h2>每层只差一点，二十层以后呢？</h2>
    <p>拿一个像素的亮度减去周围背景的平均亮度。正值表示这里更亮，负值表示更暗。我们把这个差值当作起点，先挑一个恰好等于 1 的位置。</p>
    <p>假设每层只做一件事，把上一层的数乘上一个系数。下图从左往右多走一层，每行乘数不同，条高用同一把尺子量。</p>
    <Cascade/>
    <p>记原始读数为 <M tex="x_0"/>，每层都乘同一个数 <M tex="c"/>。经过 <M tex="L"/> 层，就一共乘了 <M tex="L"/> 次。哪怕只改一点点这个乘数，差距也会越积越大。</p>
    <Eq tex="\begin{aligned} x_L&=c^Lx_0\\0.5^{20}\times1&\approx0.000000954\\1.1^{20}\times1&\approx6.73\\2^{20}\times1&=1\,048\,576\end{aligned}"/>
    <p>反过来看看，每层的输入变一点，输出会变多少？如果这一层只把输入乘 0.5，它的局部导数就是 0.5。照上节的链式法则，损失的梯度传回最前面时也得连乘二十个 0.5。哪怕最后的判断错得离谱，前几层收到的调整信号也可能微乎其微。这叫梯度消失（vanishing gradients）。沿途不断放大则可能出现梯度爆炸（exploding gradients）。</p>
    <p>用 <M tex="D"/> 表示最后要减小的损失。假如它对最后读数的导数是 3，经过二十层回到输入端，就只剩</p>
    <Eq tex="\frac{\partial D}{\partial x_0}=3\times0.5^{20}\approx0.00000286"/>
    <h2>那就让每层的乘数都等于 1？</h2>
    <p>回到照片。要分辨一条划痕，通常要一起看附近好几个位置。先给每个位置选一个乘数，决定它的读数算几份。这个乘数就是权重。把各处读数乘上各自的权重再相加，得到加权和。负责算出这样一个读数的部分叫一个单元。假如 64 个位置都传来 1，权重又全是 1，结果一下就到了 64。</p>
    <p>只看相邻两个位置。把亮处和暗处的差值写成一列，两个单元各用一行权重。上面一行看平均亮度，下面一行看左右差。先猜哪一行能把亮暗交界找出来。</p>
    <Eq tex="\begin{bmatrix}0.5&0.5\\1&-1\end{bmatrix}\begin{bmatrix}1\\-1\end{bmatrix}=\begin{bmatrix}0\\2\end{bmatrix}"/>
    <p>上面一行算 <M tex="0.5(1)+0.5(-1)=0"/>，下面一行算 <M tex="1-(-1)=2"/>。同一幅图，两种看法得到的线索并不相同。</p>
    <p>于是你决定，每个位置只占六十四分之一。这样一整块同样亮的区域确实能维持原样。可是亮痕旁边恰好有一道暗痕呢？一正一负就抵消了。况且每个单元都取同样的平均值，还怎么分工找不同的纹理？</p>
    <p>不妨先随机分配权重，有正有负，让各个单元从不同的地方起步。训练前给参数选起始值的过程叫<strong>初始化</strong>（initialization）。问题缩小了一点，这些随机数应该有多大？</p>
    <h2>先挑一把合适的尺子</h2>
    <p>看一组数 <M tex="(-2,-1,1,2)"/>。平均值是零，可每个位置都和背景有差别。我们可以先平方再取平均，得到 2.5。这个量叫二阶原点矩，记作 <M tex="q"/>。再开平方得到约 1.58，单位又和原来的读数相同。这就是均方根（root mean square，RMS）。</p>
    <p>把一行中的 <M tex="n"/> 个读数叫作 <M tex="x_1"/> 到 <M tex="x_n"/>。求和号表示每一项都算进去。这里有 4 项。</p>
    <Eq tex="q=\frac1n\sum_{i=1}^n x_i^2=\frac{4+1+1+4}{4}=2.5"/>
    <Eq tex="\mathrm{RMS}=\sqrt q=\sqrt{2.5}\approx1.58"/>
    <p>先试两个输入，数值都是 1。权重各自独立地以相同概率取 1 或 −1。四种同样可能的加法结果是 2、0、0、−2。平方后取平均得到 2。换句话说，虽然加完有一半的机会是零，整体的均方根却变大了。</p>
    <p>把两个权重都除以 <M tex="\sqrt 2"/>，输出的平均平方也除以 2，恰好回到 1。换成 64 个输入，试试让每个权重随机取正或负的 <M tex="1/\sqrt{64}=0.125"/>，两种机会一样大。</p>
    <p>更一般地，权重不必只取两个值。想量它通常离均值多远，可以把每个值与均值的差平方，再按出现概率平均，得到方差。开根号后就是标准差。这组权重均值为零，方差是 <M tex="1/64"/>，标准差是 0.125。</p>
    <p>为什么换成 64 个输入就该除以 8？权重均值为零、独立抽取、标准差相同，记作 <M tex="\sigma"/>。假设每个输入都是 1，单项的平均平方就是 <M tex="\sigma^2"/>。独立的正负号让不同项相乘的部分平均后抵消，64 项相加就得到</p>
    <Eq tex="64\sigma^2=64\times(1/8)^2=1"/>
    <p>把输入换成任意一排固定的数，记它们的平均平方为 <M tex="q"/>，加权和为 <M tex="z"/>。反复抽取权重后，输出平方的平均值记作 <M tex="\mathbb E_w[z^2]"/>。通用的关系是</p>
    <Eq tex="\mathbb E_w[z^2]=n\sigma^2q"/>
    <p>要让这个量和 <M tex="q"/> 相同，就选 <M tex="\sigma=1/\sqrt n"/>。</p>
    <details>
      <summary>为什么相乘的部分会抵消？</summary>
      <p>拿两个权重 <M tex="w_1,w_2"/> 来看。它们各乘一个读数，先相加再平方，中间多出来 <M tex="2w_1w_2x_1x_2"/>。让两个权重分别等概率地取正负 1，它们的乘积四种情况里有两次 1、两次 −1。</p>
      <p>只要两个权重独立又都以零为均值，它们乘积的平均值就是两个均值相乘，也就是零。于是平方展开后只剩各个位置自己的平方项。</p>
      <Eq tex="\mathbb E_w[(\sum_i w_i x_i)^2]=\sigma^2\sum_i x_i^2"/>
      <p>如果两处偏偏用了同一个随机权重，它与自己相乘的平均值通常大于零，刚才的抵消就不能直接套用了。</p>
    </details>
    <h2>如果把暗的部分都丢掉呢？</h2>
    <p>我们希望有一个单元专门找亮痕。先给加权和加上一个可调的数，叫偏置（bias），把结果记成 <M tex="t"/>。然后在 0 和 <M tex="t"/> 里取较大的，写作 <M tex="\max(0,t)"/>。这样正数原样通过，负数都变成零。</p>
    <p>这种把读数变成输出的规则叫激活函数，传出去的数叫激活值。刚才这条规则叫修正线性单元（rectified linear unit，ReLU）。</p>
    <Eq tex="\operatorname{ReLU}(t)=\max(0,t)"/>
    <p>大于零时，输入多一点，输出也多同样的一点，导数是 1。小于零时，输入稍微动一下，输出仍是零，导数是 0。恰好在零点两边的斜率不同，普通导数不存在。这里沿用训练框架 PyTorch 的约定，按 0 回传。</p>
    <p>下面每行是一块样品。横向位置表示数值，空心圈是加上偏置后的输入，实心点是输出。底下两根条比较输入和输出的平均平方，每次都把输入那条画满。先猜一猜，偏置调到 −3，还有几个点能通过？恢复“不偏移”，再看第二根条占第一根的几分之几。</p>
    <Gate/>
    <p>偏置为 −3 时，四个点都落到了零上。这时候即使把学习率调大，零乘上它还是零。如果对所有训练样本都这样，这个单元就很难再靠自己的梯度恢复。不过只看一批样品，还不能断定它永远不会激活。</p>
    <p>例如最后一个样品原来是 2，加上 −3 得到 −1。若下一层原本传回 5，穿过这里会变成多少？</p>
    <Eq tex="\operatorname{ReLU}(2-3)=0,\quad 5\times0=0"/>
    <p>回到不加偏置的情况，四个数变成 0、0、1、2。只要输入分布关于零对称，正负两侧对平方的贡献就各占一半。</p>
    <Eq tex="q_{\rm out}=\frac{0+0+1+4}{4}=1.25=\frac{2.5}2"/>
    <p>这里减半的是<strong>平方的平均值</strong>。输出均值已经变成 0.75，要算方差还得减去均值的平方，得到 <M tex="1.25-0.75^2=0.6875"/>。</p>
    <h2>把丢掉的这一半补回来</h2>
    <p>先只算加权和，暂时不加偏置，也不经过激活函数。这样的一层叫线性层。输入输出都是 64 个数时，刚才选的权重方差 <M tex="1/64"/> 对应常用的 Xavier 初始化。如果紧接着要过 ReLU，就把方差提高到 <M tex="2/64"/>。让加权和的平均平方先翻倍，经过 ReLU 再减半。这个选择叫 He 初始化，也叫 Kaiming 初始化。</p>
    <p>实验里的“输入数 × 权重方差”就是加权时平均平方的预期放大倍数。假设各层权重独立、关于零对称，偏置为零，每层都是 64 个单元。用 <M tex="q_{\rm in}"/> 和 <M tex="q_{\rm out}"/> 表示输入和输出的平均平方。通过 ReLU 以后，两种初始化各留多少？</p>
    <Eq tex="\begin{aligned}\frac{q_{\rm out}}{q_{\rm in}}&\approx\frac{64\sigma^2}{2}\\\text{Xavier}\quad&\frac{64(1/64)}2=0.5\\\text{He}\quad&\frac{64(2/64)}2=1\end{aligned}"/>
    <p>图里画的是均方根，要再开一次根号。所以上面两组每层分别乘约 0.707 和 1。</p>
    <p>横轴是层数，纵轴是估算的均方根。虚线表示起点 1。向上一个大格就乘十万，向下一个大格就除以十万，标作 <M tex="10^{-5}"/>。这种等距离对应相同倍数的画法叫对数刻度。依次点前三个按钮。哪次只加了 ReLU，哪次改了权重？</p>
    <Depth/>
    <p>第二组每层把平均平方减半，二十层后均方根是 <M tex="2^{-10}=1/1024"/>。第三组把权重标准差从 0.125 提到约 0.177，就抵消了这部分损失。图里按平均平方的期望估算，具体照片未必刚好落在线上。</p>
    <p>如果输入输出数量不同，怎样在前向和回传之间折中呢？</p>
      <p>一个输出接收多少个输入，记作 <M tex="n_\text{in}"/>，英文叫 fan-in。一个输入连到多少个输出，记作 <M tex="n_\text{out}"/>，叫 fan-out。向前计算加的是前者那么多项，回传时加的是后者那么多项。两者不相等，就很难同时照顾好两个方向。</p>
      <p>两种初始化的权重方差分别记作 <M tex="\sigma_X^2"/> 和 <M tex="\sigma_H^2"/>，下标取名字的首字母。Xavier 用两个连接数的平均值来折中，He 在这里按输入数来选，优先照顾经过 ReLU 的前向信号。</p>
      <Eq tex="\sigma_X^2=\frac{2}{n_\text{in}+n_\text{out}},\quad \sigma_H^2=\frac{2}{n_\text{in}}"/>
    <p>比如 64 个输入接 32 个输出，Xavier 方差取 <M tex="2/(64+32)=1/48"/>，He 仍取 <M tex="2/64=1/32"/>。前者把两个方向都算进来，后者更关心经过 ReLU 后的前向读数。</p>
    <h2>同一张照片，为什么换个同伴结果就变了？</h2>
    <p>初始化只管刚开始。训练起来，权重会变，车间的光线也会变。能不能在中间选一组读数，减去它们的平均值，再除以标准差，让数值容易比较一些？</p>
    <p>这种做法叫归一化（normalization）。一组读数中，拿某一个 <M tex="x"/> 减去组内均值 <M tex="\mu"/>（缪），再除以标准差。用 <M tex="v"/> 表示组内方差，把结果写作 <M tex="\hat x"/>，读作“x 帽”。如果全组读数相同，方差就是零。为免除以零，开根号前先加上十万分之一。</p>
    <Eq tex="\hat x=\frac{x-\mu}{\sqrt{v+10^{-5}}}"/>
    <p>假设每张照片已经提取出左、中、右三个特征。甲是 1、2、3，乙是 3、4、5。训练时的批归一化（BatchNorm）按列算，中间这列是 2 和 4，均值 3，方差 1。甲中间的 2 变成约 −1。</p>
    <Eq tex="\mu=\frac{2+4}{2}=3,\quad v=\frac{1+1}{2}=1"/>
    <Eq tex="\hat x=\frac{2-3}{\sqrt{1+10^{-5}}}\approx-1"/>
    <p>层归一化（LayerNorm）在这里按行算。甲自己这一行的均值是 2，方差为 <M tex="(1+0+1)/3=2/3"/>。同一个读数现在恰好居中。</p>
    <Eq tex="\hat x=\frac{2-2}{\sqrt{2/3+10^{-5}}}=0"/>
    <p>还有一种情形。训练完，把相机送来的新照片交给模型判断，这叫推理（inference）。此时批归一化通常直接使用训练时保存的均值和方差。下面假设保存的是 3 和 1。只换乙，盯着甲中间的输出，哪种做法能让它从负数变成正数？</p>
    <Normalize/>
    <p>一起送进来的一批照片越少，换掉一张对均值的影响就可能越大。训练时常把每批算出的均值和方差逐渐揉进旧记录里，得到供推理用的长期估计。忘记切到推理模式，甲的结果就可能又受乙影响。</p>
    <p>层归一化不依赖旁边的样本，但一整行同时变亮，减去均值后这部分差别也消失了。假如绝对亮度本身就是判断缺陷的依据，就得留心。实际中两种方法通常还会学习缩放和偏移，重新调整输出尺度，却不能凭空找回已经消失的样本差异。</p>
    <p>还有一种办法。保留这行原来的零点，只把整行按同一比例放大或缩小，会怎么样？</p>
      <p>还看甲的 1、2、3。这三个数的均方根是 <M tex="\sqrt{14/3}"/>。如果把每一项直接除以这个数，中间的 2 变成约 0.926，和刚才减去均值得到的 0 很不一样。这种做法叫均方根归一化（root mean square normalization，RMSNorm）。</p>
      <p>假设一行有 <M tex="n"/> 项。下面的 <M tex="\sum_j x_j^2"/> 是把整行各项的平方加起来。除以项数，加上防止除零的小正数 <M tex="\varepsilon"/>（epsilon），再开根号，得到整行共用的分母。第 <M tex="i"/> 项除完以后，还可以乘它自己学到的系数 <M tex="\gamma_i"/>（gamma 下标 i），得到输出 <M tex="y_i"/>。</p>
      <Eq tex="y_i=\gamma_i\,\frac{x_i}{\sqrt{\frac1n\sum_j x_j^2+\varepsilon}}"/>
      <p>取缩放系数为 1，暂时忽略防止除零的小数，代入中间那一项就有</p>
      <Eq tex="y_2=1\cdot\frac2{\sqrt{(1+4+9)/3}}\approx0.926"/>
      <p>它省去了减均值的步骤，整行加 2 以后结果会变。可是整行乘 2 呢？分母也几乎翻倍，输出几乎不变。可见保留亮度偏移和保留绝对亮度仍是两件事。</p>
    <blockquote>Initialization controls the scale of activations at the start of training.</blockquote>
    <p>这里的 activations 指各层传下来的激活值。留意最后几个词，初始化帮你选好起点，往后仍然要看各层实际传下来的数。</p>
    <Summary groups={[
      ["一层传给下一层什么", [
        ["权重、偏置与激活","一行权重对应一个单元。先算 $z=\\sum_jw_jx_j+b$，偏置 $b$ 控制整体平移，再用激活函数决定传什么。输入 $(1,-1)$ 时，取平均得 0，取左右差得 2。","Weights, bias and activation"],
        ["信号尺度与梯度连乘","每层乘 $c$，经过 $L$ 层就有 $x_L=c^Lx_0$。回传沿路连乘局部导数。末端梯度是 3，每层乘 0.5，传回二十层只剩约 $2.86\\times10^{-6}$。","Signal scale and gradient propagation"],
        ["修正线性单元","输出为 $\\max(0,z)$。正侧导数为 1，负侧为 0，恰好在零点不可导，实验按 0 回传。若所有训练样本都落在负侧，这个单元很难靠自己的梯度恢复。","Rectified linear unit (ReLU)"],
        ["双曲正切与饱和","$\\tanh z$ 把读数压到 $(-1,1)$。零附近斜率接近 1，远离零时斜率 $1-\\tanh^2 z$ 接近 0。输出有界，回传的信号仍可能越来越弱。","Tanh and saturation"]
      ]],
      ["怎样量信号的大小", [
        ["二阶原点矩与均方根","正负读数相加会抵消。取 $q=\\sum_i x_i^2/n$ 看平均平方，再开根号恢复原单位。$(-2,-1,1,2)$ 平均值是 0，$q=2.5$，均方根约 1.58。","Second raw moment and root mean square (RMS)"],
        ["方差与标准差","方差量的是围绕均值 $\\mu$ 的波动，等于 $q-\\mu^2$，开根号得到标准差。ReLU 输出 $(0,0,1,2)$ 的均值为 0.75，平均平方为 1.25，方差只有 0.6875。","Variance and standard deviation"],
        ["加权和的尺度","固定平均平方为 $q$ 的 $n$ 个输入。若权重独立、均值为零、方差为 $\\sigma^2$，无偏置时 $\\mathbb E_w[z^2]=n\\sigma^2q$。共用权重会让交叉项未必抵消。","Scale of a weighted sum"],
        ["正负对称时的减半规律","若加权和关于零对称，正负两侧各贡献一半平方和。经过 ReLU，$(-2,-1,1,2)$ 的平均平方从 2.5 降到 1.25，均方根乘 $1/\\sqrt2$。偏置能打破对称。","The ReLU half-factor"]
      ]],
      ["给随机权重选起点", [
        ["输入与输出连接数","随机初始化让单元从不同的权重出发。一个输出接收 $n_{\\rm in}$ 个输入，前向就累加这么多项。一个输入通向 $n_{\\rm out}$ 个输出，回传就要合并那边的贡献。","Fan-in and fan-out"],
        ["Xavier 初始化","用权重方差 $2/(n_{\\rm in}+n_{\\rm out})$ 兼顾两个方向。64 进 32 出取 $1/48$。两边都是 64 时标准差为 0.125，适合线性层或接近线性区的双曲正切。","Xavier (Glorot) initialization"],
        ["He 初始化","对零偏置、激活前近似对称的 ReLU 层，按输入数选方差 $2/n_{\\rm in}$，先翻倍再减半。64 个输入时标准差约 0.177，只保证平均意义上的尺度。","He (Kaiming) initialization"],
        ["逐层诊断与对数刻度","对数轴上等距离代表相同倍数。中文图按激活后的平均平方估算均方根，等宽 Xavier 配 ReLU 连续二十层只剩 $2^{-10}$。英文图看激活前的标准差，还要反向读梯度曲线。","Layerwise diagnostics on a log scale"],
        ["跨宽度的更新尺度","起点的信号稳定，不代表更新一步后的改变量也稳定。μP 随网络宽度调整不同参数的初始尺度和学习率，让小模型上调出的设置更有机会迁移，换宽度后仍要验证。","Maximal Update Parametrization (μP)"]
      ]],
      ["哪些数共用一把尺子", [
        ["中心化与缩放","一组数先减均值，再除以带保护项的标准差，得到 $\\hat x=(x-\\mu)/\\sqrt{v+\\varepsilon}$。$v$ 是组内方差，小正数防止除零。后面可再学习缩放和平移。","Centering and scaling"],
        ["批归一化","照片按行、特征按列时，训练中按列跨样本统计。中间列 $(2,4)$ 的均值是 3，方差是 1，甲的 2 变为约 −1。换乙会影响甲，小批次尤其明显。推理通常用训练中积累的统计量。","Batch normalization (BatchNorm)"],
        ["层归一化","在同一样本的特征内算均值和方差。$(1,2,3)$ 的中间项居中后为 0。换同批照片不影响它，但整行统一增加的亮度也会被减掉。","Layer normalization (LayerNorm)"],
        ["均方根归一化","用整行的 $r=\\sqrt{q+\\varepsilon}$ 作分母，输出 $y_i=\\gamma_i x_i/r$。不减均值，$(1,2,3)$ 的中间项在单位缩放下约为 0.926。整行加 2 会改变结果，整体乘 2 几乎不变。","Root mean square normalization (RMSNorm)"],
        ["共享分母的回传","RMSNorm 用整行的均方根作分母。输入 $x=(1,1)$，传到单位缩放输出的梯度为 $(1,0)$，输入梯度约为 $(0.5,-0.5)$，因为增大第二项也会压低第一项的输出。","Backpropagating through RMSNorm"]
      ]]
    ]} />
  </>
}
