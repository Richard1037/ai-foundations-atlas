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
  return <Lab title="四块样品，有几块还能传回梯度？">
    <Choices items={['不偏移','只留最亮','全部关掉','全部通过']} active={offsets.indexOf(bias)} onSelect={i=>setBias(offsets[i])}/>
    <Slider label="加在输入上的偏置" min={-3} max={3} step={.5} value={bias} onChange={setBias}/>
    <Figure label="每行对应一块样品。横向刻度是数值，空心圈为偏移后输入，实心点为 ReLU 输出。">
      <svg viewBox="0 0 342 186" width="100%" fill={ink} fontSize="13" textAnchor="middle" aria-hidden="true">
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
        <text x="185" y="180" fill={dim}>空心圈为输入，实心点为输出</text>
      </svg>
    </Figure>
    <p className="readout" aria-live="polite">局部导数为 1 的有 {count} 个，另 {4-count} 个为 0。{!count?'这四块样品都没法通过这一单元更新前面的权重。':count===4?'这批样品都在正半轴上，经过这一层只多了同一个偏移量。':'负值都落在零点，正值原样保留。'}</p>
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
    <Figure label="横轴为层数，纵轴为均方根的十进制对数刻度。水平虚线代表初始大小 1。">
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
    <p>工厂想用相机挑出有划痕的金属片。你把照片送进一个二十层的网络，发现第一层还能清楚地区分亮痕和背景，到了最后一层，读数几乎全是零。</p>
    <p>你怀疑训练时步子迈得太大。可把第一张照片重新送进去，连一次参数更新都没做，问题已经出现了。那就得回头看看，网络一开始拿到的是什么数。</p>

    <h2>每层只差一点，二十层以后呢？</h2>
    <p>拿一个像素的亮度减去周围背景的平均亮度。正值表示这里更亮，负值表示更暗。我们把这个差值当作起点，先挑一个恰好等于 1 的位置。</p>
    <p>假设每层只做一件事，把上一层的数乘上一个系数。下图从左往右多走一层，每行乘数不同，条高用同一把尺子量。</p>
    <Cascade/>
    <p>连续二十次乘 0.5，最后只剩百万分之一左右。换成 2，结果又超过了一百万。哪怕每层只放大 10%，二十层以后也会放大约 6.7 倍。</p>
    <p>反过来求导呢？沿这条路，每一层的局部导数就是那个乘数，所以传回来的梯度也要连乘二十次。后面的判断明明错得很离谱，前面几层收到的调整信号却可能很小。这是梯度消失（vanishing gradients）的一种来由。沿途不断放大则可能出现梯度爆炸（exploding gradients）。</p>

    <h2>那就让每层的乘数都等于 1？</h2>
    <p>回到照片。要分辨一条划痕，通常要一起看附近好几个位置。每个位置乘一个权重，再把结果加起来。网络里负责算出这样一个读数的部分，叫一个单元。假如 64 个位置都传来 1，权重又全是 1，结果一下就到了 64。</p>
    <p>于是你决定，每个位置只占六十四分之一。这样一整块同样亮的区域确实能维持原样。可是亮痕旁边恰好有一道暗痕呢？一正一负就抵消了。况且每个单元都取同样的平均值，还怎么分工找不同的纹理？</p>
    <p>不妨先随机分配权重，有正有负，让各个单元从不同的地方起步。训练前给参数选起始值的过程叫<strong>初始化</strong>（initialization）。问题缩小了一点，这些随机数应该有多大？</p>

    <h2>先挑一把合适的尺子</h2>
    <p>看一组数 <M tex="(-2,-1,1,2)"/>。平均值是零，可每个位置都和背景有差别。我们可以先平方再取平均，得到 2.5。这个量叫二阶原点矩，记作 <M tex="q"/>。再开平方得到约 1.58，单位又和原来的读数相同。这就是均方根（root mean square，RMS）。</p>
    <p>先试两个输入，数值都是 1。权重各自独立地以相同概率取 1 或 −1。四种同样可能的加法结果是 2、0、0、−2。平方后取平均得到 2。换句话说，虽然加完有一半的机会是零，整体的均方根却变大了。</p>
    <p>把两个权重都除以 <M tex="\sqrt 2"/>，结果的平方就都除以 2，恰好回到 1。换成 64 个输入，可以照这个思路让权重的标准差取 <M tex="1/\sqrt{64}=0.125"/>。标准差描述权重偏离均值的典型大小，平方就是方差。</p>
    <details>
      <summary>为什么这里除以根号 64，而不是 64？</summary>
      <p>先固定输入，假定各个权重互相独立、平均为零、方差都是 <M tex="\sigma^2"/>，暂时不加常数项。把加权和平方，来自不同位置的交叉项取期望后为零。剩下的每一项都是权重方差乘输入的平方。</p>
      <Eq tex="\mathbb E_w[(\sum_i w_i x_i)^2]=\sigma^2\sum_i x_i^2"/>
      <p>所以有 <M tex="n"/> 个输入时，输出平方的期望是 <M tex="n\sigma^2 q"/>。希望它等于输入的平均平方，就要让 <M tex="n\sigma^2=1"/>。</p>
    </details>

    <h2>如果把暗的部分都丢掉呢？</h2>
    <p>我们希望有一个单元专门找亮痕。可以先给加权和加上一个可调的数，叫偏置（bias），再让正数原样通过，负数全部变成零。这种决定输出的规则叫激活函数，这里用的是修正线性单元（ReLU）。</p>
    <Eq tex="\operatorname{ReLU}(t)=\max(0,t)"/>
    <p>大于零时，输入多一点，输出也多同样的一点，导数是 1。小于零时，输入稍微动一下，输出仍是零，导数是 0。恰好在零点没有普通导数，这里和 PyTorch 一样按 0 回传。</p>
    <p>下面每行是一块样品。横向位置表示数值，空心圈是加上偏置后的输入，实心点是输出。先猜一猜，偏置调到 −3，前面的权重还能从这四块样品得到调整吗？</p>
    <Gate/>
    <p>这时候即使你把学习率调大，零乘上它还是零。如果对所有训练样本都这样，这个单元就很难再靠自己的梯度恢复。不过只看一批样品，还不能断定它永远不会激活。</p>
    <p>回到刚才那四个数。不加偏置，通过 ReLU 后变成 0、0、1、2。平方平均从 2.5 掉到 1.25。只要输入分布关于零对称，平均来看就会丢掉一半的平方量。这里减半的是<strong>平方的平均值</strong>，输出均值已经变了，不能直接说方差也减半。</p>

    <h2>把丢掉的这一半补回来</h2>
    <p>对输入输出都是 64 个数的线性层，刚才选的方差 <M tex="1/64"/> 对应常用的 Xavier 初始化。如果紧接着要过 ReLU，就把方差提高到 <M tex="2/64"/>。这样加权时先放大一倍，经过 ReLU 又减半。这个选择叫 He 初始化，也叫 Kaiming 初始化。</p>
    <p>实验里的“输入数 × 权重方差”就是加权时平均平方的预期放大倍数。这里假设权重独立、关于零对称，偏置为零，每层都是 64 个单元。横轴是层数，纵轴是估算的均方根，按数量级标刻度，虚线表示初始大小 1。依次点前三个按钮。哪次只加了 ReLU，哪次改了权重？</p>
    <Depth/>
    <p>第二组每层把平均平方减半，二十层后均方根是 <M tex="2^{-10}=1/1024"/>。第三组把权重标准差从 0.125 提到约 0.177，就抵消了这部分损失。图里按平均平方的期望估算，具体照片未必刚好落在线上。</p>
    <details>
      <summary>输入和输出的数量不一样，Xavier 是怎么选的？</summary>
      <p>每个输出接收的输入数叫 fan-in，反过来，每个输入连到的输出数叫 fan-out。线性层向前加的是前者那么多项，回传时加的是后者那么多项。两者不相等，就很难同时照顾好两个方向。</p>
      <p>Xavier 初始化用这两个数量的平均值来折中。第一项是标准 Xavier 方差，等宽时正好退回我们先前的选择。第二项是 ReLU 实验采用的 He 方差，优先照顾前向传播。</p>
      <Eq tex="\sigma_X^2=\frac{2}{n_\text{in}+n_\text{out}},\quad \sigma_H^2=\frac{2}{n_\text{in}}"/>
    </details>

    <h2>同一张照片，为什么换个同伴结果就变了？</h2>
    <p>初始化只管刚开始。训练起来，权重会变，车间的光线也会变。能不能在中间选一组读数，减去它们的平均值，再除以标准差，让数值容易比较一些？</p>
    <p>这种做法叫归一化（normalization）。用 <M tex="\mu"/> 表示组内均值，<M tex="v"/> 表示偏离均值的平方平均。在分母里加一点保护，防止一组数完全相同时除以零。</p>
    <Eq tex="\hat x=\frac{x-\mu}{\sqrt{v+10^{-5}}}"/>
    <p>假设每张照片已经提取出左、中、右三个特征。甲是 1、2、3，乙是 3、4、5。训练时的批归一化（BatchNorm）按列算，中间这列是 2 和 4，均值 3，方差 1。甲中间的 2 变成约 −1。</p>
    <p>层归一化（LayerNorm）在这里按行算。甲自己这一行的均值就是 2，中间的输出为零。下面只改乙，盯着甲中间的输出看。哪一种做法能把它从负数变成正数？</p>
    <Normalize/>
    <p>小批次里，换掉一张照片就可能明显改变整组统计量。常用的批归一化会在训练中维护均值和方差的移动统计量，推理时改用保存的值。忘记切到推理模式，就可能碰上刚才的现象。</p>
    <p>层归一化不依赖旁边的样本，但一整行同时变亮，减去均值后这部分差别也消失了。假如绝对亮度本身就是判断缺陷的依据，就得留心。实际中两种方法通常还会学习缩放和偏移，重新调整输出尺度，却不能凭空找回已经消失的样本差异。</p>
    <details>
      <summary>只缩放，不减去均值，会怎么样？</summary>
      <p>还看甲的 1、2、3。这三个数的均方根是 <M tex="\sqrt{14/3}"/>。如果把每一项直接除以这个数，中间的 2 变成约 0.926，和刚才减去均值得到的 0 很不一样。</p>
      <Eq tex="y_i=\gamma_i\,\frac{x_i}{\sqrt{\frac1n\sum_j x_j^2+\varepsilon}}"/>
      <p>这就是均方根归一化（RMSNorm）。分母里还加了一个很小的正数，最后允许每个位置乘一个学出来的系数 <M tex="\gamma_i"/>。刚才手算时把系数当成 1，忽略了那个小数。</p>
      <p>它省去了减均值的步骤，整行加 2 以后结果会变。可是整行乘 2 呢？分母也几乎翻倍，输出几乎不变。可见保留亮度偏移和保留绝对亮度仍是两件事。</p>
    </details>
    <blockquote>Initialization controls the scale of activations at the start of training.</blockquote>
    <p>这里的 activations 指各层传下来的激活值。留意最后几个词，初始化帮你选好起点，往后仍然要看各层实际传下来的数。</p>
    <Summary problem="训练还没开始，层层相乘就能让细小的亮度差消失或放大。" method="看均方根怎样逐层变化，按连接数和激活函数选权重尺度，再决定哪些读数放在一起归一化。" limit="保持平均尺度不保证每条路径都通畅，归一化也可能丢掉有用的亮度信息。" transfer="若检测的是整张照片曝光不足，逐图减去平均亮度之前，你会额外保留哪个数？"/>
  </>
}
