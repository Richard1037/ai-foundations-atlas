import { useState } from 'react';
import { Choices, Eq, Figure, Lab, M, Slider, Summary } from './Kit';

const a='var(--a)', b='var(--b)', c='var(--c)', ink='var(--ink)', dim='var(--dim)', grid='var(--rule)';
const num=(x:number)=>String(+x.toFixed(3)).replace('-','−');
const sign=(x:number)=>(x>1e-8?'+':'')+num(x);
const pct=(x:number)=>(100*x).toFixed(2)+'%';
const active=(items:number[][],v:number[])=>items.findIndex(row=>row.every((n,i)=>n===v[i]));

function Missing(){
  return <Figure label="旧方法只报告了训练一小时的成绩 83%，新方法只报告了训练两小时的成绩 85.2%。同一行里还缺一次比较。">
    <svg viewBox="0 0 320 178" fontSize="14" fill={ink} textAnchor="middle">
      <text x="129" y="21">旧方法</text><text x="252" y="21">新方法</text>
      <text x="37" y="69">1 小时</text><text x="37" y="143">2 小时</text>
      {['83%','？','？','85.2%'].map((title,i)=>{
        const color=i===0?a:i===3?b:dim;
        return <g key={i} transform={'translate('+(129+123*(i%2))+' '+(64+74*Math.floor(i/2))+')'}>
          <rect x="-51" y="-27" width="102" height="54" rx="7" fill={color} fillOpacity=".08" stroke={color} strokeDasharray={i===0||i===3?undefined:'4 3'}/>
          <text y="6" fontSize="17" fill={color}>{title}</text>
        </g>;
      })}
      <path d="M166 92L210 114l-11 1m11-1l-6-9" stroke={c} strokeWidth="2" fill="none"/>
    </svg>
  </Figure>;
}

// A small factorial design. The fourth cell can contain an interaction.
const matches=[[1,2,0],[1,1,0],[2,2,0],[2,2,10]];
function Match(){
  const [params,set]=useState(matches[0]);
  const [old,trial,extra]=params;
  const scores=[83,83.2,85,85.2+extra/10];
  const diff=scores[2*trial-1]-scores[2*(old-1)];
  return <Lab title="把训练时间调成一样">
    <Choices items={['原表对比','都跑一小时','都跑两小时','长训额外受益']} active={active(matches,params)} onSelect={i=>set(matches[i])}/>
    <table>
      <caption>五次训练的平均命中率</caption>
      <thead><tr><th>时长</th><th>旧方法</th><th>新方法</th></tr></thead>
      <tbody>{[1,2].map(hours=><tr key={hours}>
        <th>{hours} 小时</th>
        {[old,trial].map((h,j)=><td key={j} style={{color:h===hours?(j?b:a):dim,fontWeight:h===hours?700:400}}>
          {h===hours?'● ':''}{num(scores[2*(hours-1)+j])}%
        </td>)}
      </tr>)}</tbody>
    </table>
    <p className="readout" aria-live="polite">新减旧，{sign(diff)} 个百分点。{old!==trial?'这次连时长也变了，不能把差值都算在方法头上。':extra?'训练一小时，新方法的优势是 0.2 个百分点。两小时的差距变成了 '+sign(.2+extra/10)+'。':'两行的横向差距都是 0.2 个百分点。再试试只改最后一个格子。'}</p>
    <Slider label="旧方法训练时长（小时）" min={1} max={2} step={1} value={old} onChange={x=>set([x,trial,extra])}/>
    <Slider label="新方法训练时长（小时）" min={1} max={2} step={1} value={trial} onChange={x=>set([old,x,extra])}/>
    <Slider label="新方法长训额外收益（百分点）" min={-1} max={1.5} step={.1} value={extra/10} onChange={x=>set([old,trial,Math.round(10*x)])}/>
  </Lab>;
}

// The scores below are integer tenths of a percentage point. Count ordered resamples
// by convolution, preserving repeated observations and avoiding random redraws.
export function resample(offset:number,last:number){
  const deltas=[6,-2,2,-4,last].map(d=>d+offset);
  const n=deltas.length, count=n**n;
  let distribution=new Map([[0,1]]);
  for(let draw=0;draw<n;draw++){
    const next=new Map<number,number>();
    for(const [s,f] of distribution)for(const d of deltas)next.set(s+d,(next.get(s+d)??0)+f);
    distribution=next;
  }
  const rows=Array.from(distribution,([sum,f])=>({mean:sum/(n*10),f})).sort((x,y)=>x.mean-y.mean);
  const quantile=(q:number)=>{
    let f=0;
    for(const r of rows)if((f+=r.f)>=count*q)return r.mean;
    return rows[rows.length-1].mean;
  };
  return {deltas,rows,count,lo:quantile(.025),hi:quantile(.975),mean:deltas.reduce((x,y)=>x+y,0)/(10*n)};
}
const controls=[[0,8],[0,18],[0,-2],[8,8]];
const oldScores=[80,84,82,86,83];
function Pairs(){
  const [params,set]=useState(controls[0]);
  const [offset,last]=params;
  const {deltas,rows,lo,hi,count,mean}=resample(offset,last);
  const start=Math.min(0,rows[0].mean),end=Math.max(.5,rows[rows.length-1].mean);
  const x=(v:number)=>30+256*(v-start)/(end-start);
  const maxCount=Math.max(...rows.map(r=>r.f));
  const y=(v:number)=>142-106*v/maxCount;
  const width=Math.min(6,.8*256*.04/(end-start));
  return <Lab title="换一批训练记录，差距有多大？">
    <Choices items={['原始五对','末次大胜','均值归零','每对都提高']} active={active(controls,params)} onSelect={i=>set(controls[i])}/>
    <table>
      <thead><tr><th>种子</th><th>旧（%）</th><th>新（%）</th><th>差值</th></tr></thead>
      <tbody>{deltas.map((d,i)=><tr key={i}><th>{i+1}</th><td>{oldScores[i]}</td><td>{num(oldScores[i]+d/10)}</td>
        <td style={{color:d>=0?b:c}}>{sign(d/10)}</td></tr>)}</tbody>
    </table>
    <Figure label={'全部 '+count+' 组有放回抽样的均值分布，百分位区间从 '+num(lo)+' 到 '+num(hi)}>
      <svg viewBox="0 0 316 208" fontSize="12" fill={dim} textAnchor="middle">
        <text x="158" y="17">每根柱子代表出现次数</text>
        {([0,maxCount] as const).map(v=><g key={v}>
          <path d={'M30 '+y(v)+' H286'} stroke={grid}/>
          <text x="26" y={y(v)+4} textAnchor="end">{v}</text>
        </g>)}
        {rows.map(r=><rect key={r.mean} x={x(r.mean)-width/2} width={width} y={y(r.f)} height={142-y(r.f)} fill={a}/>)}
        <path d={'M'+x(0)+' 27V147'} stroke={ink} strokeDasharray="3 3" strokeWidth="1.5"/>
        <path d={'M'+x(.5)+' 27V147'} stroke={c} strokeDasharray="3 3" strokeWidth="2"/>
        <path d={'M'+x(lo)+' 152H'+x(hi)} stroke={b} strokeWidth="4" strokeLinecap="round"/>
        <circle cx={x(mean)} cy="152" r="4" fill={ink}/>
        {[start,end].map(v=><text key={v} x={x(v)} y="174">{num(v)}</text>)}
        <text x="158" y="197">平均差值（百分点）</text>
      </svg>
    </Figure>
    <div className="metrics">
      <span>平均 {sign(mean)}</span><span>业务目标 +0.5</span><span>95% 区间 [{num(lo)}, {num(hi)}]</span>
    </div>
    <p className="readout" aria-live="polite">{lo>.5?'整个区间都在目标右侧。这组假想数据比原来的结果更有说服力。':hi<.5?'区间上端也够不到目标。结合小样本的限制，先别把它当成值得换的方案。':lo>0?'区间在零右侧，却还跨着目标。能看到改善，幅度未必够用。':'区间没有把零和业务目标分开。单凭这五次，很难给出换或不换的结论。'}</p>
    <Slider label="给五对差值共同加上（百分点）" min={-.4} max={1} step={.1} value={offset/10} onChange={x=>set([Math.round(10*x),last])}/>
    <Slider label="第 5 对调整前的差值（百分点）" min={-1} max={2} step={.2} value={last/10} onChange={x=>set([offset,Math.round(10*x)])}/>
  </Lab>;
}

export function familyRisk(n:number,percent:number,adjust:boolean){
  const perTest=percent/100/(adjust?n:1);
  return {perTest,any:1-(1-perTest)**n};
}
const tries=[[1,5,0],[5,5,0],[20,5,0],[20,5,1]];
function Multiple(){
  const [params,set]=useState(tries[0]);
  const [n,level,split]=params;
  const {any,perTest}=familyRisk(n,level,!!split);
  const X=(k:number)=>46+(k-1)*6.5,Y=(v:number)=>147-119*v;
  const sequence=Array.from({length:40},(_,i)=>i+1);
  return <Lab title="每试一次都很谨慎，为什么还是容易误判？">
    <Choices items={['只试一次','试五次','试二十次','分摊给二十次']} active={active(tries,params)} onSelect={i=>set(tries[i])}/>
    <Figure label={'在 '+n+' 次独立检验中至少误判一次的概率为 '+pct(any)}>
      <svg viewBox="0 0 320 199" fontSize="12" fill={dim}>
        {[0,.5,1].map(v=><g key={v}>
          <text x="40" y={Y(v)+4} textAnchor="end">{v*100}%</text>
          <path d={'M46 '+Y(v)+' H300'} stroke={grid}/>
        </g>)}
        {[1,10,20,30,40].map(v=><text key={v} x={X(v)} y="165" textAnchor="middle">{v}</text>)}
        <text x="166" y="188" textAnchor="middle">计划比较的方案数</text>
        {[false,true].map((mode,i)=><polyline key={i} fill="none" stroke={i?b:a} strokeWidth="2.5" strokeDasharray={i?'5 3':undefined}
          points={sequence.map(k=>X(k)+','+Y(familyRisk(k,level,mode).any)).join(' ')}/>)}
        <circle cx={X(n)} cy={Y(any)} r="5" stroke={ink} fill={c}/>
      </svg>
    </Figure>
    <div className="metrics"><span>每次误判 {pct(perTest)}</span><span>至少一次 {pct(any)}</span></div>
    <p className="readout" aria-live="polite">{n===1?'只试一个方案，两条线从同一点出发。':split?'现在把总额度平分给每个方案。门槛变严了，真实的小进步也更容易漏掉。':'单次的标准没变。多试几次，就多了几次把偶然当成提升的机会。'}</p>
    <Slider label="比较多少个方案" min={1} max={40} step={1} value={n} onChange={x=>set([x,level,split])}/>
    <Slider label={split?'整组的误判上限（%）':'每次的误判率（%）'} min={1} max={10} step={1} value={level} onChange={x=>set([n,x,split])}/>
    <Slider label="是否分摊（0 否，1 是）" min={0} max={1} step={1} value={split} onChange={x=>set([n,level,x])}/>
  </Lab>;
}

export default function Lesson(){
  return <>
    <p>检索工具跑起来了。周五晚上，队友发来一张截图。换了他设计的新打分方法，命中率从 83% 涨到 85.2%。下周一就要把工具交给校队，换不换？</p>
    <p>先问清楚「命中」怎么算。这里用一千道查询题做验证，每道都请教练标好哪些题解有用。只要推荐的前三篇里有一篇有用，就算命中。命中的题数除以总题数，得到命中率。</p>
    <p>把 85.2% 和 83% 直接相减，差了 2.2 个<strong>百分点</strong>。换到这一千道题上，按这两组平均成绩，大约能多帮上二十二次忙。</p>
    <p>换算时，设查询总数为 <M tex="N"/>，新旧命中率写成小数 <M tex="h_1,h_0"/>。两组的平均命中次数差记作 <M tex="\Delta H"/>。</p>
    <Eq tex="\Delta H=N(h_1-h_0)=1000(0.852-0.830)=22"/>
    <p>这只是总数的净增加。光看这张截图，还不知道原来答对的题里有多少道又被答错了。</p>
    <p>听起来值得换。你往上翻了翻训练记录，忽然注意到，旧方法昨晚十点开始，十一点结束。新方法十点开始，跑到了十二点。</p>
    <p>先把截图放回一张完整的表里。每一行是相同的训练时间，每一列是相同的打分方法。箭头连着队友拿来比较的两个数字。如果你只能再补一个格子，会选哪一个？</p>
    <Missing/>
    <h2>想知道哪一步起作用，就把那一步拿掉</h2>
    <p>如果上线前还能训练两小时，最值得补的是左下角。还是同一批题、同一张卡、同样的两小时，只把新打分方法换回去。假如这次旧方法也能到 85%，原来那 2.2 个百分点里，还剩多少能算在新方法头上？</p>
    <p>这种有意撤掉一个改动、其余条件尽量固定的比较，叫<strong>消融实验</strong>（ablation study）。被拿来做参照的旧方法叫基线（baseline）。基线要有同样认真调参的机会，否则很可能只是新方法得到了更多照顾。</p>
    <p>下面用一组教学数据把另外两个格子补全。每种搭配都训练五次，取平均，免得一场好运就把分数抬高。圆点标出当前比较的两格。先让两种方法都跑一小时，再都跑两小时。最后点「长训额外受益」，让新方法在训练两小时的情况下额外多拿一个百分点。这个滑块只改变右下角。两行的横向差距还一样吗？</p>
    <Match/>
    <p>最后那种情况下，训练一小时只差 0.2 个百分点，训练两小时却差 1.2 个。这就是 1.3 里见过的交互作用。新方法能帮多少忙，取决于给了它多少时间。</p>
    <p>把同一时长下新减旧的差距记成 <M tex="D_t"/>，下标 <M tex="t"/> 是训练小时数。把两个差再相减，正好量出多给一小时以后，新方法的优势改变了多少。单位都是百分点。</p>
    <Eq tex="D_1=83.2-83=0.2,\quad D_2=86.2-85=1.2"/>
    <Eq tex="D_2-D_1=1.2-0.2=1.0"/>
    <p>把「长训额外收益」调回零，这个差的差也就回到了零。此时延长训练仍有用，只是两边受益一样多。</p>
    <p>如果要研究「看过同样多的题以后，谁学得更好」，就该固定看到的样本数。若要研究「今晚十二点交付，谁能给出更好的模型」，固定时间才更合适。上一章里同样多的计算都未必花同样长的时间。比较前先写清楚你到底在问哪一句。</p>
    <h2>还剩 0.2 个百分点，够不够？</h2>
    <p>回到前两组数据。假设维护新方法每周还要花额外的时间。教练觉得，每一千次查询至少要多帮上五次忙才值得换。于是你们在下一轮实验开始前写下这句话。</p>
    <blockquote>固定训练一小时，换用新的打分方法后，在预先选定的查询集上，多次独立训练的平均命中率至少提高 0.5 个百分点。</blockquote>
    <p>它说清了怎么比，也给了一个可能被实验推翻的数字。这样的主张叫<strong>可证伪的假设</strong>（falsifiable hypothesis）。如果只说「有潜力」，跑出任何数字都可以说下次再试。</p>
    <p>眼下的 0.2 确实低于 0.5。可你已经知道，初始化的权重会变，训练题出现的顺序也会变。用同一个方法多跑几次，成绩本来就有高有低。差距有多稳定？</p>
    <p>让两边尽量遇到同样的情况。第一轮共用一份打乱顺序的题目，第二轮再一起换一份。控制这些随机选择的起始数，叫随机种子（random seed）。实际比较时要核对两边读到的顺序，光填相同的种子，两个流程也可能在半路用掉不同个数的随机数。</p>
    <p>每轮先用新成绩减去旧成绩，再比较五轮的差值。这叫<strong>配对比较</strong>（paired comparison）。例如第一轮旧方法得 80%，新方法得 80.6%，记下 +0.6 个百分点。第二轮两边都考得好，却是旧方法 84%，新方法 83.8%，记下 −0.2。</p>
    <p>把每轮分数并排放好。横着看同一轮，最后一列始终用新减旧。留意第二轮，两边分数都比第一轮高，最后一列却换了符号。</p>
    <table><thead><tr><th>轮次</th><th>旧</th><th>新</th><th>差值</th></tr></thead>
      <tbody>{oldScores.map((v,i)=>{
        const gain=[.6,-.2,.2,-.4,.8][i];
        return <tr key={i}><th>{i+1}</th><td>{v}%</td><td>{num(v+gain)}%</td><td>{sign(gain)}</td></tr>;
      })}</tbody></table>
    <p>设第 <M tex="i"/> 轮新、旧方法的百分制分数为 <M tex="x_i"/> 和 <M tex="y_i"/>，记下差值 <M tex="d_i=x_i-y_i"/>，单位是百分点。跑了 <M tex="n"/> 轮，把差值加起来再除以轮数，得到平均差，写作 <M tex="\bar d"/>。</p>
    <Eq tex="\bar d=\frac1n\sum_{i=1}^{n}d_i"/>
    <Eq tex="\bar d=\frac{0.6-0.2+0.2-0.4+0.8}{5}=0.2"/>
    <p>如果拿第一轮的旧成绩和第二轮的新成绩比，凭空就多出了 3.8 个百分点。把容易的题序带来的好处放在同一轮相减，双方共同受益的部分就抵消了。</p>
    <p>平均差 0.2 个百分点相当于每千次多命中两次。教练的门槛是五次，也就是 <M tex="100\times5/1000=0.5"/> 个百分点。这次差三次，下一批训练还会差三次吗？</p>
    <h2>只跑了五对，怎么估计波动？</h2>
    <p>理想的办法是从头再独立跑五对，重复很多组，看看每一组的平均差多少。可显卡已经借给隔壁队了。能不能先用手里的五对估一估？</p>
    <p>把五个差值写在五张卡片上。随机抽一张，记下差值，再放回去。每次都放回，所以下一次还有机会抽到同一张。这叫有放回抽样。连抽五次，算一组平均差。用手里这五张卡代替所有可能的训练经历，反复抽出许多组，看看平均差会怎样波动。这种估计办法叫<strong>自助法</strong>（bootstrap）。</p>
    <p>上排按训练轮次摆好五张原卡，下排从左往右是五次抽取。沿线看每次抄了哪张卡。假如第 1 张被抽中了两次，第 2 张一次都没抽到，这组的平均差会变大还是变小？</p>
    <Figure label="上排五张卡片各自记一轮新减旧的差值。下排抽到第 1、1、3、4、5 张。把负 0.2 换成正 0.6，平均差由正 0.2 增加到正 0.36 个百分点。">
      <svg viewBox="0 0 310 178" fill={ink} textAnchor="middle" fontSize="14">
        <text x="155" y="16">五轮原始差值（百分点）</text>
        {[0,0,2,3,4].map((j,i)=>{
          const x=31+62*i;
          const sx=31+62*j;
          return <g key={i}>
            <path d={'M'+sx+' 67 C'+sx+' 86 '+x+' 87 '+x+' 106'} stroke={j===0?a:dim} strokeWidth="2" fill="none"/>
            <path d={'M'+(x-4)+' 101l4 6 4-6'} fill={j===0?a:dim}/>
          </g>;
        })}
        {[[0,1,2,3,4],[0,0,2,3,4]].map((cards,row)=>
          <g key={row} transform={'translate(0 '+(row?108:24)+')'}>
            {cards.map((j,i)=><g key={i} transform={'translate('+(31+62*i)+' 0)'}>
              <rect x="-27" width="54" height="43" rx="6" stroke={j===0?a:dim} strokeDasharray={j===1?'3 3':undefined} fill={j===0?a:dim} fillOpacity=".07"/>
              <text y="16" fontSize="12" fill={j===0?a:dim}>第 {j+1} 张</text>
              <text y="35" fontWeight="600">{sign([.6,-.2,.2,-.4,.8][j])}</text>
            </g>)}
          </g>
        )}
        <text x="155" y="171">抽五次，允许重复</text>
      </svg>
    </Figure>
    <p>少了一次 −0.2，多了一次 +0.6，总和多了 0.8。分给五次，平均差就从 0.2 增加到 0.36。每张卡都代表同一轮里两种方法的差值，所以抽的时候，配对关系一直在。</p>
    <Eq tex="\frac{0.6+0.6+0.2-0.4+0.8}{5}=0.36"/>
    <p>这里刚好能枚举。抽一次有五种可能，连抽五次，共有 <M tex="5^5=3125"/> 种等可能的顺序。把这些平均值从小到大排好，想看中间约 95% 的范围，就从两头各去掉约 2.5%。具体做法是从小往大数，取累计比例第一次达到 2.5% 和 97.5% 的两个数，恰好是第 79 和第 3047 个。</p>
    <p>怎么找到这两个位置？记排好序的平均值总数为 <M tex="M"/>，想找的累计比例为 <M tex="q"/>。位置从 1 开始数，用 <M tex="\lceil\ \rceil"/> 把乘积向上取整，恰好就是第一个满足要求的位置 <M tex="k"/>。</p>
    <Eq tex="k=\lceil Mq\rceil,\qquad \lceil3125\times0.025\rceil=79"/>
    <Eq tex="\lceil3125\times0.975\rceil=3047"/>
    <p>有的顺序会算出相同的平均差。它出现几次，就得在队伍里占几个位置。</p>
    <p>这样按排位取端点，叫百分位法。我们希望反复独立跑实验时，按这个办法得到的区间大约有 95% 能盖住真正的平均差，所以叫近似 95% 置信区间。手里只有五对，实际覆盖率可能离这个目标很远。</p>
    <p>下图横轴是每组抽出的平均差值，柱子越高，得到它的次数越多。两条竖虚线从左到右标出零和约好的 0.5 个百分点，绿线段是区间，圆点是原来五对的平均值。先看哪条竖线落在区间里，再让最后一次大胜。只改最后一对，和给五对都加上同样的分数，哪一种会把区间拉宽？</p>
    <Pairs/>
    <p>最初这五对，平均提高 0.2，区间从 −0.2 到 0.6。让最后一对多赢一个百分点，平均提高到 0.4，上端到了 1.16，下端却仍是 −0.2。一次特别漂亮的结果，既能拉高平均，也会让结果更不稳定。</p>
    <p>按事先说好的标准，我会先保留旧方法，补做独立的配对实验。因为连原先的区间都同时包含 0 和 0.5，现有证据还分不清「几乎没改善」和「值得维护」。这也不足以宣布两种方法一样好。</p>
    <p>这里还有个容易误会的数字。3125 种抽法，究竟多给了我们哪些信息？</p>
    <p>原来的平均差只给了一个点。重抽能让我们看见这个点有多依赖某一张卡。把五次都抽到第 5 张的那种情况挑出来，平均差立刻就成了 0.8。</p>
      <p>独立训练出来的差值仍然只有五个。枚举消掉的是抽卡次数有限带来的误差，没见过的情形依旧抽不到。把五对记录都复制十遍再假装有五十对，只会让区间显得过于乐观。</p>
      <p>95% 描述的是长期重复采样时，构造出来的区间能覆盖真实均值的频率目标。这里的百分位法只是近似，五对数据尤其可能偏离这个目标。不能把 95% 理解成真实均值落在眼前这个固定区间里的概率。</p>
      <p>这里的查询题一直固定，所以只估了训练随机性。若你关心下一届同学的新题，要额外检验换题的波动。如果几百道变式都来自同一道原题，划分数据时还得把这一家题当成一组。</p>
    <p>因此这份区间报告里还要写清「查询集固定，只重抽训练轮次」。</p>
    <h2>队友发来第二张截图</h2>
    <p>「还有一个版本，明显比原来好！」这次时间相同，也跑了好几个种子。你先问了一句，这个版本是第几个试的？</p>
    <p>我们单独做个概率题。假设二十个改法其实都没用。事先定一条规则，差距大到某个程度才宣布改法有效。这样根据数据做判断，叫统计检验。把没用的改法误判成有效，叫假阳性（false positive）。假设每个改法都有 5% 的概率被误判。为了能手算，再假设这些判断彼此独立。</p>
    <p>从反面算，二十次都不误判的概率是 <M tex="0.95^{20}" />。取补集就得到至少一次误判的概率。</p>
    <p>把尝试次数记成 <M tex="m"/>，每次误判的概率记作 <M tex="p"/>。当所有改法都无效、各次判断独立时，至少误判一次的概率记作 <M tex="P"/>。</p>
    <Eq tex="P=1-(1-p)^m=1-0.95^{20}\approx64.15\%"/>
    <p>如果只把最漂亮的一张截图发出来，读者根本看不到前面十九次尝试。只挑有利结果报告，英文里叫 cherry-picking。</p>
    <p>一个保守的办法是，事先约定总共比二十个方案，把整组 5% 的误判额度平分，每次最多用 0.25%。这叫 Bonferroni 校正。即使各次结果有关联，至少有一次误判的概率也不会超过各次误判概率之和，前提是每次检验本身有效。</p>
    <p>把整组能接受的风险记作 <M tex="\alpha"/>。每次平分到 <M tex="p=\alpha/m"/>。即便不独立，把各次误判概率相加也给出了上限。</p>
    <Eq tex="p=0.05/20=0.0025,\quad P\le20\times0.0025=5\%"/>
    <p>如果这二十次恰好独立，还能用前面的公式算出更具体的 <M tex="1-0.9975^{20}\approx4.88\%"/>。绿色虚线略低于 5% 就是这个缘故。</p>
    <p>横轴是计划比较的方案数，纵轴是至少误判一次的概率。蓝实线让每次都用足 5%，绿虚线把 5% 分给整组，两条线都按独立情形计算。橙点跟着当前选择走。如果拖动百分比滑块，同一个数字在蓝线上代表每次的额度，在绿线上代表整组的额度。先看五次，再看二十次，猜猜哪条线会超过一半。</p>
    <Multiple/>
    <p>真实的二十个版本常常共用验证题，误差也有关联，64.15% 不会原封不动地适用。前面五对数据算出的区间也没有被假设成这种精确的检验。这里值得记住的是，允许自己尝试多少次，决定了怎样解释赢下来的那一次。</p>
    <p>还有一种更贴近比赛的安排。先留两套题。一套叫验证集，允许用来选方案，记下试过的版本、花掉的时间和挑选规则。另一套叫测试集，先封存。选定最终版本之后，再用没参与选择的新种子和封存的测试题检验。看见测试结果又回去改，就得承认这套题已经参与了选择。</p>
    <h2>给下一个复现的人留下什么？</h2>
    <p>下次读一篇论文，先试着把摘要里的结论写成一句可以被推翻的话，再去找最能决定这句话真假的那张表。看清两列之间到底改了什么。最后挑影响判断最大的一项，自己算一遍或重新跑一次。</p>
    <p>举个例子。要是论文写「改善超过维护门槛」，最值得找的就是固定训练时长、换不同种子得到的区间。下面三行都用同一个门槛，左端和右端分别是区间的下限和上限，单位是百分点。先看哪一行能支撑原话，再看哪一行能排除这么大的收益。</p>
    <Figure label="维护门槛为加零点五个百分点。区间负零点二至零点六跨过门槛。零点一至零点三低于门槛。零点六至零点九高于门槛。">
      <svg viewBox="0 0 314 160" fontSize="13" fill={ink} aria-hidden="true">
        <text x="201" y="16" textAnchor="middle">+0.5 门槛</text>
        <path d="M111 26V134" stroke={dim}/><path d="M201 23V134" stroke={ink} strokeDasharray="4 3"/>
        {[[-.2,.6],[.1,.3],[.6,.9]].map(([lo,hi],i)=><g key={i} transform={'translate(0 '+(41+36*i)+')'}>
          <text x="0" y="5" fontSize="12">{['原记录','假设甲','假设乙'][i]}</text>
          <path d={'M'+(111+180*lo)+' 0H'+(111+180*hi)} stroke={[a,c,b][i]} strokeWidth="6" strokeLinecap="round"/>
          <text fontSize="12" x={105+180*lo} y="5" textAnchor="end">{num(lo)}</text>
          <text x={117+180*hi} y="5">{num(hi)}</text>
        </g>)}
        <text x="111" y="150" textAnchor="middle">0</text><text x="225" y="150" textAnchor="middle">改善幅度（百分点）</text>
      </svg>
    </Figure>
    <p>假设甲的上端只有 0.3，虽然都在零右侧，仍够不到门槛。假设乙的下端是 0.6，整段都超过了门槛。现在再看原记录，区间两边都有可能，复现时最缺的是更多独立比较。</p>
    <p>给队友的记录可以这样写。固定训练一小时，五对训练的平均差为 +0.2 个百分点，配对重抽的近似区间为 [−0.2, 0.6]。目前还不能确认达到 +0.5 的换用标准。附上数据版本、查询划分、训练设置、硬件、每轮成绩和失败记录。下一轮优先增加独立种子。</p>
    <blockquote lang="en">We found insufficient evidence that the gain exceeded half a percentage point.</blockquote>
    <p>这里的 <em>insufficient evidence</em> 把结论停在证据能支持的地方。要说收益小到可以忽略，还得先定义多小算可以忽略，并拿出足够精确的估计。</p>
    <Summary groups={[
      ["把改动的效果单独量出来", [
        ["命中率与百分点","本例前三条推荐里有一条有用即算命中。命中率从 83% 升至 85.2%，每千次净增 22 次命中，单看净增量无法知道丢了多少原本能答对的题。","Hit rate and percentage points"],
        ["基线与消融实验","撤掉待验证的改动，尽量保持其余条件一致，也给基线公平的调参机会。问同样多样本能学多少就固定样本数，问限时表现就固定时间。","Baseline and ablation study"],
        ["交互作用","新方法的提升若随训练时长而变，两者就有交互作用。取各时长下新旧之差 $D_t$，再算 $D_2-D_1$，得到多训练一小时带来的额外提升。","Interaction"]
      ]],
      ["预先规定要验证的主张", [
        ["可证伪假设","先写清比较条件、指标和能被数据推翻的门槛。例中固定训练一小时、查询集不变，每千次至少多命中五次才值得换用，即提高 0.5 个百分点。","Falsifiable hypothesis"],
        ["配对比较与随机种子","每轮让两种方法经历相同的随机条件，先算同轮差值 $d_i=x_i-y_i$，再跨轮求平均。种子相同也要核对实际题序，两个流程消耗随机数的方式可能不同。","Paired comparison and random seed"]
      ]],
      ["估计提升有多稳定", [
        ["配对自助法","以整轮差值为单位，有放回地重抽同样多轮并求平均。五对能枚举 $5^5$ 种抽法，独立训练结果仍只有五对。固定查询集时只反映训练随机性。","Paired bootstrap"],
        ["百分位置信区间","取重抽均值的 2.5% 和 97.5% 分位数作端点。95% 是重复实验时区间覆盖真值的频率目标，样本很少时实际覆盖率可能偏离很远。","Percentile confidence interval"],
        ["实际收益门槛","区间 $[-0.2,0.6]$ 个百分点同时包含零和换用门槛 0.5。现有证据既无法确认值得换用，也不足以断定两种方法表现相同。","Practical threshold"]
      ]],
      ["试过多少方案会改变结论", [
        ["多重比较与假阳性","若 $m$ 个改动都无效，各次检验独立、误判率均为 $p$，至少一次误判的概率为 $1-(1-p)^m$。每次 5%，试 20 次就约为 64.15%。","Multiple testing and false positives"],
        ["邦费罗尼校正","预先把整组误判额度 $\\alpha$ 分给 $m$ 次检验，每次至多用 $\\alpha/m$。只要各次检验本身有效，即使结果相关，至少一次误判的风险也不超过 $\\alpha$。","Bonferroni correction"],
        ["方案筛选与复现","用验证集选方案，记录尝试、失败、预算和筛选规则。定稿后用新种子和封存的测试集检验。若再据此调参，这套测试题也参与了筛选。","Selection and reproducibility"]
      ]]
    ]} />
  </>;
}
