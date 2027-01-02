import { useState } from 'react'
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit'

const ink='var(--ink)', dim='var(--dim)', blue='var(--a)', green='var(--b)', gold='var(--c)', rule='var(--rule)'

function Boxes() {
  return <Figure label="两箱原边长各两分米。示意图把新增厚度放大。上方新增的薄层约 0.08 升，外侧新增的部分约 0.16 升，外侧约占总增量的三分之二。">
    <svg viewBox="0 0 340 232" width="100%" fontSize="14" fill={ink} textAnchor="middle" aria-hidden="true">
      {[0,1].map(i=><g key={i} transform={'translate(45 '+(82-i*62)+')'}>
        <path d="M0 24 L43 0 H121 L78 24 Z" fill={green} fillOpacity=".2" stroke={green}/>
        <path d="M0 24 H78 V86 H0Z M78 24 L121 0 V62 L78 86 Z" fill={blue} fillOpacity={i ? .14 : .07} stroke={blue}/>
        <text x="39" y="60">{i?'上箱':'下箱'}</text>
        <path d="M-9 24 h-6 v62 h6" stroke={blue} fill="none"/>
        <text x="-25" y="60" fill={blue}>a</text>
      </g>)}
      <path d="M45 44L88 20H166V12H88L45 36Z M45 44V36H123L166 12V20L123 44Z" fill={blue} fillOpacity=".28" stroke={blue} strokeWidth="1.4"/>
      <path d="M166 20L175 20V144L132 168H123L166 144Z" fill={green} fillOpacity=".4" stroke={green} strokeWidth="1.4"/>
      <path d="M104 30L146 6H255V15" fill="none" stroke={blue}/>
      <path d="M171 92H193V106" fill="none" stroke={green}/>
      <text x="252" y="32" fill={blue}>只让总高增加</text>
      <text x="252" y="54" fill={ink}>4 × 0.02</text>
      <text x="252" y="75" fill={blue}>多 0.08 升</text>
      <text x="252" y="112" fill={green}>只让底面扩大</text>
      <text x="252" y="134" fill={ink}>约 0.04 × 4</text>
      <text x="252" y="155" fill={green}>约多 0.16 升</text>
      <text x="84" y="187" fill={dim}>边长 a</text>
      <rect x="16" y="197" width="100" height="8" rx="4" fill={blue}/>
      <rect x="122" y="197" width="200" height="8" rx="4" fill={green}/>
      <text x="66" y="225" fill={ink}>高度 1 份</text><text x="222" y="225" fill={ink}>底面约 2 份</text>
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
    <Figure label={'体积为 '+height*area+' 升。高度贡献 '+viaH+'，底面贡献 '+viaA+'。'+paths[mode]+'时，回传到边长的数值是 '+result+'。'}>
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
        <text x="170" y="207" fill={mode===2?ink:gold}>{paths[mode]} · 回传到边长 {result}</text>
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
    <p>仓库准备换一批周转箱。两个正方体箱子上下叠放，图纸上只有边长 <M tex="a"/> 可以改。现在每条边长 2 分米，一个箱子能装 <M tex="2^3=8"/> 立方分米，也就是 8 升。两个加起来是 16 升。</p>
    <p>同事想知道，边长再增加一毫米，容量大约会多多少？</p>
    <p>一毫米是 0.01 分米。先老老实实算两遍。把两个箱子的总容量记作 <M tex="z(a)"/>，用 <M tex="\Delta z"/> 表示改完比原来多的容量。</p>
    <Eq tex="\begin{aligned} z(a)&=2a^3\\ z(2)&=16\\ z(2.01)&=16.241202\\ \Delta z&=16.241202-16\\ &=0.241202\end{aligned}"/>
    <p>所以多装了大约 0.24 升。可要是整间仓库有几万个可调尺寸，想知道其中哪个最值得改，难道每改一个都得重算一遍？</p>
    <p>先别急着换题。就拿这两个箱子来说，刚才那 0.24 升到底是从哪里来的？</p>
    <h2>只算箱子变高，少了多少？</h2>
    <p>边长多出一毫米，两个箱子都变高，底面也向外扩了一圈。图里把新增的薄层放大了，上方看高度，右侧看底面。底部横条的两段长度表示各自贡献的容量，先看哪一段长。我们暂时把同时变高又变宽的那一点留到后面算。</p>
    <Boxes/>
    <p>上面那一层很好算。每个箱子高了 0.01 分米，两个合计高出 0.02 分米。底面积是 4 平方分米，所以只多了 0.08 升。右边那一圈怎么就多了约 0.16 升？</p>
    <p>把边长的增量记作 <M tex="h"/>。新底面是边长为 <M tex="2+h"/> 的正方形，减去原来那一块，得到多出来的面积。</p>
    <Eq tex="(2+h)^2-2^2=4h+h^2"/>
    <p>把两块薄层都写成“底面积乘高度”。先留下面积增量里和 <M tex="h"/> 成正比的 <M tex="4h"/>，看看能解释多少。</p>
    <Eq tex="\begin{aligned}\text{上方}&:\;4(2h)=4\times0.02=0.08\\ \text{外侧}&:\;(4h)4=0.04\times4=0.16\end{aligned}"/>
    <p>两部分合计 <M tex="24h=0.24"/> 升。刚才略去的 <M tex="h^2"/> 和两处同时长出来的部分，至少要乘两次很小的 <M tex="h"/>。当步子再缩小一半，它们至多剩原来的四分之一。</p>
    <p>这就解释了，为什么只算两处各自造成的变化，已经很接近重算的答案。</p>
    <details>
      <summary>多出来的 0.001202 升藏在哪里？</summary>
      <p>底面积还多了 0.0001，乘原高得 0.0004 升。新增的 0.0401 平方分米底面自己也长高了 0.02 分米，又贡献 0.000802 升。合起来刚好补齐。把边长增加的那一毫米再缩小一半，这两部分都会缩到原来的四分之一或更少。步子越小，忽略它们就越划算。</p>
    </details>
    <h2>顺着图算数，倒过来问原因</h2>
    <p>只关心边长刚开始变化时容量变化得有多快，就把容量的变化除以边长的变化。这个比值叫差商。用完整的 0.241202 升算，差商是 24.1202，为什么还要单独看那个 24？</p>
    <Eq tex=" \frac{z(2+h)-z(2)}{h}=24+12h+2h^2"/>
    <p>把 <M tex="2(2+h)^3"/> 展开就能得到右边。让 <M tex="h"/> 越来越接近零，后两项跟着消失，差商趋近的 24 就是容量对边长的导数，单位是升每分米。</p>
    <p>现在把中间结果起个名字。总高叫 <M tex="u"/>，底面积叫 <M tex="v"/>，容量叫 <M tex="z"/>。先按实际计算顺序写出来。</p>
    <Eq tex="u=a+a,\quad v=a^2,\quad z=uv"/>
    <p>给每个量画一个点，叫节点。一个结果用到了谁，就从谁那里连一条箭头过来。比如容量 <M tex="z"/> 有两条来路，一条来自总高，一条来自底面积。这样把运算的先后依赖画出来，就是<strong>计算图</strong>（computational graph）。顺着箭头算出结果，叫前向计算（forward pass）。</p>
    <p>看下面的分叉。先从左往右读，找出两个 4 是怎样算出来的。它们碰巧数值一样，单位却不同。</p>
    <Figure label="边长二分米分别算出总高四分米、底面积四平方分米。两者相乘得到十六升。">
      <svg viewBox="0 0 310 133" fill={ink} fontSize="13" textAnchor="middle" aria-hidden="true">
        <path d="M58 66H70V28H93m-5 -5 5 5 -5 5 M70 66V104H93m-5 -5 5 5 -5 5" stroke={dim} fill="none" strokeWidth="1.8"/>
        <path d="M201 28H220V104H201M220 66H243m-5 -5 5 5 -5 5" stroke={dim} fill="none" strokeWidth="1.8"/>
        <text x="28" y="61">边长</text><text x="28" y="81">2 分米</text>
        <text x="147" y="18" fill={blue}>总高 2 + 2</text><text x="147" y="39">4 分米</text>
        <text x="147" y="94" fill={green}>底面 2 × 2</text><text x="147" y="115">4 平方分米</text>
        <text x="274" y="60">4 × 4</text><text x="274" y="81">16 升</text>
      </svg>
    </Figure>
    <p>先问，底面积固定时，总高多一点，容量会怎样变？总高每增加一分米就多装 4 升。这个 4 记作 <M tex="\partial z/\partial u"/>，读作“容量对总高的偏导数”。“偏”字提醒你，这里只动一个输入，先把另一个固定。</p>
    <p>再往前问，总高对边长的变化率 <M tex="du/da"/> 是多少？边长多一毫米，总高多两毫米，所以是 2。把两段变化率乘起来，就是边长通过总高这一路贡献的部分。</p>
    <Eq tex="\frac{\partial z}{\partial u}\frac{du}{da}=v\cdot 2=8"/>
    <p>底面这一路也能这样算。底面积多一点，容量按原来的总高 4 倍增加。底面积自己变化得多快呢？刚才算过，面积增加 <M tex="4h+h^2"/>，除以 <M tex="h"/> 得到 <M tex="4+h"/>，步子越小就越接近 4。两段乘起来得到 16。</p>
    <Eq tex="\frac{\partial z}{\partial v}\frac{dv}{da}=u\cdot2a=4\times4=16"/>
    <p>沿着一条路把变化率相乘，几条路回到同一个量时，把各自的贡献加起来。这就是<strong>链式法则</strong>（chain rule）。从结果出发往回传递变化率，简称回传。</p>
    <p>合并时，下面第一项是上面的总高分支，第二项是下面的底面分支。</p>
    <Eq tex="\frac{dz}{da}=v\cdot2+u\cdot2a=8+16=24"/>
    <p>下面箭头顺着回传方向画。容量对自己的导数是 1，所以顶上从 1 出发。每段箭头旁标着这一小段要乘的变化率，也叫局部导数。先猜猜，只走底面这一路，会漏掉多少？</p>
    <Branches/>
    <p>即使只看总高，也有个值得留心的细节。加法的两个输入都是同一个 <M tex="a"/>，每个位置都贡献一次 1。假如后来的结果把先前的覆盖了，连这个 2 都算不对。</p>
    <p>还可以从另一边验算。把式子化简成 <M tex="z=2a^3"/>，直接求导得到 <M tex="6a^2"/>，代入 2 是 24。把边长改成 3，应该得到 54。回到图里看看。</p>
    <h2>为什么训练时常常倒着算？</h2>
    <p>到这里，我们其实只要求每种基本运算知道自己的变化率。乘法把传回来的数乘上另一个输入，加法把它分别传给两个输入。框架记录实际走过的运算，按规则组合这些局部导数，就能做<strong>自动微分</strong>（automatic differentiation，AD）。</p>
    <p>算容量时记住总高和底面积，回传经过乘法时才知道该乘几。中间结果被多处使用，就等各处的贡献都收齐，再一起往回传。把许多层运算连成一个神经网络，最后用一个数衡量预测错了多少，这个数叫损失。从损失出发往回求导，就是反向传播（backpropagation）。</p>
    <p>现在回到整间仓库。假设有八个尺寸，我们只关心一个总成本。可以选定一个尺寸，从头到尾一边算数，一边跟踪这个尺寸会怎样影响后面的每个量。这叫<strong>正向模式</strong>（forward mode）。它跟普通前向计算相比，多带着一份变化率。</p>
    <p>这一趟能知道这个尺寸对所有输出的影响。换一个尺寸，通常还要再跟踪一趟。反向模式（reverse mode）则选定一个输出，往回一趟就知道所有尺寸对它的影响。</p>
    <p>设有 <M tex="n"/> 个输入和 <M tex="m"/> 个输出。把偏导数排成表，每行一个输出，每列一个输入，这是一个 <M tex="m\times n"/> 的雅可比矩阵（Jacobian）。也就是说，格子 <M tex="J_{ij}"/> 回答“只动第 j 个输入，第 i 个输出变化多快”。</p>
    <Eq tex="J_{ij}=\frac{\partial z_i}{\partial x_j}"/>
    <p>这里 <M tex="x_j"/> 代表那个输入，<M tex="z_i"/> 代表那个输出。八进一出时，表只有一行、八列。图里亮起的格子是一趟能填的部分。换成一进八出，应该选哪一边？</p>
    <Work/>
    <p>这里每趟只跟踪一个方向，目标是填满整张表。实际训练通常只关心一个总损失。把它对各个参数的偏导数依次排好，得到的这一行就是我们要的梯度。做完前向计算，反向走一趟就能收齐。代价是要保留一些中间结果。内存紧张时，可以只留几个关键位置，回传时再重算中间那一段。</p>

    <p>再试一种常用的情况。假如两个输出只用来算一个总收益，也要走两趟吗？</p>
    <p>看两间仓库如何共用一趟回传。</p>
      <p>比如两间仓库的容量是 <M tex="z_1,z_2"/>，第一间每升收益 3 元，第二间每升 2 元。目标是总收益 <M tex="3z_1+2z_2"/>。对某个尺寸，只要把第一间的变化率乘 3，第二间的乘 2，再相加。</p>
      <p>于是回传时，可以让两个输出分别带着 3 和 2 出发。把刚才的导数表记作 <M tex="J"/>。下标 <M tex="1,:"/> 表示取第 1 行的所有列，冒号读成“全部”。左边那一排数 <M tex="(3,2)"/> 指定两行各乘几。</p>
      <Eq tex="(3,2)\,J=3J_{1,:}+2J_{2,:}"/>
    <p>假设两间仓库共用两个可调尺寸，第一行的变化率是 2 和 1，第二行是 0 和 4。总收益对这两个尺寸的变化率分别是多少？</p>
    <Eq tex="(3,2)\begin{bmatrix}2&1\\0&4\end{bmatrix}=(6,11)"/>
    <p>第一列算 <M tex="3\times2+2\times0=6"/>，第二列算 <M tex="3\times1+2\times4=11"/>。这叫向量与雅可比矩阵的乘积（vector–Jacobian product，VJP）。计算图直接传回这两个答案，连完整的表都不必先写出来。</p>
    <h2>没有现成答案，怎么检查梯度？</h2>
    <p>最开始那个看起来有点笨的方法，恰好能派上用场。把边长从 2 往两边各挪 <M tex="h"/> 分米。<M tex="z(2+h)"/> 就是边长增加后算出的容量，另一边同理。用两个容量的差除以两边的距离 <M tex="2h"/>，得到的差商叫中心差分（central difference）近似值。</p>
    <Eq tex="\frac{z(2+h)-z(2-h)}{2h}"/>
    <p>把试探距离取成 1，两侧边长就是 3 和 1。再把同一个式子里的距离换回 <M tex="h"/>，看哪些项抵消了。</p>
    <Eq tex="\begin{aligned}\frac{54-2}{2\times1}&=26\\ \frac{2(2+h)^3-2(2-h)^3}{2h}&=24+2h^2\end{aligned}"/>
    <p>两边对称试探，把单边差商里那项 <M tex="12h"/> 抵消了。取 <M tex="h=0.01"/>，理论上应该得到 24.0002。照这样算，步子似乎越小越好。</p>
    <p>这次让计算机分开算两边的容量。存一个数的位数有限，碰到存不下的小数，只好用附近能表示的数代替，这叫舍入。输入和体积运算用 32 位浮点数，也叫单精度，最后用能保留更多有效数字的 64 位双精度算差商。</p>
    <p>下表第一行减一点，第二行加一点。差分结果旁边的 24 是直接对公式求导得到的解析导数。把步子缩到一亿分之一，两边的容量还能分得开吗？</p>
    <Check/>
    <p>当两边的输入都只能存成 2 时，计算机连你移动过都不知道。检查梯度时，可以用更高精度，试几档距离，看结果是否在一段范围内接近回传值。还要让两次计算使用相同的数据和随机条件。</p>
    <p>有个反例。绝对值函数在零点左右斜率分别是 −1 和 1，导数不存在，但不管距离怎么选，中心差分都恰好是零。碰到这种拐角，要先看看函数本身。</p>
    <blockquote>Gradients from all paths are accumulated at a shared node.</blockquote>
    <p>这里的 shared node 就是被好几处用到的那个量。读到 accumulated，可以想到刚才的 8 和 16，各自有来处，最后都算在同一条边长上。</p>
    <Summary groups={[
      ["先问一个量变了多少", [
        ["差商与导数","把输入挪动 $h$，用输出增量除以 $h$ 得到平均变化率。让 $h$ 趋近零，如果两侧趋于同一个有限值，它就是这一点的导数。","Difference quotient and derivative"],
        ["一阶近似","两只正方体的总容量是 $z=2a^3$。边长从 2 增加 $h$，容量增加 $24h+12h^2+2h^3$ 升。取 $h=0.01$，只留第一项得到 0.24 升，比实际少 0.001202 升。","First-order approximation"],
        ["偏导数与梯度","固定其余输入，只动一个量，得到相应的偏导数。把标量损失 $L$ 对各参数的偏导排起来就是梯度。某项为正，单独小幅减小该参数通常能降低损失。","Partial derivative and gradient"]
      ]],
      ["顺着算值，逆着传斜率", [
        ["计算图与前向计算","节点存数值，箭头从输入指向用到它的运算。按依赖顺序从叶节点算到输出。两箱共用边长 $a$，先算总高 $u=a+a$ 和底面积 $v=a^2$，再算容量 $uv$。","Computational graph and forward pass"],
        ["激活前的值与平方损失","两个乘积之和再加偏置，得到激活前的值 $z$。用 $a=\\tanh z$ 作预测，目标为 $y$，残差 $e=a-y$。若 $z=0.7$、$y=-0.5$，平方损失 $e^2\\approx1.220$。","Pre-activation and squared loss"],
        ["局部导数与链式法则","一条路径上的变化率相乘。加法把传来的斜率原样给两端，减法给减数的要变号。乘法 $p=wx$ 把传来的斜率乘 $x$ 给 $w$，乘 $w$ 给 $x$。","Local derivatives and the chain rule"],
        ["共享节点与梯度累加","同一输入被多处用到，等每条路径的贡献都传回来再相加。两箱边长为 2 时，总高贡献 $4\\times2=8$，底面贡献 $4\\times4=16$，合计 24。连 $a+a$ 也要算两次。","Shared nodes and gradient accumulation"],
        ["反向传播与饱和","反向传播从损失对自己的导数 1 出发。预测 $a=\\tanh z$，残差为 $e$，损失 $L=e^2$。此时 $\\partial L/\\partial z=2e(1-a^2)$。预测接近正负 1，梯度就被压小。","Backpropagation and saturation"]
      ]],
      ["一次能拿到多少个导数", [
        ["自动微分","为每种基本运算定义求导规则，按实际计算图组合。记节点 $u$ 的损失斜率为 $\\bar u$，直接使用它的节点为 $c$。反向模式用 $\\bar u=\\sum_c\\bar c\\,\\partial c/\\partial u$ 收齐贡献。","Automatic differentiation (AD)"],
        ["雅可比矩阵","有 $n$ 个输入、$m$ 个输出时，导数表是 $m\\times n$。第 $i$ 行、第 $j$ 列的 $J_{ij}$ 表示只动输入 $j$ 时输出 $i$ 的变化率。","Jacobian matrix"],
        ["正向与反向模式","正向一趟跟踪一个输入方向，选单个输入就得到一列。反向一趟从一个输出回传，得到一行。每趟只跟踪一个方向时，八进一出适合反向，一进八出适合正向。","Forward and reverse modes"],
        ["向量与雅可比矩阵的乘积","只求总收益 $3z_1+2z_2$ 的梯度，两个输出就分别带 3 和 2 出发。若两行是 $(2,1)$ 和 $(0,4)$，回传得到 $(6,11)$，无需先存整张表。","Vector–Jacobian product (VJP)"],
        ["保存与重算中间值","乘法回传要知道另一个输入。内存不够时只留几层的输出，回传到两处保存点之间再重算。分块注意力也可按需重算分数，省去整张分数表的存取。","Activation checkpointing"]
      ]],
      ["用独立办法验算", [
        ["中心差分","两边各走 $h$，用 $[f(x+h)-f(x-h)]/(2h)$ 估计导数。两箱例子在 2 处得到 $24+2h^2$，抵消了单边差商中随 $h$ 成正比的误差。","Central finite difference (FD)"],
        ["梯度检查的边界","固定数据和随机条件，用较高精度试几档步长。单精度下 $2\\pm10^{-8}$ 可能都存成 2。即使没有舍入误差，$|x|$ 在零点的中心差分为零，左右导数却不同。","Rounding and nondifferentiable points"]
      ]]
    ]} />
  </>
}
