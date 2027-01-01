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
    <p>这题有意思的地方在批改上。照着参考答案逐字核对，会冤枉 B。只验总和，又会放过 C。假如我们用批改结果来训练模型，这两个小疏忽会把它往不同的方向带。</p>

    <h2>给它看十遍 A，会学到什么？</h2>
    <p>一个已经读过大量文本、学会根据上文预测下一个词元的模型，可能知道怎么凑数，也可能在读完题后顺势又出了一道题。我们得教它，读到这样的要求，接下来应该交一份答案。</p>
    <p>最直接的办法是把题目和好回答配成对。给定题目，先让模型猜回答的第一个词元，再把示范的第一个词元接上，让它猜第二个。训练时，即使刚刚猜错，下一步看到的仍是示范里的正确前文。</p>
    <p>预训练完成后，专门调整模型回答方式的这段训练，常称为<strong>后训练</strong>（post-training）。让它的实际表现更贴近人的意图和要求，是这里说的<strong>对齐</strong>（alignment）。</p>
    <p>其中，用成对的题目和示范继续训练，叫<strong>监督微调</strong>（supervised fine-tuning，SFT）。这里我们只给回答部分打分。假设第 <M tex="t" /> 步给示范词元的概率是 <M tex="p_t" />，一共 <M tex="T" /> 步，平均损失就是</p>
    <Eq tex="L=-\frac{1}{T}\sum_{t=1}^{T}\ln p_t" />
    <p>为了看清这条规则会偏爱什么，先把题缩到只剩一个选择。开头选 2 就一定接着写完 A，选 3 就一定写完 B。假如十份示范全选 A，模型给 A 和 B 各一半概率，平均损失就是 <M tex="-\ln 0.5\approx0.693" />。</p>
    <p>下面两根条都从 0 画到 100%，分别表示老师和模型有多常选 A。先把模型调到 95%，再把一半示范换成 B。两种答案一直都合法，为什么损失会突然变大？</p>
    <Demonstrations />
    <p>因为每次碰到 B，模型只给了它 5% 的机会，单次损失接近 3。两种示范各占一半时，平均损失就从 0.051 涨到 1.524。把模型也调回一半，损失又会降下来。</p>
    <p>这解释了为什么演示几种不同的正确解法有意义。我们希望它学会的是按要求解题，示范里反复出现的某种写法也会被一起学进去。</p>

    <h2>写一整份好答案太累，能不能只选更好的那份？</h2>
    <p>假如每次给你两个候选，让你选一个，标注起来就快多了。此时可以说 A 胜过 C，而不必说 A 胜过 B。对于解题过程是否清楚、有没有回答用户真正关心的问题，往往也更容易这样比较。</p>
    <p>一种办法是先训练一个打分器。拿到同一道题的两份回答，各打一个分。分差为零就预测双方各有一半机会被选中，分差越大，越看好分高的那份。还记得 0.1 里把分数压成概率的 S 形函数吗？</p>
    <Eq tex="P(A\succ C)=\sigma(r_A-r_C)" />
    <p>如果人选了 A，打分器就应该给这个结果更高的概率。学好以后，让回答问题的模型自己生成几份答案，交给打分器评判，再调整模型，让拿到高分的回答更容易出现。这条路线叫<strong>基于人类反馈的强化学习</strong>（Reinforcement Learning from Human Feedback，RLHF）。</p>
    <p>麻烦在于，打分器也会看走眼。假如它发现好答案通常比较长，模型就可能靠多写几段套话得分。实际训练时常保留一份固定的参考模型，给偏离原有回答分布太远的行为加上代价。这种分布之间的差异常用 KL 散度来衡量。</p>

    <h2>手上已经有谁胜过谁，为什么还要训练打分器？</h2>
    <p>确实可以省掉这一步。先看清楚一件事。如果当前模型在 A 和 C 里有八成机会选 A，它相对偏爱 A 的程度可以写成 <M tex="0.8/0.2=4" />。可要是参考模型早就这么选了呢？</p>
    <p>于是我们拿当前模型的比值，再除以参考模型的比值。这次只比较 A 和 C，记当前给 A 的概率为 <M tex="p" />，参考给 A 的概率为 <M tex="q" />。</p>
    <Eq tex="R=\frac{p/(1-p)}{q/(1-q)}" />
    <p>两边都给八成时，倍数是 1。参考只给五成，当前给八成，倍数就是 4。这时可以用 <M tex="\ln R" /> 描述向 A 倾斜了多少，再乘上一个正数 <M tex="\beta" /> 调整尺度，把它当作前面打分器的分差。</p>
    <Eq tex="L_{\rm DPO}=-\ln\sigma(\beta\ln R)" />
    <p>拿人选出的胜负对，直接用这个损失调整回答模型，叫<strong>直接偏好优化</strong>（Direct Preference Optimization，DPO）。第三根条表示从两组比值推断出的「人会更喜欢 A」的概率。先比较两个八成，再只改最后一个滑块。</p>
    <PreferenceLab />
    <p>当倍数为 4，尺度取 1 时，推断的偏好概率是 <M tex="4/5" />。把尺度改成 2，就变成 <M tex="16/17" />。这次没有更新任何模型参数，生成 A 的机会并没有从八成涨到九成多。</p>
    <details>
      <summary>深入一步，为什么可以拿对数比值代替分差？</summary>
      <p>固定题目，把参考模型给回答 <M tex="y" /> 的概率写成 <M tex="q_y" />，希望学到的分布记作 <M tex="p_y" />。平均奖励越多越好，偏离参考太远又要付出代价。合在一起，希望最大化</p>
      <Eq tex="\sum_y p_y\left(r_y-\beta\ln\frac{p_y}{q_y}\right)" />
      <p>在概率和为 1 的约束下求极值，各项对概率的导数必须相等。否则，把一点概率挪给导数更大的那项就能继续改进。假设各项概率为正，就得到</p>
      <Eq tex="r_y-\beta(\ln(p_y/q_y)+1)=K" />
      <p>把 A 和 C 的两条式子相减，公共项消掉，正好剩下刚才的分差。DPO 用这个最优分布与奖励之间的关系来拟合人的偏好。真正计算时用的是整段回答的概率比，即使还有其他候选，只要在同一对内归一化，比值也不会变。</p>
    </details>

    <h2>这道题明明可以自己验，为什么还要人来选？</h2>
    <p>把三张牌相加，再逐张检查有没有、够不够用，机器就能判对错。这样得到的分数叫<strong>可验证奖励</strong>（verifiable reward）。困难从写一份标准答案，变成了把验收条件写完整。</p>
    <p>让同一个模型对同一道题独立答四次。假设得到 A、B、C、D，严格验牌后奖励是 1、1、0、0。平均 0.5，每份答案比平均高多少，就提供了一个可以利用的信号。</p>
    <p>为了比较不同组，常把这个差再除以组内的标准差，也就是各分数偏离平均值的平方取平均后再开方。这里标准差是 0.5，结果是两个 +1 和两个 −1。这个相对表现叫<strong>优势</strong>（advantage）。</p>
    <Eq tex="A_i=\frac{r_i-\bar r}{s}" />
    <p>表里从左往右是答案、实际是否合法、判题器给的奖励和优势。先只看总和，猜猜 C 会受鼓励还是被压低？再把同一组改成严格验牌。允许重复抽到同一种回答，最后试试全错和全对。</p>
    <GroupLab />
    <p>只验总和时，C 和 A 一样拿到正优势。训练越有效，模型反而越可能学会利用这个漏洞。另一种麻烦是题太容易或太难。全对和全错的平均奖励相差很大，可组内都没有高下之分。遇到标准差为零，这里把优势记为零。</p>
    <p>用同题多份回答互作参照，再根据优势调整生成概率，是<strong>组相对策略优化</strong>（Group Relative Policy Optimization，GRPO）的关键思路。它可以省去另一个专门预测预期得分的模型，代价是要为同一道题生成多份回答。</p>
    <p>实验只算了优势。真正更新时还会限制新旧模型的概率比变化，避免一次走得太远。判题器给什么奖励、怎样拿奖励来更新模型，是可以分别选择的两件事。</p>

    <h2>模型已经交付了，今天能不能临时多做对几题？</h2>
    <p>试四次就行吗？假如每次独立答对的概率都是四分之一，四份全错的概率就是四个四分之三相乘。至少有一份对的概率约为 68.4%。</p>
    <Eq tex="P(\text{at least one})=1-(1-p)^n" />
    <p>可是用户最后只收到一份。下面先生成全部候选，再按顺序交出第一份通过检查的答案。正确答案一定通过，错误答案也可能被误收。三根条分别表示候选里有正确答案、最后交对、没交出答案的概率。前两件事可以同时发生。</p>
    <p>先试四份，再让一半的错误答案也能蒙混过关。把预算加到十六份，你觉得哪根条会先接近 100%？</p>
    <BudgetLab />
    <p>一次答对 25%，错误中又有一半能通过检查，每一轮就有 25% 的机会过关且正确，37.5% 的机会过关却错误。哪怕一直试到有人过关，正确答案在过关者里也只占</p>
    <Eq tex="\frac{0.25}{0.25+0.75\times0.5}=40\%" />
    <p>增加推理时的计算量（test-time compute），可以多采样、搜索不同解法，也可以把预算花在复核上。这一轮没有训练模型。要是每次都照抄同一份答案，独立尝试的前提也就不成立了。</p>
    <blockquote lang="en">Generating a correct solution and selecting it are two different problems.</blockquote>
    <p>读到论文里的 <em>pass@k</em>，留意作者怎么判题。允许生成多份、只要其中一份通过就算成功，与要求系统自己挑出一份交给用户，衡量的是不同的能力。</p>
    <Summary
      problem="一道题能有几种正确解法。只认示范会漏掉 B，只验总和又会放过重复用牌的 C。"
      method="用示范教它怎么答，用成对偏好比较回答，有明确规则时再让同题多次尝试互相参照。部署以后还可以多试几次、再验一次。"
      limit="被鼓励的是评分规则奖励的行为。组内同分时缺少相对信号，选错答案时再多生成也未必有用。"
      transfer="如果改成找最短路，检查每条边都存在，能否证明路径最短？两条同长的最短路又该怎样判？"
    />
  </>;
}
