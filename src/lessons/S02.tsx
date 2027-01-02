import { useState, type ReactNode } from 'react';
import { Lab, Slider, Choices, Figure, Summary, Eq, M } from './Kit';

type Point = { x: number; y: number };
const days = [
  { name: 'A', x: 1, y: 3, busy: false },
  { name: 'B', x: 3, y: 5, busy: false },
  { name: 'C', x: 5, y: 3, busy: false },
  { name: 'D', x: 5, y: 7, busy: true },
  { name: 'E', x: 7, y: 5, busy: true },
  { name: 'F', x: 9, y: 7, busy: true },
];
const today = { x: 8, y: 1 };
const distance2 = (p: Point, q: Point, scale = 1) =>
  ((p.x - q.x) * scale) ** 2 + (p.y - q.y) ** 2;

function nearest(k: number, scale: number) {
  const ranked = days.map(d => ({ ...d, d2: distance2(d, today, scale) }));
  ranked.sort((p, q) => p.d2 - q.d2 || p.name.localeCompare(q.name));
  const votes = ranked.slice(0, k);
  return { votes, yes: votes.filter(d => d.busy).length, tied: ranked[k - 1].d2 === ranked[k].d2 };
}

const seeds = [[0, 5], [0, 1], [1, 2]];
function groupDays(seed: number, rounds: number) {
  let centers: Point[] = seeds[seed].map(i => days[i]);
  function assign() {
    return days.map(p => distance2(p, centers[0]) <= distance2(p, centers[1]) ? 0 : 1);
  }
  let group = assign();
  for (let i = 0; i < rounds; i++) {
    centers = centers.map((old, g) => {
      const members = days.filter((_, j) => group[j] === g);
      if (!members.length) return old;
      const n = members.length;
      return {
        x: members.reduce((sum, p) => sum + p.x, 0) / n,
        y: members.reduce((sum, p) => sum + p.y, 0) / n,
      };
    });
    group = assign();
  }
  const cost = days.reduce((sum, p, i) => sum + distance2(p, centers[group[i]]), 0);
  return { group, cost, centers };
}

function project(t: number) {
  const shadows = days.map(({ x, y }) => {
    const dx = ((x - 5) + t * (y - 5)) / (1 + t * t);
    return { x: 5 + dx, y: 5 + t * dx };
  });
  const error = days.reduce((sum, p, i) => sum + distance2(p, shadows[i]), 0);
  const total = days.reduce((sum, p) => sum + distance2(p, { x: 5, y: 5 }), 0);
  return { shadows, error, kept: 100 * (1 - error / total) };
}

const X = (x: number) => 32 + 23 * x;
const Y = (y: number) => 252 - 23 * y;
const ink = 'var(--ink)', dim = 'var(--dim)', a = 'var(--a)', b = 'var(--b)', c = 'var(--c)';
const ticks = [0, 2, 4, 6, 8, 10];

function Plane({ label, children, groups, query = false, plain = false }: {
  label: string;
  children: ReactNode;
  groups?: number[];
  query?: boolean;
  plain?: boolean;
}) {
  return (
    <Figure label={label}>
      <svg viewBox="0 0 290 297" role="img" aria-label={label}
        style={{ display: 'block', width: '100%', maxWidth: 440, margin: 'auto', height: 'auto' }}
        fontSize={13} fill={ink}>
        <text x="8" y="14" fill={dim}>咖啡（壶）</text>
        <text x="271" y="291" fill={dim} textAnchor="end">面包（袋）</text>
        {ticks.map(t => (
          <g key={t}>
            <path d={'M32 ' + Y(t) + 'h230 M' + X(t) + ' 22v230'} stroke="var(--rule)" />
            <text x={X(t)} y="270" textAnchor="middle" fill={dim}>{t}</text>
            <text x="23" y={Y(t) + 4} textAnchor="end" fill={dim}>{t}</text>
          </g>
        ))}
        {children}
        {days.map((p, i) => {
          const second = groups ? groups[i] === 1 : p.busy;
          return (
            <g key={p.name} transform={'translate(' + X(p.x) + ' ' + Y(p.y) + ')'}>
              {plain || !second
                ? <circle r="5" fill={plain ? dim : a} />
                : <path d="M0 -7L7 0L0 7L-7 0Z" fill={b} />}
              <text textAnchor="middle" y={p.y === 3 ? 23 : -14}
                stroke="var(--paper)" strokeWidth="3" paintOrder="stroke">{p.name}</text>
            </g>
          );
        })}
        {query && (
          <g transform={'translate(' + X(8) + ' ' + Y(1) + ')'}>
            <path d="M-7 0H7M0 -7V7" stroke={c} strokeWidth="3" />
            <text x="-12" y="5" textAnchor="end">今天</text>
          </g>
        )}
      </svg>
    </Figure>
  );
}

const neighborCases = [[1, 1], [3, 1], [1, 4]];
function Neighbors() {
  const [k, setK] = useState(1);
  const [scale, setScale] = useState(1);
  const { votes, yes, tied } = nearest(k, scale);
  return (
    <Lab title="今天像哪一天？">
      <Choices items={['按袋 · 1 票', '按袋 · 3 票', '按个 · 1 票']}
        active={neighborCases.findIndex(([n, s]) => n === k && s === scale)}
        onSelect={i => { setK(neighborCases[i][0]); setScale(neighborCases[i][1]); }} />
      <Plane query label={'今天与 ' + votes.map(d => d.name).join('、') + ' 相连。圆点不用加人，菱形要加人。'}>
        {votes.map(d => (
          <line key={d.name} x1={X(today.x)} y1={Y(today.y)} x2={X(d.x)} y2={Y(d.y)}
            stroke={d.busy ? b : a} strokeWidth={2} strokeDasharray={d.busy ? '5 3' : undefined} />
        ))}
      </Plane>
      <Figure label={['距离平方', ...[days[2], days[4]].map(d => d.name + ' 为 ' + distance2(d, today, scale))].join('，')}>
        <svg viewBox="0 0 300 74" fill={ink} fontSize="15" aria-hidden="true">
          {[days[2], days[4]].map((day,i) => {
            const size = distance2(day,today,scale);
            return <g key={day.name} transform={'translate(0 '+(21+32*i)+')'}>
              <text x="10" y="5">{day.name}</text>
              <rect x="35" y="-7" width={size * 1.4} height="14" rx="3" fill={i ? b : a} />
              <text x={44+size*1.4} y="5">{size}</text>
            </g>;
          })}
        </svg>
      </Figure>
      <div className="metrics">
        <span>要加人 {yes} 票</span><span>不用加 {k - yes} 票</span>
        <span>预测{yes * 2 > k ? '加人' : '不加人'}</span>
      </div>
      <Slider label="请几天投票" value={k} min={1} max={5} step={2} onChange={setK} />
      <Slider label="计算距离时，面包数量乘几倍" value={scale} min={1} max={4} step={1} onChange={setScale} />
      <p className="readout" aria-live="polite">按距离从近到远，括号里是距离的平方。
        {votes.map(d => d.name + '（' + d.d2 + '）').join('、')}。
        {tied && '最后一票同距，按字母顺序取靠前的一天。'}
        {scale > 1 ? '点的位置仍按袋画。横向差距放大了，连线看起来最短的点未必排第一。'
          : k === 1 ? '只问了 C。现在多问两天，结论还一样吗？' : 'C 的意见没变。看看后来加入的几票投给了谁。'}
      </p>
    </Lab>
  );
}

const starts = [[0, 0], [0, 2], [1, 2], [2, 2]];
function Clusters() {
  const [seed, setSeed] = useState(0);
  const [rounds, setRounds] = useState(0);
  const { group, centers, cost } = groupDays(seed, rounds);
  const members = (g: number) => days.filter((_, i) => group[i] === g).map(p => p.name).join('');
  return (
    <Lab title="两个中心从哪里出发？">
      <Choices items={['A、F 起点', 'A、F 两轮', 'A、B 两轮', 'B、C 两轮']}
        active={starts.findIndex(([s, r]) => s === seed && r === rounds)}
        onSelect={i => { setSeed(starts[i][0]); setRounds(starts[i][1]); }} />
      <Plane groups={group} label={'两组分别是 ' + members(0) + ' 和 ' + members(1) + '，空心圈标出中心。'}>
        {days.map((p, i) => (
          <line key={p.name} x1={X(p.x)} y1={Y(p.y)}
            x2={X(centers[group[i]].x)} y2={Y(centers[group[i]].y)}
            stroke={group[i] ? b : a} strokeWidth="1.6" />
        ))}
        {centers.map((p, i) => (
          <circle key={i} cx={X(p.x)} cy={Y(p.y)} r="10" fill="none" stroke={i ? b : a} strokeWidth="2.5" />
        ))}
      </Plane>
      <div className="metrics"><span>圆点 {members(0)}</span><span>菱形 {members(1)}</span>
        <span>距离平方和 {cost.toFixed(2)}</span></div>
      <Slider label="已更新的轮数" min={0} max={4} step={1} value={rounds} onChange={setRounds} />
      <p className="readout" aria-live="polite">从 {seeds[seed].map(i => days[i].name).join('、')} 出发。
        {rounds === 0 ? '现在只分了组。往前走一轮，哪些点换组了？' :
          seed === 1 ? 'A 自己占了一组。再走几轮也没用，换成 A、F 出发试试。' :
          seed === 2 ? '把轮数拨回零再逐步前进。第一轮，连 C 自己都换组了。' :
          '两边都各有三天。试试让两个中心从相邻的 A、B 出发。'}
      </p>
    </Lab>
  );
}

const slopes = [0, 1, 0.5, -2];
function Compression() {
  const [t, setT] = useState(0);
  const { shadows, error, kept } = project(t);
  const span = 5 / Math.max(1, Math.abs(t));
  return (
    <Lab title="一条线能留下多少信息？">
      <Choices items={['只留横坐标', '斜率 1', '斜率 0.5', '斜率 −2']}
        active={slopes.indexOf(t)} onSelect={i => setT(slopes[i])} />
      <Plane plain label={'投影到斜率 ' + t + ' 的直线，保留 ' + kept.toFixed(1) + '% 的总离散程度。'}>
        <line x1={X(5 - span)} y1={Y(5 - span * t)} x2={X(5 + span)} y2={Y(5 + span * t)}
          stroke={a} strokeWidth="2" />
        {days.map((p, i) => (
          <g key={p.name}>
            <line x1={X(p.x)} y1={Y(p.y)} x2={X(shadows[i].x)} y2={Y(shadows[i].y)}
              stroke={c} strokeWidth="1.8" strokeDasharray="4 3" />
            <circle cx={X(shadows[i].x)} cy={Y(shadows[i].y)} r="7" fill="none" stroke={b} strokeWidth="2" />
          </g>
        ))}
      </Plane>
      <div className="metrics"><span>还原误差 {error.toFixed(2)}</span>
        <span>保留 {kept.toFixed(1)}%</span></div>
      <Slider label="直线斜率" min={-2} max={2} step={0.1} value={t} onChange={setT} />
      <p className="readout" aria-live="polite">
        {t === 0 ? 'C 和 D 的面包销量相同，投影后它们叠在一起了。'
          : t === 0.5 ? '只剩 8 的误差了。留意 A 和 F，它们恰好都在线上。'
          : t === -2 ? '这条线与斜率 0.5 的线垂直。A 和 F 都落到了正中心。'
          : '比较虚线长度的平方和。只让某一天的虚线消失，未必对其他几天有利。'}
      </p>
    </Lab>
  );
}

export function breadStats(scale: number) {
  const xs = days.map(d => d.x * scale);
  const mean = xs.reduce((s,x) => s+x, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((s,x) => s+(x-mean)**2, 0) / xs.length);
  return {mean, sd, scores: [...xs, today.x*scale].map(x => (x-mean)/sd)};
}

function UnitCheck() {
  const bags = breadStats(1), pieces = breadStats(4);
  return <Figure label="两条数轴分别用袋和个记账。F 在 9 袋与 36 个，分别比平均数高约 1.55 个标准差。">
    <svg viewBox="0 0 300 141" fill={ink} fontSize="14" textAnchor="middle" aria-hidden="true">
      {[bags,pieces].map(({mean,sd,scores},i)=><g key={i} transform={'translate(0 '+(i*68)+')'}>
        <text x="10" y="18" textAnchor="start">{i?'按个':'按袋'}</text>
        <line stroke={dim} x1="20" x2="280" y1="36" y2="36"/>
        <rect fill={a} opacity=".16" x="150" y="27" width="72" height="18" rx="3"/>
        <text x="186" y="18">1 个标准差</text>
        {[0,1,scores[5]].map((z,j)=><g key={j}>
          <circle cx={150+72*z} cy="36" r={j===2?5:3} fill={j===2?b:a}/>
          <text x={150+72*z} y="60">{j===2?'F ':''}{Number((mean+z*sd).toFixed(1))}</text>
        </g>)}
      </g>)}
    </svg>
  </Figure>;
}

// w x + y = t cuts the same six points. Shift changes t without turning the line.
export function marginCase(w: number, shift: number) {
  const t = 5*w+5+shift;
  const norm = Math.hypot(w,1);
  const rows = days.map(p=>{
    const v = w*p.x+p.y-t;
    const foot = {x:p.x-w*v/(norm*norm),y:p.y-v/(norm*norm)};
    return {...p, foot, distance:Math.abs(v)/norm};
  });
  const near = Math.min(...rows.map(p=>p.distance));
  const contacts = rows.filter(p=>Math.abs(p.distance-near)<1e-8);
  return {rows, contacts, near, t, norm};
}

function SalesAxes({english=false}:{english?:boolean}) {
  return <>
    <path d="M32 22V252H262" fill="none" stroke={dim}/>
    <text x="8" y="15">{english?'Coffee (pots)':'咖啡（壶）'}</text>
    <text x="296" y={english?247:272} textAnchor="end">{english?'bags':'袋'}</text>
    {ticks.map(t=><g key={t}>
      <text x={X(t)} y="271" textAnchor="middle">{t}</text>
      <text x="23" y={Y(t)+4} textAnchor="end">{t}</text>
    </g>)}
  </>;
}
function SalesPoints({opposite=false}:{opposite?:boolean}) {
  return <>{days.map(p=><g key={p.name} transform={'translate('+X(p.x)+' '+Y(p.y)+')'}>
    {p.busy ? <path d="M0 -7L7 0L0 7L-7 0Z" fill={b}/> : <circle r="5" fill={a}/>}
    {opposite && p.name==='C' && <path d="M0 -11L11 0L0 11L-11 0Z" fill="none" stroke={b} strokeWidth="2.5"/>}
    <text x={p.busy?10:-10} y={p.busy?-8:18} textAnchor={p.busy?'start':'end'}
      stroke="var(--paper)" strokeWidth="3.5" paintOrder="stroke">{opposite && p.name==='C'?'C / C′':p.name}</text>
  </g>)}</>;
}

export function CandidateCuts({english=false}:{english?:boolean}) {
  return <Figure label={english?'The lines x plus y equals 9, 10 and 11 and the tilted line 2x plus y equals 15 all separate the same six days.':'总数为 9、10、11 的三条平行线和面包按两分计的虚线都分对了六天。中间粗线离两排点一样远。'}>
    <svg viewBox="0 0 300 280" aria-hidden="true" fill={ink} fontSize="14">
      <SalesAxes english={english}/>
      {[9,10,11].map(t=><line key={t} x1={X(Math.max(0,t-10))} y1={Y(Math.min(10,t))}
        x2={X(Math.min(10,t))} y2={Y(Math.max(0,t-10))}
        stroke={t===10?ink:dim} strokeWidth={t===10?2.8:1.4}/>)}
      <line x1={X(2.5)} y1={Y(10)} x2={X(7.5)} y2={Y(0)} stroke={c} strokeWidth="2.3" strokeDasharray="6 4"/>
      <SalesPoints/>
    </svg>
  </Figure>;
}

export function MarginDiagram({w=1, shift=0, conflict=false, english=false}: {
  w?:number; shift?:number; conflict?:boolean; english?:boolean;
}) {
  const {contacts, near, t, norm}=marginCase(w,shift);
  const edge=(v:number)=>'M32 '+Y(v)+'L262 '+Y(v-10*w);
  const low=t-near*norm, high=t+near*norm;
  const caption=conflict
    ? (english?'At (5,3) two labels conflict. No line can put identical inputs on opposite sides.':'C 和新增的 C′ 都在 (5,3)，圆和菱形重合。任何一条直线都会把它们分到同一边。')
    : (english?'Nearest points and perpendicular distances to the line. One-sided margin ':'垂线从最近的点 '+contacts.map(p=>p.name).join('、')+' 连向分界线。单边间隔 ')+near.toFixed(3);
  return <Figure label={caption}>
    <svg viewBox="0 0 300 280" aria-hidden="true" fill={ink} fontSize="14">
      <SalesAxes english={english}/>
      <svg x="32" y="22" width="230" height="230" viewBox="32 22 230 230" overflow="hidden">
        <polygon points={'32,'+Y(low)+' 262,'+Y(low-10*w)+' 262,'+Y(high-10*w)+' 32,'+Y(high)} fill={a} opacity=".12"/>
        {[low,high].map(v=><path key={v} d={edge(v)} fill="none" stroke={a} strokeWidth="1.5" strokeDasharray="5 3"/>)}
        <path d={edge(t)} fill="none" stroke={ink} strokeWidth="2.2"/>
        {contacts.map(p=><line key={p.name} x1={X(p.x)} y1={Y(p.y)} x2={X(p.foot.x)} y2={Y(p.foot.y)} stroke={c} strokeWidth="3"/>)}
        {contacts.map(p=><g key={p.name} transform={'translate('+X(p.foot.x)+' '+Y(p.foot.y)+') rotate('+Math.atan(w)*180/Math.PI+')'}>
          <path d={p.busy?'M0 -6h6v6':'M0 6h6v-6'} fill="none" stroke={ink}/>
          <circle r="2.7" fill={ink}/>
        </g>)}
      </svg>
      <SalesPoints opposite={conflict}/>
      {!conflict && w===1 && shift===0 && <g>
        <path d={'M'+X(4)+' '+Y(4)+'L'+X(6)+' '+Y(6)} stroke={dim} strokeWidth="2" strokeDasharray="2 3"/>
        {[4,6].map(v=><circle key={v} cx={X(v)} cy={Y(v)} r="4" fill="var(--paper)" stroke={ink} strokeWidth="1.5"/>)}
      </g>}
    </svg>
  </Figure>;
}

const cuts = [[1,0],[1,-1],[1,1],[2,0]];
function MarginLab() {
  const [[w,shift],set]=useState(cuts[0]);
  const {contacts, near, t}=marginCase(w,shift);
  return <Lab title="都能分对，哪一条留得最宽？">
    <Choices items={['居中 10','移到 9','移到 11','旋转一下']} active={cuts.findIndex(([u,v])=>u===w&&v===shift)} onSelect={i=>set(cuts[i])}/>
    <div className="readout" aria-live="polite">分界线 <M tex={(w===1?'':String(w))+'x+y='+Number(t.toFixed(2))}/>，最近的点是 {contacts.map(p=>p.name).join('、')}。</div>
    <MarginDiagram w={w} shift={shift}/>
    <div className="metrics" aria-live="polite"><span>单边间隔 {near.toFixed(3)}</span><span>带宽 {(2*near).toFixed(3)}</span></div>
    <Slider label="面包的权重（转动直线）" min={1} max={2} step={.1} value={w} onChange={v=>set([v,shift])}/>
    <Slider label="从居中的分数线平移多少" min={-1} max={1} step={.1} value={shift} onChange={v=>set([w,v])}/>
    <p className="readout">{shift<0?'分界线靠近不用加人的一侧，再往这边挪，先吃掉的是这一侧的空隙。':shift>0?'靠近要加人的一侧后，这一侧决定了色带能有多宽。':w===1?'两侧各有两点刚好碰到虚线。两个空心点分别是 B、C 和 D、E 的中点。':'两侧依然一样宽，但现在只剩 C 和 D 撑着。看垂线，转动以后它们变短了。'}</p>
  </Lab>;
}

export function StaffingTree({english=false}:{english?:boolean}) {
  return <>
    <Figure label={english?'Bread at least six goes straight to call. Otherwise check coffee. Today has eight bags, so call.':'先看面包是否至少六袋。是就加人，否则再看咖啡是否至少六壶。今天有八袋，第一步就加人。'}>
      <svg viewBox="0 0 300 173" aria-hidden="true" textAnchor="middle" fill={ink} fontSize="14">
        <text x="150" y="19">{english?'Bread ≥ 6?':'面包至少 6 袋？'}</text>
        <path d="M150 27L78 68M78 96L42 134M78 96L129 134" stroke={dim} strokeWidth="1.7" fill="none"/>
        <path d="M150 27L233 68" stroke={c} strokeWidth="3.5"/>
        <text x="83" y="45">{english?'No':'否'}</text><text x="234" y="44">{english?'Yes · today':'是 · 今天'}</text>
        <text x="78" y="86">{english?'Coffee ≥ 6?':'咖啡至少 6 壶？'}</text>
        <text x="233" y="86" fontWeight="bold">{english?'Call':'加人'}</text>
        <text x="34" y="116">{english?'No':'否'}</text><text x="128" y="116">{english?'Yes':'是'}</text>
        <text x="42" y="155">{english?'No call':'不用'}</text><text x="129" y="155">{english?'Call':'加人'}</text>
      </svg>
    </Figure>
    <Figure label={english?'At (8,1) the step boundary says call while the diagonal says no.':'台阶线右侧或上方加人，斜线右上方加人。今天在台阶右侧、斜线下方，判断相反。'}>
      <svg viewBox="0 0 300 280" aria-hidden="true" fill={ink} fontSize="14">
        <SalesAxes english={english}/>
        <path d="M32 22H262V252H170V114H32Z" fill={c} opacity=".13"/>
        <path d="M32 22L262 252" stroke={ink} strokeWidth="2" strokeDasharray="5 4"/>
        <path d="M32 114H170V252" stroke={c} strokeWidth="3" fill="none"/>
        <SalesPoints/>
        <path d="M208 229H224M216 221V237" stroke={ink} strokeWidth="3"/>
        <text x="204" y="246" textAnchor="end">{english?'Today':'今天'} (8,1)</text>
      </svg>
    </Figure>
  </>;
}

export default function Lesson() {
  return (
    <>
      <p>早餐店有个挺麻烦的决定。早上七点半，得给隔壁分店回个电话，告诉他们八点要不要派个人来帮忙。喊早了，人家也忙。等门口排起长队才喊，又来不及了。</p>
      <p>你翻出六天的记录。前两列是开门半小时卖掉的面包和咖啡，最后一列是事后根据高峰期订单量判断的。</p>
      <table>
        <thead><tr><th>哪天</th><th>面包（袋）</th><th>咖啡（壶）</th><th>需要加人</th></tr></thead>
        <tbody>{days.map(d => (
          <tr key={d.name}><td>{d.name}</td><td>{d.x}</td><td>{d.y}</td><td>{d.busy ? '是' : '否'}</td></tr>
        ))}</tbody>
      </table>
      <p>今天卖了 8 袋面包、1 壶咖啡。面包卖得接近 F，咖啡却比哪天都少。该听谁的？</p>

      <h2>找个最像今天的日子</h2>
      <p>先别想得太复杂。把面包和咖啡销量当成横坐标和纵坐标，每天就是平面上的一个点。找距离今天最近的那个点，照着它的答案做。</p>
      <p>比如 C 和今天横向差 3，纵向差 2。勾股定理告诉我们，距离的平方是 <M tex="3^2+2^2=13" />。E 呢？面包销量更像今天，可咖啡差了 4 壶，算下来是 <M tex="1^2+4^2=17" />。要排个先后，连根号都不用开。</p>
      <p>六天里 C 最近。可万一那天正好下大雨，八点没人来呢？干脆把距离排在前面的几天一起请来投票。把参与投票的天数记作 <M tex="k" />。这就是<strong>近邻分类</strong>（k-nearest neighbors，KNN）。</p>
      <p>下面的加号是今天，圆点表示不用加人，菱形表示要加人。连线指向有投票权的那几天。「按袋」直接用袋数算，另一个选项「按个」把一袋换成 4 个再算，图上的坐标仍然按袋标。先猜猜，从一票改成三票，电话还打不打？</p>
      <p>换单位时点不会动。再看下方两根横条，它们画的是今天到 C、E 的距离平方，越短越近。先按袋，再按个，哪根条长得更快？</p>
      <Neighbors />
      <p>排第三的是 F，距离平方是 37。于是 C 说不用，E、F 都说要。多听几个人的意见能减小一次偶然事件的影响，可代价是离得挺远的 F 也有一票。</p>
      <p>再看「按个」那一组。改一下记账单位，同样只看最近的一天，竟然轮到 E 说了算。哪里变了？</p>
    <p>下面把今天到 C 那天的距离写作 <M tex="d_C" />，读作「d 下标 C」。右下角的字母告诉你在跟哪天比，右上角的 2 才表示平方。按个数记，和 C 差 12 个，和 E 差 4 个。</p>
      <Eq tex="d_C^2=12^2+2^2=148" />
      <Eq tex="d_E^2=4^2+4^2=32" />
      <p>面包的数量差放大到原来的四倍，对距离平方的贡献就放大到十六倍。原来直接把两个平方加起来，已经替店长做了一个决定，差一袋面包和差一壶咖啡同样重要。</p>
      <h2>换个单位，能让投票结果不变吗？</h2>
      <p>一袋面包和一壶咖啡，谁算变化大？不妨问问账本，和这家店平时的销量比，今天偏得有多远。拿面包这一列试试。</p>
      <p>把第 <M tex="i" /> 天的袋数记作 <M tex="x_i" />，训练记录共有 <M tex="n" /> 天。先算平均值 <M tex="\mu" />（mu，缪）。求和号表示从第一天一直加到最后一天。</p>
      <Eq tex="\mu=\frac1n\sum_{i=1}^{n}x_i=\frac{1+3+5+5+7+9}{6}=5" />
      <p>再看每天离 5 差多少。差值有正有负，先平方再平均，叫<strong>方差</strong>（variance）。为了让结果回到「袋」这个单位，再开平方。这就是<strong>标准差</strong>（standard deviation），记作 <M tex="\sigma" />，读作 sigma。这里用它衡量整列训练记录的波动，分母取 6。</p>
      <Eq tex="\sigma=\sqrt{\frac1n\sum_{i=1}^{n}(x_i-\mu)^2}" />
      <Eq tex="\sigma=\sqrt{\frac{16+4+0+0+4+16}{6}}\approx2.58" />
      <p>现在把一列中的读数 <M tex="x" /> 减去平均值，除以标准差。得到的数 <M tex="z" /> 表示高出平均值几个标准差，低于平均值就取负数。这样的换算叫<strong>标准化</strong>（standardization）。</p>
      <Eq tex="z=\frac{x-\mu}{\sigma}" />
      <p>看 F 那天的 9 袋。下面两条数轴用不同单位描述同一批面包，中心都是平均值，色条长一个标准差。看 F 离中心有几个色条那么远。</p>
      <UnitCheck />
      <Eq tex="\begin{aligned}z_F&=\frac{9-5}{\sqrt{40/6}}\approx1.55\\&=\frac{36-20}{4\sqrt{40/6}}\end{aligned}" />
      <p>按个记，分子从 4 变成 16，分母也乘 4，结果一点没变。今天的 8 袋同样用这把尺，算出来约为 1.16。咖啡要另算自己的均值和标准差。两列都换好，再算距离，按袋还是按个就不会影响排名了。</p>
      <p>如果一列每天都一样，标准差为零，没法除，先去掉这列。均值和标准差也只从训练记录算一次。把验证日的销量拿来定刻度，就让未来的数据提前影响了规则，这叫<strong>数据泄漏</strong>（data leakage）。至于咖啡和面包究竟谁更能预报忙闲，还得用留出的日子比较。</p>

      <h2>能不能每天只做一次判断？</h2>
      <p>等存了十年的账本，每天从头比一遍有点费劲。回到按袋、按壶的表，把两列相加看看。前三天的和最多是 8，后三天最少是 12。</p>
      <p>那就以 9 为界，超过 9 就加人。六天全对。换成 10 或 11 也全对。要是明天的记录可能差一点，你会把分界线放在哪里？</p>
      <p>还是横轴面包 <M tex="x" />、纵轴咖啡 <M tex="y" />。圆点不用加人，菱形要加人。先把三个候选位置叠在同一张图上。从左下到右上，三条平行线依次对应总数 9、10、11。虚线把面包一袋算成两分，咖啡仍算一分，分界设在 15。所有线都从两组点之间穿过去，哪条线最经得住读数波动？</p>
      <CandidateCuts />
      <p>现在单独看中间那一条。把两列相加等于 10 的位置连起来，就是下一张图的实线。要把一个点推到这条线上，走哪条路最短？</p>
      <p>从点垂直走到直线就行。落脚的地方叫<strong>垂足</strong>，图中用小直角标出来。最短的那一段，决定分界线两边能各留多少空，这段距离叫<strong>间隔</strong>（margin）。以实线为中心，向两边各铺一个间隔，就得到两条虚线之间的色带。</p>
      <p>先看居中那组，沿 C 出发的短线走到实线，再走到另一边。整条带子的宽度是单边间隔的几倍？把线平移到 9 或 11，再点「旋转一下」，盯住最短的垂线。</p>
      <MarginLab />
      <p>回到 10。C 在 (5,3)，往右一格、往上一格，正好到 (6,4)。这条路与分界线垂直，所以 C 到线的距离是 <M tex="\sqrt{1^2+1^2}=\sqrt2" />。沿原方向再走一样远就到了 E。单边约 1.414，整条带子约 2.828。</p>
      <p>为什么不直接拿 10 减去 C 的 8？因为向右上方斜走，横纵坐标都在变。设直线写成 <M tex="wx+y=t" />，其中 <M tex="w" /> 是面包的权重，<M tex="t" /> 是分界分数。沿垂线向右走 w、向上走 1，路程是 <M tex="\sqrt{w^2+1}" />，分数增加 <M tex="w^2+1" />。后者除以前者，每走一个单位长度，分数就改变 <M tex="\sqrt{w^2+1}" />。于是点到直线的距离为</p>
      <Eq tex="d=\frac{|wx+y-t|}{\sqrt{w^2+1}}" />
      <p>平移到 9，C 到线只剩 <M tex="1/\sqrt2" />。旋转那组用 <M tex="2x+y=15" />，C 的分数是 13，最近距离成了 <M tex="2/\sqrt5\approx0.894" />。六天依然全对，却更容易被读数的小变化推过界。</p>
      <p>会不会还有更好的角度？把图恢复到「居中 10」。两个空心点是 B、C 的中点 (4,4) 和 D、E 的中点 (6,6)。同侧两个点到一条线的距离，取平均就是中点到线的距离。所以不管线怎么转，只要还能分开两组，这两个中点也得各留出至少一个间隔。</p>
      <p>两点相距 <M tex="2\sqrt2" />，最多装下两份 <M tex="\sqrt2" />。中间那条线刚好做到。两侧虚线分别是 <M tex="x+y=8" /> 和 <M tex="x+y=12" />，它们碰到的 B、C、D、E 叫<strong>支持向量</strong>（support vectors）。要求所有点都分对，再把间隔撑到最大，就是硬间隔的<strong>线性支持向量机</strong>（support vector machine，SVM）。</p>
      <h2>两天销量一模一样，答案却相反呢？</h2>
      <p>加进一条新记录 C′，也是 5 袋面包、3 壶咖啡，却需要加人。横纵轴不变。找找圆点外面套着菱形的地方，想想把线往哪儿挪，才能让它俩分家。</p>
      <MarginDiagram conflict />
      <p>挪到哪里都不行。两个点连坐标都一样。那就允许点挤进带子，甚至分错，但越过要求的距离越多，代价越高。这叫<strong>软间隔</strong>（soft margin）。</p>
      <p>沿用原图，把分界线标成 0，两条虚线标成 −1、+1。这样每个点都有一个分数 <M tex="s=(x+y-10)/2" />。需要加人的答案记为 <M tex="r=+1" />，不用加人记为 <M tex="r=-1" />。分数乘上答案，就能统一用「至少为 1」表示已经站在正确的一边、也留够了距离。</p>
      <Eq tex="\ell=\max(0,1-rs)" />
      <p>这里的 <M tex="\ell" /> 读作小写 L，是这一个点欠了多少。max 取两者中较大者。C 和 C′ 分数都是 −1，可前者一分不欠，后者欠了两分。</p>
      <Eq tex="\ell_C=\max(0,1-1)=0,\quad \ell_{C'}=\max(0,1+1)=2" />
      <p>这就是合页损失（hinge loss）。如果把线挪到这对点上，两个分数都变成 0，各欠 1 分。光顾着挪线，连这两笔账的总和都没变，还可能挤到别的点。</p>
      <p>更一般地，写成 <M tex="s=ax+by-t" />，让两个权重也能变。两条支撑线到中线的距离都是 <M tex="1/\sqrt{a^2+b^2}" />。所以要把带子撑宽，就得让权重平方和变小。把每一分违规的代价记作 <M tex="\rho" />（rho），一起最小化</p>
      <Eq tex="\frac{a^2+b^2}{2}+\rho\sum_i\ell_i" />
      <p>原图中两个权重都是 0.5，第一项是 0.25。加上 C′ 后总共欠 2 分，若每分算 1，总代价就是 2.25。提高单价更看重少违规，也无法让相同输入得到两种不同答案。</p>
      <h2>店长的两句问话，画出来是什么形状？</h2>
      <p>先回到原来的六天。店长问，面包至少 6 袋吗？够了就加人。不够再问咖啡是否至少 6 壶。像这样沿着回答一路走到结论，叫<strong>决策树</strong>（decision tree）。</p>
      <p>先在树上替今天的 8 袋、1 壶走一遍。再看下面同一组点。横轴面包，纵轴咖啡。第一问把右边整片都划给了「加人」，第二问只切左边剩下的一块。色块边缘的实线是树的台阶，虚线是刚才两列相加等于 10 的分界线。</p>
      <StaffingTree />
      <p>今天的加号在台阶右边，第一问就够了。斜线却把它留在下方，因为 <M tex="8+1=9&lt;10" />。看过的六天两套规则都答对了。要辨别谁更靠谱，最值得再找的，就是像今天这样面包多、咖啡少的日子。</p>

      <h2>要是账本上根本没有最后一列呢？</h2>
      <p>刚才我们手上有答案，也就是<strong>标签</strong>（label），可以拿它来教模型做判断。这叫监督学习（supervised learning）。要是老账本只记了销量，谁也不知道当时忙不忙，连投票都没法投。</p>
      <p>不过，店里正想准备两套备货方案。能不能找出两个有代表性的早晨，让每天都能选到一套跟当天销量相近的方案？这件事只看销量就能做，属于无监督学习（unsupervised learning）。</p>
      <p>先拿 A、F 两天的销量当作两套方案，也叫两个中心。每一天选离自己更近的中心，同距就选第一个。这样 A、B、C 分到了第一组。照搬 A 显然有点偏，换成三天的平均值怎么样？括号里的两个数，左边算平均卖出几袋面包，右边算平均卖出几壶咖啡。</p>
      <Eq tex="\left(\frac{1+3+5}{3},\frac{3+5+3}{3}\right)=\left(3,\frac{11}{3}\right)" />
      <p>中心一动，原来分好的组也许就不合适了。那就再分一次组，再算一次平均值。如此反复，就是 <strong>K 均值聚类</strong>（K-means）。这里的 K 是想分几组，近邻里的 k 是票数。</p>
      <p>坐标没变。这次圆点和菱形只表示分组，空心圈是中心。每条线连向当天选中的中心。比较所有连线的长度平方和，越小，说明这两套方案对这六天的销量概括得越好。</p>
      <p>把第 <M tex="i" /> 天到自己选中的中心的距离记作 <M tex="d_i" />，所有天的平方距离相加得到代价 <M tex="J" />。例如 A、F 作中心时，B 到 A 横竖各差 2，贡献 8。</p>
      <Eq tex="J=\sum_i d_i^2=0+8+16+16+8+0=48" />
      <Clusters />
      <p>从 A、F 出发，平方和从 48 降到了约 21.33。从 A、B 出发却停在 32。怎么不继续降了？A 自己就是一组，组内平均值刚好是它自己。其他五天也各自更靠近第二个中心。再重复多少次，分组和中心都不会动了。</p>
      <p>固定分组时，平均值让平方和最小。固定中心时，选最近的那个也让平方和最小。每一步都很合理，合起来却可能错过更好的分法。所以实际做时常换几个起点，留下平方和较小的一次。</p>

      <h2>只许存一个数，怎么把两列销量尽量还原出来？</h2>
      <p>还有个办法。每天只记一个数，用它在一条事先约好的直线上定位，读出这个位置的两个坐标，当作两列销量的近似值。</p>
      <p>六天的平均销量是 (5, 5)。先过它画一条水平线。记下面包销量，咖啡一律猜 5 壶。C 和 D 就都变成了 (5, 5)，明明相差 4 壶，却再也分不出来。</p>
      <p>试着把线转一转。每个实心点向直线作垂线，垂足就是线上离它最近的点，叫作<strong>投影</strong>（projection）。只要记住垂足从中心沿线走了多远、往哪边走，就能把它找回来。</p>
      <p>横纵轴依旧是面包和咖啡。空心点是还原结果，虚线是丢掉的距离。我们把这些距离的平方加起来，就得到还原误差。线往右走 1 格要升几格，就说斜率是几，负数表示往下走。先猜猜斜率从 0 换到 0.5，误差会变大还是变小？图里的保留比例表示原来六个点散开的程度还有多少留在线上，待会儿一起算。</p>
      <Compression />
      <p>斜率取 0.5，只损失了 8。为什么图里说保留了 85.7%？把每一天连到中心，再画出刚才的垂足，恰好拼成直角三角形。勾股定理又派上了用场。</p>
      <Eq tex="\underbrace{56}_{\text{总量}}=\underbrace{48}_{\text{沿线}}+\underbrace{8}_{\text{垂直}}" />
      <p>这里的 56 是原来六个点到中心的距离平方和，48 是投影后六个点到中心的距离平方和。用 48 除以 56 就得到保留的比例。沿线的平方和除以 6，得到的就是沿线的方差（variance）。同样地，原来的 56 除以 6 是两列的方差之和。</p>
      <p>让垂直方向损失最小，也就让沿线的方差最大。找出这样一个方向，用它把两列压成一列，就是<strong>主成分分析</strong>（principal component analysis，PCA）在这里做的事。</p>
      <p>误差只有 8，还能更低吗？把刚才的几何关系写下来，就能判断。</p>
      <p>把斜率记作 <M tex="t" />，还原误差记作 <M tex="E(t)" />。用 <M tex="i" /> 给六天编号，<M tex="x_i" /> 和 <M tex="y_i" /> 是第 i 天的面包袋数和咖啡壶数。下标的作用和刚才的 C、E 一样。</p>
      <p>先算一天。过中心的直线从 5 壶出发，横向走了 <M tex="x_i-5" /> 格，就要升高 <M tex="t(x_i-5)" /> 格。实测和这条线的竖直差，除以 <M tex="\sqrt{1+t^2}" /> 就是带正负号的垂直距离。平方后正负号不再重要。</p>
      <p><M tex="\sum_i" /> 读作「对 i 求和」，这个求和号来自大写希腊字母 Sigma（西格玛）。把后面那一项按六天各算一遍，再加起来。</p>
        <Eq tex="E(t)=\sum_i\frac{[y_i-5-t(x_i-5)]^2}{1+t^2}" />
      <p>把表中的六对数代进去，展开分子，再配成平方，就能读出下界。</p>
        <Eq tex="E(t)=8+\frac{8(2t-1)^2}{1+t^2}" />
        <p>第二项不可能小于零，恰好在斜率为 0.5 时消失。还有一条竖线没算进去，它把面包销量全猜成 5，误差是 40。</p>
      <p>别忘了，PCA 从头到尾都没看过加不加人的标签。假如决定忙不忙的恰好是销量里那一点很小的差异，哪怕保留了 99% 的方差，也可能刚好把它丢了。</p>
      <blockquote>The nearest neighbor depends on how we measure distance.<br />这里的 measure 是动词。换一种度量距离的方式，最近的邻居就可能换人。</blockquote>
      <Summary groups={[
        ["距离与尺度", [
          ["近邻分类","找到离新样本最近的 $k$ 条带标签记录，让它们投票。$k$ 小时一个异常点就能改变答案，$k$ 太大时局部差别会被淹没。","K-nearest neighbors (KNN)"],
          ["欧氏距离","两点的直线距离满足 $d^2=(\\Delta x)^2+(\\Delta y)^2$。只比较远近可以省去开方。某一列的数字放大四倍，它对平方距离的贡献会放大十六倍。","Euclidean distance"],
          ["均值、方差与标准差","均值 $\\mu$ 是一列数的平均。各项偏离均值的平方再平均，得到方差 $\\sigma^2$。开方得到标准差 $\\sigma$，单位与原数据相同。","Mean · Variance · Standard deviation"],
          ["标准化","$z=(x-\\mu)/\\sigma$ 表示离均值几个标准差。仅用训练集估计这两个量，换单位时分子分母同步缩放。常数列的标准差为零，不能直接除。","Standardization"]
        ]],
        ["有标签时怎样划界", [
          ["线性决策边界","用 $s=ax+by-t$ 的正负分两类。$s=0$ 是分界线，改 $t$ 使线平移，改变权重比例会旋转它。点到线的垂距是 $\\lvert s\\rvert/\\sqrt{a^2+b^2}$。","Linear decision boundary"],
          ["支持向量与硬间隔","要求全分对，再让最近点到边界的距离尽量大。贴住两侧支撑线的点叫支持向量。居中时单边间隔是两条支撑线间全宽的一半。","Support vector machine (SVM) · Hard margin"],
          ["软间隔与合页损失","同一输入有相反标签时无法全分对。令标签 $r=\\pm1$，把支撑线定为分数 $\\pm1$，每点付 $\\max(0,1-rs)$。判对但太近也会付代价。","Soft margin · Hinge loss"],
          ["间隔与违规的权衡","软间隔目标把权重平方和的一半与违规总量相加。违规项的系数越大，模型越不愿容忍违规，可能为此缩窄间隔。","Margin penalty"],
          ["决策树与叶子","每一步按一列的阈值分支，到叶子给答案。多个横切和竖切拼出台阶边界。即使旧数据全判对，也可能和斜线对新点给出相反判断。","Decision tree · Leaf"]
        ]],
        ["没有标签时怎样找结构", [
          ["无监督学习与聚类","没有目标标签时，仍可按相似程度给样本分组。分出的簇取决于距离和输入特征，未必对应真正想预测的类别。","Unsupervised learning · Clustering"],
          ["K 均值与簇内平方和","先定 $K$ 个中心，把每点分给最近中心，再用组内平均位置更新中心。目标 $J=\\sum_i d_i^2$ 累加各点到所属中心的距离平方。","K-means · Within-cluster sum of squares (WCSS)"],
          ["迭代与局部最优","固定中心时就近分配最好，固定分组时均值最好，所以两步都不增加代价。停止变化只说明这两步不能再改进，初始中心会影响结果。","Lloyd iteration · Local optimum"],
          ["主成分分析","先减去各列均值，再寻找投影方差最大的方向，叫第一主成分。把点沿这个方向的位置存下来，就能用一个数表示原来的两列。","Principal component analysis (PCA)"],
          ["正交投影与重构误差","垂足是线上离原始样本点最近的位置。总平方和等于沿线保留量加垂直丢失量，所以保留方差最大也就使重构误差最小。方差大未必有利于分类。","Orthogonal projection · Reconstruction error"]
        ]]
      ]} />
    </>
  );
}
