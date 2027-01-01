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
  return (
    <Lab title="同一笔计算预算，怎么分给参数和数据？">
      <Choices items={['10 亿参数', '20 亿参数', '40 亿参数', '80 亿参数']}
        active={budgets.indexOf(size)} onSelect={i => setSize(budgets[i])} />
      <Figure label={'模型项 ' + capacity.toFixed(3) + '，数据项 ' + data.toFixed(3) + '，两者之和 ' + (capacity + data).toFixed(3)}>
        <svg viewBox="0 0 322 149" style={fit} fontSize="13" fill={ink}>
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

      <h2>先给每个字分一个编号</h2>
      <p>我把六张单子的处理结果抄了下来。为了方便手算，去掉了标点。</p>
      <blockquote>放行　放行　复核　放行　复核　改放行</blockquote>
      <p>一共只有放、行、复、核、改五个不同的字。给它们编个号，模型就能按编号取出对应的向量了。总共要读 13 个位置。</p>
      <p>先等一下。我每看到「放」就知道后面是「行」，每次还非得花两个位置吗？干脆再发一个编号，专门表示「放行」。这对字一起出现了四次，原来的 13 个位置一下就变成了 9 个。</p>
      <p>如果只允许再加一个编号，给谁最划算？你可以先数一数。下图每行是一条记录，一个色块占一个位置。只在横线上方的六条旧记录里找规律，最后一条留着看效果。</p>
      <Merges />
      <p>第二轮，「复核」出现了两次，「改」和新学的「放行」只挨在一起一次。所以先合并「复核」。再做一轮，连「改放行」也有了自己的编号。</p>
      <p>这就是<strong>字节对编码</strong>（byte pair encoding，BPE）的基本想法。每轮数一遍当前最常出现的相邻组合，给它一个新编号，合并完再重新数。最终一格里装的单元叫 <strong>token</strong>，所有允许使用的单元合起来叫词表（vocabulary）。</p>
      <p>实验为了看得清，从单个汉字出发，每条记录单独处理。常见的字节级 BPE 从 256 种字节开始。一个汉字在 UTF-8 里可能占好几个字节，新遇到的名字即使没被合并过，也能退回到更小的单元表示。</p>
      <details>
        <summary>连续三个「哈」，能同时合并两次吗？</summary>
        <p>相邻的「哈哈」出现了两次，可它们共用中间那个字。按从左往右、不重叠的规则，只能得到「哈哈」和「哈」两个单元。数到几次，和真能省下几个位置，有时得分开算。</p>
      </details>
      <p>把每张单子都发一个编号，不就更省了吗？可「改放行」的编号对「改复核」帮不上忙。编号越多，还要为更多单元准备向量，并在预测时给它们打分。词表有多大、序列有多长，是两笔不同的开销。</p>

      <h2>没有老师出题，哪里来这么多答案？</h2>
      <p>假设分词器已经定好了。这次换一张有单号的记录，切成「A」「改」「放行」「结束」四个单元。最后一个是专门表示记录结束的记号。</p>
      <p>我们可以拿同一行给自己出题。从左往右读，上排是刚读到的单元，下排是此刻要猜的下一个单元。试着挡住右边两列，想想第一格的答案从哪里来。</p>
      <Targets />
      <p>读到 A 就猜「改」，读到「A 改」就猜「放行」。虽然可以把整句一起送去算，上一节的三角形遮挡保证了第一格看不见后面的答案。每一格都能参加训练，这就叫<strong>下一单元预测</strong>（next-token prediction）。</p>
      <p>真正训练时，最后一层给词表里的每个候选项算一个分数，再用 softmax 得到概率。偏偏有时前文一模一样，下一项却可能不同。比如四次读到同样的前缀，后面三次是「放行」，一次是「复核」。</p>
      <p>那我每次都猜「放行」，立刻就有 75% 的准确率。可是给「放行」留 75% 的概率，和给它 99% 的概率，哪种预测更好？光看猜没猜中，根本分不出来。</p>
      <p>先把模型分给正确答案的概率乘起来。假设只有两个候选项，每次给「放行」的概率都是 p，四次观测合在一起的概率就是</p>
      <Eq tex="p\cdot p\cdot p\cdot(1-p)=p^3(1-p)" />
      <p>取 0.75 时，乘积约为 0.105。换成 0.99，前三项都更接近 1，最后一项却只剩 0.01，乘积反倒落到 0.0097 左右。</p>
      <p>一篇文章有成千上万个位置，连乘很快就小到难以表示。用对数把乘法变成加法，再添个负号，把越大越好的概率变成越小越好的损失。四项取平均，就得到这批数据的<strong>交叉熵损失</strong>（cross-entropy loss）。</p>
      <Eq tex="\mathcal L=-\frac{3\ln p+\ln(1-p)}4" />
      <p>下面每行是一张单子，横条越长，说明模型给正确答案分的概率越小。先看「按频率猜」，再换成「几乎肯定」。最后那张单子的损失，一次就能抵掉前面省下的多少？</p>
      <Prediction />
      <p>图里还有个数，叫<strong>困惑度</strong>（perplexity，PPL）。假设每次都在 K 个等可能的选项里均匀猜，正确答案的概率就是 <M tex="1/K" />，每次损失都是 <M tex="\ln K" />。把对数还原，不就知道相当于在几个选项里猜了吗？</p>
      <Eq tex="\mathrm{PPL}=\exp(\mathcal L)" />
      <p>各分一半时，困惑度正好是 2。按频率猜，降到约 1.755。它可以不是整数，因为我们在做等效比较。</p>
      <p>如果两个模型分词不同，能不能直接比这个数？假设同样两个字，一个模型合起来预测，损失为 2，另一个拆成两次，每次损失为 1。整段的总损失明明相同，按位置平均却能差一倍。</p>
      <p>所以应当用相同的分词器和评估文本来比。分词不同，也可以对同一段原文按相同边界计分，把总损失除以原文的字节数和 <M tex="\ln 2" />，比较每字节平均需要多少比特（bits per byte）。</p>

      <h2>预算固定，模型越大越好吗？</h2>
      <p>把刚才的练习换成大量不同的文本，在足够多的位置上预测下一项，算损失，再更新参数。这个大规模打基础的阶段，叫<strong>预训练</strong>（pre-training）。</p>
      <p>假设你有一批机器，刚好够一个 20 亿参数的模型读完 400 亿个 token。别人建议把参数加到 40 亿，反正文本还有很多。你会换吗？</p>
      <p>对常规稠密 Transformer，可以先粗算一笔账。每个位置，很多权重在前向计算时各做一次乘和一次加。反向还要算输入的梯度和权重的梯度，合起来大约是前向的三倍。记参数量为 N，训练读过的 token 总数为 D，浮点运算总量为 C。</p>
      <Eq tex="C\approx 6ND" />
      <p>代入刚才的数，预算约为 <M tex="4.8\times10^{20}" /> 次浮点运算。参数翻倍，每个位置就要多花一倍，能读的 token 只剩 200 亿。再多的文本，没来得及看也没用。</p>
      <p>那两种损失各有多大？Hoffmann 等人在 2022 年的 Chinchilla 研究里，训练了很多不同大小、读过不同数量数据的模型。论文的第三种估算办法，是用这些实验结果拟合一条曲线。</p>
      <Eq tex="\mathcal L(N,D)=E+\frac A{N^\alpha}+\frac B{D^\beta}" />
      <p>第一项是这条曲线估计的损失下限。第二项描述模型容量有限带来的额外损失，第三项描述训练数据有限的代价。每项都随对应的投入增加而减小，越往后，同样的投入带来的改善越少。这类描述规模和表现关系的经验公式叫<strong>缩放律</strong>（scaling law）。</p>
      <p>下图用论文报告的近似系数，N 和 D 都按实际个数代入。横条表示估计损失，第三条把前两条接起来。共同的常数 1.69 没画进横条，已经算进下方的估计损失。先猜一猜，参数从 20 亿翻到 40 亿，哪一条的变化更大？</p>
      <Budget />
      <p>两项合起来看，40 亿参数时估计损失约 2.447，比 20 亿参数时的 2.411 还高。省下的模型项，没补上少读数据造成的损失。</p>
      <p>你可能听过「每个参数配 20 个 token」。论文中的 Chinchilla 用约 700 亿参数读了约 1.4 万亿个 token，恰好是这个比例。它适合作为那个条件下的参考起点。上面另一种拟合方法给出的最低点就不在 20 比 1。</p>
      <details>
        <summary>不拖滑块，能算出最低点吗？</summary>
        <p>把 D 换成 <M tex="C/(6N)" />，式子里就只剩一个变量。对 N 求导，让导数等于零，再两边同乘 N。</p>
        <Eq tex="\alpha A N^{-\alpha}=\beta B(6N/C)^\beta" />
        <p>左边随 N 减小而增大，右边正好相反。用论文的 <M tex="A=406.4,\ B=410.7" /> 和 <M tex="\alpha=0.34,\ \beta=0.28" /> 代入，这笔预算下的最低点约为 13.1 亿参数、611 亿个 token。相邻方案的估计值很接近，实际选型还得靠验证数据。</p>
      </details>
      <details>
        <summary>如果把一整本书一次塞进上下文呢？</summary>
        <p>上面的粗算漏掉了一项。单段长 S，注意力要比较成对的位置。假设有 L 层，向量宽度为 d，按整张方阵算，打分和加权求和在前向约花 <M tex="4LS^2d" /> 次运算。加上反向，平均每个位置约花 <M tex="12LSd" /> 次。</p>
        <p>取常用的粗估 <M tex="N\approx12Ld^2" />，这一项和每位置的 <M tex="6N" /> 一样大时，有</p>
        <Eq tex="12LSd\approx72Ld^2\quad\Rightarrow\quad S\approx6d" />
        <p>宽度为 4096，就在约 24576 个位置。若实际只计算因果三角形，大约要到 49152 个位置才相当。这是量级估算，不能直接拿它预测训练耗时。</p>
      </details>

      <h2>训练结束了，为什么给几个例子又能学会新规矩？</h2>
      <p>回到分拣站。今天两个出口临时改叫甲、乙，模型训练时从没见过这份安排。我在问题前面写了两条记录。</p>
      <blockquote>红色方盒 → 甲<br />蓝色圆盒 → 乙<br />蓝色方盒 → ？</blockquote>
      <p>要我猜，我会先反问一句，按颜色分，还是按形状分？如果红色去甲，蓝色方盒就去乙。如果方盒去甲，它就该去甲。前面两条都没错，答案却还没定。</p>
      <p>再来一条红色方盒有用吗？试着换成红色圆盒。它恰好能把两个猜想分开。</p>
      <p>下面用四条候选规则做个能逐项核对的小实验。每行只看一种属性，比如「红选甲」就意味着蓝选乙。左边是规则，中间核对已有示例，右边看剩下的规则怎样回答同一个问题。</p>
      <Context />
      <p>红圆去甲，说明在这四条规则里要按颜色分。只把红圆改成去乙，就该按形状分。最后一组则把按颜色分的三条示例全部对调了甲乙。题目里的蓝方没变，改变的是它前面能读到的证据。</p>
      <p>真实的语言模型没有被要求逐行枚举这四条规则。这个实验用排除法说明示例能提供什么信息。在预训练文本里，同一篇文章的前后往往遵守某些局部约定。利用前文推断约定，能帮助模型更准确地预测下一项。</p>
      <p>遇到新任务，模型有时能借助当前上下文里的示例调整回答，整个过程中不更新参数。这叫<strong>上下文学习</strong>（in-context learning）。它的效果取决于例子是否清楚、模型是否有能力利用它们。换个对话，把示例拿走，这条临时规定就未必还在了。</p>
      <blockquote>The model adapts to the task without updating its parameters.<br />这里的 adapt to 是「适应」。能根据眼前的例子改变回答，并不意味着参数已经改写。</blockquote>
      <Summary
        problem="同一行记录，先要决定切成几个位置，再决定用哪些位置出题、给每次预测多少计算预算。"
        method="BPE 合并高频相邻单元。预训练用下一项当答案，用交叉熵衡量概率分得好不好。预算固定时，模型大小和能读到的数据量得一起选。"
        limit="换分词器会改变每个位置的难度。缩放律依赖拟合条件。上下文里的例子即使全对，也可能支持多种解释。"
        transfer="给快递分区系统写三个示例。怎样让它分清你要按街道分，还是按邮编分？哪一条示例能让两个猜想给出不同答案？"
      />
    </>
  );
}
