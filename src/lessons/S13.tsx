import { useState } from 'react';
import { Choices, Eq, Figure, Lab, M, Slider, Summary } from './Kit';

const ink = 'var(--ink)', dim = 'var(--dim)', a = 'var(--a)', b = 'var(--b)', c = 'var(--c)';
const corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]];
const lit = (x: number, y: number) => x * y < 0;
const X = (x: number) => 150 + 68 * x;
const Y = (y: number) => 121 - 68 * y;

function Switches({plane}: {plane?: {angle: number; threshold: number}}) {
  const radians = (plane?.angle ?? 0) * Math.PI / 180;
  const u = Math.cos(radians), v = Math.sin(radians);
  const t = plane?.threshold ?? 0;
  const rows = corners.map(([x,y]) => {
    const score = x*u + y*v;
    const on = lit(x,y);
    return {x, y, on, right: (score >= t - 1e-10) === on};
  });
  const n = rows.filter(p => p.right).length;
  return <>
    <Figure label={plane ? '阴影内预测亮，圈出判断错误的位置。答对 '+n+' 组。' : '两个亮点和两个灭点各占一条对角线，两条线的中点重合。'}>
      <svg viewBox="0 0 300 258" aria-hidden="true" fill={dim} fontSize="13">
        <svg x="39" y="10" width="222" height="222" viewBox="39 10 222 222" overflow="hidden">
          {plane ? <g transform={'rotate('+(-plane.angle)+' 150 121)'}>
            <rect x={X(t)} y="-100" width="400" height="450" fill={a} opacity=".16"/>
            <path d={'M'+X(t)+' -100 v450'} stroke={a} strokeWidth="2"/>
          </g> : <>
            <path d="M82 53L218 189" stroke={b} strokeDasharray="5 4" strokeWidth="2"/>
            <path d="M82 189L218 53" stroke={c} strokeDasharray="5 4" strokeWidth="2"/>
            <circle cx="150" cy="121" r="4" fill={ink}/>
          </>}
        </svg>
        <path d="M39 10V232H261" stroke={dim} fill="none"/>
        <text x="150" y="251" textAnchor="middle">楼下</text>
        <text x="22" y="123" textAnchor="middle">楼上</text>
        {[-1,1].map(q=><g key={q} textAnchor="middle">
          <text x={X(q)} y="251">{q}</text><text x="22" y={Y(q)+5}>{q}</text>
        </g>)}
        {rows.map(({x,y,on,right},i)=><g key={i} transform={'translate('+X(x)+' '+Y(y)+')'}>
          {on ? <circle r="7" fill={b}/> : <rect x="-6" y="-6" width="12" height="12" fill={c}/>}
          {plane && !right && <circle r="12" fill="none" stroke={ink} strokeWidth="2"/>}
          <text fill={ink} textAnchor="middle" y={y>0?-18:27}>{on?'亮':'灭'}</text>
        </g>)}
      </svg>
    </Figure>
    {plane && <p className="readout" aria-live="polite">猜对 {n} / 4。{n===3?'还差一个。试着移动门槛，把带圈的那个改对，哪一对又会出错？':n<2?'先把亮和灭的两侧调换试试。':'试着只圈进左上角。哪一个真正的亮点会留在外面？'}</p>}
  </>;
}

const cuts = [[0,0],[135,.7],[135,-.7],[315,.7]];
function LineLab() {
  const [[angle,threshold],set]=useState(cuts[0]);
  return <Lab title="给你一把能转也能平移的尺子">
    <Choices items={['竖着切','只取左上','再放宽','换到右下']} active={cuts.findIndex(([d,t])=>angle===d && threshold===t)} onSelect={i=>set(cuts[i])}/>
    <Switches plane={{angle,threshold}}/>
    <Slider label="朝亮区的方向（度）" min={0} max={360} step={5} value={angle} onChange={d=>set([d,threshold])}/>
    <Slider label="亮区门槛" min={-1.5} max={1.5} step={.05} value={threshold} onChange={t=>set([angle,t])}/>
  </Lab>;
}

type Row = {x:number;y:number;on:boolean};
function sample(values:number[], faulty:boolean): Row[] {
  return corners.flatMap(([x,y])=>values.map(h=>({
    x,y:y*h,on:faulty && x===1 && y===1 && h===1.2 ? true : lit(x,y)
  })));
}
const held = sample([.85,1.05,1.15],false);
const configs = [[1,1],[2,1],[3,1],[3,0]];
function TreeLab(){
  const [[depth,fault],set]=useState(configs[1]);
  const train=sample([.8,1,1.2],!!fault);
  // Fixed hierarchy, with a majority vote in each leaf. A tie predicts off.
  const leaf=({x,y}:Row)=>depth===1 ? x : x===1 && y>0 && depth===3 && y>1.1 ? 5 : 2*x+Math.sign(y);
  const predict=(r:Row)=>train.filter(s=>leaf(s)===leaf(r)).reduce((v,s)=>v+(s.on?1:-1),0)>0;
  const hits=(data:Row[])=>data.filter(r=>predict(r)===r.on).length;
  return <Lab title="多问一句，究竟帮了谁？">
    <Choices items={['只问楼下','再问楼上','追问电压','修正记录']} active={configs.findIndex(([d,f])=>depth===d && fault===f)} onSelect={i=>set(configs[i])}/>
    <Figure label={'答对的记录，训练 '+hits(train)+' 条，验证 '+hits(held)+' 条，各有十二条'}>
      <svg viewBox="0 0 310 182" fontSize="13" textAnchor="middle">
        {['训练记录','验证记录'].map((name,side)=>{
          const data=side?held:train;
          return <g key={name} transform={'translate('+(side*156)+',0)'}>
            <text x="77" y="18" fill={ink}>{name}　{hits(data)}/12</text>
            <text x="90" y="42" fill={dim}>低　 中　 高</text>
            {['− ＋','＋ ＋','− −','＋ −'].map((t,i)=><text key={t} x="22" y={66+31*i} fill={dim}>{t}</text>)}
            {data.map((r,i)=>{
              const right=predict(r)===r.on;
              return <g key={i} transform={'translate('+(54+36*(i%3))+' '+(61+31*Math.floor(i/3))+')'}>
                <rect x="-15" y="-12" width="30" height="24" rx="5" fill={right?b:c} opacity=".15"/>
                <text y="5" fill={right?b:c} fontSize="16">{right?'✓':'×'}</text>
              </g>;
            })}
          </g>;
        })}
      </svg>
    </Figure>
    <Slider min={1} max={3} step={1} label="一条路径最多问几次" value={depth} onChange={d=>set([d,fault])}/>
    <Slider min={0} max={1} step={1} label="标签记错的条数" value={fault} onChange={f=>set([depth,f])}/>
    <p className="readout">{depth===1?'一边各有六条记录，只知道楼下的位置还不够。':!fault?'修正记录后，再细分也没多答对一道题。':depth===2?'第二行的三条训练记录，两票灭、一票亮。这一组统一猜灭，右边全对了。':'第三问隔出了那条错记的样本。左边补上了一个勾，右边却丢了一个勾。'}</p>
  </Lab>;
}

// For an odd number of independent voters, sum the probabilities of a wrong majority.
export function voteError(n:number,p:number){
  let choose=1, sum=0;
  for(let j=0;j<=n;j++){
    if(2*j>n) sum+=choose*p**j*(1-p)**(n-j);
    choose*= (n-j)/(j+1);
  }
  return sum;
}
const trials=[[1,20,0],[3,20,0],[9,20,0],[9,20,100]];
function VoteLab(){
  const [[n,error,shared],set]=useState(trials[1]);
  const p=error/100, q=shared/100;
  const rate=(m:number)=>q*p+(1-q)*voteError(m,p);
  const percent=(v:number)=>(100*v).toFixed(2)+'%';
  return <Lab title="把同一棵树复制九次，能少错几题？">
    <Choices items={['一棵树','三票独立','九票独立','九票相同']} active={trials.findIndex(([m,e,s])=>n===m&&e===error&&s===shared)} onSelect={i=>set(trials[i])}/>
    <Figure label={'树的数量和多数票的错误率。当前为 '+percent(rate(n))}>
      <svg viewBox="0 0 306 170" fontSize="13" fill={dim}>
        {[0,.5,1].map(v=><g key={v}>
          <path d={'M46 '+(136-116*v)+'H298'} stroke="var(--rule)"/>
          <text x="40" y={141-116*v} textAnchor="end">{v*100}%</text>
        </g>)}
        {[1,3,5,7,9,11,13,15].map((m,i)=><g key={m}>
          <rect x={50+i*31} y={136-116*rate(m)} width="21" height={116*rate(m)} fill={m===n?b:a}/>
          <text x={60+i*31} y="155" textAnchor="middle" fill={m===n?b:dim}>{m}</text>
        </g>)}
        <path d={'M46 '+(136-116*p)+'H298'} stroke={c} strokeDasharray="4 3" strokeWidth="2"/>
      </svg>
    </Figure>
    <p className="readout" aria-live="polite">一棵错 {percent(p)}，{n} 棵投票错 {percent(rate(n))}。{n===1?'先增加票数。':shared===100?'每次投票都全票通过，错了也一样。':p>.5?'每棵树都更容易猜错，增加独立票数反倒让错误占了上风。':p===.5?'和抛硬币一样，多投几次也没有优势。':'试着让更多题的答案完全相同。'}</p>
    <Slider label="参与投票的树" min={1} max={15} step={2} value={n} onChange={m=>set([m,error,shared])}/>
    <Slider label="每棵树的错误率（%）" min={5} max={75} step={5} value={error} onChange={e=>set([n,e,shared])}/>
    <Slider label="共用一次判断的题目（%）" min={0} max={100} step={5} value={shared} onChange={s=>set([n,error,s])}/>
  </Lab>;
}

export default function Lesson(){
  return <>
    <p>楼梯口的灯，楼上楼下各有一个开关。在楼下按一下，灯亮了。上楼再按一下，灯灭了。明早下楼时，明明按的还是楼上这个开关，灯却又亮了。</p>
    <p>现在物业要在值班室显示灯的状态。你能读到两个开关的位置，却看不到灯。能不能根据位置，直接算出灯亮不亮？</p>
    <p>把向下拨记为 −1，向上拨记为 +1。这盏灯接线很规整，两个开关方向相反就亮，方向相同就灭。只在两个方向不同时亮，这条规则叫<strong>异或</strong>（exclusive OR，XOR）。</p>
    <p>把两次拨动写成一行读。左边两列是位置，最后一列是灯。固定楼上这一列，试试只改楼下。换到另一种楼上位置，变化还一样吗？</p>
    <table><thead><tr><th>楼下</th><th>楼上</th><th>灯</th></tr></thead>
      <tbody>{corners.map(([x,y])=><tr key={x+','+y}><td>{x}</td><td>{y}</td><td>{lit(x,y)?'亮':'灭'}</td></tr>)}</tbody>
    </table>
    <p>当然，写下这条规则就能交差。可如果你只拿到四次巡检记录，想让前面学过的模型自己把它找出来呢？</p>

    <h2>先给两个开关分别打分</h2>
    <p>楼下给一个分，楼上给一个分，加起来达到某个门槛就报亮。我们把楼下、楼上的位置分别记为 <M tex="x,y"/>，给它们的权重分别叫 a 和 b。把总分记为 s，门槛记为 t。</p>
    <Eq tex="s=ax+by,\qquad s\ge t\ \Rightarrow\ \text{亮}"/>
    <p>比如楼下给权重 −1，楼上给权重 1，把门槛设成 1。左上角两项各贡献 1，得 2 分。右下角却只有 −2 分。两处都该亮，只有一处过线。</p>
    <p>恰好等于门槛也算亮。把所有恰好等于门槛的点画出来，就得到一条分界线。改权重能转动这条线，改门槛能把它平移。用直线两侧来做判断，叫<strong>线性分类</strong>（linear classification）。</p>
    <p>横轴是楼下，纵轴是楼上。圆点本该亮，方点本该灭。浅蓝色那边是模型猜亮的区域，额外套圈的是猜错的位置。第一个滑块指向猜亮的那一侧，0° 朝右，90° 朝上。第二个滑块调门槛，越高就越难判亮。试试让浅蓝色只盖住两个圆点。差一个的时候，先别急着换方向，看看另一头还有谁。</p>
    <LineLab/>
    <p>只取左上角，四次能对三次。再放宽一点，右下角还没进来，两个该灭的角就都进来了。是刚才的角度没挑好吗？</p>

    <h2>一个中点，两个答案</h2>
    <p>还是刚才四个位置。这回先把两个亮点相连，再把两个灭点相连。盯着两条虚线的交点。</p>
    <Switches/>
    <p>假如两个亮点都达标，它们的平均分一定也达标。两个灭点都不达标，平均分当然也不达标。问题来了，直线打分时，两个点的平均分，恰好就是中点的分数。设两点为 P、Q，把这个关系写成</p>
    <Eq tex="\frac{s(P)+s(Q)}{2}=s\!\left(\frac{P+Q}{2}\right)"/>
    <p>就用刚才的两分和负两分算。平均是 0。两处灯灭的位置都是一正一负两项抵消，平均也是 0。换任意权重，这两对都还是各自一正一负，或者都为零。</p>
    <p>这两对点的中点偏偏都是原点。代进去，亮的那一对要求 0 大于等于门槛，灭的那一对又要求 0 小于门槛。两件事怎么可能同时成立？</p>
    <p>原点本身不用真是一个开关位置。光是这个代数矛盾，就足以说明，就算再巡检一万次，四个角也没法靠这条直线全分对。</p>
    <p>想想原因。楼下朝上时，把楼上从下拨到上，灯灭了。楼下朝下时，做同样的动作，灯却亮了。楼上的作用取决于楼下的位置。这种关系叫<strong>交互作用</strong>（interaction）。</p>

    <h2>换个顺序问，就容易了</h2>
    <p>先问楼下朝哪边。要是朝下，楼上朝上就亮。要是朝上，楼上朝下才亮。这样分支之后，同一个问题在两边就可以有不同的答案。</p>
    <p>从上往下读，第一层看楼下，第二层看楼上。试着沿两条「楼上朝上」的分支各走一次，看看同一个回答通向哪两种结果。</p>
    <Figure label="楼下朝下时，楼上朝下就灭、朝上就亮。楼下朝上时，楼上朝下就亮、朝上就灭。">
      <svg viewBox="0 0 300 158" textAnchor="middle" fontSize="14" fill={ink} aria-hidden="true">
        <text x="150" y="18">楼下朝哪边？</text>
        {[-1,1].map(x => <g key={x}>
          <path d={'M150 25 L'+(150+x*74)+' 46'} stroke={dim} strokeWidth="1.7" />
          <text x={150+x*74} y="63">楼下{x < 0?'朝下':'朝上'}</text>
          {[-1,1].map(y => {
            const mid = 150+x*74, col = mid+y*36;
            return <g key={y}>
              <path d={'M'+mid+' 70 L'+col+' 94'} stroke={dim} strokeWidth="1.6"/>
              <text x={col} y="112">楼上{y < 0?'朝下':'朝上'}</text>
              <rect x={col-26} y="120" width="52" height="30" rx="6" fill={lit(x,y)?b:dim} opacity=".18"/>
              <text x={col} y="140" fontWeight="bold">{lit(x,y)?'亮':'灭'}</text>
            </g>;
          })}
        </g>)}
      </svg>
    </Figure>
    <p>像这样按条件一路往下问，走到底再给答案，就是<strong>决策树</strong>（decision tree）。最后给答案的位置叫叶子。一条路径上最多问几个问题，就是这棵树的深度。</p>
    <p>可训练时怎么选第一问？楼下问完，好像还没猜对更多记录。</p>
      <p>没问时，两亮两灭。问完楼下，左右各有一亮一灭。要是用「随机抽两次，抽到不同答案的概率」衡量一组有多杂，两次都放回，亮的比例记为 <M tex="p"/>，把抽到不同答案的概率记作 G。两种顺序都要算，先亮后灭，或先灭后亮。</p>
      <Eq tex="G=p(1-p)+(1-p)p=2p(1-p)"/>
    <Eq tex="G(1/2)=2\times\tfrac12\times\tfrac12=0.5,\quad G(1)=G(0)=0" />
      <p>这就是基尼不纯度（Gini impurity）。第一问前后都是 0.5，第二问后才降到 0。如果建树时规定每一问必须立刻让不纯度下降，第一步就会停。能画出一棵正确的树，和训练时能否找到它，原来是两个问题。</p>
    <p>那就一直往下问，直到训练记录都答对，怎么样？先看看巡检记录是怎么来的。</p>
    <p>开关装了电压传感器，正负号代表方向。楼上的读数绝对值略有波动，同一方向可能读到 0.8、1.0 或 1.2 伏。两个开关都朝上、读到 1.2 伏那一次，本来是灭，巡检员却记成了亮。记录里这一栏的亮或灭，就是我们拿来训练的标签。</p>
    <p>我们固定问法。先看楼下的正负，再看楼上的正负。第三问只在两边都朝上时问，楼上电压是否超过 1.1 伏？每个叶子按训练记录多数决定，平票猜灭。</p>
    <p>下图左边是训练，右边是重新巡检的验证记录，电压绝对值换成了 0.85、1.05、1.15 伏。每行两个符号依次表示楼下和楼上，三列按绝对值从低到高排。先看第二行，第三问会把哪一个叉变成勾？</p>
    <TreeLab/>
    <p>两问时，训练对了 11 次，验证 12 次全对。第三问让训练变成满分，验证却掉到 11 次。多出来的这一问，恰好把那次笔误也记住了。</p>

    <h2>有没有办法，让一次笔误少说了算？</h2>
    <p>可以少问一层。可谁知道哪一问恰好是多余的？另一个想法是，多找几棵树一起投票。把多个模型的判断合在一起，叫<strong>集成</strong>（ensemble）。</p>
    <p>假设每棵树各有两成机会答错，先大胆假设它们的错误彼此独立。也就是说，知道另外两棵树错没错，第三棵树出错的概率仍是 20%。三票里至少两票错，结果才会错。恰好错两票，有三种选法。再加上全错的情况。</p>
    <Eq tex="3\times0.2^2\times0.8+0.2^3=0.104"/>
    <p>20% 真的降到了 10.4%。可要是把同一棵树复印三份呢？它们肯定会在同一道题上栽跟头。</p>
    <p>下面算一个可以精确核对的概率模型。部分题目上，所有树共用一次判断，其余题目各自独立投票。两种情况下单棵树的错误率相同。横轴是树的数量，纵轴是多数票出错的概率。橙色虚线代表一棵树，绿色柱是你选的数量。试着把「九票独立」换成「九票相同」。</p>
    <VoteLab/>
    <p>如果一半的题共用判断，三棵树的错误率就是 20% 和 10.4% 的平均值，15.2%。图里的比例是我们为看清原因设定的，实际训练没法直接指定哪些树会一起犯错。</p>
    <p>那怎么让它们有机会学到不同的东西？把 12 条记录分别写到纸条上，每抽一条就抄下来，再放回去。抽 12 次得到一本新账。有些记录出现了好几回，有些一次都没抽到。</p>
    <p>每棵树拿这样一本账去训练，最后投票，这叫<strong>自助聚合</strong>（bootstrap aggregating，常简写作 bagging）。如果每次选分支时还只让它看随机挑出的一部分特征，就是常见的<strong>随机森林</strong>（random forest）做法。特征很多时，这能减少大家每次都问同一个问题的机会。</p>
    <p>代价是要训练和保存更多棵树。要是所有账本都把灯亮和灯灭记反了，再多的票也纠正不了同一个错误。</p>

    <h2>所以树一定比直线强吗？</h2>
    <p>把问题交还给刚才那条直线。既然同号就灭、异号就亮，何不先把两个数相乘，再把乘积记作 z，当成新特征？</p>
    <p>先看两个开关相乘后的数轴。每个括号依次是楼下和楼上，圆点表示亮，方点表示灭。看原来相对的两个角现在落到了哪儿。</p>
    <Figure label="方向相反的两种组合都映到负一，方向相同的两种都映到正一。零点能把两类分开。">
      <svg viewBox="0 0 300 116" aria-hidden="true" fill={ink} fontSize="14" textAnchor="middle">
        <path d="M20 76H280M150 15V96" stroke={dim} strokeDasharray="4 3" />
        {[-1,1].map(z=><g key={z} transform={'translate('+(150+z*83)+' 0)'}>
          {corners.filter(([x,y])=>x*y===z).map(([x,y],i)=><text key={x} y={22+i*24}>({x}, {y})</text>)}
          {z===-1?<circle cy="76" r="6" fill={a}/>:<rect x="-6" y="70" width="12" height="12" fill={b}/>}
          <text y="103">{z===-1?'−1 · 亮':'+1 · 灭'}</text>
        </g>)}
        <text x="150" y="109">0</text>
      </svg>
    </Figure>
    <Eq tex="z=xy,\qquad z<0\ \Rightarrow\ \text{亮}"/>
    <p>原来两个角怎么也圈不到一起。现在，一条数轴，零点一刀就够了。反过来，要是报警只看两个传感器的读数之和有没有超过 10，一条斜线刚好能切开。树要是每次只能问一个读数，就得用很多小台阶去逼近这条斜线。</p>
    <p>面对没见过的位置，直线倾向把同一侧看成一类，树倾向让走到同一片叶子的样本共用答案。这些从数据以外带进来的偏好，叫<strong>归纳偏置</strong>（inductive bias）。选特征，也是在表达这种偏好。</p>
    <blockquote>A majority vote helps less when the voters make the same mistakes.<br/>这里的 <em>helps less</em> 是说帮助变小了。想想图里那条始终没降下来的虚线。</blockquote>
    <Summary groups={[
      ["直线能分开哪些数据", [
        ["异或与交互作用","异或只在两个输入不同时为真。拨动一个开关会让灯亮还是灭，取决于另一个开关的位置。一个特征的作用随另一个特征变化，这就是交互作用。","Exclusive OR (XOR) and interaction"],
        ["线性分类","按 $ax+by\\ge t$ 判亮，分界线上的分数恰好为 $t$。线性打分下，中点的分数等于两端的平均分。异或的两对同类点共享中点，却要求它同时达标和不达标。","Linear classification"],
        ["特征与归纳偏置","把开关编码为 $\\pm1$ 后，加入乘积特征 $z=xy$，用 $z\\lt0$ 就能判亮。特征选择和模型结构都会带入对规律的偏好，这叫归纳偏置。","Features and inductive bias"]
      ]],
      ["决策树怎样利用条件", [
        ["分支、叶子与深度","决策树按条件分支，到叶子给出预测。深度是一路最多问几次。先问一个开关，再按分支解释另一个开关，深度 2 就能表示异或。","Decision tree, leaf and depth"],
        ["基尼不纯度","若一组样本中亮灯占比为 $p$，有放回抽两次得到不同标签的概率为 $2p(1-p)$。异或第一问前后都是 0.5，第二问才降到 0。强求每问立即改善，树就学不到这条规则。","Gini impurity"],
        ["深度与过拟合","多问一层能把错标的样本单独分出去。第三问使训练答对数从 11 升到 12，验证答对数却从 12 降到 11。","Tree depth and overfitting"]
      ]],
      ["多棵树怎样互补", [
        ["集成与多数投票","集成把多个模型的判断合在一起。三棵树各有 20% 的错误率，错误独立时多数票出错率是 10.4%。若一半题目共用判断，其余独立，错误率升到 15.2%。","Ensemble and majority vote"],
        ["自助聚合","从训练集有放回地抽取与原集等量的记录，每棵树用一份独立抽样的训练集，最后投票。这样能减轻个别笔误的影响，但要训练和保存更多树。","Bootstrap aggregating (bagging)"],
        ["随机森林","在自助聚合的基础上，每次分支再随机挑一部分候选特征，减少不同树反复依赖同一特征的机会。共同的标注错误仍可能保留下来。","Random forest"]
      ]]
    ]} />
  </>;
}
