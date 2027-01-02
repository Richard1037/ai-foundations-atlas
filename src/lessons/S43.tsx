import { useState } from 'react';
import { Choices, Eq, Figure, Lab, M, Slider, Summary } from './Kit';

const a='var(--a)', b='var(--b)', c='var(--c)', ink='var(--ink)', dim='var(--dim)', rule='var(--rule)';
const fmt=(v:number)=>+v.toFixed(3);
const active=(options:number[][],current:number[])=>options.findIndex(row=>row.every((x,i)=>x===current[i]));

function Timelines(){
  return <Figure label="按同一毫秒刻度，A 的计算和搬运各需 1、4 毫秒，B 各需 2、1 毫秒。假想二者从同一时刻开始。">
    <svg viewBox="0 0 320 202" fontSize="13" fill={ink}>
      {[0,1,2,3,4].map(t=><g key={t} textAnchor="middle">
        <path d={'M'+(70+54*t)+' 14 V167'} stroke={rule}/>
        <text x={70+54*t} y="187">{t}</text>
      </g>)}
      <text x="8" y="187" fill={dim}>毫秒</text>
      {[1,4,2,1].map((v,i)=><g key={i} transform={'translate(0 '+(28+34*i+(i>1?20:0))+')'}>
        <text x="6" y="5">{i>1?'B':'A'} {i%2?'搬运':'计算'}</text>
        <rect x="70" y="-10" width={54*v} height="20" rx="4" fill={i%2?b:a} opacity=".8"/>
        <text x={77+54*v} y="5">{v}</text>
      </g>)}
      <path d="M286 11V79 M178 96V163" stroke={ink} strokeDasharray="3 3"/>
    </svg>
  </Figure>;
}

// GFLOP / (TFLOP/s) and GB / (TB/s) are both in milliseconds here.
export function roof(ops:number,gb:number,peak:number,bw:number){
  const compute=ops/peak, memory=gb/bw;
  const intensity=ops/gb, ridge=peak/bw;
  return {compute,memory,ms:Math.max(compute,memory),intensity,ridge,speed:Math.min(peak,bw*intensity)};
}
const devices=[[120,6,120,1.5],[120,6,240,1.5],[120,6,120,3],[240,1.5,120,1.5]];
function RoofLab(){
  const [params,set]=useState(devices[0]);
  const [ops,gb,peak,bw]=params;
  const d=roof(ops,gb,peak,bw);
  const X=(x:number)=>42+x*0.85, Y=(y:number)=>169-y*.59;
  return <Lab title="多花一笔预算，先买计算能力还是带宽？">
    <Choices items={['原方案 A','算力翻倍','带宽翻倍','改用方案 B']} active={active(devices,params)} onSelect={i=>set(devices[i])}/>
    <Figure label={'计算强度 '+fmt(d.intensity)+'，转折点 '+fmt(d.ridge)+'，吞吐率上限 '+fmt(d.speed)+' TFLOP/s'}>
      <svg viewBox="0 0 320 216" fill={dim} fontSize="12">
        <text x="5" y="15">TFLOP/s</text>
        {[0,60,120,180,240].map(i=><g key={i}>
          <path d={'M42 '+Y(i)+' H297'} stroke={rule}/>
          <text x="35" y={Y(i)+4} textAnchor="end">{i}</text>
        </g>)}
        {[0,60,120,180,240,300].map(i=><text key={i} x={X(i)} y="185" textAnchor="middle">{i}</text>)}
        <text x="170" y="207" textAnchor="middle">每搬 1 字节做几次运算</text>
        <path d={'M42 169 L'+X(d.ridge)+' '+Y(peak)} stroke={b} strokeWidth="3"/>
        <path d={'M'+X(d.ridge)+' '+Y(peak)+' H297'} stroke={a} strokeWidth="3"/>
        <path d={'M'+X(d.ridge)+' '+Y(peak)+' V169'} stroke={dim} strokeDasharray="4 4"/>
        <circle cx={X(d.intensity)} cy={Y(d.speed)} r="5" fill={c} stroke={ink}/>
      </svg>
    </Figure>
    <div className="metrics">
      <span>强度 {fmt(d.intensity)}</span><span>交点 {fmt(d.ridge)}</span>
      <span>计算 {fmt(d.compute)} ms</span><span>搬运 {fmt(d.memory)} ms</span>
    </div>
    <p className="readout" aria-live="polite">至少要 {fmt(d.ms)} 毫秒。{d.compute===d.memory?'两项刚好打平。单独提速一项，另一项就会限制速度。':d.compute>d.memory?'计算时间更长。带宽再加一倍，下界也不会变。':'搬运时间更长。试着只加算力，看看橙点动不动。'}</p>
    <Slider label="运算量（GFLOP）" min={60} max={300} step={30} value={ops} onChange={x=>set([x,gb,peak,bw])}/>
    <Slider label="总读写量（GB）" min={1} max={8} step={.5} value={gb} onChange={x=>set([ops,x,peak,bw])}/>
    <Slider label="算力（TFLOP/s）" min={60} max={240} step={30} value={peak} onChange={x=>set([ops,gb,x,bw])}/>
    <Slider label="带宽（TB/s）" min={1} max={3} step={.5} value={bw} onChange={x=>set([ops,gb,peak,x])}/>
  </Lab>;
}

// Fixed backbone. Extra parameters here represent a bigger embedding table.
export function budget(billions:number,batch:number,length:number,saved:number){
  const acts=2*batch*length*2048*24*saved/1e9;
  const groups=[2*billions,2*billions,12*billions,acts];
  return {groups,total:groups.reduce((x,y)=>x+y,0)};
}
const setups=[[1,8,2048,4],[1,16,2048,4],[1,16,2048,1],[7,1,2048,1]];
function MemoryLab(){
  const [params,set]=useState(setups[0]);
  const [n,batch,seq,keep]=params;
  const {groups,total}=budget(n,batch,seq,keep);
  const X=(v:number)=>12+288*v/Math.max(26,total);
  return <Lab title="24 GB，哪一笔最值得省？">
    <Choices items={['每批 8 条','翻到 16 条','只留一份','七十亿参数']} active={active(setups,params)} onSelect={i=>set(setups[i])}/>
    <Figure label={'训练估算 '+fmt(total)+' GB，显存为 24 GB'}>
      <svg viewBox="0 0 316 194" fontSize="13" fill={ink}>
        {groups.map((v,i)=>{
          const start=groups.slice(0,i).reduce((x,y)=>x+y,0),color=[a,b,c,dim][i];
          return <g key={i}>
            <rect x={X(start)} y="38" width={X(v)-12} height="24" fill={color}/>
            <rect x="12" y={80+i*27} width="12" height="12" rx="3" fill={color}/>
            <text x="34" y={91+i*27}>{['权重','梯度','主副本与两份历史','中间结果'][i]}</text>
            <text x="300" y={91+i*27} textAnchor="end">{fmt(v)} GB</text>
          </g>;
        })}
        <path d={'M'+X(24)+' 28V70'} stroke={ink} strokeWidth="2" strokeDasharray="3 2"/>
        <text x={X(24)} y="20" textAnchor="middle">24 GB</text>
      </svg>
    </Figure>
    <p className="readout" aria-live="polite">合计 {fmt(total)} GB。{16*n>24?'光是训练状态就已经超出容量。把批次减到 1 也没用。':total>24?'至少超出 '+fmt(total-24)+' GB。试着少存几份中间结果。':'账面还剩 '+fmt(24-total)+' GB。实际运行还要给临时缓冲区留空间。'}</p>
    <Slider label="参数个数（十亿）" min={.5} max={7} step={.5} value={n} onChange={x=>set([x,batch,seq,keep])}/>
    <Slider label="每批的序列数" min={1} max={16} step={1} value={batch} onChange={x=>set([n,x,seq,keep])}/>
    <Slider label="每条的词元数" min={512} max={4096} step={512} value={seq} onChange={x=>set([n,batch,x,keep])}/>
    <Slider label="每层存几份同形状的中间结果" min={1} max={4} step={1} value={keep} onChange={x=>set([n,batch,seq,x])}/>
  </Lab>;
}

// Scores are expressed in base-two units. Combine two local sums in a shared scale.
export function tiled(gap:number,shift:number){
  const scores=[shift,shift+1,shift+gap,shift+gap+1];
  const weights=scores.map(x=>2**x);
  const sum=weights.reduce((x,y)=>x+y,0);
  const raw=weights.reduce((v,w,i)=>v+w*(i<2?2:10),0)/sum;
  const m=Math.max(...scores);
  const ratios=[2**(scores[1]-m),2**(scores[3]-m)];
  const left=1.5*ratios[0],right=1.5*ratios[1];
  const output=(left*2+right*10)/(left+right);
  const check=scores.map(x=>2**(x-m));
  const reference=check.reduce((v,w,i)=>v+w*(i<2?2:10),0)/check.reduce((x,y)=>x+y,0);
  return {scores,raw,left,right,output,reference};
}
const gaps=[[0,0],[2,0],[-2,0],[2,1100]];
function TileLab(){
  const [params,set]=useState(gaps[1]);
  const [gap,shift]=params;
  const {scores,raw,left,right,output,reference}=tiled(gap,shift);
  return <Lab title="拆成两块，答案还能一样吗？">
    <Choices items={['两块打平','右边高两分','左边高两分','一起加 1100']} active={active(gaps,params)} onSelect={i=>set(gaps[i])}/>
    <Figure label={'四个分数依次为 '+scores.join('、')+'。左块占总权重 '+fmt(100*left/(left+right))+'%，右块占 '+fmt(100*right/(left+right))+'%。加权平均为 '+fmt(output)+'，两块直接平均为 6。'}>
      <svg viewBox="0 0 310 206" fontSize="13" textAnchor="middle" fill={ink} aria-hidden="true">
        {scores.map((v,i)=><g key={i} transform={'translate('+(43+75*i)+' 23)'}>
          <rect x="-32" y="-16" width="64" height="53" rx="7" opacity=".13" fill={i<2?a:b}/>
          <text y="3">分 {v}</text><text y="25">值 {i<2?2:10}</text>
        </g>)}
        <text x="80" y="81" fill={a}>左块 {fmt(100*left/(left+right))}%</text><text x="230" y="81" fill={b}>右块 {fmt(100*right/(left+right))}%</text>
        <rect x="11" y="94" width="288" height="19" rx="3" fill={b}/>
        <rect x="11" y="94" width={288*left/(left+right)} height="19" rx="3" fill={a}/>
        <text x="155" y="136">左块的值是 2，右块的值是 10</text>
        <path d="M24 166H286" stroke={dim} strokeWidth="1.5"/>
        {[2,6,10].map((v,i)=><g key={v} transform={'translate('+(24+131*i)+' 166)'}>
          <path d="M0 -9V9" stroke={dim} strokeWidth="2"/>
          <text y="29">{i===1?'两块平均 6':v}</text>
        </g>)}
        <circle cx={24+(output-2)*262/8} cy="166" r="5" fill={c} stroke={ink}/>
        <text x={Math.max(24,Math.min(286,24+(output-2)*262/8))} y="157" fill={ink} fontWeight="600">{fmt(output)}</text>
      </svg>
    </Figure>
    <div className="metrics"><span>平均两块 6</span><span>分块合并 {fmt(output)}</span>
      <span>整行稳定计算 {fmt(reference)}</span><span>直接求幂 {Number.isFinite(raw)?fmt(raw):'溢出'}</span></div>
    <p className="readout" aria-live="polite">{!Number.isFinite(raw)?'直接求幂已经超出浮点数范围。减去最大值以后，差距完全没变。':shift?'四个分数一起提高，差距不变。再调到 1100 看看。':!gap?'两边权重和一样，平均两块碰巧就对了。':gap>0?'右边那两个 10 占了更多份额，答案就靠近 10。':'左边那两个 2 权重更大，答案落在 6 的左边。'}</p>
    <Slider label="右块比左块高几分" value={gap} min={-8} max={8} step={1} onChange={x=>set([x,shift])}/>
    <Slider label="全部分数一起增加" value={shift} min={0} max={1100} step={100} onChange={x=>set([gap,x])}/>
  </Lab>;
}

export default function Lesson(){
  return <>
    <p>你给学校的题库做了一个检索工具。问它「有哪些题能用单调队列优化」，它要给一大批题目打分。同学提了个改法，打分的时候，宁可把几个中间结果再算一遍。</p>
    <p>你数了一下。原来的方案 A 做 1200 亿次运算，改完的 B 要做 2400 亿次。两种方案的答案一模一样。打比赛的时候，碰到这么明显的常数差，可能连跑一下的兴趣都没有。</p>
    <p>可同学还有一张表没给你看。显卡有一块专门存数据的内存，叫显存。每搬十亿字节（byte）就记作 1 GB。A 要在显存和计算单元之间来回搬 6 GB 数据，B 只搬 1.5 GB。现在你还敢只看第一张表吗？</p>
    <p>把两张表并在一起。每一行是一种方案，最后一列只数搬过的数据，反复读同一块也要重复计数。先看两列的变化方向。</p>
    <table><thead><tr><th>方案</th><th>运算次数</th><th>读写总量</th></tr></thead>
      <tbody><tr><th>A</th><td>1200 亿</td><td>6 GB</td></tr>
      <tr><th>B</th><td>2400 亿</td><td>1.5 GB</td></tr></tbody></table>
    <h2>先算两只秒表</h2>
    <p>先别急着换算单位。假想一张显卡，把计算和搬运分别计时，看看哪只秒表最后停。横轴从左往右是毫秒（ms），一毫秒是千分之一秒。上面两条是 A，下面两条是 B。蓝条看计算，绿条看搬运，虚线标出每组最晚停下来的那只表。B 的计算条长了一倍，它的虚线却往哪边走了？</p>
    <Timelines/>
    <p>A 算完只要 1 毫秒，还得等数据搬完。B 算了 2 毫秒，搬运却只要 1 毫秒。图里有个很乐观的假设，计算和搬运可以同时开始，短的那段能完全藏在长的那段里。</p>
    <p>现在核对一下条形的长度。它每秒最多能做 120 万亿次浮点运算，也就是用机器里能表示小数的数值格式做计算。读写显存的速度最多是每秒 1.5 万亿字节。前者叫峰值算力，后者叫显存带宽（memory bandwidth）。</p>
    <p>这里把一次浮点加法或乘法各记为一个 FLOP（floating-point operation）。G 表示十亿，T 表示一万亿。比如 1200 亿次写成 120 GFLOP，每秒做 120 万亿次写成 120 TFLOP/s。末尾的 /s 读作「每秒」，所以刚才的带宽可以写成 1.5 TB/s。</p>
    <p>先只算 A。把运算量除以每秒最多能做的次数，得到所需的最短时间。哪怕把机器用到极限，也得用 0.001 秒（s），也就是 1 毫秒。读写完那 6 GB 呢？</p>
    <Eq tex="\frac{120\times10^9}{120\times10^{12}}=0.001\ \mathrm{s}"/>
    <Eq tex="\frac{6\times10^9}{1.5\times10^{12}}=0.004\ \mathrm{s}"/>
    <p>B 的运算量是 A 的两倍，按同样的算力要 2 毫秒。读写量降到 A 的四分之一，按同样的带宽也就只要 1 毫秒了。</p>
    <p>如果一边搬第二批数据一边算第一批，两段时间就有一部分重叠，所以 A 未必需要把 1 和 4 加起来花足 5 毫秒。但无论怎么安排，都不能比图里那条虚线更早完成。</p>
    <p>这个不能再短的时间叫下界。A 的下界是 4 毫秒。B 虽然多做了运算，下界反倒只有 2 毫秒。</p>
    <p>把运算量记作 <M tex="F"/>、总读写字节数记作 <M tex="D"/>，每秒能算多少次、能搬多少字节的上限分别记作 <M tex="P"/> 和 <M tex="B"/>。下面的 <M tex="\max"/> 取两项里较大的时间，正是虚线落下的位置。</p>
    <Eq tex="t_{\min}=\max\!\left(\frac FP,\frac DB\right)"/>
    <p>按图里的单位，十亿除以一万亿正好得到千分之一，所以直接用这两行数字相除，答案就是毫秒。</p>
    <Eq tex="t_{\min,A}=\max(120/120,6/1.5)=4\ \mathrm{ms}"/>
    <Eq tex="t_{\min,B}=\max(240/120,1.5/1.5)=2\ \mathrm{ms}"/>
    <p>这能直接拿来预测实际耗时吗？</p>
    <p>这还不能断言 B 一定快。我们不知道能重叠多少，也没算等待第一批数据、安排工作和同步的时间。这个估算有个很实在的用途。有人说只换一块算力翻倍的芯片，A 就能跑到 2 毫秒，你现在能指出哪里不对了。</p>
    <h2>再多做几次运算，什么时候才会真的慢下来？</h2>
    <p>假设搬来的每个字节只够做 20 次运算。哪怕带宽用满，每秒送来 1.5 万亿字节，也只能供得上 30 万亿次运算。剩下的算力就闲着了。</p>
    <p>拿运算次数除以读写字节数，这个比值叫<strong>计算强度</strong>（arithmetic intensity），记作 <M tex="I"/>。刚才的 20 正是 A 的强度。</p>
    <Eq tex="I=\frac FD,\qquad I_A=\frac{120}{6}=20,\quad I_B=\frac{240}{1.5}=160"/>
    <p>两个下标 A 和 B 表示方案。两边都用十亿作单位，约掉之后就剩「次运算每字节」。所以 B 每搬同样多的数据，能做的运算是 A 的八倍。</p>
    <p>把峰值算力记作 <M tex="P"/>，带宽记作 <M tex="B"/>。这里的 <M tex="B"/> 和方案编号无关。带宽乘强度 <M tex="BI"/>，就是搬运供得上的每秒运算次数。实际每秒完成的运算次数叫吞吐率，给它加个下标 actual。下面的 <M tex="\min"/> 表示取较小值，整句读作「实际吞吐率不能超过两道上限里较低的那道」。</p>
    <Eq tex="P_{\rm actual}\le \min(P,\ B I)"/>
    <p>把两种方案的强度分别代入，下面的单位都是每秒万亿次。看看限制速度的那一项是怎样换边的。</p>
    <Eq tex="\min(120,1.5\times20)=30"/>
    <Eq tex="\min(120,1.5\times160)=120"/>
    <p>两边刚好打平时，<M tex="I=P/B=120/1.5=80"/>，也就是每搬一个字节做 80 次运算。画成图，左边是随强度上升的斜线，右边是水平线，形状像屋顶。这就是 <strong>Roofline 模型</strong>。</p>
    <p>横轴看每个字节能做多少次运算，纵轴看每秒能做多少万亿次运算。橙点是当前任务可能达到的上限，竖虚线是两段的交点。先选 A，猜一下只把算力翻倍，橙点会不会跟着水平线一起往上走？再试带宽翻倍。</p>
    <RoofLab/>
    <p>如果你选了 B，会看到强度变成了 160，已经越过交点。再去省那一小段读写，理想下界不变。以后看到一篇论文说运算次数减少了三成，可以顺便问问，原来那个点在图的哪一边？</p>
    <h2>明明只有 2 GB 的权重，24 GB 怎么还会不够？</h2>
    <p>你打算用同一张卡训练检索模型。它有十亿个需要学出来的数，也就是参数，文件里每个数占 2 字节。放进 24 GB 显存，怎么看都很宽裕。刚开始训练，却发现一次能放进去几条题目，也就是批次大小，都没法随便选。</p>
    <p>回想一次更新。做预测要读权重，往回算要存梯度，记录损失对各个权重的变化有多敏感。用 Adam 这个更新方法，还要给每个权重记两笔历史，分别跟踪过去的梯度和梯度平方的加权平均。若每次只改一点点，用精度较低的数存权重，改动还可能直接被舍掉。</p>
    <p>一个字节有 8 位。试试用 16 位的浮点格式 BF16（bfloat16）存一个数，只要 2 字节。代价呢？从 256 往上，紧邻的下一个可表示的数就是 258。加 0.25 再舍入，结果仍是 256。连加八次，每次都把结果存回 BF16，还是 256。如果把累加过程留在精度更高的 32 位浮点格式（FP32）里，最后再转一次，就能得到 258。</p>
    <p>所以有一种<strong>混合精度</strong>（mixed precision）训练方案，用 BF16 做主要计算，另留一份 FP32 权重负责积累小更新。按这个具体方案，算一算每个参数要占几字节。</p>
    <table>
      <thead><tr><th>存什么</th><th>格式</th><th>字节</th></tr></thead>
      <tbody>
        <tr><td>计算用的权重</td><td>BF16</td><td>2</td></tr>
        <tr><td>梯度</td><td>BF16</td><td>2</td></tr>
        <tr><td>更新用的主副本</td><td>FP32</td><td>4</td></tr>
        <tr><td>Adam 的两笔历史</td><td>FP32</td><td>8</td></tr>
      </tbody>
    </table>
    <p>把参数个数记成 <M tex="N"/>。表里四行都要按参数个数分配空间，把合计字节数记作 <M tex="M_0"/>。</p>
    <Eq tex="M_0=N(2+2+4+8)=16N"/>
    <p>合计 16 字节，十亿个参数就要 16 GB。不同训练框架保留的副本和精度可能不同。这里所有 GB 都按十亿字节算。</p>
    <p>还漏了一项。2.1 里算箱子容量时，为了往回求导，得记住底面积和总高。这里也得保存各层的中间结果，叫激活值（activations）。把一道题的文字切成模型能处理的小段，每段叫一个词元（token）。</p>
    <p>一次放进 8 条序列，每条 2048 个词元。假设有 24 层，每层为每个词元留下 4 份读数，每份 2048 个 BF16 数，每个数 2 字节。照这个顺序乘下去，答案的单位就是字节。</p>
    <p>先看左图里一行有多长，再看右图把几张表叠在了一起。每个词元横着排一行数，一道题有 2048 行，八道题叠成八张表。这样的数组有三个方向，形状按「序列数、每条词元数、每个词元的读数个数」写作 <M tex="(8,2048,2048)"/>。</p>
    <Figure label="左边每行是一个词元的 2048 个数，整张表有 2048 行。右边每批叠 8 张这样的表，每层留 4 份，共 24 层。">
      <svg viewBox="0 0 312 140" fill={ink} fontSize="13" textAnchor="middle" aria-hidden="true">
        <text x="83" y="17">每行 2048 个数</text>
        {[0,1,2,3].map(y=><g key={y}>
          {[0,1,2,3,4,5].map(x=><rect key={x} x={15+x*23} y={30+y*19} width="20" height="16" rx="2" fill={y===0?a:dim} opacity={y===0?1:.26}/>)}
        </g>)}
        <text x="83" y="125">每题 2048 行</text>
        <path d="M156 68h23l-6-5m6 5-6 5" stroke={ink} fill="none"/>
        {Array.from({length:8},(_,i)=><rect key={i} x={209-i*3} y={28+i*5} width="83" height="43" rx="4" stroke={b} fill="var(--paper)"/>)}
        <text x="230" y="90">8 张表</text><text x="242" y="125">每层留 4 份</text>
      </svg>
    </Figure>
    <p>图里只画了几行几列。用 <M tex="n,L,d"/> 表示这三个方向的长度，层数为 <M tex="H"/>，每层留 <M tex="k"/> 份，每个数占 <M tex="b"/> 字节。中间结果的总字节数就是 <M tex="M_1=nLdHkb"/>。照前面的题意代入。</p>
    <Eq tex="M_1=8\times2048^2\times24\times4\times2"/>
    <Eq tex="M_1=6\,442\,450\,944\ \mathrm{B}"/>
    <p>光这一项就要约 6.44 GB。先猜一下，把每批的序列数翻倍，会跟着翻倍的是哪一项？图里从左往右把各项接起来，竖线是容量上限。每次都按当前总量调整刻度，注意看各项旁边的数字。</p>
    <MemoryLab/>
    <p>每批 16 条，合计约 28.88 GB。每层只留一份，需要另外三份时再算一遍，就降到了约 19.22 GB。这是用重算换空间，叫激活检查点（activation checkpointing）。如果仅仅保留权重、梯度和两笔历史就已经超了，这一招也没有用。</p>
    <p>这里为便于分开算，改变参数量时保持层数和宽度不变，可以想象只改了词表大小。真实训练还有临时数组、框架占用和不同时间释放的中间结果。估算完，仍得观察实际的显存峰值。</p>
    <h2>能不能让那张大表从一开始就不进显存？</h2>
    <p>回到题库。还记得 2.4 里根据分数分配权重的注意力吗？模型可以同时用好几套办法打分，各取一份结果。每套叫一个注意力头（head）。只看一个头，4096 个位置，每个位置都要和全部位置打分。如果把分数存成两字节的数，这张表就占 <M tex="4096\times4096\times2"/> 字节，约 33.55 MB（每 MB 是一百万字节）。还有别的头、别的样本。先写出整张表，再读回来算权重，搬运可不便宜。</p>
    <p>先解决其中一行。假设四个分数是 0、1、2、3，对应要读的值是 2、2、10、10。为了手算，我们把 2 提到各个分数次方，得到 1、2、4、8 份。每个值乘自己的份数，加起来再除以总份数。</p>
    <p>这就是把分数变成权重再做加权平均。通常用的 softmax 以自然常数 <M tex="e"/> 为底取指数，再除以指数总和。要得到这里同一组份数，把每个分数先乘上 2 的自然对数 <M tex="\ln 2"/> 即可，因为 <M tex="e^{\ln 2}=2"/>。</p>
    <p>用 <M tex="s_j"/> 表示这一行第 <M tex="j"/> 列的分数，<M tex="v_j"/> 是对应的值，<M tex="w_j"/> 是它分到的权重。分母遍历这一行所有列，保证权重加起来为 1。把最后读出的数记作 <M tex="o"/>。</p>
    <Eq tex="w_j=\frac{2^{s_j}}{\sum_k2^{s_k}},\qquad o=\sum_jw_jv_j"/>
    <p>比如第 4 列拿到 <M tex="8/15"/> 的权重，光这一列就贡献了 <M tex="80/15"/>。四列合起来呢？</p>
    <Eq tex="\frac{1\cdot2+2\cdot2+4\cdot10+8\cdot10}{1+2+4+8}=8.4"/>
    <p>假如芯片里那块又小又快的存储一次只放得下两个分数呢？先算左边得到 2，再算右边得到 10，平均居然是 6。少记了什么？</p>
    <p>左边只占 3 份，右边占 12 份。扔掉每一块的总份数，只留下平均值，就再也不知道两块该怎么合并了。那就给每块同时记下分子和分母。</p>
    <p>还有个麻烦。分数特别大时，指数可能大到机器都存不下，这叫溢出。好在分子分母同除一个数，比值不变。把每个分数都减掉本块最大值，再取指数，最大那项就只有 1。</p>
    <p>左块减去 1，右块减去 3。现在两块各自的分母都成了 1.5。它们又一样大了！别急，左块只除过 2，右块已经除过 8。只要把左块的分子和分母再乘四分之一，就和右块在同一个尺度上了。</p>
    <Eq tex="\frac{3/4+15}{1.5/4+1.5}=8.4"/>
    <p>下面四个小格从左到右给出分数和对应的值。横条的蓝、绿两段表示对齐后两块各占的份额。下面的数轴从 2 到 10，中点 6 是直接平均两块的答案，圆点是按份额合并的答案。先选「两块打平」，再选「右边高两分」。圆点会靠近哪一头？</p>
    <p>再试「一起加 1100」。「整行稳定计算」会先减去全行最大分数，「直接求幂」直接算 2 的分数次方。哪一种会溢出？圆点的位置该不该变？</p>
    <TileLab/>
    <p>如果后面还有一百块，也能用同样的方式接着算。</p>
    <p>刚才左块只用了两项，减去最大分数后，它们的份数为 0.5 和 1。右块也一样。先把两块的账对齐，再看通式。</p>
    <table><thead><tr><th>块</th><th>最大分</th><th>分母</th><th>分子</th></tr></thead>
      <tbody><tr><th>左</th><td>1</td><td>1.5</td><td>3</td></tr>
      <tr><th>右</th><td>3</td><td>1.5</td><td>15</td></tr></tbody></table>
      <p>每块用三个量概括。最大分数 <M tex="m"/>，减去最大分数后的指数和 <M tex="\ell"/>（读作小写 L），以及用这些指数乘对应值再求和得到的 <M tex="u"/>。后两项就是分母和分子。</p>
      <p>已有结果和新块分别标为 1 和 2。先用 <M tex="\max"/> 取两块中更大的分数当共同基准。下标 <M tex="i"/> 指第 1 或第 2 块，<M tex="r_i"/> 是第 <M tex="i"/> 块换到新基准时要乘的倍数。比如刚才左块要乘 <M tex="2^{1-3}=1/4"/>。</p>
      <Eq tex="m=\max(m_1,m_2),\quad r_i=2^{m_i-m}"/>
      <Eq tex="\ell=r_1\ell_1+r_2\ell_2,\quad u=r_1u_1+r_2u_2"/>
      <p>合并后留下来的仍然只有这三个量，可以继续接收下一块，最后输出分子除以分母 <M tex="u/\ell"/>。实际的值是一串数时，分子也换成一串数，按位置做同样的运算。</p>
    <p>合并后的三个数是 <M tex="m=3"/>、<M tex="\ell=1.875"/> 和 <M tex="u=15.75"/>。最后做一次除法，<M tex="15.75/1.875=8.4"/>，和整行计算吻合。</p>
    <p>这样边读边合并，叫在线 softmax（online softmax）。「在线」说的是看完一块就能更新，不用等整行到齐。查询表示要找什么，键用来跟查询打分，值是最后要读出的内容。FlashAttention 把一小块查询和键、值放入芯片里那块高速存储，算完就更新这些量。完整的分数表和权重表都不用写回显存。反向传播求梯度时，还可以把需要的分数再算出来。</p>
    <p>现在回头看同学的方案 B，多算几步就有理由了。普通的稠密注意力仍要比较所有位置对，计算量仍随长度的平方增长。节省的是大表的存储和来回读写。实数运算下结果相同，浮点数换了相加的顺序，末几位可能不同。</p>
    <blockquote lang="en">The kernel is bandwidth-bound even though it performs fewer floating-point operations.</blockquote>
    <p>这里的 kernel 指交给显卡执行的一段计算。看到 bandwidth-bound，就想想 A 的两只秒表。计算那只早就停了。</p>
    <Summary groups={[
      ["算多少，搬多少", [
        ["浮点运算与吞吐率","一次浮点加法或乘法算一个 FLOP，乘后再加算两个。GFLOP 表示十亿次，TFLOP/s 表示每秒万亿次。运算量 $F$ 除以实测时间才是实际吞吐率。","Floating-point operations and throughput"],
        ["显存、读写量与带宽","显存容量管同时能放多少。读写量 $D$ 累计芯片和显存之间搬过的字节，同一块读三次算三次。带宽 $\\mathrm{BW}$ 管每秒能搬多少。这里 $1\\,\\mathrm{GB}=10^9$ 字节。","GPU memory, traffic and bandwidth"],
        ["时间下界与重叠","峰值算力为 $P$。即使两项完全重叠，也至少要 $\\max(F/P,D/\\mathrm{BW})$。A 的两项各需 1、4 毫秒，B 各需 2、1 毫秒。下界分别为 4、2 毫秒，实际还要看调度、等待和同步。","Runtime lower bound and overlap"],
        ["计算强度","$I=F/D$ 表示每搬 1 字节做几次运算。A 用 120 GFLOP 配 6 GB，强度为 20。B 用 240 GFLOP 配 1.5 GB，强度为 160。复用已读入的数据能提高这个比值。","Arithmetic intensity (AI)"]
      ]],
      ["从屋顶图找瓶颈", [
        ["屋顶模型","横轴是计算强度，纵轴是吞吐率。一个交给显卡执行的计算任务叫 kernel。它的吞吐率上限是 $\\min(P,I\\,\\mathrm{BW})$。峰值 120 TFLOP/s、带宽 1.5 TB/s 时，A 和 B 的上限分别为 30 和 120 TFLOP/s。","Roofline model"],
        ["转折点与瓶颈","交点 $I^*=P/\\mathrm{BW}$ 在示例中为 80 FLOP/B。左边受带宽限制，A 只加算力仍需至少 4 毫秒。右边受计算限制，B 单独加带宽也缩不短 2 毫秒的下界。","Ridge point and limiting resource"],
        ["批次、序列和特征宽度","一批 $n$ 条序列，每条 $L$ 个词元，每个词元 $d$ 个数，排成形状 $(n,L,d)$。固定层数和宽度，批次翻倍会让这张表的存储翻倍，模型权重仍可共用。","Batch size, sequence length and width"],
        ["参数量与模型宽度","一个 $d$ 维向量映到 $4d$ 维，权重表就有 $4d^2$ 个数。可用 $12Hd^2$ 粗估 $H$ 层 Transformer 的主要矩阵参数量。固定层数，宽度翻倍，估计参数量约变为四倍。","Parameter count and model width"],
        ["预填充与解码","前馈网络对每个词元复用一套权重。预填充同时处理输入的许多位置，逐步解码每条序列一次只算一个新位置。把更多序列合成一批，能分摊解码时读权重的成本。","Prefill and decoding"],
        ["逐词元归一化","每个词元的向量除以自己的均方根，开平方前加小量防止除零。实验估计每项约算 5 次，BF16 读写共 4 字节，强度只有 $5/4=1.25$，更受带宽限制。","Root mean square normalization (RMSNorm)"]
      ]],
      ["显存够不够", [
        ["浮点精度与舍入","BF16 每数 2 字节，FP32 每数 4 字节。BF16 在 256 以上的下一个数是 258。每次加 0.25 都舍入，八次后仍为 256。用 FP32 累加再转回，就能保住 258。","Floating-point precision and rounding"],
        ["混合精度与优化器状态","示例中每个参数有 BF16 权重和梯度各 2 字节，FP32 主副本 4 字节，Adam 梯度和平方梯度两份历史共 8 字节。合计 $16N$ 字节，十亿参数占 16 GB，具体取决于训练方案。","Mixed precision and optimizer state"],
        ["激活值与训练显存","回传要用各层的中间结果。若 $H$ 层各存 $k$ 份 $(n,L,d)$，每数 $b$ 字节，合计 $nLdHkb$ 字节。8 条、长度和宽度均 2048、24 层各存 4 份 BF16 时，约占 6.44 GB。","Saved activations and training memory"],
        ["激活检查点","只保留部分中间结果，需要其余结果时重算。十亿参数、每批 16 条，每层从 4 份减到 1 份，总量从 28.88 降至 19.22 GB。节省空间的代价是多做计算。","Activation checkpointing"],
        ["显存峰值与容量不足","七十亿参数按每个 16 字节算，固定训练状态就要 112 GB。24 GB 卡上，批次减到 1 也装不下。估算低于容量仍要实测峰值，临时缓冲和框架也占空间。","Peak memory and out-of-memory failure (OOM)"]
      ]],
      ["怎样省掉注意力大表", [
        ["稠密注意力与注意力头","每个头用查询和键给位置对打分，再按权重读取值。长度 $L$ 的全连接分数表有 $L^2$ 项。单头、单样本、长度 4096，每项 2 字节，一张表约 33.55 MB。","Dense attention and attention heads"],
        ["稳定的归一化指数","分数 $s_j$ 先减最大值 $m$，再把 $e^{s_j-m}$ 除以全行指数和。所有权重比例不变，单项指数最多为 1。例子用 $2^{s_j}$，等价于先把分数乘 $\\ln 2$，整体加 1100 也不改变答案。","Numerically stable softmax"],
        ["分块加权平均","两块的均值分别为 2 和 10，但指数份数为 3 和 12。正确结果是 $(3\\times2+12\\times10)/15=8.4$。只有总权重相等时，直接平均两块才对任意块均值都成立。","Combining weighted blocks"],
        ["在线归一化","逐块保留最大分 $m$、平移后的指数和 $\\ell$ 与加权和 $u$。换成更大基准 $m'$，把旧的两项和都乘 $2^{m-m'}$ 再加入新块。例中左块乘四分之一，最后 $u/\\ell=15.75/1.875=8.4$。","Online softmax"],
        ["分块注意力","在片上高速存储中分块计算并合并，无需把完整分数和权重表写回显存。回传可重算部分分数。稠密比较仍有 $O(L^2)$ 对，实数下答案相同，浮点累加顺序可能改变末位。","FlashAttention"],
        ["读写节省倍数","运算量近似相同时，计算强度比 $I_{\\rm flash}/I_{\\rm naive}$ 等于反向的读写量比。模型假设输入只读一次，真实芯片可能重读分块。读写减半并不保证耗时减半。","I/O reduction factor"]
      ]],
      ["推理时还能省什么", [
        ["训练与推理","训练要为回传和更新保留梯度、激活值与优化器状态。生成时只做前向计算，显存预算主要看模型权重和历史键值缓存。临时工作区仍须另算。","Training and inference"],
        ["键值缓存","解码时保留过去的键和值，避免每步重算。$H$ 层、$n$ 条长度 $L$ 的序列，每层 $g$ 组键值，组宽 $d_h$，BF16 共 $4HnLgd_h$ 字节。系数 4 来自键和值各占 2 字节。","Key–value cache (KV cache)"],
        ["分组查询注意力","多个查询头共用一组键和值。固定长度和组宽，把键值组从 16 减为 4，原始缓存只剩四分之一。查询头数可以不变。","Grouped-query attention (GQA)"],
        ["分页缓存","随着序列变长按块申请缓存，减少为未生成的位置预留的空位。已经存下的每个键和值仍占原来的字节数。","Paged cache"],
        ["低精度浮点","当搬运权重最耗时时，把 BF16 权重换成每数 1 字节的 FP8 能缩减原始字节数。数值可表达的精度或范围会受影响，需要核对输出。","Eight-bit floating point (FP8)"],
        ["算子融合","相邻计算原本要把中间表写回显存，再读给下一步。融合后可以直接在芯片内传递结果。读写减少多少和耗时减少多少要分别测量。","Kernel fusion"]
      ]]
    ]} />
  </>;
}
