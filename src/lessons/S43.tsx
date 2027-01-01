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
    <Figure label={'两块重新对齐后的权重和分别为 '+fmt(left)+' 和 '+fmt(right)}>
      <svg viewBox="0 0 310 148" fontSize="13" textAnchor="middle" fill={ink}>
        {scores.map((v,i)=><g key={i} transform={'translate('+(43+75*i)+' 23)'}>
          <rect x="-32" y="-16" width="64" height="53" rx="7" opacity=".13" fill={i<2?a:b}/>
          <text y="3">分 {v}</text><text y="25">值 {i<2?2:10}</text>
        </g>)}
        <text x="80" y="81" fill={a}>左块 {fmt(left)}</text><text x="230" y="81" fill={b}>右块 {fmt(right)}</text>
        <rect x="11" y="94" width="288" height="19" rx="3" fill={b}/>
        <rect x="11" y="94" width={288*left/(left+right)} height="19" rx="3" fill={a}/>
        <text x="155" y="135">蓝色和绿色各占总权重的多少</text>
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
    <p>可同学还有一张表没给你看。A 要在显存和计算单元之间来回搬 6 GB 数据，B 只搬 1.5 GB。现在你还敢只看第一张表吗？</p>

    <h2>先算两只秒表</h2>
    <p>我们用一张假想的显卡做估算。它每秒最多能做 120 万亿次浮点运算，读写显存的速度最多是每秒 1.5 万亿字节。前者叫峰值算力，后者叫显存带宽（memory bandwidth）。</p>
    <p>这里把一次浮点加法或乘法各记为一个 FLOP。G 表示十亿，T 表示一万亿。比如 1200 亿次写成 120 GFLOP，每秒做 120 万亿次写成 120 TFLOP/s。注意最后那个「每秒」。</p>
    <p>先只算 A。哪怕把机器用到极限，单是做完所有运算，也得用 1 毫秒。读写完那 6 GB 呢？</p>
    <Eq tex="\frac{120\times10^9}{120\times10^{12}}=0.001\ \mathrm{s}"/>
    <Eq tex="\frac{6\times10^9}{1.5\times10^{12}}=0.004\ \mathrm{s}"/>
    <p>一共要 5 毫秒吗？如果第二批数据到达的时候，第一批正在算，两段时间就有一部分能重叠。先把事情想得最理想，让两只秒表同时开始走。横轴从左往右是毫秒，蓝条看计算，绿条看搬运。找找每一组里最晚停下来的那只表。</p>
    <Timelines/>
    <p>A 至少 4 毫秒。B 算了两倍的东西，计算这边要 2 毫秒，搬运却只要 1 毫秒，合起来的下界反倒成了 2 毫秒。</p>
    <p>这还不能断言 B 一定快。我们不知道能重叠多少，也没算等待第一批数据、安排工作和同步的时间。这个估算有个很实在的用途。有人说只换一块算力翻倍的芯片，A 就能跑到 2 毫秒，你现在能指出哪里不对了。</p>

    <h2>再多做几次运算，什么时候才会真的慢下来？</h2>
    <p>假设搬来的每个字节只够做 20 次运算。哪怕带宽用满，每秒送来 1.5 万亿字节，也只能供得上 30 万亿次运算。剩下的算力就闲着了。</p>
    <p>拿运算次数除以读写字节数，这个比值叫<strong>计算强度</strong>（arithmetic intensity），记作 <M tex="I"/>。刚才的 20 正是 A 的强度。把每秒最多能完成的运算次数记成 <M tex="P"/>，带宽记成 <M tex="B"/>，实际每秒完成的运算次数受两边共同限制。</p>
    <Eq tex="P_{\rm actual}\le \min(P,\ B I)"/>
    <p>两边刚好打平时，<M tex="I=P/B=80"/>。画成图，左边是随强度上升的斜线，右边是水平线，形状像屋顶。这就是 <strong>Roofline 模型</strong>。</p>
    <p>横轴看每个字节能做多少次运算，纵轴看每秒能做多少万亿次运算。橙点是当前任务可能达到的上限，竖虚线是两段的交点。先选 A，猜一下只把算力翻倍，橙点会不会跟着水平线一起往上走？再试带宽翻倍。</p>
    <RoofLab/>
    <p>如果你选了 B，会看到强度变成了 160，已经越过交点。再去省那一小段读写，理想下界不变。以后看到一篇论文说运算次数减少了三成，可以顺便问问，原来那个点在图的哪一边？</p>

    <h2>明明只有 2 GB 的权重，24 GB 怎么还会不够？</h2>
    <p>你打算用同一张卡训练检索模型。它有十亿个参数，文件里每个数占 2 字节。放进 24 GB 显存，怎么看都很宽裕。刚开始训练，却发现连批次大小都没法随便选。</p>
    <p>回想一次更新。做预测要读权重，往回算要存梯度，Adam 还要给每个权重记两笔历史。若每次只改一点点，用精度较低的数存权重，改动还可能直接被舍掉。</p>
    <p>比如 16 位格式 BF16 占 2 字节，在 256 往上，紧邻的下一个可表示的数就是 258。加 0.25 再舍入，结果仍是 256。连加八次，每次都把结果存回 BF16，还是 256。如果把累加过程留在 32 位的 FP32 里，最后再转一次，就能得到 258。</p>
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
    <p>合计 16 字节，十亿个参数就要 16 GB。不同训练框架保留的副本和精度可能不同。这里所有 GB 都按十亿字节算。</p>
    <p>还漏了一项。2.1 里算箱子容量时，为了往回求导，得记住底面积和总高。这里也得保存各层的中间结果。假设有 24 层，每层为每个词元留下 4 份读数，每份 2048 个 BF16 数。一次放进 8 条序列，每条 2048 个词元。</p>
    <Eq tex="8\times2048\times24\times4\times2048\times2"/>
    <p>光这一项就要约 6.44 GB。先猜一下，把每批的序列数翻倍，会跟着翻倍的是哪一项？图里从左往右把各项接起来，竖线是容量上限。每次都按当前总量调整刻度，注意看各项旁边的数字。</p>
    <MemoryLab/>
    <p>每批 16 条，合计约 28.88 GB。每层只留一份，需要另外三份时再算一遍，就降到了约 19.22 GB。这是用重算换空间，叫激活检查点（activation checkpointing）。如果仅仅保留权重、梯度和两笔历史就已经超了，这一招也没有用。</p>
    <p>这里为便于分开算，改变参数量时保持层数和宽度不变，可以想象只改了词表大小。真实训练还有临时数组、框架占用和不同时间释放的中间结果。估算完，仍得观察实际的显存峰值。</p>

    <h2>能不能让那张大表从一开始就不进显存？</h2>
    <p>回到题库。还记得 2.4 里根据分数分配权重的注意力吗？有 4096 个位置，每个位置都要和全部位置打分。如果把所有分数存成两字节的数，一张表就是约 33.55 MB。还有别的头、别的样本。先写出整张表，再读回来算权重，搬运可不便宜。</p>
    <p>先解决其中一行。假设四个分数是 0、1、2、3，对应要读的值是 2、2、10、10。和 2.4 一样，为了手算，先用 2 作底取指数。换成常见的自然指数，只要把分数乘上 <M tex="\ln 2"/>。</p>
    <Eq tex="\frac{1\cdot2+2\cdot2+4\cdot10+8\cdot10}{1+2+4+8}=8.4"/>
    <p>假如芯片里那块又小又快的存储一次只放得下两个分数呢？先算左边得到 2，再算右边得到 10，平均居然是 6。少记了什么？</p>
    <p>左边只占 3 份，右边占 12 份。扔掉每一块的总份数，只留下平均值，就再也不知道两块该怎么合并了。那就给每块同时记下分子和分母。</p>
    <p>还有个麻烦。分数特别大时，指数可能大到机器都存不下。好在分子分母同除一个数，比值不变。把每个分数都减掉本块最大值，再取指数，最大那项就只有 1。</p>
    <p>左块减去 1，右块减去 3。现在两块各自的分母都成了 1.5。它们又一样大了！别急，左块只除过 2，右块已经除过 8。只要把左块的分子和分母再乘四分之一，就和右块在同一个尺度上了。</p>
    <Eq tex="\frac{3/4+15}{1.5/4+1.5}=8.4"/>
    <p>下面四个小格从左到右给出分数和对应的值。横条的蓝、绿两段表示对齐后两块各占的份额。先让右块高两分，再把四个分数一起加 1100。直接求幂出了什么事？最后的答案还该不该变？</p>
    <TileLab/>
    <details>
      <summary>如果后面还有一百块呢？</summary>
      <p>每块用三个量概括。最大分数 <M tex="m"/>，减去最大分数后的指数和 <M tex="l"/>，以及用这些指数乘对应值再求和得到的 <M tex="u"/>。已有结果和新块分别标为 1 和 2。</p>
      <Eq tex="m=\max(m_1,m_2),\quad r_i=2^{m_i-m}"/>
      <Eq tex="l=r_1l_1+r_2l_2,\quad u=r_1u_1+r_2u_2"/>
      <p>合并后留下来的仍然只有这三个量，可以继续接收下一块，最后输出 <M tex="u/l"/>。实际的值是一串数时，分子也换成一串数，按位置做同样的运算。</p>
    </details>
    <p>这样边读边合并，叫在线 softmax（online softmax）。FlashAttention 把一小块查询和键、值放入片上存储，算完就更新这些量。完整的分数表和权重表都不用写回显存。反向传播时，还可以把需要的分数再算出来。</p>
    <p>现在回头看同学的方案 B，多算几步就有理由了。普通的稠密注意力仍要比较所有位置对，计算量仍随长度的平方增长。节省的是大表的存储和来回读写。实数运算下结果相同，浮点数换了相加的顺序，末几位可能不同。</p>
    <blockquote lang="en">The kernel is bandwidth-bound even though it performs fewer floating-point operations.</blockquote>
    <p>这里的 kernel 指交给显卡执行的一段计算。看到 bandwidth-bound，就想想 A 的两只秒表。计算那只早就停了。</p>
    <Summary problem="同一批题目，少做一半运算的方案反倒可能慢。模型文件只有 2 GB，训练却可能装不进 24 GB。"
      method="先分别算做完运算和搬完数据各要多久，再分项估算训练时要留下多少数据。注意力可以保留每块的尺度与两项和，边读边合并。"
      limit="屋顶给出吞吐率上限。临时缓冲、并行度和硬件利用率会影响实测。分块省掉了整张表，比较次数仍可能是平方级。"
      transfer="检索从一次只问一道题改成同时问三十二道题。假如同一批权重只需要读一次，每搬一个字节能多做多少事？接下来应该量哪两项？"/>
  </>;
}
