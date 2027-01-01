import { useState } from 'react';
import { Choices, Eq, Figure, Lab, M, Slider, Summary } from './Kit';

const blue = 'var(--a)', green = 'var(--b)', orange = 'var(--c)', ink = 'var(--ink)', dim = 'var(--dim)';
const fmt = (x:number) => +x.toFixed(3);
const steps = (n:number) => Array.from({length:n}, (_,i)=>i+1);
type Trace = { values:number[]; color:string; dash?:string };
function History({ label, lines, target, from=0 }: {
  label:string; lines:Trace[]; target:number; from?:number;
}) {
  const values = lines.flatMap(d=>d.values);
  const low = Math.min(0,...values,target), high = Math.max(.1,...values,target);
  const n = lines[0].values.length-1;
  const x = (i:number) => 51 + 242*i/n;
  const y = (v:number) => 147 - 119*(v-low)/(high-low);
  const tick = (v:number) => Math.abs(v)>999 ? v.toExponential(0) : +v.toFixed(2);
  return <Figure label={label}>
    <svg viewBox="0 0 310 182" fill={dim} fontSize="12">
      {steps(4).map(j=>{
        const value=low+(high-low)*(j-1)/3;
        return <g key={j}>
          <text x="44" y={y(value)+4} textAnchor="end">{tick(value)}</text>
          <path d={'M51 '+y(value)+'H293'} stroke="var(--rule)"/>
        </g>;
      })}
      {steps(5).map(j=>{
        const t=Math.round((j-1)*n/4);
        return <text key={j} x={x(t)} y="167" textAnchor="middle">{t+from}</text>;
      })}
      <path d={'M51 '+y(target)+'H293'} stroke={orange} strokeDasharray="3 3" strokeWidth="1.6"/>
      {lines.map(({values:sequence,color,dash},j)=><g key={j}>
        <polyline fill="none" stroke={color} strokeWidth="2.3" strokeDasharray={dash}
          points={sequence.map((v,i)=>x(i)+','+y(v)).join(' ')}/>
        <circle r={j===0?4.3:2.8} cx={x(n)} cy={y(sequence[n])} fill={color}/>
      </g>)}
    </svg>
  </Figure>;
}

function normalized(g:number,m:number,v:number,t:number) {
  m=.9*m+.1*g;
  v=.999*v+.001*g*g;
  const direction=(m/(1-.9**t))/(Math.sqrt(v/(1-.999**t))+1e-8);
  return {direction,m,v};
}

export function turn(k:number,rate:number,adaptive:boolean){
  let w=0, m=0, v=0;
  const values=[0];
  for(const t of steps(12)){
    const g=k*(w-1);
    const next=normalized(g,m,v,t);
    m=next.m;
    v=next.v;
    w-=rate*(adaptive?next.direction:g);
    values.push(w);
  }
  return values;
}

const modes=[[0,.01,100],[0,.021,100],[1,.021,100],[1,.1,100]];
function Dials(){
  const [[method,eta,k],set]=useState(modes[0]);
  const slow=turn(1,eta,!!method),fast=turn(k,eta,!!method);
  return <Lab title="同样差一格，走起来差多少？">
    <Choices items={['小步 GD','越调越偏','只换 Adam','Adam 走快点']}
      active={modes.findIndex(([d,e,s])=>d===method&&eta===e&&s===k)} onSelect={i=>set(modes[i])}/>
    <div className="metrics"><span>{method?'Adam':'普通 GD'} · 第 12 步</span><span>横向 {fmt(slow[12])}</span><span>纵向 {fmt(fast[12])}</span></div>
    <History label="横向和纵向旋钮读数随步数的变化，橙色虚线为目标 1" target={1}
      lines={[{values:slow,color:blue},{values:fast,color:green,dash:'5 3'}]}/>
    <Slider min={.001} max={method ? .4 : .023} step={.001} value={eta} label="学习率" onChange={e=>set([method,e,k])}/>
    <Slider min={1} max={100} step={1} value={k} label="纵向损失系数" onChange={s=>set([method,eta,s])}/>
    <p className="readout" aria-live="polite">第一步，横向走了 {fmt(slow[1])}，纵向走了 {fmt(fast[1])}。
      {method ? '两条轨迹几乎重合。试着把学习率提高到 0.4，看看离目标最近的是不是最后一步。'
        : eta*k>2+1e-10?'绿线越摆越大。纵向误差每次都乘上 '+fmt(1-eta*k)+'。'
        : Math.abs(eta*k-2)<1e-10?'纵向误差反复变号，大小却没变。'
        : k===1?'两个方向一模一样，蓝线和绿线叠在一起。':'看横向还差多少。只顾纵向不出问题，横向就可能要等很久。'}
    </p>
  </Lab>;
}

export function purePenalty(w:number,lambda:number,n:number,inside:boolean){
  const values=[w];
  let m=0,v=0;
  for(const t of steps(n)){
    const next=normalized(inside?lambda*w:0,m,v,t);
    m=next.m;
    v=next.v;
    w=w*(inside?1:1-.1*lambda)-.1*next.direction;
    values.push(w);
  }
  return values;
}
const penalties=[[1,.5,1],[4,.5,1],[1,.5,16],[1,0,16]];
function Shrink(){
  const [[w,l,n],set]=useState(penalties[0]);
  const coupled=purePenalty(w,l,n,true)[n], outside=purePenalty(w,l,n,false)[n];
  const scale=Math.max(w,Math.abs(coupled),Math.abs(outside));
  const axis=(v:number)=>117+123*v/scale;
  return <Lab title="只留下衰减，两个办法各会扣多少？">
    <Choices items={['从 1 开始','改成 4','连走 16 步','关掉衰减']}
      active={penalties.findIndex(([x,y,z])=>w===x&&l===y&&n===z)} onSelect={i=>set(penalties[i])}/>
    <Figure label={'当前权重对照，Adam 加平方项得到 '+fmt(coupled)+'，AdamW 得到 '+fmt(outside)}>
      <svg viewBox="0 0 310 162" fontSize="13" fill={ink}>
        <path d="M117 5V154" stroke={dim} strokeDasharray="3 3"/>
        {[[w,'起点',dim],[coupled,'Adam + L₂',blue],[outside,'AdamW',green]].map(([value,title,color],i)=>
          <g key={title} transform={'translate(0 '+(22+i*53)+')'}>
            <text x="9" y="-2">{title}</text>
            <text x="304" textAnchor="end" y="17">{fmt(+value)}</text>
            <path d={'M117 13 H'+axis(+value)} stroke={String(color)} strokeWidth="8"/>
            <circle cx={axis(+value)} cy="13" r="4" fill={String(color)}/>
          </g>)}
      </svg>
    </Figure>
    <Slider label="起始权重" value={w} min={.5} max={4} step={.5} onChange={x=>set([x,l,n])}/>
    <Slider label="惩罚系数 λ" value={l} min={0} max={1} step={.05} onChange={y=>set([w,y,n])}/>
    <Slider label="更新次数" min={1} max={20} step={1} value={n} onChange={z=>set([w,l,z])}/>
    <p className="readout">{!l?'关掉惩罚，数据也没给梯度，两条都停在起点。':n===1?
      '蓝条缩短了 '+fmt(w-coupled)+'，绿条缩短了 '+fmt(w-outside)+'。把起点放大四倍，哪一个缩短量也跟着放大四倍？':
      '绿条每步都缩短上一步的 '+fmt(10*l)+'%。'+(coupled<0?'蓝条竟走到了零的左边。过去积累的方向还在起作用。':'蓝条每次走多少，还要看之前的梯度。')}</p>
  </Lab>;
}

const schedules=[[.3,0,0],[.3,4,0],[.3,4,1],[.3,12,1]];
export function schedule(peak:number,warm:number,tail:number){
  let w=0,m=0,v=0;
  const values=[w], rates:number[]=[];
  const top=Math.max(1,warm);
  for(const t of steps(24)){
    const rate=peak*(t<=warm?t/warm:tail?(1+Math.cos(Math.PI*(t-top)/(24-top)))/2:1);
    const target=t<=2?-3:1;
    const next=normalized(w-target,m,v,t);
    m=next.m;
    v=next.v;
    w-=rate*next.direction;
    values.push(w);
    rates.push(rate);
  }
  return {rates,values};
}
function Pace(){
  const [[peak,warm,tail],set]=useState(schedules[0]);
  const {rates,values}=schedule(peak,warm,tail);
  const fixed=schedule(peak,0,0).values;
  return <Lab title="只给 24 步，怎样分配步长？">
    <Choices items={['全程固定','预热 4 步','再加余弦','预热 12 步']}
      active={schedules.findIndex(([p,w,t])=>peak===p&&warm===w&&tail===t)} onSelect={i=>set(schedules[i])}/>
    <p>学习率 · 蓝线是本次安排，橙色虚线是峰值</p>
    <History label="每一步使用的学习率" target={peak} from={1} lines={[{values:rates,color:blue}]}/>
    <p>旋钮读数 · 蓝线全程固定学习率，绿线是本次安排，目标为 1</p>
    <History label="当前方案与固定学习率的读数对比" target={1} lines={[{values:fixed,color:blue},{values,color:green,dash:'5 3'}]}/>
    <div className="metrics"><span>最低读数 {fmt(Math.min(...values))}</span><span>最后读数 {fmt(values[24])}</span><span>离目标 {fmt(Math.abs(values[24]-1))}</span></div>
    <Slider label="峰值学习率" value={peak} min={.05} max={.5} step={.01} onChange={p=>set([p,warm,tail])}/>
    <Slider label="预热步数" value={warm} min={0} max={16} step={1} onChange={w=>set([peak,w,tail])}/>
    <p className="readout" aria-live="polite">{tail?'峰值后按余弦降到零。':'峰值后保持不变。'}第一步走了 {fmt(-values[1])} 格。
      {tail&&values[24]<.9?'还没走到目标，学习率已经用完了。':values[24]>1.1?'最后读数仍偏大。试试看，早点收小步子有没有帮助？':'改一改峰值，再比较四步和十二步预热。'}</p>
  </Lab>;
}

function Shortcut(){
  return <Figure label="输入 100 分两路，一路原样传到加号，另一路给出修正 2。相加得到 102。">
    <svg viewBox="0 0 320 151" fill={ink} textAnchor="middle" fontSize="14">
      <path d="M32 107V34H229V89" fill="none" stroke={blue} strokeWidth="2.5"/>
      <path d="M224 81L229 90L234 81" fill={blue}/>
      <path d="M32 107H77M177 107H211" stroke={green} strokeWidth="2.5"/>
      <path d="M69 102L78 107L69 112M203 102L212 107L203 112" fill={green}/>
      <rect x="78" y="87" width="99" height="40" rx="7" fill={green} opacity=".12"/>
      <circle cx="32" cy="107" r="4" fill={ink}/>
      <circle cx="229" cy="107" r="16" stroke={dim} fill="none"/>
      <path d="M245 107H299" stroke={ink} strokeWidth="2.5"/>
      <path d="M291 102L300 107L291 112" fill={ink}/>
      <text x="130" y="22" fill={blue}>原样保留 100</text>
      <text x="128" y="112">修正量 2</text>
      <text x="229" y="113" fontSize="20">+</text>
      <text x="31" y="135">100</text><text x="286" y="135">102</text>
    </svg>
  </Figure>;
}

export default function Lesson(){
  return <>
    <p>拍完上一节的划痕照片，你发现相机歪了一点。画面上的十字线没对上工件中心。往右调一个像素，往上调十个像素，就能对齐。</p>
    <p>相机有两个旋钮。横向每格挪一个像素，纵向每格挪十个。你把两个旋钮各拧一格，果然刚刚好。</p>
    <p>现在换成自动校准。先拿这个知道答案的例子，试一下 1.1 学过的梯度下降。明明都是差一格，为什么它会觉得纵向比横向着急一百倍？</p>

    <h2>同样拧一格，差在哪儿？</h2>
    <p>把两个旋钮的读数记作 <M tex="x,y"/>，起点都是 0，目标都是 1。程序看到的是画面。横向偏差是 <M tex="x-1"/> 个像素，纵向偏差是 <M tex="10(y-1)"/> 个像素。把偏差平方，加起来，再除以 2，方便待会儿求导。</p>
    <Eq tex="L=\tfrac12(x-1)^2+\tfrac{100}{2}(y-1)^2"/>
    <Eq tex="\nabla L=(x-1,\,100(y-1))"/>
    <p>那个 100 就是 10 的平方。把损失看成地面的高度，纵向稍微离开目标，地面就升得很快，横向却很平缓。1.1 里细长的等高线，在这台相机上有了具体的来历。</p>
    <p>第一步，梯度是 <M tex="(-1,-100)"/>。学习率取 0.01，纵向刚好归位，横向只走了百分之一格。那就把学习率提到 0.021 吧，横向快了一倍多。纵向呢？</p>
    <p>先走到 2.1。下一步的梯度变成 110，再退回去 2.31 格，到了 −0.21。离目标的距离从 1 变成 1.1，又变成 1.21，来回折返，还越走越远。</p>
    <Eq tex="y_{t+1}-1=(1-100\eta)(y_t-1)"/>
    <p>这里 <M tex="\eta"/> 是学习率，右边括号里的倍数必须介于 −1 和 1 之间，距离才会缩小。要是能分开选，直接给横向用 1，纵向用 0.01，一步就结束了。</p>

    <h2>谁来给每个参数选步子？</h2>
    <p>两个旋钮当然好办。可要调的是几百万个权重呢？事先也没人告诉你哪个方向灵敏。手里正好有一个线索，过去几步，每个方向的梯度通常有多大？</p>
    <p>假设横向最近的梯度是 −1、−1，纵向是 −100、−100。先把各自的梯度平均，保留持续的方向。再除以各自的典型大小，两个结果就都成了 −1。接下来乘同一个学习率，旋钮走的格数也就差不多了。</p>
    <p>为什么不直接除以平均梯度的绝对值？试试 +100、−100。方向抵消了，这很好。可它们的幅度明明很大。还记得上一节量亮度差的办法吗？先平方，平均，再开根号，这次就能得到 100。</p>
    <p>把方向和大小分开记，越近的记录给越多权重，用这样的比值来更新参数，就是 <strong>Adam</strong>（adaptive moment estimation）的主要想法。</p>
    <details>
      <summary>从零开始记，第一步会不会偏小？</summary>
      <p>每个参数有两本账。当前梯度叫 <M tex="g_t"/>，第一本记有正负的梯度，第二本记梯度的平方。实验从两个 0 开始，每一步都这样更新。</p>
      <Eq tex="m_t=0.9m_{t-1}+0.1g_t"/>
      <Eq tex="v_t=0.999v_{t-1}+0.001g_t^2"/>
      <p>横向第一步读到 −1，记下来的却是 −0.1 和 0.001。因为刚开始还没攒够历史，真正观察到的梯度只占了 0.1 和 0.001 的权重。各自除回去，就恢复成 −1 和 1。</p>
      <p>到第 <M tex="t"/> 步，两本账里初始那个零的权重分别剩下 <M tex="0.9^t"/> 和 <M tex="0.999^t"/>。扣掉它们，便是实际记录占的份额。这个修正叫偏差校正（bias correction）。</p>
      <Eq tex="\hat m_t=\frac{m_t}{1-0.9^t},\quad\hat v_t=\frac{v_t}{1-0.999^t}"/>
      <p>把准备走的方向记作 <M tex="d_t"/>。加上很小的数防止除零。对任意一个权重，最后都做一次减法。</p>
      <Eq tex="d_t=\frac{\hat m_t}{\sqrt{\hat v_t}+10^{-8}}"/>
      <Eq tex="w_{t+1}=w_t-\eta d_t"/>
    </details>
    <p>下图横轴是步数，纵轴是旋钮读数。蓝实线画横向，绿虚线画纵向，橙色虚线是目标 1。先点前两组，再保持学习率 0.021 只换 Adam。猜猜哪条线会变得很难找。注意纵轴会跟着读数缩放。</p>
    <Dials/>
    <p>第三组，两条线几乎叠在了一起。纵向的梯度放大一百倍，分子也放大一百倍，分母在开根号之后差不多也放大一百倍。可横向这十二步走得仍旧很慢。所以第四组才把学习率调到 0.1。</p>
    <p>原来，消除了两个方向的尺度差，离选好步长还差一步。更何况，真实网络拧动一个旋钮，可能把两个方向都带着走。每个参数各算各的，也没有处理这种牵连。</p>

    <h2>如果我只想让权重每次缩小 5% 呢？</h2>
    <p>回到 1.2。模型为了追上某几条偶然的记录，可能把一个权重调得很大。我们试过给大权重一些惩罚。换了 Adam，这招还和原来一样吗？</p>
    <p>先把问题说得特别具体。现在权重是 4，我希望它变成 3.8。要是权重是 1，我希望它变成 0.95。假设数据这一步没有意见，梯度为零，之前也没积累过任何方向。</p>
    <p>最直接的办法，照原值扣掉 5%。每次都按比例把权重往零拉一点，叫<strong>权重衰减</strong>（weight decay）。</p>
    <p>普通梯度下降还有一条路。给损失加一项 <M tex="\lambda w^2/2"/>，它给梯度多贡献 <M tex="\lambda w"/>。这里把二分之一写进定义，方便看清系数。学习率 0.1，惩罚系数 0.5，刚好就扣掉 5%。</p>
    <Eq tex="w-0.1\cdot0.5w=0.95w"/>
    <p>现在换成 Adam。起点为 4，惩罚给出的梯度是 2。第一步，校正后的方向账记 2，大小账记 4，开根号又变成 2。用 2 除以 2，几乎正好是 1。乘上学习率，最终只扣掉了 0.1。</p>
    <p>把起点换成 1，梯度成了 0.5，除以自己的大小，结果还是接近 1。又只扣 0.1！刚刚帮助我们摆脱尺度差的那一步，这次也抹去了我们特意保留的比例。</p>
    <p>要保留这个比例，就把两件事分开算。让 Adam 只根据数据的梯度决定 <M tex="d_t"/>。另外，从原权重上扣掉指定的比例。这就是 <strong>AdamW</strong> 里的解耦（decoupled）。</p>
    <Eq tex="w_{t+1}=(1-\eta\lambda)w_t-\eta d_t"/>
    <p>下图每行的竖虚线是零，横条的末端是当前权重。蓝色把平方惩罚放进 Adam 的两本账，绿色单独扣。保持数据梯度为零。先比较起点 1 和 4，再猜猜一直走下去，哪条可能跑到零的左边？</p>
    <Shrink/>
    <p>单独衰减时，只要每次扣的比例在 0 和 1 之间，原来为正的数就会一直为正。蓝条却带着之前积累的方向，靠近零也可能刹不住。若数据同时也在推，连绿条都可能变长。衰减规定的只是其中一笔账。</p>

    <h2>只有二十四次机会，开头要不要慢一点？</h2>
    <p>相机校准又出了个小麻烦。传送带刚开机，前两张照片被震歪了，它们让旋钮对准 −3。之后二十二张都很清楚，目标是 1。每一步看一张照片，误差平方除以 2，继续用 Adam。这一回关掉权重衰减。</p>
    <p>我们知道前两张有问题，当然可以直接扔掉。故意留下来，是为了模拟训练刚开始时，碰巧先看到几条不太有代表性的数据。两本账里还什么都没有，最初几次观察就显得特别重要。</p>
    <p>试试前四步把学习率从峰值的四分之一逐步提到峰值。这叫<strong>预热</strong>（warmup）。后半程还要不要走这么快？可以用半条余弦曲线，平滑地把学习率降到零。把走完预热后经过的进度记为 <M tex="u"/>，从 0 走到 1。</p>
    <Eq tex="\eta(u)=\frac{\eta_{\max}}{2}(1+\cos(\pi u))"/>
    <p>走到一半，余弦值为零，学习率正好减半。这就是余弦退火（cosine annealing）。现在先猜一下，开头走得小、结尾也走得小，二十四步到底够不够？</p>
    <p>两幅图横轴都是步数。上图纵轴是这一步用的学习率，下图纵轴是读数。先看下图绿线最低降到多少，再看最后一点离橙线还有多远。下图蓝线始终用相同的峰值跑完全程。</p>
    <Pace/>
    <p>峰值取 0.3 时，预热四步让最偏的位置从约 −0.79 收回到 −0.45。再加上余弦下降，最后却只走到 0.56。把预热拉到十二步，最后反倒到了 0.99。峰值更晚出现，那时错照片留下的影响已经小多了。</p>
    <p>先别把十二步当成口诀。把峰值减到 0.05 再试一次。步数有限，预热也会占用原本能用来前进的机会。顺便看看 AdamW 的式子，学习率变了，每步扣掉的比例也跟着变了。</p>

    <h2>还有一种调整，连旋钮都不用碰</h2>
    <p>拍得足够准以后，多数照片只需要很小的修正。比如某个位置原来的亮度是 100，理想值是 102。让一串新加的层直接算出 102，和让它们只算差的那 2，哪个更容易保留原图？</p>
    <p>顺着图里的两条路读。上面直接把 100 送过去，下面只负责交出修正量。想想如果下面还没学会，暂时输出零，会发生什么？</p>
    <Shortcut/>
    <p>原图原样通过了。把那条直达的路叫跳跃连接（skip connection），让其余的层负责差值，也就是<strong>残差</strong>（residual）。用 <M tex="F"/> 表示计算修正量的部分，在一个数的例子里，回传时还可以用上 2.1 的汇合相加。</p>
    <Eq tex="z=x+F(x),\quad\frac{dz}{dx}=1+F'(x)"/>
    <p>如果输入变化时，修正量几乎不变，梯度还能沿直达的路传回来。要是两条路恰好贡献 1 和 −1，它们也会抵消。结构改变了训练的难易程度，仍然需要检查真实的梯度。</p>
    <details>
      <summary>训练题早就全对了，继续跑还有意义吗？</summary>
      <p>有个有趣的实验。给模型一部分整数对，让它预测两数相加再除以某个数后的余数。背下见过的数对就能拿到训练满分，剩下的数对却未必能答对。</p>
      <p>有些小型实验中，模型在训练满分后又走了许多步，才突然开始答对大量没见过的题。这个延迟出现的泛化现象叫 grokking。分类答对以后，模型给正确答案的概率仍可能从 0.6 提到 0.9，损失依然可以变化。</p>
      <p>并非所有训练都会等到这一天。想知道延长训练是否值得，可以预留一组验证题，比较不同训练时长下的表现，把测试题留到最后。</p>
    </details>
    <blockquote>AdamW decouples weight decay from the gradient update.</blockquote>
    <p>读到 <em>decouple A from B</em>，就回想起那两根横条。A 是从原权重中按比例扣掉的部分，B 是两本账算出来的调整。</p>
    <Summary problem="相机两个方向都差一格，同一个学习率却让一边迟迟不到，另一边越调越偏。"
      method="Adam 分别估计每个方向的梯度和典型大小。要按比例缩小权重，就用 AdamW 把衰减单独算。预热和后续降速管的是何时走多快。"
      limit="尺度接近也可能一起走过头。步数有限，过早降速可能到不了目标。直达路径可以保留信息，也可能和另一条路相互抵消。"
      transfer="如果学习率减半，却希望 AdamW 每步仍扣掉原权重的 5%，衰减系数要怎么调？如果又把训练步数翻倍，累计扣掉的比例还一样吗？"/>
  </>;
}
