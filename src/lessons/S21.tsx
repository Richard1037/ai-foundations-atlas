import { useState } from 'react'
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit'

const ink='var(--ink)', dim='var(--dim)', blue='var(--a)', green='var(--b)', gold='var(--c)', rule='var(--rule)'

function Boxes() {
  return <Figure label="两个边长相同的立方体上下叠放。底面积不变时总高度增加两倍边长增量。">
    <svg viewBox="0 0 340 188" width="100%" fontSize="13" fill={ink} textAnchor="middle" aria-hidden="true">
      {[0,1].map(i=><g key={i} transform={'translate(45 '+(82-i*62)+')'}>
        <path d="M0 24 L43 0 H121 L78 24 Z" fill={green} fillOpacity=".2" stroke={green}/>
        <path d="M0 24 H78 V86 H0Z M78 24 L121 0 V62 L78 86 Z" fill={blue} fillOpacity={i ? .14 : .07} stroke={blue}/>
        <text x="39" y="60">{i?'上箱':'下箱'}</text>
        <path d="M-9 24 h-6 v62 h6" stroke={blue} fill="none"/>
        <text x="-25" y="60" fill={blue}>a</text>
      </g>)}
      <path d="M123 32 H186" stroke={green} fill="none"/>
      <text x="250" y="36" fill={green}>每层底面积 a²</text>
      <path d="M174 20 h8 v124 h-8" stroke={blue} fill="none"/>
      <text x="250" y="84" fill={blue}>总高 a + a</text>
      <text x="250" y="141">体积 = 底面积 × 总高</text>
      <text x="84" y="184" fill={dim}>边长 a</text>
    </svg>
  </Figure>
}

const paths=['只算高度','只算底面','两路都算']
function Branches() {
  const [mode,setMode]=useState(2)
  const [side,setSide]=useState(2)
  const area=side**2, height=2*side
  const viaH=area*2, viaA=height*2*side
  const contributions=[viaH,viaA]
  const result=mode===2?viaH+viaA:contributions[mode]
  return <Lab title="反过来走一遍，哪条路少算了？">
    <Choices items={paths} active={side===2?mode:-1} onSelect={i=>{setMode(i);setSide(2)}}/>
    <Slider label="立方体边长（分米）" min={1} max={4} step={.5} value={side} onChange={setSide}/>
    <Figure label="从总体积反推到边长。总高和底面两路各自沿箭头相乘，再在边长处相加。">
      <svg viewBox="0 0 340 216" width="100%" fill={ink} fontSize="13" textAnchor="middle" aria-hidden="true">
        <text x="170" y="17" fontSize="14">体积 {height*area} 升 · 回传起点 1</text>
        {['总高','底面'].map((label,i)=>{
          const x=87+166*i, col=i===0?blue:green
          const used=mode===2||mode===i
          return <g key={i} transform={'translate('+x+' 0)'}>
            <path d={'M'+(i?-54:54)+' 24 H0 V69 m-5 -6 l5 6 l5 -6 M0 106 v53 m-5 -6 l5 6 l5 -6'} fill="none" stroke={used?col:rule} strokeDasharray={used?'':'3 3'} strokeWidth="2"/>
            <text x={i?-33:33} y="52" fill={dim}>× {i?height:area}</text>
            <rect x="-71" y="72" width="142" height="33" fill={col} fillOpacity=".08" stroke={col} rx="7"/>
            <text y="93" fill={col}>{label} {i?area:height}</text>
            <text x={i?-33:33} y="137" fill={dim}>× {i?2*side:2}</text>
            <text y="178" fill={used?col:dim}>{used?'计入 ':'漏掉 '}{contributions[i]}</text>
          </g>
        })}
        <text x="170" y="207" fill={mode===2?ink:gold}>{paths[mode]} · 边长导数 {result}</text>
      </svg>
    </Figure>
    <div className="metrics"><span>本次回传 {result}</span><span>完整导数 {6*area}</span><span>少算 {6*area-result}</span></div>
    <p className="readout" aria-live="polite">{mode===2?'同一个边长在两处起作用。底面贡献恰好是高度的两倍。':mode===0?'现在相当于把底面积固定了。两个箱子变高，却都没变宽。':'现在相当于把两个箱子的高度都固定了。'}</p>
  </Lab>
}

const sizes=[[8,1],[1,8],[4,4],[12,2]]
function Work() {
  const [[n,m],setSizes]=useState(sizes[0])
  return <Lab title="要知道所有输入对所有输出的影响">
    <Choices items={['八进一出','一进八出','四进四出','十二进两出']} active={sizes.findIndex(([i,j])=>i===n&&j===m)} onSelect={i=>setSizes(sizes[i])}/>
    <Slider label="输入个数" min={1} max={12} step={1} value={n} onChange={v=>setSizes([v,m])}/>
    <Slider label="输出个数" min={1} max={12} step={1} value={m} onChange={v=>setSizes([n,v])}/>
    <Figure label="两张同样大小的导数表。正向一次填一列，反向一次填一行。">
      <svg viewBox="0 0 340 168" width="100%" textAnchor="middle" fill={ink} fontSize="13" aria-hidden="true">
        {[blue,green].map((col,k)=><g key={k} transform={'translate('+(85+170*k)+' 0)'}>
          <text y="16">{k?'反向 · 一行':'正向 · 一列'}</text>
          {Array.from({length:n*m},(_,i)=>{
            const row=Math.floor(i/n),column=i%n
            const lit=(k?row:column)===0
            return <rect key={i} x={(column-n/2)*11} y={81+(row-m/2)*9} width="9" height="7" rx="1.5" fill={lit?col:rule}/>
          })}
          <text y="157" fill={col}>填满要 {k?m:n} 趟</text>
        </g>)}
      </svg>
    </Figure>
    <p className="readout">{n===m?'趟数相同。还要考虑每一趟的时间和内存。':n>m?'输出更少，反向的趟数更少。':'输入更少，正向的趟数更少。'} 共 {m*n} 个偏导数。</p>
  </Lab>
}

const exps=[0,2,6,8]
function Check() {
  const [k,setK]=useState(2)
  const h=10**-k
  const f=Math.fround
  function volume(x:number) {
    const t=f(x)
    return f(f(t+t)*f(t*t))
  }
  const hi=volume(2+h),lo=volume(2-h)
  const diff=(hi-lo)/(2*h)
  return <Lab title="把试探距离缩小一亿倍">
    <Choices items={['跨一大步','百分之一','百万分之一','两边重合']} active={exps.indexOf(k)} onSelect={i=>setK(exps[i])}/>
    <Slider label="缩小几次（每次除以 10）" min={0} max={9} step={1} value={k} onChange={setK}/>
    <p>试探距离 <M tex={k===0?'h=1':'h=10^{-'+k+'}'}/> 分米。体积保留八位小数显示。</p>
    <table>
      <thead><tr><th>试探方向</th><th>单精度体积（升）</th></tr></thead>
      <tbody><tr><td>减一点</td><td>{lo.toFixed(8)}</td></tr><tr><td>加一点</td><td>{hi.toFixed(8)}</td></tr></tbody>
    </table>
    <div className="metrics"><span>差分 {diff.toFixed(5)}</span><span>解析导数 24</span></div>
    <p className="readout" aria-live="polite">{lo===hi?'输入舍入后都变成 2，输出自然相同。差商为零不代表体积不再变化。':k<2?'两点跨得远，曲线弯曲带来的误差比较明显。':k<5?'这附近可以交叉核对回传结果。再小一些，也许就没这么准了。':'两个近似数相减后，舍入误差在差值里占的比例变大了。'}</p>
  </Lab>
}

export default function Lesson() {
  return <>
    <p>仓库准备换一批周转箱。每个箱子都是正方体，两个上下叠放。设计图里只有一个尺寸可以改，边长 <M tex="a"/>，单位是分米。现在边长是 2，两个箱子合起来能装 16 升。</p>
    <p>同事想知道，边长再增加一毫米，容量大约会多多少？</p>
    <p>这还不简单，改成 2.01 再算一次。新容量是 16.241202 升，多了大约 0.24 升。这种方法确实管用。不过现在把图纸换成整间仓库的设计图，里面有几万个可以微调的尺寸。想知道哪个尺寸最值得改，难道每改一个都要重新算一遍？</p>
    <p>先别急着换题。就拿这两个箱子来说，刚才那 0.24 升到底是从哪里来的？</p>

    <h2>只算箱子变高，少了多少？</h2>
    <p>看图里两处标记。左边的两个高度都跟着边长变，顶面和底面又一样大。先假装底面积不变，只让箱子长高一点。</p>
    <Boxes/>
    <p>每个箱子高了 0.01 分米，两个合计高出 0.02 分米。底面积是 4 平方分米，所以只多了 0.08 升。还有大约 0.16 升呢？</p>
    <p>我们忘了，改的是正方体的边长。底面也变大了。把边长的增量记作 <M tex="h"/>，底面积的变化是</p>
    <Eq tex="(2+h)^2-2^2=4h+h^2"/>
    <p>当 <M tex="h=0.01"/> 时，后面那项只有 0.0001。先用前面的 0.04 估计底面积增加了多少，再乘原来的总高 4，正好多出约 0.16 升。</p>
    <p>把两部分相加，已经和刚才直接重算的结果很接近了。为什么可以把两次改动分开算？</p>
    <details>
      <summary>多出来的 0.001202 升藏在哪里？</summary>
      <p>底面积还多了 0.0001，乘原高得 0.0004 升。新增的 0.0401 平方分米底面自己也长高了 0.02 分米，又贡献 0.000802 升。合起来刚好补齐。这两项都至少含有两个很小的增量因子，除以一次增量再取极限时会消失。</p>
    </details>

    <h2>顺着图算数，倒过来问原因</h2>
    <p>如果只关心边长刚开始变化时，容量变化得有多快，就把容量的变化除以边长的变化，再让步子趋近零。这个极限就是导数。刚才估出的 <M tex="0.24/0.01=24"/>，恰好就是这里的导数。</p>
    <p>现在把中间结果起个名字。总高叫 <M tex="u"/>，底面积叫 <M tex="v"/>，容量叫 <M tex="z"/>。先按实际计算顺序写出来。</p>
    <Eq tex="u=a+a,\quad v=a^2,\quad z=uv"/>
    <p>每个结果由谁算出来，就从谁那里连一条箭头过来。这张记下运算和依赖关系的图，叫<strong>计算图</strong>（computational graph）。沿着箭头从输入算到结果，叫前向计算（forward pass）。</p>
    <p>反过来，先问容量对总高有多敏感。底面积固定时，每增高一分米就能多装 4 升。沿着总高继续往回问，边长变一点，总高会变两倍。两段变化率相乘，得到 8。</p>
    <Eq tex="\frac{\partial z}{\partial u}\frac{du}{da}=v\cdot 2=8"/>
    <p>这里的弯曲符号 <M tex="\partial"/> 提醒你，先把另一个输入固定。底面这一路同理，容量对底面积的变化率是总高 4，底面积对边长的变化率是 <M tex="2a=4"/>，乘起来得到 16。</p>
    <p>沿着一条路把变化率相乘，几条路回到同一个量时，把各自的贡献加起来。这就是<strong>链式法则</strong>（chain rule）在这张图上的用法。下面箭头朝回传的方向画，顶上的 1 表示容量对自己的导数是 1。试着只保留一条路，再把另一条接回来。</p>
    <Branches/>
    <p>即使只看总高，也有个值得留心的细节。加法的两个输入都是同一个 <M tex="a"/>，每个位置都贡献一次 1。假如后来的结果把先前的覆盖了，连这个 2 都算不对。</p>
    <p>还可以从另一边验算。把式子化简成 <M tex="z=2a^3"/>，直接求导得到 <M tex="6a^2"/>，代入 2 是 24。把边长改成 3，应该得到 54。回到图里看看。</p>

    <h2>为什么训练时常常倒着算？</h2>
    <p>到这里，我们其实只要求每种基本运算知道自己的变化率。乘法把传回来的数乘上另一个输入，加法把它分别传给两个输入。框架记录实际走过的运算，按规则组合这些局部导数，就能做<strong>自动微分</strong>（automatic differentiation，AD）。</p>
    <p>在算容量时，要记住总高和底面积，回传经过乘法时才知道该乘几。遇到一份中间结果被多处使用，还要等各处的贡献都收齐，再一起往前传。神经网络里常说的反向传播，就是这样从最后的损失往回求导。</p>
    <p>现在回到整间仓库。假设有八个尺寸，我们只关心一个总成本。可以选定一个尺寸，从头到尾一边算数，一边跟踪这个尺寸会怎样影响后面的每个量。这叫<strong>正向模式</strong>（forward mode）。它跟普通前向计算相比，多带着一份变化率。</p>
    <p>这一趟能知道这个尺寸对所有输出的影响。换一个尺寸，通常还要再跟踪一趟。反向模式（reverse mode）则选定一个输出，往回一趟就知道所有尺寸对它的影响。</p>
    <p>把要算的导数排成表，每列对应一个输入，每行对应一个输出，这张表叫雅可比矩阵（Jacobian）。看下面两幅图，亮起的格子表示一趟能填多少。假如只调一个尺寸，却关心八个库区各自的容量，还应该倒着算吗？</p>
    <Work/>
    <p>这里数的是每趟只跟踪一个方向、要填满整张表的情况。实际训练通常只要一个总损失对全部参数的梯度。反向一趟就够，但代价是要保留一些中间结果。内存紧张时，可以只留若干关键位置，回传时再重算中间那一段，用时间换空间。</p>

    <details>
      <summary>八个输出，最后只要一个加权总分呢？</summary>
      <p>比如两间仓库的容量是 <M tex="z_1,z_2"/>，第一间每升收益 3 元，第二间每升 2 元。目标是总收益 <M tex="3z_1+2z_2"/>。对某个尺寸，只要把第一间的变化率乘 3，第二间的乘 2，再相加。</p>
      <p>于是回传时，可以让两个输出分别带着 3 和 2 出发。输入再多，也只需合在一起走一趟。把刚才的导数表记作 <M tex="J"/>，这次回传求的就是</p>
      <Eq tex="(3,2)\,J=3J_{1,:}+2J_{2,:}"/>
      <p>等式右边取出表的第一行和第二行，按收益加权。这叫向量与雅可比矩阵的乘积（vector–Jacobian product，VJP）。计算图把各处的贡献一路往回传，连完整的表都不必先写出来。</p>
    </details>

    <h2>没有现成答案，怎么检查梯度？</h2>
    <p>最开始那个看起来有点笨的方法，恰好能派上用场。把边长往两边各挪一点，算两个容量，相减后除以两点之间的距离。这叫中心差分（central difference）。</p>
    <Eq tex="\frac{z(2+h)-z(2-h)}{2h}"/>
    <p>如果 <M tex="h=1"/>，两边的容量分别是 54 和 2，差商是 26。步子太大了。把上面的三次式展开，差商正好是 <M tex="24+2h^2"/>。按这个式子推，步子似乎越小越好。</p>
    <p>下面让计算机真的把两边的容量分开算。输入和每次体积运算都只保留 32 位浮点精度，最后再用双精度算差商。先猜一下，缩到一亿分之一会不会最准？</p>
    <Check/>
    <p>当两边的输入都只能存成 2 时，计算机连你移动过都不知道。检查梯度时，可以用更高精度，试几档距离，看结果是否在一段范围内接近回传值。还要让两次计算使用相同的数据和随机条件。</p>
    <p>有个反例。绝对值函数在零点左右斜率分别是 −1 和 1，导数不存在，但不管距离怎么选，中心差分都恰好是零。碰到这种拐角，要先看看函数本身。</p>
    <blockquote>Gradients from all paths are accumulated at a shared node.</blockquote>
    <p>这里的 shared node 就是被好几处用到的那个量。读到 accumulated，可以想到刚才的 8 和 16，各自有来处，最后都算在同一条边长上。</p>
    <Summary problem="一个尺寸改动同时影响高度和底面，只追一条路会漏掉一部分变化。" method="前向记下中间值，反向沿路乘、汇合相加，再用中心差分抽查。" limit="输出很多时，反向未必省事。差分在极小步长或不可导点也可能误导。" transfer="如果箱底仍是边长 a 的正方形，高度却固定为 4，原图中哪条路应该断开？"/>
  </>
}
