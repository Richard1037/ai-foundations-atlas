import { useState } from 'react';
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit';

const ink = 'var(--ink)', dim = 'var(--dim)', paper = 'var(--paper)', rule = 'var(--rule)';
const blue = 'var(--a)', green = 'var(--b)', amber = 'var(--c)';
const fmt = (v: number) => (Math.abs(v)<.0005 ? 0 : v).toFixed(3);
const pct = (v: number) => (v*100).toFixed(1)+'%';
const series = (f: (t: number) => [number,number], n=180) =>
  Array.from({length:n+1},(_,i)=>f(i/n).join(',')).join(' ');

function MissingWheel() {
  return <Figure label="自行车的前轮被遮住。车架和前叉仍然可见，能推断前轮的大致位置，却不知道辐条的具体角度。">
    <svg viewBox="0 0 330 158" width="100%" aria-hidden="true">
      <path d="M14 132 H315" stroke={rule} strokeWidth="2" />
      <g transform="translate(77 95)">
        {Array.from({length:10},(_,i)=><path key={i} d="M-35 0 H35" stroke={dim} opacity=".55" transform={'rotate('+18*i+')'} />)}
        <circle r="35" stroke={ink} strokeWidth="4" fill="none" />
      </g>
      <g fill="none" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M77 95 L126 45 L193 45 L148 95 Z M148 95 L119 29 M187 24 L230 95" stroke={blue} />
        <path d="M102 29 H132 M187 24 L202 18 H218 M135 94 H80" stroke={ink} />
        <circle cx="148" cy="95" r="10" stroke={ink} />
        <path d="M148 95 l9 15 h9" stroke={ink} />
      </g>
      <rect x="191" y="57" width="80" height="78" rx="4" fill={paper} stroke={amber} strokeWidth="2" strokeDasharray="5 3" />
      <text x="231" y="106" textAnchor="middle" fontSize="32" fill={amber}>?</text>
      <text x="77" y="152" textAnchor="middle" fontSize="13" fill={dim}>看得见的后轮</text>
      <text x="231" y="152" textAnchor="middle" fontSize="13" fill={dim}>遮住的部分</text>
    </svg>
  </Figure>;
}

const codeSettings = [[0,1],[2,.02],[1,.5],[1,.02]];
function vae(mu: number,v: number) {
  const reconstruction = ((2-mu)**2 + v + Math.log(2*Math.PI))/2;
  const kl = (mu*mu + v - 1 - Math.log(v))/2;
  return {reconstruction,kl,bound:-reconstruction-kl};
}
function LatentLab() {
  const [[mu,v],set] = useState(codeSettings[0]);
  const {reconstruction,kl,bound} = vae(mu,v);
  const X = (z:number) => 22 + (z+4)*35;
  const curve = (m:number,s2:number) => series(t=>{
    const z = 8*t-4;
    return [X(z),143-42*Math.exp(-((z-m)**2)/(2*s2))/Math.sqrt(2*Math.PI*s2)];
  });
  return <Lab title="越能还原输入，编码就越好吗？">
    <Choices items={['照着先验','几乎照抄','两边兼顾','只收窄']}
      active={codeSettings.findIndex(([x,y])=>mu===x && v===y)} onSelect={i=>set(codeSettings[i])} />
    <Figure label={'虚线为标准正态先验，实线编码均值 '+mu+'，方差 '+v+'。两者之间的 KL 散度为 '+fmt(kl)}>
      <svg width="100%" viewBox="0 0 324 186" aria-hidden="true">
        <text x="6" y="14" fontSize="13" fill={dim}>概率密度</text>
        <path d="M24 35 h22" stroke={dim} strokeDasharray="4 3" strokeWidth="2" />
        <text x="52" y="39" fill={dim} fontSize="13">先验</text>
        <path d="M24 56 h22" stroke={blue} strokeWidth="2" />
        <text x="52" y="60" fill={blue} fontSize="13">本图编码</text>
        {[-4,-2,0,2,4].map(z=><g key={z}>
          <line x1={X(z)} x2={X(z)} y1="72" y2="143" stroke={rule} />
          <text x={X(z)} y="161" fontSize="13" textAnchor="middle" fill={dim}>{z}</text>
        </g>)}
        <path d="M22 143 H302" stroke={dim} />
        <polyline points={curve(mu,v)} stroke={blue} fill="none" strokeWidth="3" />
        <polyline points={curve(0,1)} stroke={dim} fill="none" strokeDasharray="4 3" strokeWidth="1.8" />
        <text x="162" y="181" fill={dim} textAnchor="middle" fontSize="13">编码 z</text>
      </svg>
    </Figure>
    <div className="metrics" aria-live="polite">
      <span>重建代价 {fmt(reconstruction)}</span><span>KL {fmt(kl)}</span><span>下界 {fmt(bound)}</span>
    </div>
    <Slider label="编码均值 μ" min={0} max={2} step={.1} value={mu} onChange={x=>set([x,v])} />
    <Slider label="编码方差 v" min={.02} max={1.5} step={.02} value={v} onChange={y=>set([mu,y])} />
    <p className="readout">{mu===1 && v===.5 ? '这个例子里，下界在这里最大。保持均值为 1，再点「只收窄」。' :
      v<.1 ? '尖峰意味着每次抽到的数很接近。重建更稳定，却要付出更高的 KL 代价。' :
      mu===0 && v===1 ? '虚线和实线重合了。要是所有图都这样编码，抽到的数就分不出来自哪张图。' :
      '试着分别移动中心、改变宽度。两项代价不一定同时变小。'}</p>
  </Lab>;
}

const noiseSettings = [[.8,.5],[.8,0],[.1,.5],[.8,1.5]];
function diffusion(a:number,u:number) {
  const center=Math.sqrt(a), v=1-a;
  const white=1/(1+Math.exp(-2*center*u/v));
  const clean=2*white-1;
  const score=(center*clean-u)/v;
  const epsilon=-Math.sqrt(v)*score;
  const density=(x:number)=>(Math.exp(-((x-center)**2)/(2*v))+Math.exp(-((x+center)**2)/(2*v)))/(2*Math.sqrt(2*Math.PI*v));
  return {white,clean,score,epsilon,density};
}
function ScoreLab() {
  const [[a,u],set]=useState(noiseSettings[0]);
  const {white,clean,score,epsilon,density}=diffusion(a,u);
  const X=(x:number)=>162+72*x, Y=(x:number)=>147-145*density(x);
  const direction=Math.sign(score), end=X(u)+direction*Math.min(29,Math.abs(score)*12);
  return <Lab title="同样看到浅灰，它原来有多可能是白色？">
    <Choices items={['噪声较小','正好居中','噪声很大','白得过头']}
      active={noiseSettings.findIndex(([x,y])=>x===a && y===u)} onSelect={i=>set(noiseSettings[i])} />
    <Figure label={'带噪亮度为 '+u+'，来自白点的概率为 '+pct(white)+'，局部分数 '+fmt(score)}>
      <svg width="100%" viewBox="0 0 324 191" aria-hidden="true">
        <text x="6" y="15" fontSize="13" fill={dim}>概率密度</text>
        {[-2,-1,0,1,2].map(x=><g key={x}>
          <line x1={X(x)} x2={X(x)} y1="25" y2="147" stroke={rule} />
          <text x={X(x)} y="165" fontSize="13" fill={dim} textAnchor="middle">{x}</text>
        </g>)}
        <path d="M18 147 H306" stroke={dim} />
        <polyline points={series(t=>[X(4*t-2),Y(4*t-2)])} fill="none" stroke={blue} strokeWidth="2.5" />
        <line x1={X(u)} x2={X(u)} y1="147" y2={Y(u)} stroke={amber} strokeDasharray="3 2" />
        <circle cx={X(u)} cy={Y(u)} r="4" fill={amber} />
        {direction!==0 && <g stroke={amber} strokeWidth="2.5" fill="none">
          <line x1={X(u)} y1={Y(u)-10} x2={end} y2={Y(u)-10} />
          <path d={'M'+(end-5*direction)+' '+(Y(u)-15)+' L'+end+' '+(Y(u)-10)+' l'+(-5*direction)+' 5'} />
        </g>}
        <text x="162" y="186" textAnchor="middle" fontSize="13" fill={dim}>带噪亮度 u</text>
      </svg>
    </Figure>
    <div className="metrics" aria-live="polite">
      <span>原来是白点 {pct(white)}</span><span>干净值均值 {fmt(clean)}</span>
      <span>分数 {fmt(score)}</span><span>预测噪声 {fmt(epsilon)}</span>
    </div>
    <Slider label="保留系数 a" min={.1} max={.9} step={.1} value={a} onChange={x=>set([x,u])} />
    <Slider label="观测到的亮度 u" min={-1.5} max={1.5} step={.1} value={u} onChange={y=>set([a,y])} />
    <p className="readout">{u===0 ? '左右对称，分数是零。试把保留系数从 0.1 调到 0.9。这里从峰顶变成谷底，斜率怎么还是零？' :
      '附近的概率密度往'+(score>0?'右':'左')+'升高。'+(Math.abs(u)>1?'观测已经越过了干净值的范围，看看箭头是不是朝回指。':'点「噪声很大」，比较同一亮度能提供多少线索。')}</p>
  </Lab>;
}

const flowSettings=[[1,1],[1,4],[1,16],[-1,16]];
function integrate(z:number,n:number) {
  const exact=(t:number)=>2*t+z*Math.sqrt((1-t)**2+t*t);
  const speed=(t:number,x:number)=>2+(2*t-1)*(x-2*t)/((1-t)**2+t*t);
  const steps=[z];
  for(let i=0;i<n;i++) steps.push(steps[i]+speed(i/n,steps[i])/n);
  return {exact,steps};
}
function FlowLab() {
  const [[z,n],set]=useState(flowSettings[0]);
  const {exact,steps}=integrate(z,n);
  const X=(t:number)=>40+261*t, Y=(x:number)=>156-30*(x+1.5);
  return <Lab title="方向知道得很准，一步走完行不行？">
    <Choices items={['走一步','走四步','走十六步','换到左侧']}
      active={flowSettings.findIndex(([x,y])=>x===z && y===n)} onSelect={i=>set(flowSettings[i])} />
    <Figure label={'时间从 0 到 1，虚线是真实轨迹，实线为 '+n+' 步近似，终点偏差 '+fmt(Math.abs(steps[n]-exact(1)))}>
      <svg width="100%" viewBox="0 0 322 195" aria-hidden="true">
        <text x="5" y="14" fontSize="13" fill={dim}>位置</text>
        {[-1,0,1,2,3].map(x=><g key={x}>
          <path d={'M40 '+Y(x)+' H301'} stroke={rule} />
          <text x="31" y={Y(x)+4} fontSize="13" fill={dim} textAnchor="end">{x}</text>
        </g>)}
        {[0,.25,.5,.75,1].map(t=><text key={t} x={X(t)} y="168" textAnchor="middle" fontSize="13" fill={dim}>{t}</text>)}
        <polyline points={steps.map((x,i)=>X(i/n)+','+Y(x)).join(' ')} stroke={blue} strokeWidth="2" fill="none" />
        {steps.map((x,i)=><circle key={i} cx={X(i/n)} cy={Y(x)} r="2.7" fill={blue} />)}
        <polyline points={series(t=>[X(t),Y(exact(t))])} stroke={amber} strokeDasharray="5 4" fill="none" strokeWidth="2" />
        <text x="170" y="189" textAnchor="middle" fontSize="13" fill={dim}>时间 t</text>
      </svg>
    </Figure>
    <div className="metrics" aria-live="polite">
      <span>精确终点 {fmt(exact(1))}</span><span>走到 {fmt(steps[n])}</span><span>偏差 {fmt(Math.abs(steps[n]-exact(1)))}</span>
    </div>
    <Slider label="起点 z" min={-1} max={1} step={.1} value={z} onChange={x=>set([x,n])} />
    <Slider label="分成几步" min={1} max={32} step={1} value={n} onChange={y=>set([z,y])} />
    <p className="readout">{z===0 ? '恰好从中心出发时，速度一直是 2。这条轨迹走一步也够。' :
      n===1 ? '只问了一次起点的速度，就沿着起点的切线走到了底。虚线途中还在转弯。' :
      '每个圆点都重新问一次速度。步数增加，计算量也跟着增加。'}</p>
  </Lab>;
}

const captions=['自行车','摩托车','树叶'];
const clipSettings=[[0,.5],[30,.5],[40,.5],[40,.05]];
function match(angle:number,temp:number) {
  const cosine=captions.map((_,i)=>Math.cos((angle-60*i)*Math.PI/180));
  const weights=cosine.map(x=>Math.exp((x-Math.max(...cosine))/temp));
  const sum=weights.reduce((a,b)=>a+b,0);
  return cosine.map((s,i)=>({s,p:weights[i]/sum}));
}
function ContrastLab() {
  const [[angle,temp],set]=useState(clipSettings[0]);
  const rows=match(angle,temp);
  return <Lab title="检索结果很肯定，就一定找对了吗？">
    <Choices items={['方向重合','两边一样近','稍微偏了','降低温度']}
      active={clipSettings.findIndex(([x,y])=>x===angle && y===temp)} onSelect={i=>set(clipSettings[i])} />
    <Figure label={'实线表示图片方向 ' + angle + ' 度。虚线从右往左依次表示自行车 0 度、摩托车 60 度、树叶 120 度。' + rows.map(({s,p},i)=>captions[i]+' 相似度 '+fmt(s)+'，权重 '+pct(p)).join('。')}>
      <svg width="100%" viewBox="0 0 320 280" aria-hidden="true" fill={ink} fontSize="13">
        <g transform="translate(137 125)">
          <path d="M86 0A86 86 0 0 0 -43 -74.478" fill="none" stroke={rule} strokeWidth="2" />
          {[0,60,120].map(deg=><g key={deg} transform={'rotate('+(-deg)+')'}>
            <line x2="86" stroke={ink} strokeDasharray="5 3" strokeWidth="1.6" />
            <circle cx="86" r="4" fill={ink} />
          </g>)}
          <g transform={'rotate('+(-angle)+')'}>
            <path d="M0 0H69" fill="none" stroke={blue} strokeWidth="4" />
            <path d="M74 0L61 -6V6Z" fill={blue} />
          </g>
          <circle r="4" fill={ink} />
        </g>
        <text x="231" y="129">自行车 0°</text>
        <text x="184" y="39">摩托车 60°</text>
        <text x="89" y="39" textAnchor="end">树叶 120°</text>
        <text x="4" y="107" fill={blue}>实线 · 图片</text>
        <text x="4" y="127" fill={blue}>{angle}°</text>
        <path d="M4 145H316" stroke={rule} />
        <g transform="translate(0 155)">
        <g fontSize="13" fill={dim}>
          <text x="4" y="15">文字</text><text x="91" y="15" textAnchor="middle">余弦</text><text x="138" y="15">三个候选中的权重</text>
        </g>
        {rows.map(({s,p},i)=><g key={i} transform={'translate(0 '+(38+35*i)+')'} fontSize="13" fill={ink}>
          <text x="4" y="4">{captions[i]}</text><text x="116" y="4" textAnchor="end">{fmt(s)}</text>
          <rect x="138" y="-6" width="118" height="12" rx="3" fill={rule} />
          <rect x="138" y="-6" width={118*p} height="12" rx="3" fill={i===0 ? green : blue} />
          <text x="316" y="4" textAnchor="end">{pct(p)}</text>
        </g>)}
        </g>
      </svg>
    </Figure>
    <Slider label="图片方向（度）" min={0} max={90} step={1} value={angle} onChange={x=>set([x,temp])} />
    <Slider label="温度 τ" min={.05} max={1} step={.05} value={temp} onChange={y=>set([angle,y])} />
    <p className="readout" aria-live="polite">正确文字的损失是 {fmt(-Math.log(rows[0].p))}。
      {angle===30 ? '前两项并列，降温也分不开它们。' : angle<30 ? '正确文字最接近。降温能把已有的领先放大。' :
        '正确文字已经落后了。降温会拉大第一名对它的权重比，不能让它反超。'}</p>
  </Lab>;
}

export default function Lesson() {
  return <>
    <p>一张自行车照片坏了一角。修图的人想把它补好，搜图的人想知道它能不能出现在「自行车」的搜索结果里。你觉得这两个任务，哪一个更难？</p>
    <p>先沿着车架往右看。虚线框里缺了一块。你大概能猜到轮子有多大，圆心在哪里。可是第一根辐条朝哪个方向，你能确定吗？</p>
    <MissingWheel />
    <p>假如有个像素，一半可能落在黑色的辐条上，另一半可能落在白色的背景上。把黑白分别记成 −1 和 1。你准备填的亮度记作 <M tex="x" />。两种情况下都用差值的平方算代价，再取平均，填什么最划算？</p>
    <Eq tex="\frac{(x+1)^2+(x-1)^2}{2}=x^2+1" />
    <p>答案是 0。也就是灰色。可原来的两个选项里明明没有灰色。要是每个拿不准的像素都这么办，很可能就得到一圈灰蒙蒙的轮子。</p>
    <p>把三个候选的代价并排看。每列都用同一条式子 <M tex="x^2+1" />，哪一个最省，哪两个才可能出现在原照片里？</p>
    <table><thead><tr><th>填法</th><th>黑 −1</th><th>灰 0</th><th>白 1</th></tr></thead>
      <tbody><tr><td>平均代价</td><td>2</td><td>1</td><td>2</td></tr></tbody></table>
    <p>现在我们有两个选择。要补图，就得能从几种合理的画法里选出一种。要搜图，也许根本不必猜那根辐条在哪里。先看看第一件事。真要补图，需要把看得见的部分也交给模型作条件。为了看清生成的原理，下面先固定这些线索，只研究剩下的不确定性。</p>

    <h2>给同一张图留几种画法</h2>
    <p>最容易想到的办法是给画图的模型多传一个数。取到某些值时，把辐条画得偏左，取到另一些值时，画得偏右。这种没有直接标在照片上，却会影响生成结果的量，叫<strong>潜变量</strong>（latent variable）。</p>
    <p>可训练时只拿到了原图，哪知道它对应哪个数？我们可以训练一个编码器，让它读完原图后，给出一段可能的取值范围。再从中抽出一个数，交给解码器还原原图。画新图时，没有原图可供编码，这个数从哪儿来？</p>
    <p>先约定一个容易抽样的分布。比如让数值集中在 0 附近，越往两边越少，画出来像一口钟。我们选均值为 0、方差为 1 的<strong>标准正态分布</strong>。这样一份在看到原图之前就约定好的分布，叫<strong>先验</strong>（prior）。如果编码器把所有图片都塞到离 0 很远的角落，平常从先验里抽到的位置，解码器就很少练过。</p>
    <p>所以训练时同时算两笔账。第一笔叫重建代价，衡量解码器能否还原照片。第二笔看这张图的编码分布偏离先验有多远。和上一节约束回答模型的思路一样，用 <strong>KL 散度</strong>（Kullback–Leibler divergence）来量。分布相同时它等于 0，偏离就要付出代价。</p>
    <p>把图片简化为一个读数 2。编码器也画一条正态曲线。均值 <M tex="\mu" />（缪）定中心，方差 <M tex="v" /> 越大，曲线越宽。从这里抽出一个数 <M tex="z" />，解码器就以它为中心、以 1 为方差，给原读数画一条预测曲线。</p>
    <p>沿着箭头看一次训练。编码器给出的是两个数，抽样这一步才从中产生一个具体的编码。画新图时从先验直接抽取，就可以从中间开始走。</p>
    <Eq tex="2\xrightarrow{\text{编码}}(\mu,v)\xrightarrow{\text{抽样}}z\xrightarrow{\text{解码}}\text{预测分布}" />
    <p>只求还原准确，当然希望编码中心在 2，分布越窄越好。要让它和先验完全一样呢？中心又得回到 0。图里横轴是编码值，纵轴是概率密度。读数落进某段的概率，要看那一段曲线下的面积。实线表示这张图的编码，虚线表示先验。观察实线变尖时，两笔账各怎么变。</p>
    <p>再看第三个数。把两项代价相加再取负，这个数就越大越好。它不会超过模型在原读数处的概率密度取自然对数后的值，因而给了我们一条有保证的下限，叫<strong>证据下界</strong>（evidence lower bound，ELBO）。</p>
    <LatentLab />
    <p>「几乎照抄」把均值放在 2，方差压到 0.02，还原得很好。「两边兼顾」反倒把均值拉回 1，允许它有些波动，两笔账合起来更便宜。这种一边学编码分布、一边学还原的生成模型叫<strong>变分自编码器</strong>（Variational Autoencoder，VAE）。</p>
    <p>图里的两笔账也可以自己算。</p>
    <p>先把每次抽到的编码和原图读数相减，看看差的平方平均有多大。</p>
      <p>抽到的数与 2 之间的平均平方差，等于均值与 2 的平方差，加上方差。按上面解码器预测的正态密度，取负自然对数再对抽样结果求平均，得到重建代价 <M tex="D" />。第二项 <M tex="K" /> 是编码分布到先验的 KL 散度。式中 <M tex="\ln" /> 是自然对数，<M tex="\pi" /> 是圆周率。</p>
      <Eq tex="D=\frac{(2-\mu)^2+v+\ln(2\pi)}2" />
      <Eq tex="K=\frac{\mu^2+v-1-\ln v}{2}" />
    <p>用「两边兼顾」的 <M tex="\mu=1,\ v=0.5" /> 试一次。重建一项约为 <M tex="(1+0.5+\ln(2\pi))/2\approx1.669" />。另一项约为 <M tex="(0.5-\ln0.5)/2\approx0.597" />。所以图上的第三个数是</p>
    <Eq tex="\mathrm{ELBO}=-(D+K)\approx-2.266" />
    <p>两项都要考虑，所以只把重建代价降到极低，反而可能使下界变小。</p>
    <details>
      <summary>为什么这里最优，为什么叫下界？</summary>
      <p>把两项加起来，关于均值的部分在 1 最小。关于方差的部分求导得到 <M tex="1-1/(2v)" />，所以方差取 0.5。这组数只对这里的解码器和读数成立。</p>
      <p>把原图记作 <M tex="x" />。竖线右边是已知条件。比如 <M tex="p(x\mid z)" /> 读作「给定编码后，解码器在这张图上的密度」。先按先验 <M tex="p(z)" /> 抽编码，再生成图片，就有了两者的联合密度。反过来，先看生成这张图的总密度 <M tex="p(x)" />，再看给定这张图后编码的分布 <M tex="p(z\mid x)" />，叫后验（posterior）。两种算法结果相同。</p>
      <Eq tex="p(x\mid z)p(z)=p(z\mid x)p(x)" />
      <p>编码器猜出的分布记作 <M tex="q(z\mid x)" />。上式两边取对数，减去编码分布的对数密度，再按编码分布求平均。左边正好是刚才的下界，右边是原图的对数密度减去一个 KL 散度。移项就看出了差多少。双竖线隔开的两项，依次是编码器的猜测和真实后验。</p>
      <Eq tex="\ln p(x)-\mathrm{ELBO}=\mathrm{KL}(q(z\mid x)\Vert p(z\mid x))\ge0" />
      <p>编码器越接近真实后验，下界就越紧。为了让训练时的求导能穿过抽样这一步，先单独抽一个标准正态噪声 <M tex="\epsilon" />（epsilon）。把它乘以标准差，再加上均值，也就是 <M tex="z=\mu+\sqrt v\,\epsilon" />。固定这次噪声以后，就能对均值和方差求导了。</p>
    </details>

    <h2>一步画不准，能不能一点点去掉噪声？</h2>
    <p>换个办法。把干净的照片加上一点噪声，问模型刚才加了什么。由于噪声是自己抽的，标准答案已经在手里。再换一个更重的噪声等级，让它继续练。</p>
    <p>回到那一个像素。这次用 <M tex="x" /> 表示真实亮度，等可能取 −1 或 1。另抽一个独立的标准正态噪声 <M tex="\epsilon" />。用 0 和 1 之间的保留系数 <M tex="a" /> 来调节原信号和噪声的比例。二者分别乘上下面的平方根，再加起来，就是看到的亮度 <M tex="u" />。</p>
    <Eq tex="u=\sqrt a\,x+\sqrt{1-a}\,\epsilon" />
    <p>拿一个白点试试。让 <M tex="a=0.8" />，假如抽到的噪声恰好是 −1，最后就会看到 <M tex="\sqrt{0.8}-\sqrt{0.2}\approx0.447" />。只看这个浅灰色读数，你还得考虑它原本是黑点却加了正噪声的可能。</p>
    <p>系数越接近 1，原图保留得越多。越接近 0，两种颜色就越难分。训练不同噪声等级的去噪器，生成时从噪声出发，按相反顺序逐渐还原，这就是<strong>扩散模型</strong>（diffusion model）的基本思路。</p>
    <p>但光靠一个模糊的读数，谁也猜不出当时抽到的那一个噪声。用平方误差训练，最好的预测又是平均值。那它有什么用？</p>
    <p>先看这条曲线。横轴是带噪的亮度，纵轴是保留系数为 <M tex="a" /> 时的概率密度 <M tex="p_a(u)" />。点表示你看到的读数。沿着横轴挪一点，往哪边走能让附近的样本更密集？</p>
    <p>把密度取对数，沿着亮度轴看斜率。下式中的 <M tex="\mathrm d/\mathrm du" /> 就读作「对亮度求导」。得到的斜率叫<strong>分数</strong>（score），记作 <M tex="s_a(u)" />。正数说明向右升高，负数说明向左升高。读到零时，光凭斜率就分不清是峰顶还是谷底了。</p>
    <Eq tex="s_a(u)=\frac{\mathrm d}{\mathrm du}\ln p_a(u)" />
    <p>箭头指向局部密度上升的一侧，长度做了限制。下方还列出看到这个读数以后，原来是白点的概率、按黑白两种可能算出的平均亮度，以及平均混进来的噪声。先观察读数 0.5，再试「白得过头」。同样都是正数，箭头会一直向右吗？</p>
    <ScoreLab />
    <p>把读数调到 0，两种颜色又各占一半，预测的干净亮度依然是灰色。可去噪时不必把它直接交作成品。<M tex="\mathbb E[\epsilon\mid u]" /> 读作「已知读数是 <M tex="u" /> 时，噪声的平均值」。把这个预测乘上一个已知系数，正好就给出了分数。</p>
    <Eq tex="s_a(u)=-\frac{\mathbb E[\epsilon\mid u]}{\sqrt{1-a}}" />
    <p>回到「噪声较小」，保留系数是 0.8，看到的亮度是 0.5。读数比白点那座峰的中心偏左，模型估计噪声平均约为 −0.837。式子里还有个负号，分数最后是正的。</p>
    <Eq tex="s_{0.8}(0.5)\approx\frac{-(-0.837)}{\sqrt{0.2}}\approx1.87" />
    <p>这说明附近向右更密。切到「白得过头」，已经越过白点那座峰，同一个方向就不再适用。</p>
    <p>这样，模型每一步都能提供当前位置附近的方向信息。真正的反向采样还要结合噪声等级决定怎么移动，有的做法还会再抽一点随机噪声。下一步换了位置，也换了密度曲线。只沿着当前箭头一直爬到山顶，并不能按正确比例生成各种图片。</p>
    <details>
      <summary>为什么去噪和求分数会是同一件事？</summary>
      <p>原来是白点时，带噪读数的分布以 <M tex="\sqrt a" /> 为中心。黑点时，中心变成负数。两个分布方差都是 <M tex="1-a" />。看到读数后，白点的概率记作 <M tex="P(x=1\mid u)" />，黑点的同理。因为一开始两种颜色等可能，看到读数后两者的概率之比就是两条曲线在这里的高度之比。代入正态密度，取对数，平方项相减后得到</p>
      <Eq tex="\ln\frac{P(x=1\mid u)}{P(x=-1\mid u)}=\frac{2\sqrt a\,u}{1-a}" />
      <p>把右边代入 0.1 里的 S 形函数 Sigmoid，就能从对数比值找回白点的概率。每座钟形曲线的对数导数都是「中心减当前位置，再除以方差」。对混合密度求导时，恰好按看到读数后两种颜色各自的概率加权。于是式子里出现了原亮度的条件平均值 <M tex="\mathbb E[x\mid u]" />。</p>
      <Eq tex="s_a(u)=\frac{\sqrt a\,\mathbb E[x\mid u]-u}{1-a}" />
      <p>再把加噪的式子移项，就得到了预测噪声和分数的关系。实验里用的是可以精确算出的答案，大图上则需要训练模型来近似它。</p>
    </details>

    <h2>既然最后要移动，能不能直接学速度？</h2>
    <p>随机抽一份噪声作为起点 <M tex="z" />，再抽一张真实图片作为终点 <M tex="y" />，拉一条直线把它们连起来。从时刻 0 匀速走到时刻 1，走到一半时，两边各占一半。一般地，在时刻 <M tex="t" />，位置 <M tex="x_t" /> 就是把终点按比例 <M tex="t" /> 混进起点。走完全程只用一个时间单位，速度 <M tex="v" /> 正好是终点减起点。</p>
    <Eq tex="x_t=(1-t)z+ty,\qquad v=y-z" />
    <p>例如起点为 1，配到的训练终点是 3。这一条直线的速度是 <M tex="3-1=2" />，半程位置为 <M tex="0.5\times1+0.5\times3=2" />。每次都知道整条线才能这样算。</p>
    <p>训练时知道起点和终点，当然知道速度。生成时手里只有当前位置和时刻。要是好几条路线都可能经过这里，用平方误差学到的就是这些路线在这里的平均速度。给出任意时刻、位置，就告诉你该往哪走、多快走，这样的函数叫<strong>速度场</strong>。直接学习这个函数的做法叫<strong>流匹配</strong>（Flow Matching）。</p>
    <p>每条训练路线都是直的，学出来的路线也一定直吗？试着让起点从标准正态分布抽，终点独立地从均值为 2、方差为 1 的正态分布抽。中途把两个独立变量各取一半，平均位置是 1，方差却只有一半。整群点得先收拢，后散开。</p>
    <p>下面横轴是时间，纵轴是位置。虚线是按精确速度连续走出的路线。实线每隔一段时间才查一次速度，在两次查询之间一直照着上次的方向走。先看只查一次，终点差了多少？</p>
    <FlowLab />
    <p>从 1 出发，第一步的速度恰好也是 1。沿着它走到底，只能到 2。实际这条路线后半段越走越快，终点在 3。这里速度本身完全算对了，差距来自我们隔多久才重新问一次。</p>
    <p>为什么训练例子的速度是 2，这里第一步却是 1？生成时还没有选定终点。起点是 1 时，所有配对终点的平均值是 2，平均速度自然只有 <M tex="2-1=1" />。</p>
    <p>把单位时间分成 <M tex="n" /> 步，每次用当前速度 <M tex="v(t,x)" /> 乘上这一步的时间，加到当前位置 <M tex="x" /> 上。这个近似算法叫欧拉法（Euler method）。</p>
    <Eq tex="x_{\rm next}=x+\frac{v(t,x)}n" />
    <Eq tex="n=4:\quad x_{\rm next}=1+\frac14=1.25" />
    <p>所以「走四步」时，从起点迈出第一步后，位置是 1.25。下一步要在新位置重新问一次速度。虚线的终点是连续走出来的结果，和随机训练时抽到的某一张图没有绑定关系。</p>
    <details>
      <summary>图里的速度和虚线怎么算出来？</summary>
      <p>在时刻 <M tex="t" />，这群点的均值是 <M tex="2t" />，方差是 <M tex="d=(1-t)^2+t^2" />。起点 <M tex="z" /> 也是它起初离中心有几个标准差，负号表示在左边。让它始终保持这个相对位置，当前均值加上同样倍数的标准差，就得到图里的连续位置 <M tex="x(t)" />。</p>
      <Eq tex="x(t)=2t+z\sqrt d" />
      <p>对时间求导，再把起点用当前位置 <M tex="x" /> 表示，就得到了这里的平均速度 <M tex="v(t,x)" />。它也等于知道时刻和位置后，所有可能的训练路线在这里的速度平均值。</p>
      <Eq tex="v(t,x)=2+\frac{(2t-1)(x-2t)}{d}" />
      <p>把起点 1、时刻 0 代入速度式，得到 <M tex="2+(0-1)(1-0)/1=1" />，与第一步的手算一致。</p>
    </details>

    <h2>如果我只是想搜到这辆车呢？</h2>
    <p>回头看开头那张图。你甚至没见到前轮，就知道它是一辆自行车。模型能不能也把这种对任务有用的信息先提取出来？这样的内部描述叫<strong>表征</strong>（representation）。</p>
    <p>一种办法是把完整照片切成小块，随机遮掉一大部分。编码器只读剩下的块，让一个解码器根据这些线索还原被遮住的像素。训练完做识别时，可以拿走解码器，只用编码器。这是<strong>掩码自编码器</strong>（Masked Autoencoder，MAE）的做法。</p>
    <p>有趣的是，刚才嫌弃的那圈灰色，在这里未必意味着失败。编码器可能已经利用前叉和后轮的位置判断出了车的结构，只是猜不到辐条的细节。我们从图片本身造出练习题和答案，这样获得训练信号的做法叫<strong>自监督学习</strong>（self-supervised learning）。</p>
    <p>还可以把考题再换一次。让一个编码器看完整图片，挑出目标区域对应的一组特征。另一个编码器只看周围，再由预测器去猜那组特征。目标就从补像素变成了补表征。把图像块变成特征向量的过程也叫嵌入（embedding）。这就是图像联合嵌入预测架构（Image Joint-Embedding Predictive Architecture，<strong>I-JEPA</strong>）的思路。</p>
    <p>这里有个取巧的办法。如果两边对什么图都输出同一个常数，损失也能是零。这叫表征坍缩（collapse）。为了降低风险，I-JEPA 不让目标端跟着这次预测误差直接改参数。它每次保留大部分旧参数，混入少量新学到的上下文编码器参数，这叫滑动平均。选择哪些区域留给模型看、哪些让它猜，也很重要。</p>
    <p>把照片切成 4 行 4 列，只让模型看 4 块。下图里实心格可见，虚线格遮住。两行从相同的线索出发，留意最右边交的答案有什么区别。</p>
    <Figure label="十六块中四块可见。MAE 预测隐藏像素，I-JEPA 预测完整图的目标区域特征。">
      <svg viewBox="0 0 310 114" width="100%" aria-hidden="true" fill={ink} fontSize="14">
        {Array.from({length:16},(_,i)=><rect key={i} x={4+18*(i%4)} y={19+18*Math.floor(i/4)} width="15" height="15" rx="2" stroke={dim} strokeDasharray={[0,6,9,15].includes(i)?undefined:'3 2'} fill={[0,6,9,15].includes(i)?blue:'none'} />)}
        <path d="M80 54H96V26H116M96 54V83H116M110 21L116 26L110 31M110 78L116 83L110 88" stroke={dim} fill="none" strokeWidth="1.8" />
        <text x="126" y="30">MAE</text><text x="198" y="30">被遮住的像素</text>
        <text x="126" y="87">I-JEPA</text><text x="198" y="87">目标区域特征</text>
      </svg>
    </Figure>
    <p>这里为了比较任务，特意让两种方法看同一块区域。遮挡率是 <M tex="(16-4)/16=75\%" />。如果缺了一根辐条，像素目标会追究它具体落在哪一格。特征目标是否追究这个细节，还得看目标编码器保留了什么。</p>

    <h2>最后，怎么让「自行车」三个字找到这张照片？</h2>
    <p>假设相册里原本就有图片和文字说明。把图片和文字各编码成一串数，也就是向量，把长度都调到 1，再逐项相乘、相加。这样算出的点积等于两个向量夹角的余弦，方向越近，分数越高。</p>
    <p>把配套的图文拉近，同时让它和同一批里不配套的文字分开。再反过来，从文字找图片。这种双向对比学习就是 <strong>CLIP</strong>（Contrastive Language–Image Pre-training）的核心做法。这里用到了已有的文字信息，比只看照片多了一种监督来源。</p>
    <p>下面这张照片始终是自行车。图里三条虚线代表三个文字候选，向右是 0°，逆时针转到 60° 和 120°。实线箭头代表模型给图片的方向。先选「两边一样近」，你觉得哪两行的余弦会一样大？</p>
    <p>把余弦当成分数，像 3.1 的 softmax 那样分份额，每行的横条就是该候选的权重。分之前，我们把分数都除以同一个正数，叫温度 <M tex="\tau" />（读作 tau）。正确文字的权重取自然对数再添负号，就是这张图的损失。点「稍微偏了」，再只降低温度，猜猜哪根线会转动，哪根横条会变长？</p>
    <ContrastLab />
    <p>方向都没动。把第 <M tex="i" /> 段文字与图片方向夹角的余弦记作 <M tex="s_i" />，除以温度再取指数。分母把所有候选的指数值加起来，第 <M tex="i" /> 项占的份额就是权重 <M tex="p_i" />。</p>
    <Eq tex="p_i=\frac{\exp(s_i/\tau)}{\sum_j\exp(s_j/\tau)}" />
    <p>点「稍微偏了」，图片方向是 40°，三个夹角是 40°、20°、80°。三个余弦约为 0.766、0.940、0.174。用未取整的余弦除以温度 0.5，取指数分别约为 4.628、6.549 和 1.415。第一项是正确文字「自行车」。</p>
    <Eq tex="p_1\approx\frac{4.628}{4.628+6.549+1.415}\approx0.368" />
    <Eq tex="L=-\ln p_1\approx1.001" />
    <p>最后一步用未取整的权重。换成「降低温度」，自行车只分到约 3.0%。方向依旧偏向摩托车，排第一的错误选项反而更有把握了。</p>
    <p>温度能拉大权重差距，却改变不了谁离谁更近。高权重也只是在给定候选里的相对结果。假如一批图片里有两辆自行车，硬把另一辆的说明当成错误配对，还可能错罚一个同样合理的答案。</p>
    <blockquote lang="en">The representation can preserve the identity of an object while discarding fine visual details.</blockquote>
    <p>这里的 <em>while</em> 把两件可以同时发生的事连在一起。你知道那是一辆自行车，同时又说不出第一根辐条朝哪边。</p>
    <Summary groups={[
      ["补图和识图各需要什么", [
        ["多种合理结果","车架能限定前轮的位置，却无法唯一确定辐条角度。补图要在可见区域给出的条件下生成合理结果。外观看起来可信，也不能证明找回了原照片。","Multiple plausible completions"],
        ["平方误差与条件均值","已知线索时，平均平方误差最小的预测是条件均值。黑白像素等可能取 −1、1，猜 $x$ 的代价是 $x^2+1$。灰色 0 代价最小，却从未出现。","Squared error and the conditional mean"],
        ["生成与表征","生成模型要能抽出不同的合理补法。表征是提取出的特征，能帮助搜索引擎认出自行车，即使无法据此画出所有辐条。","Generation and representation"]
      ]],
      ["先抽编码，再让模型画图", [
        ["潜变量与先验","潜变量 $z$ 会改变画法，却没有直接标在照片上。先验 $p(z)$ 是看到照片前约定的分布。生成新图时可直接从标准正态分布 $\\mathcal N(0,1)$ 抽取编码。","Latent variable and prior"],
        ["变分自编码器","编码器读原图 $x$，给出编码分布 $q(z\\mid x)$。抽到 $z$ 后，解码器给出 $p(x\\mid z)$。训练时既要还原输入，也要让先验中常见的编码有机会被练到。","Variational autoencoder (VAE)"],
        ["正态密度与方差","正态分布 $\\mathcal N(\\mu,v)$ 的均值 $\\mu$ 决定中心，方差 $v$ 决定宽度。密度曲线下某段的面积才是抽到该段的概率。实线越尖，抽样越集中。","Normal density and variance"],
        ["重建代价","原读数为 2，解码器用 $\\mathcal N(z,1)$。平均平方差是 $(2-\\mu)^2+v$。对预测密度取负对数再平均，得到 $D=[(2-\\mu)^2+v+\\ln(2\\pi)]/2$。","Reconstruction cost"],
        ["编码分布的偏离代价","相对于标准正态先验，编码分布的代价 $K=(\\mu^2+v-1-\\ln v)/2$。均值远离零、方差压得极小都会付出代价。照着先验编码时 $K=0$。","KL penalty on the code"],
        ["证据下界","最大化 $\\mathrm{ELBO}=-(D+K)$。实验取 $\\mu=1,v=0.5$ 时，两项约 1.669、0.597，下界约 −2.266。这个最优点取决于本题的读数和解码器。","Evidence lower bound (ELBO)"],
        ["后验与下界的差额","后验 $p(z\\mid x)$ 是按生成模型从原图反推的编码分布。由 $p(x,z)=p(x\\mid z)p(z)$，对数密度与下界之差等于 $\\mathrm{KL}(q(z\\mid x)\\Vert p(z\\mid x))$，非负且两者相同时为零。","Posterior and bound gap"],
        ["重参数化","先独立抽标准正态噪声 $\\epsilon$，再令 $z=\\mu+\\sqrt v\\,\\epsilon$。固定这次噪声，抽到的编码就是均值和方差的可导函数，训练时能把梯度传回编码器。","Reparameterization"]
      ]],
      ["从噪声预测到去噪方向", [
        ["扩散与加噪","原亮度 $x$ 加入独立标准正态噪声，得到 $u=\\sqrt a\\,x+\\sqrt{1-a}\\,\\epsilon$。保留系数 $a$ 越接近 1，原图线索越多。训练用自己加入的噪声作目标。","Diffusion and forward noising"],
        ["带噪观测与后验概率","黑白等可能时，两条密度曲线的中心是 $\\pm\\sqrt a$，方差都是 $1-a$。看到 $u$ 后，白点概率 $w=\\sigma(2\\sqrt a\\,u/(1-a))$，原亮度的条件均值为 $2w-1$。","Noisy observations and posterior odds"],
        ["对数密度的分数","$s_a(u)=\\frac{d}{du}\\ln p_a(u)$ 表示附近往哪边更密。正数向右，负数向左。对称分布的中心即使是两峰间的谷底，分数也能为零。","Score of a noisy distribution"],
        ["预测噪声与分数的关系","平方误差训练学的是平均噪声。对于这里的加噪规则，$s_a(u)=-\\mathbb E[\\epsilon\\mid u]/\\sqrt{1-a}$。$a=0.8,u=0.5$ 时，预测噪声约 −0.837，分数约 +1.87。","Noise prediction and score"],
        ["从干净值反推方向","也可用 $s_a(u)=(\\sqrt a\\,\\mathbb E[x\\mid u]-u)/(1-a)$。读数为正不一定往右走，若亮度已越过白点那座峰，分数反而为负。","Score from a clean-value estimate"],
        ["反向采样","从噪声出发，每一步结合当前读数和噪声等级决定移动方向、幅度，有的算法还加入随机扰动。只沿一条固定曲线爬到峰顶，不能保证生成比例正确。","Reverse sampling"]
      ]],
      ["把学习目标换成速度", [
        ["直线路径与训练速度","噪声起点 $z$、样本终点 $y$，沿单位时间直线走到 $x_t=(1-t)z+ty$。速度恒为 $y-z$。从 1 到 3 的一条训练路径，半程位置为 2，速度也为 2。","Linear interpolation and target velocity"],
        ["条件流匹配","训练时知道每对端点，用速度差的平方训练模型。若目标速度是 2，模型预测 1.5，这次损失为 $(1.5-2)^2=0.25$。生成时只输入当前位置和时刻。","Conditional flow matching (CFM)"],
        ["平均速度场","多条路径可经过同一时刻和位置。平方误差下最优速度是这些路径的条件平均。走到下一处，可能的路线变了，平均方向也会变，所以生成轨迹可以弯曲。","Conditional mean velocity field"],
        ["高斯分布之间的轨迹","独立起点、终点的均值分别为 0、2，方差都为 1。中间均值为 $2t$，方差为 $d=(1-t)^2+t^2$。半程方差只有 0.5，所以点群先收拢再散开。","A Gaussian path"],
        ["连续解与瞬时速度","令 $d=(1-t)^2+t^2$，保持起点 $z$ 在群体中的相对位置，得 $x(t)=2t+z\\sqrt d$。求导后 $v(t,x)=2+(2t-1)(x-2t)/d$。起点 1 的初速为 1，连续走到终点 3。","Exact flow and instantaneous velocity"],
        ["欧拉法与步长","把单位时间分成 $n$ 步，每步取 $x_{\\rm next}=x+v(t,x)/n$。实验从 1 出发，一步只到 2。分四步时先到 1.25，再重新查速度。步数少可能错过转弯。","Euler steps and discretization"]
      ]],
      ["看轨迹，也要看分布", [
        ["确定性与随机轨迹","给定初值和速度场，常微分方程按速度推进。随机微分方程还包含随机扰动。英文实验用简化的逆向去噪过程作对照，轨迹更平滑不能单独证明生成质量更高。","Ordinary and stochastic differential equations (ODE, SDE)"],
        ["多峰分布与覆盖率","四个目标簇各有中心和宽度。起始二维噪声的两个坐标独立，目标簇每个坐标的标准差为 0.25。检查样本有没有覆盖所有簇，也要看簇内是否仍有分散。","Modes and coverage"],
        ["最近中心平均距离","离最近中心分别为 0.1 和 0.3 的两个点，均距总是 0.2，哪怕都挤在同一簇。把所有点放到一个中心甚至能得零距离，却漏掉另外三簇。","Mean distance to the nearest mode"]
      ]],
      ["遮挡之后预测什么", [
        ["自监督学习","从数据本身构造练习和答案。图片遮掉一块，原来被遮住的内容就能提供训练信号。无需人工为每张图标出类别。","Self-supervised learning"],
        ["掩码自编码器","编码器只看可见图块，解码器预测被遮住的像素。16 块里留 4 块，遮挡率为 75%。做识别时可拿掉解码器，使用学到的特征。","Masked autoencoder (MAE)"],
        ["目标区域特征预测","目标编码器读完整图片，取出目标区域的特征。上下文编码器只看可见线索，由预测器猜这些特征。需要保留哪些细节，取决于目标特征。","Image joint-embedding predictive architecture (I-JEPA)"],
        ["表征坍缩与滑动平均","两边若总输出同一常数，损失可为零却认不出任何图。I-JEPA 不把预测误差直接传回目标端，改用上下文编码器参数的滑动平均更新它，并选择合适的遮挡区域。","Representation collapse and moving averages"]
      ]],
      ["让文字找到图片", [
        ["图文对比预训练","用配对的图片和文字训练两个编码器。在同一批候选中从图找文字，再从文字找图。已有文字说明提供了额外监督。","Contrastive language–image pre-training (CLIP)"],
        ["单位向量与余弦相似度","把两种向量都缩放到长度 1，点积就等于夹角余弦。图像方向 40° 时，它离 60° 的摩托车文字比离 0° 的自行车更近，所以摩托车领先。","Unit embeddings and cosine similarity"],
        ["温度与相对权重","相似度 $s_i$ 除以正温度 $\\tau$ 后分配权重，$p_i=e^{s_i/\\tau}/\\sum_j e^{s_j/\\tau}$。降温放大领先者对落后者的权重比，无法改变排序或拆开平局。","Temperature and relative weights"],
        ["正确配对的损失","正确说明分到权重 $p$，该行损失为 $-\\ln p$。图片方向 40°、温度 0.5 时，自行车占约 36.8%，损失约 1.001。温度降到 0.05，它只剩约 3%。","Matched-pair loss"],
        ["双向交叉熵","把配对按相同顺序排，正确项都在对角线。相似度除以温度得到表 $S$。先按行算图找文的平均损失，再对转置表算文找图，最后将两个方向取平均。","Symmetric cross-entropy"],
        ["假负例","同批两张自行车照片可能都符合一句说明。硬把另一张当错配会惩罚合理答案。评估检索时要核对候选中是否有多个可接受匹配。","False negatives"]
      ]]
    ]} />
  </>;
}
