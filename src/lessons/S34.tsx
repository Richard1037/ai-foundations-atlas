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
    <p className="readout">{u===0 ? '左右对称，分数是零。即使这里是两座峰之间的谷底，局部斜率也照样可以是零。' :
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
    <Figure label={rows.map(({s,p},i)=>captions[i]+' 相似度 '+fmt(s)+'，权重 '+pct(p)).join('。')}>
      <svg width="100%" viewBox="0 0 320 124" aria-hidden="true">
        <g fontSize="13" fill={dim}>
          <text x="4" y="15">文字</text><text x="91" y="15" textAnchor="middle">余弦</text><text x="138" y="15">三个候选中的权重</text>
        </g>
        {rows.map(({s,p},i)=><g key={i} transform={'translate(0 '+(38+35*i)+')'} fontSize="13" fill={ink}>
          <text x="4" y="4">{captions[i]}</text><text x="116" y="4" textAnchor="end">{fmt(s)}</text>
          <rect x="138" y="-6" width="118" height="12" rx="3" fill={rule} />
          <rect x="138" y="-6" width={118*p} height="12" rx="3" fill={i===0 ? green : blue} />
          <text x="316" y="4" textAnchor="end">{pct(p)}</text>
        </g>)}
      </svg>
    </Figure>
    <Slider label="图片方向（度）" min={0} max={90} step={1} value={angle} onChange={x=>set([x,temp])} />
    <Slider label="温度 τ" min={.05} max={1} step={.05} value={temp} onChange={y=>set([angle,y])} />
    <p className="readout" aria-live="polite">正确文字的损失是 {fmt(-Math.log(rows[0].p))}。
      {angle===30 ? '前两项并列，降温也分不开它们。' : angle<30 ? '正确文字最接近。降温能把已有的领先放大。' :
        '最接近的文字已经错了。降温会让正确文字得到的权重更低，无法纠正方向。'}</p>
  </Lab>;
}

export default function Lesson() {
  return <>
    <p>一张自行车照片坏了一角。修图的人想把它补好，搜图的人想知道它能不能出现在「自行车」的搜索结果里。你觉得这两个任务，哪一个更难？</p>
    <p>先沿着车架往右看。虚线框里缺了一块。你大概能猜到轮子有多大，圆心在哪里。可是第一根辐条朝哪个方向，你能确定吗？</p>
    <MissingWheel />
    <p>假如有个像素，一半可能落在黑色的辐条上，另一半可能落在白色的背景上。把黑白分别记成 −1 和 1。如果猜错的代价是差值的平方，填什么最划算？</p>
    <Eq tex="\frac{(x+1)^2+(x-1)^2}{2}=x^2+1" />
    <p>答案是 0。也就是灰色。可原来的两个选项里明明没有灰色。要是每个拿不准的像素都这么办，很可能就得到一圈灰蒙蒙的轮子。</p>
    <p>现在我们有两个选择。要补图，就得能从几种合理的画法里选出一种。要搜图，也许根本不必猜那根辐条在哪里。先看看第一件事。真要补图，需要把看得见的部分也交给模型作条件。为了看清生成的原理，下面先固定这些线索，只研究剩下的不确定性。</p>

    <h2>给同一张图留几种画法</h2>
    <p>最容易想到的办法是给画图的模型多传一个数。取到某些值时，把辐条画得偏左，取到另一些值时，画得偏右。这种没有直接标在照片上，却会影响生成结果的量，叫<strong>潜变量</strong>（latent variable）。</p>
    <p>可训练时只拿到了原图，哪知道它对应哪个数？我们可以训练一个编码器，让它读完原图后，给出一段可能的取值范围。再从中抽出一个数，交给解码器还原原图。画新图时，没有原图可供编码，这个数从哪儿来？</p>
    <p>先约定一个容易抽样的分布，比如以 0 为中心、方差为 1 的正态分布，叫<strong>先验</strong>（prior）。如果编码器把所有图片都塞到离 0 很远的角落，平常从先验里抽到的位置，解码器就很少练过。</p>
    <p>所以训练时同时算两笔账。第一笔看解码器能否还原照片。第二笔看这张图的编码分布偏离先验有多远，用 KL 散度来量。分布相同时它等于 0，越偏离越要付出代价。</p>
    <p>把图片简化为一个读数 2。编码器给出均值 <M tex="\mu" /> 和方差 <M tex="v" />，也就是中心和分散程度。从这里抽出 <M tex="z" />，让解码器用它预测原读数，误差服从方差为 1 的正态分布。</p>
    <p>先想想，只求还原准确，当然希望中心在 2，分布越窄越好。要让它和先验完全一样呢？中心又得回到 0。图里横轴是编码值，纵轴是概率密度。实线表示这张图的编码，虚线表示先验。观察实线变尖时，两笔账各怎么变。</p>
    <p>下面把两项代价之和取负，数值越大越好。它给出了模型对这张图的对数概率密度的一个下界，叫<strong>证据下界</strong>（evidence lower bound，ELBO）。</p>
    <LatentLab />
    <p>「几乎照抄」把均值放在 2，方差压到 0.02，还原得很好。「两边兼顾」反倒把均值拉回 1，允许它有些波动，两笔账合起来更便宜。这种一边学编码分布、一边学还原的生成模型叫<strong>变分自编码器</strong>（Variational Autoencoder，VAE）。</p>
    <details>
      <summary>手算两笔账，为什么叫下界？</summary>
      <p>抽到的数与 2 之间的平均平方差，等于均值与 2 的平方差，加上方差。沿用 0.1 中正态误差的负对数密度，就得到第一项。第二项是这两个正态分布的 KL 散度。</p>
      <Eq tex="D=\frac{(2-\mu)^2+v+\ln(2\pi)}2" />
      <Eq tex="K=\frac{\mu^2+v-1-\ln v}{2}" />
      <p>把两项加起来，关于均值的部分在 1 最小。关于方差的部分求导得到 <M tex="1-1/(2v)" />，所以方差取 0.5。这组数只对这里的解码器和读数成立。</p>
      <p>一般地，用 <M tex="q(z\mid x)" /> 表示编码器猜出的分布。给定原图后，按生成模型反推出的真实分布叫后验，写成 <M tex="p(z\mid x)" />。把联合概率按两种顺序展开，取对数，再对编码分布求平均，就能把差额写出来。</p>
      <Eq tex="p(x\mid z)p(z)=p(z\mid x)p(x)" />
      <Eq tex="\ln p(x)-\mathrm{ELBO}=\mathrm{KL}(q(z\mid x)\Vert p(z\mid x))\ge0" />
      <p>编码器越接近真实后验，下界就越紧。要把抽样也放进梯度计算，常先单独抽标准正态噪声，再写成 <M tex="z=\mu+\sqrt v\,\epsilon" />。固定这次噪声以后，就能对均值和方差求导了。</p>
    </details>

    <h2>一步画不准，能不能一点点去掉噪声？</h2>
    <p>换个办法。把干净的照片加上一点噪声，问模型刚才加了什么。由于噪声是自己抽的，标准答案已经在手里。再换一个更重的噪声等级，让它继续练。</p>
    <p>回到那一个像素，原来的亮度 <M tex="x" /> 等可能取 −1 或 1。把它缩小一些，混入独立的标准正态噪声 <M tex="\epsilon" />，得到观测值 <M tex="u" />。</p>
    <Eq tex="u=\sqrt a\,x+\sqrt{1-a}\,\epsilon" />
    <p>系数越接近 1，原图保留得越多。越接近 0，两种颜色就越难分。训练不同噪声等级的去噪器，生成时从噪声出发，按相反顺序逐渐还原，这就是<strong>扩散模型</strong>（diffusion model）的基本思路。</p>
    <p>但光靠一个模糊的读数，谁也猜不出当时抽到的那一个噪声。用平方误差训练，最好的预测又是平均值。那它有什么用？</p>
    <p>先看这条曲线。横轴是带噪的亮度，纵轴是这种亮度附近的概率密度。点表示你现在看到的读数。沿着横轴挪一点，往哪边走能让附近的样本更密集？把密度取对数后求导，就得到一个指向那个方向的量，叫<strong>分数</strong>（score）。</p>
    <Eq tex="s_a(u)=\frac{\mathrm d}{\mathrm du}\ln p_a(u)" />
    <p>箭头指向局部密度上升的一侧，长度做了限制。先观察读数 0.5，再试「白得过头」。同样都是正数，箭头会一直向右吗？</p>
    <ScoreLab />
    <p>把读数调到 0，两种颜色又各占一半，预测的干净亮度依然是灰色。可去噪时不必把它直接交作成品。预测噪声的平均值乘上一个已知系数，正好就给出了分数。</p>
    <Eq tex="s_a(u)=-\frac{\mathbb E[\epsilon\mid u]}{\sqrt{1-a}}" />
    <p>这样，模型每一步都能提供当前位置附近的方向信息。真正的反向采样还要结合噪声等级决定怎么移动，有的做法还会再抽一点随机噪声。下一步换了位置，也换了密度曲线。只沿着当前箭头一直爬到山顶，并不能按正确比例生成各种图片。</p>
    <details>
      <summary>为什么去噪和求分数会是同一件事？</summary>
      <p>原来是白点时，带噪读数的分布以 <M tex="\sqrt a" /> 为中心。黑点时，中心变成负数。两个分布方差都是 <M tex="1-a" />。代入正态密度相除，取对数，平方项相减后得到</p>
      <Eq tex="\ln\frac{P(x=1\mid u)}{P(x=-1\mid u)}=\frac{2\sqrt a\,u}{1-a}" />
      <p>把右边送进 Sigmoid 就得到白点的概率。每座钟形曲线的对数导数都是「中心减当前位置，再除以方差」。对混合密度求导时，恰好按两种颜色的后验概率加权。</p>
      <Eq tex="s_a(u)=\frac{\sqrt a\,\mathbb E[x\mid u]-u}{1-a}" />
      <p>再把加噪的式子移项，就得到了预测噪声和分数的关系。实验里用的是可以精确算出的答案，大图上则需要训练模型来近似它。</p>
    </details>

    <h2>既然最后要移动，能不能直接学速度？</h2>
    <p>随机抽一份噪声和一张真实图片，拉一条直线把它们连起来。把出发时刻记为 0，到达时刻记为 1。沿着它匀速走，走到一半时，两边各占一半。</p>
    <Eq tex="x_t=(1-t)z+ty,\qquad v=y-z" />
    <p>训练时知道起点和终点，当然知道速度。生成时手里只有当前位置和时刻。要是好几条路线都可能经过这里，用平方误差学到的就是这些路线在这里的平均速度。这样直接拟合速度场的做法叫<strong>流匹配</strong>（Flow Matching）。</p>
    <p>每条训练路线都是直的，学出来的路线也一定直吗？试着让起点从标准正态分布抽，终点独立地从均值为 2、方差为 1 的正态分布抽。中途把两个独立变量各取一半，平均位置是 1，方差却只有一半。整群点得先收拢，后散开。</p>
    <p>下面横轴是时间，纵轴是位置。虚线是按精确速度连续走出的路线。实线每隔一段时间才查一次速度，在两次查询之间一直照着上次的方向走。先看只查一次，终点差了多少？</p>
    <FlowLab />
    <p>从 1 出发，第一步的速度恰好也是 1。沿着它走到底，只能到 2。实际这条路线后半段越走越快，终点在 3。这里速度本身完全算对了，差距来自我们隔多久才重新问一次。</p>
    <details>
      <summary>图里的速度和虚线怎么算出来？</summary>
      <p>在时刻 <M tex="t" />，这群点的均值是 <M tex="2t" />，方差是 <M tex="d=(1-t)^2+t^2" />。让一个点在整群里保持相同的相对位置，就得到图里的连续路线。</p>
      <Eq tex="x(t)=2t+z\sqrt d" />
      <p>对时间求导，再把起点用当前位置表示，就得到了这里的平均速度。它也等于给定当前位置时训练速度的条件均值。</p>
      <Eq tex="v(t,x)=2+\frac{(2t-1)(x-2t)}{d}" />
      <p>分成 <M tex="n" /> 步时，每步把位置增加 <M tex="v(t,x)/n" />。这叫欧拉法。这个例子有精确解可做对照，实际生成时通常没有。</p>
    </details>

    <h2>如果我只是想搜到这辆车呢？</h2>
    <p>回头看开头那张图。你甚至没见到前轮，就知道它是一辆自行车。模型能不能也把这种对任务有用的信息先提取出来？这样的内部描述叫<strong>表征</strong>（representation）。</p>
    <p>一种办法是把完整照片切成小块，随机遮掉一大部分。编码器只读剩下的块，让一个解码器根据这些线索还原被遮住的像素。训练完做识别时，可以拿走解码器，只用编码器。这是<strong>掩码自编码器</strong>（Masked Autoencoder，MAE）的做法。</p>
    <p>有趣的是，刚才嫌弃的那圈灰色，在这里未必意味着失败。编码器可能已经利用前叉和后轮的位置判断出了车的结构，只是猜不到辐条的细节。我们从图片本身造出练习题和答案，这样获得训练信号的做法叫<strong>自监督学习</strong>（self-supervised learning）。</p>
    <p>还可以把考题再换一次。让一个编码器看被遮住的原图区域，给出一组特征。让另一个编码器只看周围，再由预测器去猜那组特征。这样，目标就从补像素变成了补表征。这是图像 <strong>JEPA</strong>（联合嵌入预测架构）的思路。</p>
    <p>这里有个取巧的办法。如果两边什么图都输出同一个常数，损失也能是零。为了降低这种表征坍缩的风险，I-JEPA 让目标端不直接接收这次损失的梯度，而是用上下文编码器参数的滑动平均缓慢更新，并且仔细选择要遮挡的区域。</p>

    <h2>最后，怎么让「自行车」三个字找到这张照片？</h2>
    <p>假设相册里原本就有图片和文字说明。把图片和文字分别编码成向量，把长度都调到 1，再算两者的点积。这个数等于夹角的余弦，方向越近，分数越高。</p>
    <p>把配套的图文拉近，同时让它和同一批里不配套的文字分开。再反过来，从文字找图片。这种双向对比学习就是 <strong>CLIP</strong>（Contrastive Language–Image Pre-training）的核心做法。这里用到了已有的文字信息，比只看照片多了一种监督来源。</p>
    <p>下面用三个假想的文字方向，分别放在 0°、60°、120°。照片内容始终是自行车。先把每个余弦分数除以一个正数，叫温度，再取指数并归一化，就得到各候选分到的权重。</p>
    <Eq tex="p_i=\frac{\exp(s_i/\tau)}{\sum_j\exp(s_j/\tau)}" />
    <p>每行先看余弦，再看右侧横条，条越长表示在这三个候选里权重越大。训练时希望正确配对的负对数损失越小越好。点「稍微偏了」，再只降低温度，猜猜它会改选自行车吗？</p>
    <ContrastLab />
    <p>温度能拉大权重差距，却改变不了谁离谁更近。高权重也只是在给定候选里的相对结果。假如一批图片里有两辆自行车，硬把另一辆的说明当成错误配对，还可能错罚一个同样合理的答案。</p>
    <blockquote lang="en">The representation can preserve the identity of an object while discarding fine visual details.</blockquote>
    <p>这里的 <em>while</em> 把两件可以同时发生的事连在一起。你知道那是一辆自行车，同时又说不出第一根辐条朝哪边。</p>
    <Summary
      problem="缺失的像素可能有几种合理填法，逐点猜平均值却可能一种都不像。先分清想画出一张图，还是想认出图里的东西。"
      method="生成时可以抽潜变量、逐级去噪，或学习随位置和时间变化的速度。学习表征时可以补像素、预测隐藏区域的特征，或利用图文配对。"
      limit="平均预测、有限步数和错误配对都可能影响结果。搜索排第一也不保证生成的细节真实，更不能证明还原了原照片。"
      transfer="给旧照片补车牌时，画出一串像真的号码和找回真实号码差在哪里？换成按车型检索，哪些细节可以不保留？"
    />
  </>;
}
