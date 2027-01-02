import { useState } from 'react';
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit';

const ink = 'var(--ink)', dim = 'var(--dim)', a = 'var(--a)', b = 'var(--b)', c = 'var(--c)';
const rule = 'var(--rule)';
const fit = { display: 'block', width: '100%', maxWidth: 485, margin: 'auto', height: 'auto' };

const records = ['放行', '放行', '复核', '放行', '复核', '改放行'];
function tokenize(rounds: number) {
  let words = records.map(text => Array.from(text));
  let test = Array.from('改复核');
  const rules: string[] = [];
  for (let r = 0; r < rounds; r++) {
    const counts = new Map<string, number>();
    for (const parts of words) {
      for (let j = 0; j < parts.length - 1; j++) {
        const key = parts[j] + '/' + parts[j + 1];
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    const best = [...counts.entries()].sort((p, q) => q[1] - p[1])[0];
    if (!best) break;
    const [left, right] = best[0].split('/');
    rules.push(left + ' + ' + right + ' → ' + left + right + '（' + best[1] + ' 次）');
    function merge(parts: string[]) {
      const result: string[] = [];
      for (let i = 0; i < parts.length; i++) {
        if (parts[i] === left && parts[i + 1] === right) {
          result.push(left + right);
          i++;
        } else result.push(parts[i]);
      }
      return result;
    }
    words = words.map(merge);
    test = merge(test);
  }
  return { words, test, rules, length: words.reduce((n, row) => n + row.length, 0) };
}

function Merges() {
  const [rounds, setRounds] = useState(0);
  const { words, test, rules, length } = tokenize(rounds);
  return (
    <Lab title="新学一条合并规则，能少读几个位置？">
      <Choices items={['每字一格', '合并一次', '合并两次', '合并三次']}
        active={rounds} onSelect={setRounds} />
      <Figure label={'六条记录一共 ' + length + ' 个单元，未见过的改复核切成 ' + test.join('、')}>
        <svg viewBox="0 0 312 255" style={fit} fontSize="14" fill={ink}>
          {[...words, test].map((row, j) => (
            <g key={j} transform={'translate(0 ' + (20 + j * 33 + (j === 6 ? 14 : 0)) + ')'}>
              <text x="8" y="5" fill={j === 6 ? c : dim}>{j === 6 ? '新记录' : '记录 ' + (j + 1)}</text>
              {row.map((part, i) => (
                <g key={i} transform={'translate(' + (99 + 76 * i) + ' 0)'}>
                  <rect x="-35" y="-14" width="70" height="28" rx="4" fill={part.length > 1 ? a : dim} opacity="0.14" />
                  <text y="5" textAnchor="middle" fill={part.length > 1 ? a : ink}>{part}</text>
                </g>
              ))}
            </g>
          ))}
          <line x1="6" x2="306" y1="207" y2="207" stroke={rule} />
        </svg>
      </Figure>
      <div className="metrics"><span>旧记录 {length} 个位置</span><span>词表 {5 + rounds} 项</span></div>
      <Slider label="合并轮数" min={0} max={3} step={1} value={rounds} onChange={setRounds} />
      <p className="readout" aria-live="polite">
        {rounds === 0 ? '先从上面六行里找一对最常挨着的字。' : '这一轮合并了 ' + rules[rounds - 1] + '。'}
        {rounds === 3 && '最后一条规则只用到一次，下面的新记录也用不上。'}
      </p>
    </Lab>
  );
}

const units = ['A', '改', '放行', '结束'];
function Targets() {
  return (
    <Figure label="已读 A 就预测改，读到改就预测放行，读到放行就预测结束。目标比输入向前错一格。">
      <svg viewBox="0 0 318 143" style={fit} fontSize={14} fill={ink}>
        <text x="6" y="29">输入</text>
        <text x="6" y="113">目标</text>
        {units.slice(0, 3).map((word, i) => (
          <g key={word} textAnchor="middle" transform={'translate(' + (89 + i * 85) + ' 0)'}>
            <rect x="-38" y="7" width="76" height="35" rx="6" fill={a} opacity="0.14" />
            <text y="29">{word}</text>
            <path d="M0 48V81M-5 75L0 81L5 75" fill="none" stroke={dim} strokeWidth="1.7" />
            <rect x="-38" y="91" width="76" height="35" rx="6" fill={b} opacity="0.14" />
            <text y="113">{units[i + 1]}</text>
          </g>
        ))}
      </svg>
    </Figure>
  );
}

function lossAt(p: number) {
  const pass = -Math.log(p);
  const check = -Math.log(1 - p);
  const mean = (3 * pass + check) / 4;
  return { pass, check, mean, ppl: Math.exp(mean) };
}
const guesses = [50, 75, 99, 25];
function Prediction() {
  const [guess, setGuess] = useState(50);
  const { pass, check, mean, ppl } = lossAt(guess / 100);
  return (
    <Lab title="同一个前缀，给放行几成把握合适？">
      <Choices items={['各一半', '按频率猜', '几乎肯定', '反过来猜']}
        active={guesses.indexOf(guess)} onSelect={i => setGuess(guesses[i])} />
      <Figure label={'前三笔各损失 ' + pass.toFixed(3) + '，最后一笔损失 ' + check.toFixed(3)}>
        <svg viewBox="0 0 318 182" style={fit} fontSize="13" fill={ink}>
          {[0, 1, 2, 3, 4, 5].map(v => (
            <g key={v} fill={dim}>
              <text x={70 + 37 * v} y="167" textAnchor="middle">{v}</text>
              <line x1={70 + 37 * v} x2={70 + 37 * v} y1="8" y2="148" stroke={rule} />
            </g>
          ))}
          {[pass, pass, pass, check].map((value, i) => (
            <g key={i} transform={'translate(0 ' + (24 + i * 36) + ')'}>
              <text x="6" y="5">{i + 1} · {i < 3 ? '放行' : '复核'}</text>
              <rect x="70" y="-8" height="16" rx="2" width={37 * value} fill={i < 3 ? a : b} />
              <text x="313" y="5" textAnchor="end">{value.toFixed(3)}</text>
            </g>
          ))}
          <text x="313" y="167" textAnchor="end" fill={dim}>损失</text>
        </svg>
      </Figure>
      <div className="metrics">
        <span>平均损失 {mean.toFixed(3)}</span><span>困惑度 {ppl.toFixed(3)}</span>
      </div>
      <Slider label="给放行的概率（%）" value={guess} onChange={setGuess} min={1} max={99} step={1} />
      <p className="readout" aria-live="polite">给复核留了 {100 - guess}%。
        {guess > 75 ? '前三条再省一点，最后一条却贵了不少。' :
          guess === 75 ? '这一批的平均损失最低。四条样本还不足以证明明天也是这个比例。' :
          '把放行的概率往上调一点，看看哪三条在缩短。'}
      </p>
    </Lab>
  );
}

const budgets = [1, 2, 4, 8];
function allocation(billions: number) {
  const n = billions * 1e9;
  const d = 4.8e20 / (6 * n);
  const capacity = 406.4 / n ** 0.34;
  const data = 410.7 / d ** 0.28;
  return { d: d / 1e9, ratio: d / n, capacity, data, loss: 1.69 + capacity + data };
}
function Budget() {
  const [size, setSize] = useState(2);
  const { d, ratio, capacity, data, loss } = allocation(size);
  const width = (v: number) => v * 193;
  const X = (n: number) => 47 + (n - 0.5) * 34;
  const Y = (value: number) => 124 - (value - 2.4) * 750;
  const curve = Array.from({length: 151}, (_, i) => {
    const n = 0.5 + i / 20;
    return X(n) + ',' + Y(allocation(n).loss);
  }).join(' ');
  return (
    <Lab title="同一笔计算预算，怎么分给参数和数据？">
      <Choices items={['10 亿参数', '20 亿参数', '40 亿参数', '80 亿参数']}
        active={budgets.indexOf(size)} onSelect={i => setSize(budgets[i])} />
      <Figure label={'横轴从 5 亿到 80 亿参数。损失先降后升，在约 13 亿参数时最低。当前 ' + size * 10 + ' 亿参数，损失 ' + loss.toFixed(3) + '，其中模型项 ' + capacity.toFixed(3) + '，数据项 ' + data.toFixed(3) + '，两者之和 ' + (capacity + data).toFixed(3)}>
        <svg viewBox="0 0 322 332" style={fit} fontSize="13" fill={ink} aria-hidden="true">
          <text x="3" y="15">估计损失</text>
          <text x="317" y="15" textAnchor="end">{size * 10} 亿参数 · {loss.toFixed(3)}</text>
          {[2.40,2.46,2.52].map(y => <g key={y}>
            <text x="40" y={Y(y)+4} textAnchor="end" fill={dim}>{y.toFixed(2)}</text>
            <line x1="47" x2="302" y1={Y(y)} y2={Y(y)} stroke={rule} />
          </g>)}
          {[0.5,2,4,6,8].map(n => <text key={n} x={X(n)} y="144" textAnchor="middle" fill={dim}>{n*10}</text>)}
          <polyline points={curve} stroke={a} strokeWidth="2.5" fill="none" />
          <line x1={X(size)} x2={X(size)} y1="30" y2="125" stroke={ink} strokeDasharray="3 3" />
          <circle cx={X(size)} cy={Y(loss)} r="4.5" stroke={ink} fill={c} />
          <text x="175" y="163" textAnchor="middle">参数量（亿）</text>
          <path d="M4 179H318" stroke={rule} />
          <g transform="translate(0 184)">
          {[capacity, data, capacity + data].map((v, i) => (
            <g key={i} transform={'translate(0 ' + (24 + 36 * i) + ')'}>
              <text x="4" y="5">{['模型项', '数据项', '合计'][i]}</text>
              <rect x="64" y="-8" height="16" width={width(i === 2 ? capacity : v)} fill={i === 1 ? b : a} />
              {i === 2 && <rect x={64 + width(capacity)} y="-8" height="16" width={width(data)} fill={b} />}
              <text x="318" y="5" textAnchor="end">{v.toFixed(3)}</text>
            </g>
          ))}
          <line x1="64" y1="119" x2="257" y2="119" stroke={dim} />
          {[0, 0.5, 1].map(t => <text key={t} x={64 + width(t)} y="137" textAnchor="middle" fill={dim}>{t}</text>)}
          </g>
        </svg>
      </Figure>
      <div className="metrics"><span>读 {(10 * d).toFixed(1)} 亿个 token</span>
        <span>每参数 {Number(ratio.toFixed(2))} 个 token</span><span>估计损失 {loss.toFixed(3)}</span></div>
      <Slider label="参数量（十亿）" min={0.5} max={8} step={0.25} value={size} onChange={setSize} />
      <p className="readout" aria-live="polite">
        {size === 2 ? '这就是每个参数约 20 个 token 的配法。试试 10 亿参数，估计损失还会小一点。'
          : size < 2 ? '模型项变大了，数据项却变小了。两项之和才决定这条拟合曲线的预测。'
          : '每个位置要用更多计算，能读到的位置就少了。留意数据项增长的幅度。'}
      </p>
    </Lab>
  );
}

const parcels = ['红方', '蓝圆', '红圆', '蓝方'];
const hypotheses = ['红选甲', '方选甲', '红选乙', '方选乙'];
function decide(index: number, parcel: string) {
  const match = index % 2 === 0 ? parcel[0] === '红' : parcel[1] === '方';
  return match === (index < 2) ? '甲' : '乙';
}
function infer(n: number, task: number) {
  const answers = parcels.slice(0, n).map(p => decide(task, p));
  const valid = hypotheses.map((_, i) => answers.every((answer, j) => decide(i, parcels[j]) === answer));
  return { answers, valid, votes: [...new Set(valid.flatMap((v, i) => v ? [decide(i, parcels[3])] : []))] };
}
const prompts = [[2, 0], [3, 0], [3, 1], [3, 2]];
function Context() {
  const [n, setN] = useState(2);
  const [task, setTask] = useState(0);
  const { answers, valid, votes } = infer(n, task);
  return (
    <Lab title="只替换示例，蓝方包裹该去哪儿？">
      <Choices items={['两条例子', '补一条红圆', '改红圆答案', '甲乙互换']}
        active={prompts.findIndex(([count, t]) => count === n && t === task)}
        onSelect={i => { setN(prompts[i][0]); setTask(prompts[i][1]); }} />
      <div className="metrics">{answers.map((answer, i) => <span key={i}>{parcels[i]} → {answer}</span>)}</div>
      <Figure label={'当前有 ' + valid.filter(Boolean).length + ' 种可行规则。蓝方的候选答案是 ' + votes.join('、')}>
        <svg viewBox="0 0 312 172" style={fit} fill={ink} fontSize="14" textAnchor="middle">
          <text x="49" y="17" fill={dim}>规则</text><text x="156" y="17" fill={dim}>核对示例</text>
          <text x="260" y="17" fill={dim}>蓝方去向</text>
          {hypotheses.map((name, i) => (
            <g key={name} transform={'translate(0 ' + (43 + i * 35) + ')'}>
              <rect x="2" y="-15" width="308" height="30" fill={valid[i] ? a : dim} opacity={valid[i] ? 0.13 : 0.05} rx="4" />
              <text x="49" y="5">{name}</text><text x="156" y="5" fill={valid[i] ? a : dim}>{valid[i] ? '吻合' : '排除'}</text>
              <text x="260" y="5" fill={valid[i] ? c : dim}>{valid[i] ? decide(i, parcels[3]) : '—'}</text>
            </g>
          ))}
        </svg>
      </Figure>
      <Slider label="给模型看的示例数" min={1} max={3} value={n} onChange={setN} step={1} />
      <p className="readout" aria-live="polite">{votes.length > 1
        ? '还不能确定。请留意，所有吻合的规则对蓝方并没有一致意见。'
        : '在这四种可能性里，答案只剩下' + votes[0] + '。把例子减少到两条，再看少了哪条证据。'}</p>
    </Lab>
  );
}

export default function Lesson() {
  return (
    <>
      <p>上一节我们把分拣站的一条记录塞进一个位置，读到「A，改为放行」，模型就有了一份新的信息。可真把这句话送给机器，总得先回答两个问题。</p>
      <p>「放行」算一个位置，还是两个？更麻烦的是，机器刚开始连「放行」是什么意思都不知道，它到底靠什么学会查单？</p>
      <p>看同一句「A 改放行」。下面每个方框给模型一个位置。先遮住每行最后一格，两次分别要猜什么？</p>
      <Eq tex="\begin{array}{llll}\boxed{\mathrm A}&\boxed{\text{改}}&\boxed{\text{放}}&\boxed{\text{行}}\\\boxed{\mathrm A}&\boxed{\text{改}}&\boxed{\text{放行}}&\end{array}" />
      <p>上面猜「行」，下面猜「放行」。同一句话既能占四个位置，也能只占三个，连模型面对的题目也一起变了。</p>

      <h2>先给每个字分一个编号</h2>
      <p>我把六张单子的处理结果抄了下来。为了方便手算，去掉了标点。</p>
      <blockquote>放行　放行　复核　放行　复核　改放行</blockquote>
      <p>一共只有放、行、复、核、改五个不同的字。给它们编个号，模型就能按编号取出代表这个字的一串数，也就是它的向量。这里一个字占一个位置，六张单子一共要读 13 个位置。</p>
      <p>先等一下。我每看到「放」就知道后面是「行」，每次还非得花两个位置吗？干脆再发一个编号，专门表示「放行」。这对字一起出现了四次，原来的 13 个位置一下就变成了 9 个。</p>
      <p>这些能单独占一格、有自己编号的单元叫<strong>词元</strong>（token）。把它们列在一起，就是词表（vocabulary）。刚才词表从 5 项变成了 6 项。如果只允许再加一项，给谁最划算？</p>
      <p>下图每行是一条记录，一个色块占一个位置。只在横线上方的六条旧记录里找规律，最后一条留着看效果。</p>
      <Merges />
      <p>第二轮，「复核」出现了两次，「改」和新学的「放行」只挨在一起一次。所以先合并「复核」。再做一轮，连「改放行」也有了自己的编号。</p>
      <p>每合并一对，就把两个位置换成一个。设原来一共有 <M tex="T" /> 个位置，本轮实际合并 <M tex="m" /> 对，剩下 <M tex="T-m" /> 个。把三次实际替换的次数写在箭头上，就能核对上面的计数。</p>
      <Eq tex="13\xrightarrow{-4}9\xrightarrow{-2}7\xrightarrow{-1}6" />
      <p>词表却是每轮只添一项，从 5 项长到 <M tex="5+3=8" /> 项。留出来的「改复核」到第二轮就切成「改」「复核」。第三轮新增的编号在这里一次也用不上。</p>
      <p>每轮找出当前最常出现的一对相邻单元，给它们的组合发个新编号，合并完再重新数。这就是<strong>字节对编码</strong>（byte pair encoding，BPE）的基本想法。可我们刚刚合并的是汉字，为什么名字里有「字节」呢？</p>
      <p>电脑保存文字有一套把字写成数字的规则。比如用常见的 UTF-8，「放」要写成三个 0 到 255 之间的数，每个数占一个字节。字节级 BPE 就从这 256 种可能出发。新名字即使没被合并过，也总能退回到字节表示。实验从汉字开始，只是为了让我们看得清。</p>
      <details>
        <summary>连续三个「哈」，能同时合并两次吗？</summary>
        <p>相邻的「哈哈」出现了两次，可它们共用中间那个字。按从左往右、不重叠的规则，只能得到「哈哈」和「哈」两个单元。数到几次，和真能省下几个位置，有时得分开算。</p>
      </details>
      <p>把每张单子都发一个编号，不就更省了吗？可「改放行」的编号对「改复核」帮不上忙。编号越多，还要为更多单元准备向量，并在预测时给它们打分。词表有多大、序列有多长，是两笔不同的开销。</p>

      <h2>没有老师出题，哪里来这么多答案？</h2>
      <p>把一句话按学好的规则切成词元，这份工作交给<strong>分词器</strong>（tokenizer）。假设它把一条带单号的记录切成「A」「改」「放行」「结束」四个单元。最后一个是专门表示记录结束的记号。</p>
      <p>我们可以拿同一行给自己出题。从左往右读，上排是刚读到的单元，下排是此刻要猜的下一个单元。试着挡住右边两列，想想第一格的答案从哪里来。</p>
      <Targets />
      <p>把这一行词元从 1 开始编号，记作 <M tex="x_1,x_2,\ldots" />。读到第 <M tex="t" /> 格，目标 <M tex="y_t" /> 就从右邻格抄来。四个词元正好配出三道题。</p>
      <Eq tex="y_t=x_{t+1},\quad y_2=x_3=\text{放行}" />
      <p>读到 A 就猜「改」，读到「A 改」就猜「放行」。虽然可以把整句一起送去算，上一节的三角形遮挡保证了第一格看不见后面的答案。每一格都能参加训练，这就叫<strong>下一单元预测</strong>（next-token prediction）。</p>
      <p>最后一层给词表里的每个候选项打分，再用上一节的 softmax 把分数变成加起来等于 1 的概率。麻烦在于，从开头读到这里的这一段，也就是前缀（prefix），哪怕一模一样，下一项也可能不同。比如四次读到相同的前缀，后面三次是「放行」，一次是「复核」。</p>
      <p>那我每次都猜「放行」，立刻就有 75% 的准确率。可是给「放行」留 75% 的概率，和给它 99% 的概率，哪种预测更好？光看猜没猜中，根本分不出来。</p>
      <p>先把模型分给正确答案的概率乘起来。假设只有两个候选项，每次给「放行」的概率都是 <M tex="p" />，留给「复核」的就是 <M tex="1-p" />。把四次当成互相独立的预测，按顺序看到这四个答案的概率就是</p>
      <Eq tex="p\cdot p\cdot p\cdot(1-p)=p^3(1-p)" />
      <p>取 0.75 时，乘积约为 0.105。换成 0.99，前三项都更接近 1，最后一项却只剩 0.01，乘积反倒落到 0.0097 左右。</p>
      <p>一篇文章有成千上万个位置，连乘很快就小到难以表示。取自然对数（<M tex="\ln" />）把乘法变成加法，再添个负号，把越大越好的概率变成越小越好的损失。三次放行、一次复核，四项取平均，得到这批数据的<strong>交叉熵损失</strong>（cross-entropy loss），记作 <M tex="\mathcal L" />。</p>
      <Eq tex="\mathcal L=-\frac{3\ln p+\ln(1-p)}4" />
      <p>平均损失 0.693 算难猜吗？还原成「相当于每次在几个等可能的选项里猜」就好理解了。这个数叫<strong>困惑度</strong>（perplexity，PPL），越小越好。下面每行是一张单子，横条越长，说明模型给正确答案分的概率越小。先看「按频率猜」，再换成「几乎肯定」。最后那张单子的损失，一次就能抵掉前面省下的多少？</p>
      <Prediction />
      <p>照着横条手算一次。「按频率猜」时，前三条每条损失约 0.288，最后一条约 1.386。换成「几乎肯定」，单是最后一条就要付出 <M tex="-\ln 0.01\approx4.605" />。</p>
      <Eq tex="\mathcal L(0.75)=-\frac{3\ln 0.75+\ln 0.25}{4}\approx0.562" />
      <p>困惑度是怎么算出来的？假设每次在 <M tex="K" /> 个等可能的选项里均匀猜，猜中的概率是 <M tex="1/K" />，每次损失都是 <M tex="-\ln(1/K)=\ln K" />。用自然对数的逆运算，也就是取指数（<M tex="\exp" />），就能从损失找回选项数。</p>
      <Eq tex="\mathrm{PPL}=\exp(\mathcal L)" />
      <p>各分一半时，困惑度正好是 2。按频率猜，降到约 1.755。它可以不是整数，因为我们在做等效比较。</p>
      <p>如果两个模型分词不同，能不能直接比这个数？假设同样两个字，一个模型合起来预测，损失为 2，另一个拆成两次，每次损失为 1。整段的总损失明明相同，按位置平均却能差一倍。</p>
      <p>所以最好用相同的分词器和评估文本来比。分词不同，也可以对同一段原文按相同边界计分。一次公平的二选一需要 1 比特（bit）信息，对应的损失是 <M tex="\ln 2" />。总损失除以它就换算成了比特，再除以原文的字节数，就能比较每字节平均需要多少比特（bits per byte）。</p>
      <p>例如同一段原文占 6 个字节，所有位置的损失加起来是 2。下面分子把每个位置的损失 <M tex="\ell_t" /> 加起来，分母里的 <M tex="B" /> 是原文的字节数。</p>
      <Eq tex="\mathrm{BPB}=\frac{\sum_t\ell_t}{B\ln2}=\frac{2}{6\ln 2}\approx0.481" />

      <h2>预算固定，模型越大越好吗？</h2>
      <p>把刚才的练习换成大量不同的文本，在足够多的位置上预测下一项，算损失，再更新参数。这个大规模打基础的阶段，叫<strong>预训练</strong>（pre-training）。</p>
      <p>假设你有一批机器，刚好够一个 20 亿参数的模型读完 400 亿个 token。别人建议把参数加到 40 亿，反正文本还有很多。你会换吗？</p>
      <p>先算一个每个位置都用上几乎全部权重的模型，这叫稠密（dense）模型。做一次预测，也就是前向计算，多数权重各参与一次乘法和一次加法。回头要算损失对输入和权重的变化有多敏感，也就是反向算两组梯度，粗略地各再花一次前向的代价。于是每个位置、每个参数大致要做 <M tex="2\times(1+2)=6" /> 次浮点运算。</p>
      <p>把参数总数记作 <M tex="N" />，训练读过的词元总数记作 <M tex="D" />。两者乘起来再乘 6，就是估计的浮点运算总量 <M tex="C" />（FLOPs）。</p>
      <Eq tex="C\approx 6ND" />
      <Eq tex="6\cdot(2\times10^9)\cdot(4\times10^{10})=4.8\times10^{20}" />
      <p>代入刚才的数，预算约为 <M tex="4.8\times10^{20}" /> 次浮点运算。参数翻倍，每个位置就要多花一倍，能读的 token 只剩 200 亿。再多的文本，没来得及看也没用。</p>
      <p>那两种损失各有多大？Hoffmann 等人在 2022 年的 Chinchilla 研究里，训练了很多不同大小、读过不同数量数据的模型。论文的第三种估算办法，是拿这些实验结果拟合一条曲线。</p>
      <p>先把损失看成三笔账。就算资源充足也未必能消掉的部分，论文估计为 1.69。再加上参数不够多的代价，叫模型项。最后加上读过的数据不够多的代价，叫数据项。</p>
      <p>下面第一幅图的横轴是参数量，单位是亿，纵轴从 2.40 起，越低越好。圆点跟着你的选择走。第二幅图只画两笔额外代价，最后一条把它们拼起来。先从 20 亿切到 40 亿，哪一段缩短，哪一段变长？再拖动滑块，试着找到圆点最低的地方。</p>
      <Budget />
      <p>刚才那条先降后升的曲线是怎么算出来的？把共同的 1.69 记作 <M tex="E" />。<M tex="A,B" /> 定下两项代价的规模，指数 <M tex="\alpha,\beta" />（alpha 和 beta）决定多投资源时它们各降得多快。这五个数都从实验中估计。把两种投入代进去，得到预估损失 <M tex="\mathcal L(N,D)" />。</p>
      <Eq tex="\mathcal L(N,D)=E+\frac A{N^\alpha}+\frac B{D^\beta}" />
      <p>在图上选「20 亿参数」。先用预算求能读多少词元，再代入论文估计的五个系数。这里代入的是实际个数，不能把 20 亿直接写成 20。</p>
      <Eq tex="D=\frac{4.8\times10^{20}}{6(2\times10^9)}=4\times10^{10}" />
      <Eq tex="\frac{406.4}{(2\times10^9)^{0.34}}\approx0.280,\quad\frac{410.7}{(4\times10^{10})^{0.28}}\approx0.442" />
      <p>把未取整的两项加上 1.69，得到约 2.411。横条里只画两笔能靠追加资源压低的部分。这里按常规长度估算，长序列还要算位置两两比较的开销。</p>
      <p>参数量翻倍，第二项就除以 <M tex="2^\alpha" />。再翻倍，还是除以同一个数，但这次省下的损失更少了。数据项也是同样的道理。这类描述规模和表现关系的经验公式叫<strong>缩放律</strong>（scaling law）。</p>
      <p>两项合起来看，40 亿参数时估计损失约 2.447，比 20 亿参数时的 2.411 还高。省下的模型项，没补上少读数据造成的损失。</p>
      <p>你可能听过「每个参数配 20 个 token」。论文中的 Chinchilla 用约 700 亿参数读了约 1.4 万亿个 token，恰好是这个比例。它适合作为那个条件下的参考起点。上面另一种拟合方法给出的最低点就不在 20 比 1。</p>
      <details>
        <summary>不拖滑块，能算出最低点吗？</summary>
        <p>预算不变，能读的词元数 <M tex="D" /> 就是 <M tex="C/(6N)" />。代进去，损失只随参数量 <M tex="N" /> 变。在曲线最低处，参数再多一点省下的损失，刚好抵掉少读数据的代价。对 <M tex="N" /> 求导，令导数为零，移项再同乘 <M tex="N" />，得到下面的平衡式。其中负指数表示取倒数。</p>
        <Eq tex="\alpha A N^{-\alpha}=\beta B(6N/C)^\beta" />
        <p>左边随 N 减小而增大，右边正好相反。用论文的 <M tex="A=406.4,\ B=410.7" /> 和 <M tex="\alpha=0.34,\ \beta=0.28" /> 代入，这笔预算下的最低点约为 13.1 亿参数、611 亿个 token。相邻方案的估计值很接近，实际选型还得靠验证数据。</p>
      </details>
      <details>
        <summary>如果把一整本书一次塞进上下文呢？</summary>
        <p>上面的粗算漏掉了一项。每段有 <M tex="S" /> 个位置，若每个位置都跟每个位置比较，就有 <M tex="S^2" /> 对。设模型有 <M tex="L" /> 层，每个位置的向量有 <M tex="d" /> 个数。每一对要算点积打分，还要把值加权汇总，两步各约 <M tex="2d" /> 次浮点运算。整段前向约花 <M tex="4LS^2d" /> 次，加上反向再除以段长，平均每个位置约花 <M tex="12LSd" /> 次。</p>
        <p>拿一种常见结构估算参数量。查询、键、值、输出各用一张 <M tex="d\times d" /> 的权重表。前馈层先把宽度扩到四倍再缩回来，两张表各有 <M tex="4d^2" /> 项。忽略其他小项和词表，共有 <M tex="N\approx12Ld^2" /> 个参数。位置两两比较的开销什么时候能追上每位置的 <M tex="6N" /> 次运算？</p>
        <Eq tex="12LSd\approx72Ld^2\quad\Rightarrow\quad S\approx6d" />
        <p>宽度为 4096，就在约 24576 个位置。若实际只计算因果三角形，大约要到 49152 个位置才相当。这是量级估算，不能直接拿它预测训练耗时。</p>
      </details>

      <h2>训练结束了，为什么给几个例子又能学会新规矩？</h2>
      <p>回到分拣站。今天两个出口临时改叫甲、乙，模型训练时从没见过这份安排。我在问题前面写了两条记录。</p>
      <blockquote>红色方盒 → 甲<br />蓝色圆盒 → 乙<br />蓝色方盒 → ？</blockquote>
      <p>要我猜，我会先反问一句，按颜色分，还是按形状分？如果红色去甲，蓝色方盒就去乙。如果方盒去甲，它就该去甲。前面两条都没错，答案却还没定。</p>
      <p>再来一条红色方盒有用吗？试着换成红色圆盒。它恰好能把两个猜想分开。</p>
      <p>下面用四条候选规则做个能逐项核对的小实验。每行只看一种属性，「红选甲」意味着蓝选乙，「方选乙」意味着圆选甲。左边是规则，中间核对已有示例，右边看剩下的规则怎样回答同一个问题。先只给两条例子，猜猜会剩哪两行。</p>
      <Context />
      <p>可以把图里的淘汰过程写得很紧凑。记看过前 <M tex="t" /> 条示例后还成立的规则集合为 <M tex="H_t" />。新包裹是 <M tex="x" />，给出的去向是 <M tex="y" />。从旧集合里只留下预测正确的规则 <M tex="h" />，竖线读作「满足」。</p>
      <Eq tex="H_{t+1}=\{h\in H_t\mid h(x)=y\}" />
      <p>比如最初四条规则，读到红方去甲时只剩两条。再看蓝圆去乙，两条都能解释。第三条换成红圆去甲，候选数才又下降。</p>
      <Eq tex="4\xrightarrow{\text{红方}}2\xrightarrow{\text{蓝圆}}2\xrightarrow{\text{红圆}}1" />
      <p>红圆去甲，说明在这四条规则里要按颜色分。只把红圆改成去乙，就该按形状分。最后一组则把按颜色分的三条示例全部对调了甲乙。题目里的蓝方没变，改变的是它前面能读到的证据。</p>
      <p>真实的语言模型没有被要求逐行枚举这四条规则。这个实验用排除法说明示例能提供什么信息。在预训练文本里，同一篇文章的前后往往遵守某些局部约定。利用前文推断约定，能帮助模型更准确地预测下一项。</p>
      <p>遇到新任务，模型有时能借助当前上下文里的示例调整回答，整个过程中不更新参数。这叫<strong>上下文学习</strong>（in-context learning）。它的效果取决于例子是否清楚、模型是否有能力利用它们。换个对话，把示例拿走，这条临时规定就未必还在了。</p>
      <blockquote>The model adapts to the task without updating its parameters.<br />这里的 adapt to 是「适应」。能根据眼前的例子改变回答，并不意味着参数已经改写。</blockquote>
      <Summary groups={[
        ["把文字切成模型能读的单元", [
          ["分词器与词表","分词器把原文切成词元，词表给每种词元分配编号。把「放行」合成一个词元，少占一个位置，也把最后一步的目标从「行」换成了「放行」。","Tokenizer and vocabulary"],
          ["字节对编码","从当前序列统计相邻对，给最常见的一对新编号，合并后重新统计。六张单先合「放行」，再合「复核」，最后合「改放行」，总长度从 13 降到 6。","Byte-pair encoding (BPE)"],
          ["字节级切分","字节级 BPE 从 256 种字节出发。UTF-8 中一个汉字可占几个字节。没见过的词仍能拆回字节，实验按字起步是为了看清合并。","Byte-level tokenization"],
          ["重叠与实际压缩量","长度 $T$ 的序列实际替换 $m$ 对后剩 $T-m$ 个位置。「哈哈哈」里相邻的「哈哈」出现两次，却共用中间一字，只能省一个位置。","Non-overlapping merges"],
          ["词表大小与序列长度","常用组合可缩短输入，但每个新编号都要准备向量并参与输出打分。旧单的「改放行」对留出的「改复核」没帮助，压缩效果要看新文本。","Vocabulary and sequence costs"]
        ]],
        ["从前文得到训练信号", [
          ["下一词元预测与预训练","给定前缀 $x_1,\\ldots,x_t$，用原文的 $y_t=x_{t+1}$ 当目标。四个词元有三对相邻目标。因果掩码让多步可以一起训练，又看不见未来答案。","Next-token prediction and pre-training"],
          ["似然与准确率","四次独立预测中三次放行、一次复核。若每次放行概率为 $p$，这组有序结果的似然为 $p^3(1-p)$。给放行分配 75% 或 99% 时，猜中的次数一样，似然却差十倍多。","Likelihood and accuracy"],
          ["负对数损失","真答案分到概率 $p_t$，这一步付出 $\\ell_t=-\\ln p_t$。对数把连乘变成相加。若只给真答案 1% 的机会，单步损失就有 4.605。","Negative log-likelihood"],
          ["平均交叉熵","把各位置的负对数损失取平均。这四题有 $L=-(3\\ln p+\\ln(1-p))/4$。按频率取 $p=0.75$，损失约 0.562。改成 0.99，升到 1.159。","Mean cross-entropy"],
          ["困惑度","用自然对数时 $\\mathrm{PPL}=e^L$，相当于每次在几个等可能的候选里猜。两项均分得到 2，按频率猜约为 1.755。分词变了，单步难度也变。","Perplexity (PPL)"],
          ["每字节比特数","跨分词器时，固定原文、边界和计分范围。原文占 $B$ 字节，$\\mathrm{BPB}=\\sum_t\\ell_t/(B\\ln2)$。总损失 2、原文 6 字节，约 0.481。","Bits per byte (BPB)"]
        ]],
        ["一笔训练预算能做多少事", [
          ["稠密模型的计算量","稠密模型几乎每个位置都用到全部权重。前向每个权重约一乘一加，反向计算两组梯度又各花约一次前向的成本，合计约 6 次浮点运算。","Dense training compute"],
          ["参数与数据的取舍","常规长度下，$N$ 个参数读 $D$ 个词元，预算 $C\\approx6ND$。固定 $C$ 时，参数从 20 亿翻到 40 亿，能读的数据就从 400 亿减到 200 亿。","Parameter–data tradeoff"],
          ["长序列的额外开销","段长 $S$、层数 $L$、宽度 $d$。全表有 $S^2$ 对位置，打分和汇总的前向开销约 $4LS^2d$。计入反向后，平均每个词元另花约 $12LSd$ 次运算。","Long-context attention cost"],
          ["何时不能忽略注意力","四张注意力投影表加两张四倍扩宽的前馈表，约有 $N=12Ld^2$ 个参数。全表计算在 $S\\approx6d$ 时额外开销追上 $6N$。只算因果三角形，约到 $12d$。","When pairwise work matters"]
        ]],
        ["如何读懂缩放律", [
          ["经验缩放律","用不同规模的训练结果拟合损失。Chinchilla 的一种拟合是 $L=E+A/N^\\alpha+B/D^\\beta$。$E$ 是估计下限，后两项分别反映参数和数据有限的代价。","Empirical scaling law"],
          ["幂律与边际收益","本课取 $E=1.69$，模型项 $406.4/N^{0.34}$，数据项 $410.7/D^{0.28}$，都代实际个数。参数每翻倍，模型项都除以 $2^{0.34}$，绝对收益越来越小。","Power laws and diminishing returns"],
          ["等算力曲线","沿同一预算从左往右走，参数增加、数据减少，两笔代价一降一升。预算 $4.8\\times10^{20}$ 时，20 亿和 40 亿参数的估计损失分别为 2.411 和 2.447。","IsoFLOP curve"],
          ["对数坐标与分配比例","$\\log_{10} C$ 增加 1，预算增至十倍。$\\log_{10}(N/N^*)=0$ 表示正好选中估计最优规模。调到 0.8，模型约大 6.31 倍，数据只剩约 16%。","Log scales and allocation"],
          ["边际平衡","代入 $D=C/(6N)$ 后对 $N$ 求导。最低点满足 $\\alpha A/N^\\alpha=\\beta B/D^\\beta$。相等的是微调规模时一省一增的幅度，两项代价本身未必相等。","Marginal balance"],
          ["最优规模与词元配比","这条曲线有 $N^*=[\\alpha A(C/6)^\\beta/(\\beta B)]^{1/(\\alpha+\\beta)}$，$D^*=C/(6N^*)$。中文实验约为 13.1 亿参数、611 亿词元。每个参数配 20 个词元只是参考。","Compute-optimal allocation"],
          ["最优分配随预算的变化","代入这次拟合的指数，$N^*\\propto C^{0.452}$，$D^*\\propto C^{0.548}$。预算增加时，最优词元数比参数量长得略快，两者比例会变。","How optimal allocations scale"],
          ["训练成本与部署成本","同一训练预算下，小模型能多读数据。若上线后要反复回答问题，略高的训练损失可能换来较低的使用成本。延迟和显存还得实测。","Training versus serving cost"]
        ]],
        ["示例能排除哪些规则", [
          ["上下文学习","模型有时能从当前示例推断临时规则，无需更新参数。换掉红圆的去向，蓝方的答案也可能改变。拿走示例后，这条约定未必保留。","In-context learning (ICL)"],
          ["候选规则与歧义","红方去甲、蓝圆去乙，同时符合按颜色分和按形状分。只重复红方不能区分它们。红圆若去甲，按颜色分就胜出，蓝方应去乙。","Competing hypotheses"],
          ["用证据筛选规则","旧候选集合为 $H_t$。看到输入 $x$ 和答案 $y$，只留 $H_{t+1}=\\{h\\in H_t\\mid h(x)=y\\}$。实验的候选数为 $4\\to2\\to2\\to1$，这是演示证据的作用。","Elimination by evidence"]
        ]]
      ]} />
    </>
  );
}
