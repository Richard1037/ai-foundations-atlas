import { useState } from 'react';
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit';

const cards = [2,3,5,7,9,12];
const answers = [[2,3,12],[3,5,9],[5,5,7],[2,5,9]];
const names = ['A','B','C','D'];
const ink = 'var(--ink)', muted = 'var(--dim)', rule = 'var(--rule)';
const blue = 'var(--a)', green = 'var(--b)', amber = 'var(--c)';
const percent = (x: number) => (100*x).toFixed(1) + '%';
const sum = (xs: number[]) => xs.reduce((s,x) => s+x,0);
const valid = (xs: number[]) => xs.length === 3 && sum(xs) === 17 &&
  new Set(xs).size === 3 && xs.every(x => cards.includes(x));

function Tickets() {
  return <Figure label="A 是 2、3、12，B 是 3、5、9。C 的 5 用了两次。D 是 2、5、9，合计 16。">
    <svg viewBox="0 0 320 182" width="100%" aria-hidden="true">
      <g fontSize="13" textAnchor="middle" fill={muted}>
        <text x="21" y="16">方案</text><text x="108" y="16">拿出的牌</text>
        <text x="209" y="16">总和</text><text x="278" y="16">用牌</text>
      </g>
      {answers.map((row,i) => <g key={i} transform={'translate(0 '+(41+40*i)+')'} fill={ink} fontSize="15" textAnchor="middle">
        <text x="21" y="5">{names[i]}</text>
        {row.map((x,j) => <g key={j} transform={'translate('+(65+43*j)+' 0)'}>
          <rect x="-16" y="-15" width="32" height="30" rx="5" stroke={row.indexOf(x) === j ? blue : amber} fill="var(--paper)" />
          <text y="5">{x}</text>
        </g>)}
        <text x="209" y="5" fill={sum(row)===17 ? green : amber}>{sum(row)}</text>
        <text x="278" y="5" fontSize="13" fill={new Set(row).size===3 ? green : amber}>{new Set(row).size===3 ? '不重复' : '5 重复'}</text>
      </g>)}
    </svg>
  </Figure>;
}

function Fractions({rows}: {rows: [string,number][]}) {
  return <Figure label={rows.map(([name,p]) => name+' '+percent(p)).join('，')}>
    <svg viewBox={'0 0 318 '+rows.length*36} width="100%" aria-hidden="true">
      {rows.map(([name,p],i) => <g key={name} transform={'translate(0 '+(18+36*i)+')'} fontSize="13" fill={ink}>
        <text x="2" y="4">{name}</text>
        <rect x="110" y="-6" width="144" height="12" fill={rule} rx="3" />
        <rect x="110" y="-6" width={144*p} height="12" fill={[blue,green,amber][i]} rx="3" />
        <text x="316" y="4" textAnchor="end">{percent(p)}</text>
      </g>)}
    </svg>
  </Figure>;
}

const examples = [[10,50],[10,95],[5,95],[5,50]];
function imitationLoss(n: number, p: number) {
  return -(n * Math.log(p) + (10-n) * Math.log1p(-p))/10;
}
function Demonstrations() {
  const [[n, chance], set] = useState(examples[0]);
  const p = chance/100, loss = imitationLoss(n,p);
  return <Lab title="同一道题，换掉五份示范">
    <Choices items={['只教 A', '偏向 A', '换半数示范', '两边各半']}
      active={examples.findIndex(([u,v]) => n===u && chance===v)} onSelect={i=>set(examples[i])} />
    <Fractions rows={[['示范里 A 占比',n/10],['模型选 A',p]]} />
    <div className="metrics" aria-live="polite"><span>平均损失 {loss.toFixed(3)}</span><span>答对率 100%</span></div>
    <Slider label="10 份示范中有几份选 A" min={0} max={10} step={1} value={n} onChange={u=>set([u,chance])} />
    <Slider label="模型选择 A 的概率（%）" min={1} max={99} step={1} value={chance} onChange={v=>set([n,v])} />
    <p className="readout">{chance===n*10 ? '两根条一样长。这组示范下，再往哪边调，损失都会变大。' :
      '试着把第二根条调'+(chance<n*10?'长':'短')+'一点。A 和 B 都合法，损失却能变。'}</p>
  </Lab>;
}

const pairs = [[50,50,1],[80,50,1],[80,80,1],[80,50,2]];
function preference(now: number, ref: number, beta: number) {
  const odds = (p: number) => p / (1-p);
  const factor = odds(now) / odds(ref);
  const gap = beta * Math.log(factor);
  return {factor, score:1/(1+Math.exp(-gap)), loss:Math.log1p(Math.exp(-gap))};
}
function PreferenceLab() {
  const [[now, ref, beta], set] = useState(pairs[0]);
  const {factor,score,loss} = preference(now/100,ref/100,beta);
  return <Lab title="给 A 八成概率，算进步了吗？">
    <Choices items={['都给五成','当前八成','都给八成','放大差距']}
      active={pairs.findIndex(([u,v,w]) => now===u && ref===v && beta===w)} onSelect={i=>set(pairs[i])} />
    <Fractions rows={[['参考模型选 A',ref/100],['当前模型选 A',now/100],['推断偏好 A',score]]} />
    <div className="metrics" aria-live="polite">
      <span>相对倍数 {Number(factor.toPrecision(3))}</span><span>偏好损失 {loss.toFixed(3)}</span>
    </div>
    <Slider label="当前模型选 A（%）" min={5} max={95} step={5} value={now} onChange={u=>set([u,ref,beta])} />
    <Slider label="参考模型选 A（%）" min={5} max={95} step={5} value={ref} onChange={v=>set([now,v,beta])} />
    <Slider label="对数差的倍数 β" min={.25} max={3} step={.25} value={beta} onChange={w=>set([now,ref,w])} />
    <p className="readout">{now===ref ? '相对倍数是 1。就这对答案而言，当前模型还没比参考模型更偏向 A。' :
      now>ref ? '当前模型更偏向 A。只动 β，前两行都不变，变化的是训练时对这份差距的评价。' :
      '当前模型比参考模型更少选 A。即使它仍有过半的机会答对，这一对的偏好损失也可能很大。'}</p>
  </Lab>;
}

const batches = [[2,0],[2,100],[0,100],[4,100]];
function compareGroup(n: number, penalty: number) {
  const ids = Array.from({length:4},(_,i) => i<n ? i%2 : 2+(i-n)%2);
  const scores = ids.map(i=>valid(answers[i]) ? 1 : sum(answers[i])===17 ? 1-penalty/100 : 0);
  const avg = sum(scores)/4;
  const sd = Math.sqrt(sum(scores.map(r=>(r-avg)**2))/4);
  return {avg,sd,rows:ids.map((id,i)=>({id,r:scores[i],adv:sd===0 ? 0 : (scores[i]-avg)/sd}))};
}
function GroupLab() {
  const [[n, penalty],set] = useState(batches[0]);
  const {avg,sd,rows} = compareGroup(n,penalty);
  return <Lab title="自动判题，漏查一个条件会怎样？">
    <Choices items={['只看和','严格验牌','全错','全对']}
      active={batches.findIndex(([u,v])=>u===n && v===penalty)} onSelect={i=>set(batches[i])} />
    <table>
      <thead><tr><th>答案</th><th>合法</th><th>奖励</th><th>优势</th></tr></thead>
      <tbody>{rows.map(({id,r,adv},i)=><tr key={i}>
        <td>{names[id]}</td><td>{valid(answers[id])?'是':'否'}</td><td>{r.toFixed(2)}</td>
        <td style={{color:adv>0?green:adv<0?amber:muted}}>{adv>0?'+':''}{adv.toFixed(2)}</td>
      </tr>)}</tbody>
    </table>
    <div className="metrics" aria-live="polite"><span>平均奖励 {avg.toFixed(2)}</span><span>标准差 {sd.toFixed(2)}</span></div>
    <Slider label="四份答案里有几份合法" min={0} max={4} step={1} value={n} onChange={u=>set([u,penalty])} />
    <Slider label="和正确但重复用牌，扣掉的奖励（%）" min={0} max={100} step={10} value={penalty} onChange={v=>set([n,v])} />
    <p className="readout">{sd===0 ? '四个分数完全一样。靠这一组奖励，分不出哪种回答更值得鼓励。' :
      rows.some(row=>row.id===2 && row.adv>0) ? '看 C。它用了两次 5，却拿到正优势。继续按这个信号训练，重复用牌也会受到鼓励。' :
      '正数表示高于同组平均，负数表示低于平均。改改正确答案的数量，同一份答案的优势也会变。'}</p>
  </Lab>;
}

const budgets = [[1,25,0],[4,25,0],[4,25,50],[16,25,50]];
function sampling(n: number, p: number, f: number) {
  const accept = p+(1-p)*f;
  const pass = 1-(1-p)**n;
  const returned = 1-(1-accept)**n;
  return {pass,good:accept>0 ? p/accept*returned : 0,none:1-returned};
}
function BudgetLab() {
  const [[n,p,f],set] = useState(budgets[0]);
  const {pass,good,none} = sampling(n,p/100,f/100);
  return <Lab title="多试几次，最后交上去的是哪一份？">
    <Choices items={['试 1 次','试 4 次','误收一半','试 16 次']}
      active={budgets.findIndex(([x,y,z])=>x===n && y===p && z===f)} onSelect={i=>set(budgets[i])} />
    <Fractions rows={[['至少有一份对',pass],['交出的答案对',good],['没有交答案',none]]} />
    <Figure label={'若至多检查 ' + n + ' 份，交对 ' + percent(good) + '，误收错误答案 ' + percent(Math.max(0,1-good-none)) + '，没有答案 ' + percent(none) + '。每一列按这三种结果从下到上堆叠。'}>
      <svg viewBox="0 0 308 166" width="100%" aria-hidden="true" fill={ink} fontSize="13">
        <text x="3" y="15">如果只查前几份就停下来</text>
        <text x="37" y="36" textAnchor="end" fill={muted}>100%</text>
        <text x="37" y="128" textAnchor="end" fill={muted}>0%</text>
        <path d="M43 32H300M43 124H300" stroke={muted} />
        {Array.from({length:n},(_,i)=>{
          const result=sampling(i+1,p/100,f/100);
          const w=256/n;
          const split=124-92*result.good;
          const top=32+92*result.none;
          return <g key={i} transform={'translate('+(44+i*w)+' 0)'}>
            <rect y="32" width={w-1.5} height={92*result.none} fill={rule} />
            <rect y={top} width={w-1.5} height={Math.max(0,split-top)} fill={amber} />
            <rect y={split} width={w-1.5} height={92*result.good} fill={green} />
            {result.good>0 && <line x2={w-1.5} y1={split} y2={split} stroke={ink} strokeWidth="1.1" />}
            {(i===0 || i===n-1 || (n<=8 && i>0)) && <text x={(w-1.5)/2} y="141" textAnchor="middle">{i+1}</text>}
          </g>;
        })}
        <text x="171" y="162" textAnchor="middle">最多检查几份</text>
      </svg>
    </Figure>
    <div className="metrics"><span>底部 · 交对 {percent(good)}</span><span>中间 · 交错 {percent(Math.max(0,1-good-none))}</span><span>顶部 · 没交 {percent(none)}</span></div>
    <Slider label="每题生成几份" min={1} max={32} step={1} value={n} onChange={x=>set([x,p,f])} />
    <Slider label="一次生成就答对（%）" min={0} max={100} step={5} value={p} onChange={y=>set([n,y,f])} />
    <Slider label="错误答案中被误收的比例（%）" min={0} max={100} step={5} value={f} onChange={z=>set([n,p,z])} />
    <p className="readout" aria-live="polite">交对的概率是 {percent(good)}，交错的概率是 {percent(Math.max(0,1-good-none))}。
      {p===0 ? '一次也不可能答对，重复生成没有帮助。' : f===0 || p===100 ?
        '只要有正确答案，就一定选得出来。' : '错答案可能先获放行。多生成只解决了一半问题，还得能把正确答案挑出来。'}</p>
  </Lab>;
}

export default function Lesson() {
  return <>
    <p>桌上有六张牌，分别写着 2、3、5、7、9、12。请从中挑三张，让它们加起来恰好等于 17。每张只能拿一次。</p>
    <p>你给模型看了几遍标准答案「2、3、12」。后来它报出「3、5、9」。如果你正在给它批作业，这次给几分？</p>
    <p>不妨一起看看它交过的四份答案。每一行是一次尝试。先只看三张牌，挑出你愿意给满分的行，再往右核对总和与用牌情况。</p>
    <Tickets />
    <p>A、B 都对。C 的和也对，可惜桌上没有第二张 5。D 拿的牌倒是都在，算下来却少了 1。</p>
    <p>把核对过程写成一条可重复的规则。设 <M tex="S" /> 是桌上的牌，<M tex="a,b,c" /> 是拿出的三个数。花括号里的重复数只算一次，两边竖线数的是不同数字有几个。</p>
    <Eq tex="\{a,b,c\}\subseteq S,\quad |\{a,b,c\}|=3,\quad a+b+c=17" />
    <p>C 恰好通过第一关和最后一关，但 <M tex="|\{5,5,7\}|=2" />，卡在中间。这里每个数字在桌上只有一张，所以可以这么查。</p>
    <p>这题有意思的地方在批改上。照着参考答案逐字核对，会冤枉 B。只验总和，又会放过 C。假如我们用批改结果来训练模型，这两个小疏忽会把它往不同的方向带。</p>

    <h2>给它看十遍 A，会学到什么？</h2>
    <p>上一节的预训练让模型读了大量文本，练习根据上文预测下一个小单元，也就是词元（token）。这样的模型可能已经知道怎么凑数，却也可能在读完题后顺势又出了一道题。我们得教它，读到这样的要求，接下来应该交一份答案。</p>
    <p>最直接的办法是把题目和好回答配成对。给定题目，先让模型猜回答的第一个词元，再把示范的第一个词元接上，让它猜第二个。训练时，即使刚刚猜错，下一步看到的仍是示范里的正确前文。</p>
    <p>把答案简化为三个数字，每个数字占一格。看第二行，即使模型第一步猜了 3，训练时给它看的第一个数仍然是 2。</p>
    <table><thead><tr><th>步数</th><th>已给出的示范</th><th>这步要猜</th></tr></thead>
      <tbody><tr><td>1</td><td>只有题目</td><td>2</td></tr><tr><td>2</td><td>2</td><td>3</td></tr><tr><td>3</td><td>2、3</td><td>12</td></tr></tbody></table>
    <p>预训练完成后，专门调整模型回答方式的这段训练，常称为<strong>后训练</strong>（post-training）。让它的实际表现更贴近人的意图和要求，是这里说的<strong>对齐</strong>（alignment）。</p>
    <p>用成对的题目和示范继续训练，叫<strong>监督微调</strong>（supervised fine-tuning，SFT）。这里我们只给回答部分打分。一份示范共 <M tex="T" /> 个词元，第 <M tex="t" /> 步，模型分给示范里那个词元的概率记作 <M tex="p_t" />。分得越少，记下的损失 <M tex="-\ln p_t" /> 就越大，<M tex="\ln" /> 读作自然对数。</p>
    <p>从第一步加到最后一步（下式里的 <M tex="\sum" />），再除以步数，就是每步的平均损失 <M tex="L" />。</p>
    <Eq tex="L=-\frac{1}{T}\sum_{t=1}^{T}\ln p_t" />
    <p>为了看清这条规则会偏爱什么，先把题缩到只剩第一步有选择。开头选 2 就一定接着写完 A，选 3 就一定写完 B。后面几步概率都是 1，损失都是 0。实验只对十份示范的第一步取平均。假如它们全选 A，模型给 A 和 B 各一半概率，平均损失就是 <M tex="-\ln 0.5\approx0.693" />。</p>
    <p>下面两根条都从 0 画到 100%，分别表示老师和模型有多常选 A。先把模型调到 95%，再把一半示范换成 B。两种答案一直都合法，为什么损失会突然变大？</p>
    <Demonstrations />
    <p>让 <M tex="n" /> 表示十份里选 A 的份数，<M tex="p" /> 表示模型选 A 的概率，剩下的就是 B。把两种损失按份数加起来再除以十。点「换半数示范」时，算的正是第二行。</p>
    <Eq tex="L=-\frac{n\ln p+(10-n)\ln(1-p)}{10}" />
    <Eq tex="L=-\frac{\ln0.95+\ln0.05}{2}\approx1.524" />
    <p>因为每次碰到 B，模型只给了它 5% 的机会，单次损失接近 3。两种示范各占一半时，平均损失就从 0.051 涨到 1.524。把模型也调回一半，损失又会降下来。</p>
    <p>这解释了为什么演示几种不同的正确解法有意义。我们希望它学会的是按要求解题，示范里反复出现的某种写法也会被一起学进去。</p>

    <h2>写一整份好答案太累，能不能只选更好的那份？</h2>
    <p>假如每次给你两个候选，让你选一个，标注起来就快多了。此时可以说 A 胜过 C，而不必说 A 胜过 B。对于解题过程是否清楚、有没有回答用户真正关心的问题，往往也更容易这样比较。</p>
    <p>一种办法是先训练一个打分器，也叫奖励模型（reward model）。拿到同一道题的两份回答，给 A 打 <M tex="r_A" /> 分，给 C 打 <M tex="r_C" /> 分。分差为零就猜双方各有一半机会被选中，分差越大，越看好分高的那份。</p>
    <p>这里用小写的 sigma 表示 0.1 学过的 S 形函数。用 <M tex="\sigma(z)=1/(1+e^{-z})" /> 就能把分差 <M tex="z" /> 压到 0 和 1 之间。把分差代进去，左边的 <M tex="P(A\succ C)" /> 就读作「打分器估计，人会在这两份中选择 A 的概率」。</p>
    <Eq tex="P(A\succ C)=\sigma(r_A-r_C)" />
    <p>把 C 的分数固定为零，每行左边是 A 减 C 的分差，右边是人选 A 的预测概率。对比第一行和最后一行，分差翻转时，两行的概率加起来是多少。分差是 <M tex="\ln 4" /> 时，分母里多出来的一项只有四分之一。</p>
    <Figure label="A 比 C 少 ln 4 分、同分、多 ln 4 分时，预测人会选 A 的概率依次为 20%、50%、80%。">
      <svg viewBox="0 0 304 97" width="100%" aria-hidden="true" fill={ink} fontSize="14">
        {[.2,.5,.8].map((v,i)=><g key={i} transform={'translate(0 '+(17+31*i)+')'}>
          <text x="2" y="5">{['−ln 4','0','ln 4'][i]}</text>
          <rect x="55" y="-7" width="190" height="14" fill={rule} />
          <rect x="55" y="-7" width={190*v} height="14" fill={blue} />
          <text x="301" y="5" textAnchor="end">{v*100}%</text>
        </g>)}
      </svg>
    </Figure>
    <Eq tex="\sigma(\ln 4)=\frac{1}{1+e^{-\ln 4}}=\frac{1}{1+1/4}=0.8" />
    <p>如果人选了 A，打分器就应该给这个结果更高的概率。学好以后，让回答问题的模型自己生成几份答案，交给打分器评判，再调整模型，让拿到高分的回答更容易出现。这条路线叫<strong>基于人类反馈的强化学习</strong>（Reinforcement Learning from Human Feedback，RLHF）。</p>
    <p>麻烦在于，打分器也会看走眼。假如它发现好答案通常比较长，模型就可能靠多写几段套话得分。我们可以留下训练前的模型当参照。例如从前很少见的套话，如今占了大半，哪怕能得高分，也得为这种改变付点代价。</p>
    <p>具体做法是看每种回答出现的概率变成原来的几倍，取自然对数，再按当前模型给这些回答的概率加权平均。这个衡量两套概率分布差异的量叫 <strong>KL 散度</strong>（Kullback–Leibler divergence）。两套概率完全相同时，每一项都是 <M tex="\ln 1=0" />。</p>
    <p>比如固定一道题，只考虑 A 和 C。记当前模型生成回答 <M tex="y" /> 的概率为 <M tex="p_y" />，参考模型给它的概率为 <M tex="q_y" />。从各一半变成八二开，要付出多大代价？</p>
    <Eq tex="\mathrm{KL}(p\Vert q)=\sum_y p_y\ln\frac{p_y}{q_y}" />
    <Eq tex="0.8\ln\frac{0.8}{0.5}+0.2\ln\frac{0.2}{0.5}\approx0.193" />
    <p>这个数只衡量分布变了多少。它自己分辨不出这次变化有没有让答案更正确。</p>

    <h2>手上已经有谁胜过谁，为什么还要训练打分器？</h2>
    <p>确实可以省掉这一步。先看清楚一件事。如果当前模型在 A 和 C 里有八成机会选 A，它相对偏爱 A 的程度可以写成 <M tex="0.8/0.2=4" />。可要是参考模型早就这么选了呢？</p>
    <p>于是我们拿当前模型的比值，再除以参考模型的比值，把得到的相对倍数记作 <M tex="R" />。只在 A 和 C 里选时，当前给 A 的概率是 <M tex="p" />，参考给 A 的是 <M tex="q" />，剩下的概率都留给 C。</p>
    <Eq tex="R=\frac{p/(1-p)}{q/(1-q)}" />
    <p>两边都给八成时，倍数是 1。参考只给五成，当前给八成，倍数就是 4。用 <M tex="\ln R" /> 表示向 A 倾斜了多少，再乘上一个正数 <M tex="\beta" />（贝塔）调整尺度，就拿它当作前面打分器的分差。</p>
    <p>把这个分差送进 S 形函数，就能估计人会选 A 的概率。已知人确实选了 A，对这个概率取负对数，就能直接用这对回答训练模型。这种方法叫<strong>直接偏好优化</strong>（Direct Preference Optimization，DPO），这一对的偏好损失记作 <M tex="L_{\rm DPO}" />。</p>
    <Eq tex="L_{\rm DPO}=-\ln\sigma(\beta\ln R)" />
    <p>下面前两根条表示两个模型各有多大机会生成 A，第三根表示推断出的人偏好 A 的概率。先选「都给八成」，试试把最后一个滑块拉到头。为什么第三根纹丝不动？再比较「当前八成」和「放大差距」，这次哪根条变了？</p>
    <PreferenceLab />
    <p>两边相同时，<M tex="\ln R=0" />，乘多少还是零，推断的偏好概率始终是一半。当倍数为 4，尺度取 1 时，偏好概率是 <M tex="4/5" />。把尺度改成 2，就变成 <M tex="16/17" />。这次没有更新任何模型参数，生成 A 的机会并没有从八成涨到九成多。</p>
    <p>拿「放大差距」再核对一次。相对倍数是 4，尺度是 2，对数乘 2 相当于把 4 平方。最后真正要减小的偏好损失为</p>
    <Eq tex="L_{\rm DPO}=-\ln\frac{4^2}{1+4^2}\approx0.061" />
    <details>
      <summary>深入一步，为什么可以拿对数比值代替分差？</summary>
      <p>固定题目，把一种可能的完整回答记作 <M tex="y" />，它的奖励是 <M tex="r_y" />。参考模型生成它的概率是 <M tex="q_y" />，希望学到的概率是 <M tex="p_y" />。先从奖励里扣掉偏离参考的代价，<M tex="\beta" /> 决定扣得多重。再按新概率加权，把所有回答的结果相加，就得到了我们想尽量提高的平均净收益。</p>
      <Eq tex="\sum_y p_y\left(r_y-\beta\ln\frac{p_y}{q_y}\right)" />
      <p>假设各项概率都为正，而且总和固定为 1。如果把一点概率从某个回答挪给另一个，就能提高净收益，那我们还没到最高点。于是到最高点时，净收益对各项概率的导数必须相等。把这个共同的值叫作 <M tex="K" />，逐项求导就有</p>
      <Eq tex="r_y-\beta(\ln(p_y/q_y)+1)=K" />
      <p>把 A 和 C 的两条式子相减，公共项消掉，正好剩下刚才的分差。DPO 用这个最优分布与奖励之间的关系来拟合人的偏好。真正计算时用的是整段回答的概率比，即使还有其他候选，只要在同一对内归一化，比值也不会变。</p>
    </details>

    <h2>这道题明明可以自己验，为什么还要人来选？</h2>
    <p>把三张牌相加，再逐张检查有没有、够不够用，机器就能判对错。这样得到的分数叫<strong>可验证奖励</strong>（verifiable reward）。困难从写一份标准答案，变成了把验收条件写完整。</p>
    <p>让同一个模型对同一道题独立答四次。假设得到 A、B、C、D，严格验牌后奖励是 1、1、0、0。平均 0.5，每份答案比平均高多少，就提供了一个可以利用的信号。</p>
    <p>为了比较不同组，再把这个差除以组内标准差。各分数偏离平均值的差先平方，再取平均、开方。这里每份都偏离 0.5，标准差就是 0.5。除完得到两个 +1 和两个 −1。这个相对表现叫<strong>优势</strong>（advantage）。</p>
    <p>第 <M tex="i" /> 份回答的优势记作 <M tex="A_i" />，这里的 A 取自 advantage。把它的奖励 <M tex="r_i" /> 减去组平均 <M tex="\bar r" />，再除以标准差 <M tex="s" />。要是大家同分，分母为零，实验就把优势都记成零。</p>
    <Eq tex="A_i=\frac{r_i-\bar r}{s}" />
    <p>表里从左往右是答案、实际是否合法、判题器给的奖励和优势。先只看总和，猜猜 C 会受鼓励还是被压低？再把同一组改成严格验牌。允许重复抽到同一种回答，最后试试全错和全对。</p>
    <GroupLab />
    <p>「只看和」时，奖励变成 1、1、1、0。把四个分数先平均得到 <M tex="\bar r=0.75" />，再看它们离平均值多远。</p>
    <Eq tex="s=\sqrt{\frac{3(1-0.75)^2+(0-0.75)^2}{4}}\approx0.433" />
    <Eq tex="A_C=\frac{1-0.75}{s}\approx+0.577" />
    <p>切换到「严格验牌」，C 的奖励从 1 变成 0，平均和标准差都是 0.5。于是 <M tex="A_C=(0-0.5)/0.5=-1" />，鼓励的方向反过来了。</p>
    <p>只验总和时，C 和 A 一样拿到正优势。训练越有效，模型反而越可能学会利用这个漏洞。另一种麻烦是题太容易或太难。全对和全错的平均奖励相差很大，可组内都没有高下之分。遇到标准差为零，这里把优势记为零。</p>
    <p>给定题目，模型按什么概率生成哪些回答，这套选择规则叫<strong>策略</strong>（policy）。用同题多份回答互作参照，再根据优势调整这些概率，是<strong>组相对策略优化</strong>（Group Relative Policy Optimization，GRPO）的关键思路。它可以省去另一个专门预测预期得分的模型，代价是要为同一道题生成多份回答。</p>
    <p>实验只算了优势。真正更新时还会限制新旧模型的概率比变化，避免一次走得太远。判题器给什么奖励、怎样拿奖励来更新模型，是可以分别选择的两件事。</p>

    <h2>模型已经交付了，今天能不能临时多做对几题？</h2>
    <p>假如每次独立答对的概率都是四分之一，试四次就能稳拿一分吗？更麻烦的是，候选里就算有一份对的，用户也未必能收到那一份。</p>
    <p>我们先生成一批，再按顺序检查，第一份通过的就交上去。正确答案一定通过，错误答案也可能被误收。如果全都没通过，就不交。先看实验顶部的三根横条，依次读出候选里有正确答案、最后交对、没交出答案的概率。前两件事可以同时发生。</p>
    <p>再往下看柱形图，每一列都代表 100% 的题。从左往右，每次允许多检查一份。列底是交对，中间是交错，最上面是没交。想想看，第二份有机会改变已经交错的结果吗？</p>
    <p>先试四份，再让一半的错答也能蒙混过关。把预算加到十六份，盯住最上面的第一根横条和下面每列的底部。它们会一起接近 100% 吗？</p>
    <BudgetLab />
    <p>每次独立答对的概率都是四分之一，四份全错的概率就是四个四分之三相乘。至少有一份对的概率约为 68.4%。把单次答对率记作 <M tex="p" />，尝试次数记作 <M tex="n" />。用 1 减去全部答错的概率，就得到「至少有一份对」（at least one）的概率。</p>
    <Eq tex="P(\text{at least one})=1-(1-p)^n" />
    <p>可一旦错答先通过，后面的正确答案就再也没机会了。每一列只有顶部没交的那部分还能改变结果。一次答对 25%，错误中又有一半能通过检查，每一轮就有 25% 的机会过关且正确，37.5% 的机会过关却错误。哪怕一直试到有人过关，正确答案在过关者里也只占</p>
    <Eq tex="\frac{0.25}{0.25+0.75\times0.5}=40\%" />
    <p>如果预算只够四份，还可能一份都交不出。记错误中被误收的比例为 <M tex="f" />，单次通过的概率为 <M tex="a" />。先算至少有一份过关的概率，再乘过关者里正确的比例。只要 <M tex="a" /> 大于零，就有</p>
    <Eq tex="a=p+(1-p)f=0.25+0.75\times0.5=0.625" />
    <Eq tex="P(\text{交对})=[1-(1-a)^n]\frac p a" />
    <Eq tex="(1-0.375^4)\times0.4\approx39.2\%" />
    <p>这对应「误收一半」的第四列底部。若没有任何答案能过关，就直接记为没交。</p>
    <p>增加推理时的计算量（test-time compute），可以多采样、搜索不同解法，也可以把预算花在复核上。这一轮没有训练模型。要是每次都照抄同一份答案，独立尝试的前提也就不成立了。</p>
    <blockquote lang="en">Generating a correct solution and selecting it are two different problems.</blockquote>
    <p>读到论文里的 <em>pass@k</em>，先看 <M tex="k" /> 代表允许生成几份，再看作者怎么判题。只要其中一份通过就算成功，与要求系统自己挑出一份交给用户，衡量的是不同的能力。</p>
    <Summary groups={[
      ["好答案与好示范", [
        ["任务约束与多解","从每个数只出现一次的牌堆选三张，必须都在牌堆里、互不重复、和为 17。A 的 2、3、12 和 B 的 3、5、9 都对。逐字对答案会漏掉 B，只验和会放过 5、5、7。","Task constraints and multiple solutions"],
        ["后训练与对齐","预训练练习续写，模型可能接着出题。后训练进一步调整回答方式。让模型更好地满足人的要求，才是这里的对齐目标。","Post-training and alignment"],
        ["监督微调","把题目和示范配对，用题目作条件，训练模型提高给示范答案的概率。本课只对回答部分计分，示范中经常出现的解法和写法也会被学进去。","Supervised fine-tuning (SFT)"],
        ["示范前缀","预测第 $t$ 步时，给模型前 $t-1$ 步的正确示范。即使第一步猜了 3，下一步仍看见示范的 2。自行生成时读到的则是自己先前写下的内容。","Teacher forcing"],
        ["逐词元损失","示范长 $T$，模型在第 $t$ 步给正确词元的概率为 $p_t$。平均损失 $L=-\\sum_t\\ln p_t/T$。概率越低，这一步的代价越大。","Token-level loss"],
        ["示范频率与正确率","只给第一步打分时，模型选 A 的概率为 95%。十份示范从全 A 改为 A、B 各半，平均损失从 0.051 升到 1.524，两种回答仍然都合法。","Demonstration frequency versus accuracy"]
      ]],
      ["人选出了哪一份", [
        ["成对偏好","同题给出两个回答，请人选更好的一个。说 A 胜过违规的 C，只说明这一对的顺序，不能推出 A 也胜过合法的 B。","Pairwise preference"],
        ["策略与完整回答概率","给定题目 $x$，策略 $\\pi_\\theta(y\\mid x)$ 描述生成回答 $y$ 的概率，$\\theta$ 是模型参数。完整回答的概率是各步条件概率的乘积。","Policy and response probability"],
        ["奖励模型","给 A、C 打分 $r_A,r_C$，用 $P(A\\succ C)=\\sigma(r_A-r_C)$ 估计人会选 A 的概率。分差为零时各半，分差 $\\ln4$ 时 A 占八成。","Reward model"],
        ["基于人类反馈的强化学习","一条常用路线是让人比较回答，学出打分器，再给策略自己生成的回答评分，调整策略以提高预期奖励。人的判断通过打分器传给生成模型。","Reinforcement learning from human feedback (RLHF)"],
        ["奖励漏洞","打分器若偏爱长回答，模型可能靠套话提分。判题器若漏查重复用牌，违规答案也能受鼓励。评估时要另查得分提高是否真的满足要求。","Reward hacking"]
      ]],
      ["偏离参考模型多少", [
        ["参考策略与 KL 散度","固定参考分布 $q$，当前分布为 $p$。按当前概率加权，$\\mathrm{KL}(p\\Vert q)=\\sum_y p_y\\ln(p_y/q_y)$。从各半到八二开约为 0.193，单看它不知哪边更好。","Reference policy and KL divergence"],
        ["带约束的奖励目标","希望提高平均奖励，又限制策略偏离。目标可写成 $\\sum_y p_y r_y-\\beta\\,\\mathrm{KL}(p\\Vert q)$。正数 $\\beta$ 越大，同样的偏离扣得越多。","KL-regularized reward"],
        ["最优策略与隐含奖励","固定题目、各项概率为正且总和为 1。最优处挪动一点概率不能再获利，故 $r_y-\\beta(\\ln(p_y/q_y)+1)$ 对各回答相等。两式相减就消去共同项。","Optimal policy and implicit reward"]
      ]],
      ["从胜负对直接训练", [
        ["相对赔率","在一对回答中，当前和参考模型选胜者的概率分别为 $p,q$。赔率倍数 $R=\\frac{p/(1-p)}{q/(1-q)}$。同为八成时倍数是 1，从五成到八成才是 4。","Relative odds"],
        ["对数概率比与分差","把胜者和败者的对数变化分别记作 $\\Delta_w,\\Delta_l$，其中 $\\Delta_i=\\ln(p_i/q_i)$。分差 $m=\\beta(\\Delta_w-\\Delta_l)=\\beta\\ln R$。","Log-ratios and margin"],
        ["直接偏好优化","用成对比较直接调整策略，损失 $L=-\\ln\\sigma(m)$。$R=4$、$\\beta=2$ 时，推断偏好概率为 $16/17$，损失约 0.061，无需单独训练打分器。","Direct preference optimization (DPO)"],
        ["尺度与生成概率","固定两模型的概率，调 $\\beta$ 只改变这一对的评价。$R=4$ 时，尺度从 1 调到 2，偏好概率从 0.8 升到约 0.941。模型实际生成 A 的概率仍是 0.8。","Preference scale versus sampling probability"],
        ["梯度权重","损失对分差的导数是 $-\\sigma(-m)$。平局时绝对值为 0.5，胜者已大幅领先时趋近零。若对未缩放的对数差求导，还要乘 $\\beta$。","Gradient weight"]
      ]],
      ["让同题尝试互作参照", [
        ["可验证奖励","判题器按可检查的条件给分。验和、验用牌和查重复分别排除不同错误。奖励规则决定什么能得分，更新算法决定怎样使用这些分数。","Verifiable reward"],
        ["组均值与标准差","同题抽 $G$ 份回答，奖励均值是 $\\bar r=\\sum_i r_i/G$。组内标准差 $s=\\sqrt{\\sum_i(r_i-\\bar r)^2/G}$。严格验牌得到 1、1、0、0，均值与标准差都是 0.5。","Group mean and standard deviation"],
        ["优势与同分边界","标准差非零时 $A_i=(r_i-\\bar r)/s$。只验和，违规的 C 得约 +0.577。严格验牌后变成 −1。全对或全错时大家同分，实验把优势都记为零。","Advantage and tied rewards"],
        ["组相对策略优化","同一道题生成多份回答，用组内优势指导策略更新。它省去独立的价值估计器，但要多采样。实际更新还要限制新旧策略概率比的影响，实验只展示优势。","Group relative policy optimization (GRPO)"],
        ["价值估计与更新幅度","价值估计器预测当前情形下通常能得多少奖励，作为比较基准。PPO 常用它估计优势，并限制一次更新改动过大。GRPO 在这里用同组表现作基准。","Critic and proximal policy optimization (PPO)"]
      ]],
      ["多试几次，最后交哪份", [
        ["推理时计算","部署后仍可增加采样、搜索和复核的计算预算，无需更新参数。若每次都照抄同一份答案，多试几次不等于多次独立机会。","Test-time compute"],
        ["至少一次成功","单次成功概率为 $p$，独立同分布地试 $k$ 次，至少一次成功的概率为 $1-(1-p)^k$。单次 25%、四次约 68.4%。先看评测怎样定义通过。","Pass@k"],
        ["误收率与单次通过率","正确答案必过，错答中有比例 $f$ 被误收。单次通过概率 $a=p+(1-p)f$。若 $p=0.25,f=0.5$，通过率为 62.5%，其中正确的只占 40%。","False acceptance and acceptance rate"],
        ["首个通过与最终交对","最多查 $n$ 份独立回答，没交的概率是 $(1-a)^n$。若 $a>0$，交对率为 $[1-(1-a)^n]p/a$。四次约 39.2%，预算再大也只能逼近 40%。","First accepted answer and correct return"]
      ]]
    ]} />
  </>;
}
