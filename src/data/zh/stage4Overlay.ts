import type { ModuleOverlayMap, StageZhOverlay } from './overlayTypes';

export const STAGE4_ZH: StageZhOverlay = {
  title: '决策制定（RL）与研究方法论',
  duration: '4–6 周',
  summary:
    '以强化学习、GPU Roofline 系统直觉、受控消融设计与论文复现纪律收官基础阶段。',
};

export const STAGE4_MODULES_ZH: ModuleOverlayMap = {
  'm4-1': {
    title: 'MDP、Bellman 方程与价值方法',
    subtitle: '不确定性下的序贯决策、压缩映射收敛、TD 自举与 DQN。',
    estimatedTime: '60 分钟',
    masteryCriteria: {
      explain:
        '解释马尔可夫性质、Bellman 回溯的 Banach $\\gamma$-压缩收敛性，以及 DQN 为何同时需要经验回放缓冲与冻结目标网络。',
      implement:
        '用纯 NumPy 在随机 $4 \\times 4$ GridWorld 上实现同步 Bellman 价值迭代。',
      verify:
        '确认 Bellman 残差 `< 1e-8`、`slip=0.0` 时恰好 `7` 轮收敛，且 $\\gamma$ 从 `0.90` 降至 `0.50` 时 `V_start` 变为负值。',
    },
    transferExercise: {
      title: '奖励塑形不变性（Ng et al., 1999）',
      prompt:
        '假设你将 GridWorld 的单步奖励 $R(s, a, s\')$ 替换为 $R\'(s, a, s\') = R(s, a, s\') + \\gamma \\Phi(s\') - \\Phi(s)$，其中 $\\Phi(s)$ 为任意有界势函数（且 $\\Phi(\\text{terminal}) = 0$）。请从代数上证明最优策略 $\\pi^*$ 严格不变，同时 $V\'^*(s) = V^*(s) - \\Phi(s)$；并将其与在中间步骤直接叠加朴素正奖励的塑形方法进行对比。',
      hints: [
        '对从 $s_0$ 出发的任意轨迹展开裂项求和 $\\sum_k \\gamma^k (\\gamma \\Phi(s_{k+1}) - \\Phi(s_k))$。',
        '注意：在非终止格子上施加朴素正奖励可能诱导智能体永远绕圈以反复刷取塑形分数。',
      ],
      verificationChecklist: [
        '展示了裂项求和抵消了所有中间项 $\\Phi(s_k)$，仅留下 $-\\Phi(s_0)$。',
        '验证了动作价值排序 $Q\'^*(s, a) = Q^*(s, a) - \\Phi(s)$ 不改变 $\\arg\\max_a$。',
        '指出了非势函数奖励加成如何引发奖励劫持（reward hacking）或循环轨迹。',
      ],
      referenceOutline:
        '沿任意轨迹展开，$\\sum_{k=0}^{T-1} \\gamma^k [\\gamma\\Phi(s_{k+1}) - \\Phi(s_k)] = \\gamma^T \\Phi(s_T) - \\Phi(s_0) = -\\Phi(s_0)$（因终止态势函数为零）。因此所有动作价值均平移相同的仅依赖状态的常数 $-\\Phi(s)$，$\\arg\\max_a Q^*(s, a)$ 保持不变。任意朴素正奖励无法裂项抵消，会使智能体通过循环不断刷取无穷回报。',
    },
    keyQuestions: [
      '从延迟、稀疏的奖励中学习，与在 i.i.d. 标注样本上的监督学习有何本质区别？',
      '为何对任意 $\\gamma \\in [0, 1)$ 重复施加 Bellman 最优回溯都能唯一收敛？',
      '为何 DQN 同时需要经验回放缓冲与冻结目标网络来稳定自举更新？',
    ],
    justInTimeMath: [
      '折扣回报：$G_t = \\sum_{k=0}^{\\infty} \\gamma^k r_{t+k}$',
      'Bellman 最优回溯：$V^*(s) = \\max_a \\sum_{s\'} P(s\' \\mid s, a)\\,[R(s, a, s\') + \\gamma V^*(s\')]$',
      '压缩性质：$\\|\\mathcal{T}^* V - \\mathcal{T}^* U\\|_\\infty \\le \\gamma \\|V - U\\|_\\infty$',
    ],
    concepts: {
      'c-mdp-markov': {
        term: '马尔可夫决策过程（MDP）',
        oneLiner:
          '五元组 $(\\mathcal{S}, \\mathcal{A}, P, R, \\gamma)$，给定 $(s_t, a_t)$ 后下一状态转移与更早历史条件独立。',
        explanation:
          '不同于输入彼此独立的监督学习，MDP 中的动作会直接改变未来状态与奖励分布。马尔可夫性质保证了 $s_t$ 已总结预测 $s_{t+1}$ 与 $r_t$ 所需的全部历史信息，从而支持递归规划与学习。',
        whyItMatters:
          '所有 RL 环境——从机器人控制到多轮工具调用与推理采样——本质上都归结为定义恰当的状态、动作与奖励元组。',
      },
      'c-bellman': {
        term: 'Bellman 最优方程',
        oneLiner: '将最优长期价值拆解为即时奖励与最优下一状态的折扣价值之和。',
        explanation:
          'Bellman 回溯无需展开指数级分叉的全部轨迹，只需在相邻状态之间强制执行一步自洽。由于未来项被 $\\gamma < 1$ 收缩，重复扫描构成压缩映射，从任意初值出发都会唯一收敛到 $V^*$。',
        whyItMatters:
          '它是动态规划、Q-learning、DQN 以及 actor-critic 价值估计器背后的核心递归恒等式。',
      },
      'c-td': {
        term: '自举（TD 误差）',
        oneLiner:
          '用 $r_t + \\gamma V(s_{t+1})$ 更新当前价值估计，而无需等到回合结束。',
        explanation:
          '时序差分（TD）学习用来自不完美下一状态估计的轻微偏差，换取大幅降低的方差与在线更新能力。当自举、函数近似与离策略（off-policy）数据三者叠加时，若不加以稳定，便会触发臭名昭著的“致命三元组（deadly triad）”失稳现象。',
        whyItMatters:
          '解释了为何经验回放缓冲、目标网络与双 Q 估计在现代离策略 RL 中依然不可或缺。',
      },
      'c-explore': {
        term: '探索与利用权衡',
        oneLiner:
          '在已知能带来回报的动作与可能解锁更高收益的不确定动作之间取得平衡。',
        explanation:
          '纯贪心智能体可能锁定最先发现的平庸回路，而错过藏在短期惩罚之后的更优路径。受控随机性（$\\varepsilon$-greedy、熵奖励或乐观初始化）以可控代价换取逼近全局最优所需的信息。',
        whyItMatters:
          '与推理模型 RL 后训练中的熵坍缩及生成多样性丧失直接对应。',
      },
    },
    resources: {
      'r-4-1-silver': {
        duration: '90 分钟',
        why: '对马尔可夫奖励过程、Bellman 期望方程与最优价值回溯推导最清晰的经典讲座。',
        exactLocation: '10:00 – 48:00（Bellman 方程与最优性）',
      },
      'r-4-1-sutton': {
        duration: '30 分钟',
        why: '以历久弥新的清晰度讲解动态规划、回溯图与价值迭代的奠基性教材。',
        exactLocation: '第 3 章（有限 MDP）与第 4.4 节（价值迭代）',
        quote:
          'Bellman 最优方程将最优决策的价值分解为即时奖励与最优后续过程的折扣期望价值之和。',
        sourceLabel: 'Sutton & Barto（第 2 版）第 3.6 节意译摘要',
        figureCaption:
          '重绘回溯图：状态 $s$ 在候选动作 $a_1, a_2$ 上取最大值，每个动作按转移概率 $P(s\' \\mid s, a)$ 对随机下一状态 $s\'$ 加权平均。',
        provenanceNote: '根据 Sutton & Barto（第 2 版）第 3.6 节概念重绘。',
      },
      'r-4-1-dqn': {
        duration: '20 分钟',
        why: '里程碑式论文，通过经验回放将表格型 Bellman 最优更新推广到从原始像素学习的深度卷积 Q-learning 网络。',
        exactLocation: '第 4 节（深度强化学习与 Algorithm 1）',
      },
    },
    codeExercise: {
      title: '$4 \\times 4$ GridWorld 上的精确 Bellman 价值迭代',
      goal: '用 NumPy 实现同步价值迭代，验证收敛至 Bellman 残差 $< 10^{-8}$，并量化折扣因子 $\\gamma$ 与滑移噪声如何重塑 $V^*(s_0)$。',
      problemStatement: [
        '求解经典的随机 $4 \\times 4$ GridWorld：$(1, 1)$ 处为墙壁，$(0, 3)$ 处为 $+1.0$ 终点，$(1, 3)$ 处为 $-1.0$ 危险区，每次进入非终止格子获得步罚 $-0.04$。',
        '每个预期动作以概率 $1 - p_{\\text{slip}}$ 成功执行，并以各 $p_{\\text{slip}}/2$ 的概率向垂直左右滑移。撞墙或越界时智能体停留在原地。',
      ],
      paramDescriptions: {
        gamma: '折扣因子 $\\gamma \\in [0, 1)$，决定未来价值的权重。',
        slip: '总的垂直滑移概率 $p_{\\text{slip}} \\in [0, 1]$。',
        tol: '基于 $\\|V_{k+1} - V_k\\|_\\infty$ 的收敛阈值（默认 `1e-10`）。',
        max_iters: 'Bellman 扫描的安全迭代上限（默认 `1000`）。',
      },
      returns:
        '返回三元组 `(V, policy, iters)`：浮点数组 `V (4, 4)`、整型贪心策略 `policy (4, 4)`（`0=上, 1=右, 2=下, 3=左`，墙壁/终止态为 `-1`）以及扫描轮数 `iters`。',
      requirements: [
        '保持终止格 `(0, 3)`、`(1, 3)` 与墙壁 `(1, 1)` 的价值固定为 `0.0`，策略固定为 `-1`。',
        '进入 `(0, 3)` 奖励 `+1.0`，进入 `(1, 3)` 奖励 `-1.0`，其余情况为 `-0.04`，且终止下一状态不做自举。',
        '每轮扫描同步写入全新的 `V_new` 数组，一旦 `max_delta < tol` 立即停止。',
        '收敛后使用最终 `V` 提取贪心策略 `np.argmax(q_vals)`。',
      ],
      edgeCases: [
        '当 `slip=0.0` 时，确定性最短路径价值在 $4 \\times 4$ 网格上应恰好只需 $7$ 轮收敛。',
        '将 $\\gamma$ 从 `0.90` 降至 `0.50` 会大幅压缩折扣后的终点奖励，使累积 `-0.04` 步罚导致 `V[3, 0]` 变为严格负值。',
        '跳过 `prob == 0.0` 的转移，避免在确定性运行中执行无效计算。',
      ],
      researchExtension:
        '测试 $\\text{slip} = 0.4$ 并对比步罚 `-0.01` 与 `-0.20`。绘制收敛至 $10^{-10}$ 所需迭代次数随 $\\gamma \\in [0.5, 0.99]$ 的变化曲线，从经验上验证其按 $\\frac{1}{1 - \\gamma}$ 变慢。',
    },
  },

  'm4-2': {
    title: '策略梯度、Actor-Critic 与 PPO',
    subtitle: '对数导数优化、基线方差缩减、GAE 偏差-方差控制与裁剪代理目标。',
    estimatedTime: '65 分钟',
    masteryCriteria: {
      explain:
        '证明为何仅依赖状态的基线不引入偏差，明确 GAE $\\lambda=1$ 仅在完整（非截断）回合上恢复无偏蒙特卡洛优势，并解释 PPO 的悲观裁剪平台。',
      implement:
        '用纯 NumPy 实现遵守终止掩码的反向 `compute_gae` 与对数空间 `ppo_clip_loss`。',
      verify:
        '确认 `lam=0` 精确等价 TD($0$)、`lam=1` 精确恢复蒙特卡洛回报、`dones[t]=1` 切断自举，以及 $A > 0$ 与 $A < 0$ 两侧均出现平坦裁剪平台。',
    },
    transferExercise: {
      title: '区分真实终止与时间上限截断',
      prompt:
        '假设环境仅仅因为达到 500 步时钟上限而截断回合（`truncated = True`，`terminated = False`），并非智能体到达终点或失败。请从数学上说明若将两者合并为 `dones[t] = 1.0` 会给 `compute_gae` 引入何种偏差，并写出正确处理截断的一步残差 $\\delta_t$。',
      hints: [
        '在真实终止态，未来回报确为 $0$；而在时间上限截断处，MDP 仍会从 $s_{t+1}$ 继续演化。',
        '将 `terminated`（禁止自举）与 `truncated`（仍自举 $\\gamma V(s_{t+1})$，但阻断 GAE 递推跨回合缓冲区泄漏）分离开来。',
      ],
      verificationChecklist: [
        '解释了在任意截断处将 $\\gamma V(s_{t+1})$ 清零为何会惩罚存活到第 500 步的行为。',
        '正确写出 $\\delta_t = r_t + \\gamma V(s_{t+1})(1 - \\text{terminated}_t) - V(s_t)$。',
        '保留递推截断 `(1 - max(terminated_t, truncated_t))`，防止下一回合的优势值反向渗入当前回合。',
      ],
      referenceOutline:
        '使用 `done = terminated or truncated` 会错误地把第 500 步之后的真实延续价值设为零，在时间上限附近注入严重负偏差。正确做法是在 $\\delta_t$ 中用 `(1 - terminated[t])` 控制自举，同时在反向 GAE 累积中用 `(1 - episode_end[t])` 切断递推，避免下一个重置回合反向泄漏。',
    },
    keyQuestions: [
      '当奖励整体正平移时，为何朴素 REINFORCE 会遭遇灾难性的梯度方差？',
      '广义优势估计（GAE）如何在 TD($0$) 与蒙特卡洛之间平滑插值？',
      'PPO 的悲观裁剪如何在多轮更新中防止破坏性的策略坍缩？',
    ],
    justInTimeMath: [
      '对数导数技巧：$\\nabla_\\theta \\mathbb{E}[R] = \\mathbb{E}\\bigl[\\nabla_\\theta \\log \\pi_\\theta(a \\mid s)\\,A(s, a)\\bigr]$',
      'GAE 递推：$\\hat{A}_t = \\delta_t + \\gamma \\lambda (1 - d_t) \\hat{A}_{t+1}$',
      '裁剪代理目标：$L^{\\text{CLIP}} = \\mathbb{E}\\bigl[\\min(r_t \\hat{A}_t,\\, \\operatorname{clip}(r_t, 1-\\varepsilon, 1+\\varepsilon)\\hat{A}_t)\\bigr]$',
    ],
    concepts: {
      'c-policy-grad': {
        term: '策略梯度（REINFORCE）',
        oneLiner: '按采样动作获得的回报比例提升其对数概率。',
        explanation:
          '由于环境动力学与奖励函数通常是不可微的黑盒，对数导数恒等式将期望回报的微分转化为评分函数期望，用轨迹反馈对 $\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)$ 加权。',
        whyItMatters:
          '直接构成 RLHF、PPO 以及基于可验证奖励的大模型推理训练的优化骨架。',
      },
      'c-advantage': {
        term: '优势函数与方差基线',
        oneLiner: '衡量某动作相对于状态期望价值 $V(s)$ 好多少。',
        explanation:
          '减去任何仅依赖状态的基线 $b(s)$ 都不会引入偏差，因为 $\\mathbb{E}_{a \\sim \\pi}[\\nabla_\\theta \\log \\pi(a \\mid s)\\,b(s)] = 0$。但将反馈中心化到 $V(s)$ 附近能消除常数奖励偏移引发的巨幅 $O(R_0^2)$ 方差飙升。',
        whyItMatters:
          '解释了为何学习式价值评论家（PPO）与组内均值中心化（GRPO）都能显著稳定策略梯度。',
      },
      'c-gae': {
        term: '广义优势估计（GAE）',
        oneLiner: '用衰减系数 $\\lambda \\in [0, 1]$ 对 $k$ 步 TD 残差做指数加权平均，以权衡偏差与方差。',
        explanation:
          '设定 $\\lambda = 0$ 得到一步 TD 误差（低方差、存在评论家偏差）；设定 $\\lambda = 1$ 得到完整蒙特卡洛回报减去 $V(s_t)$（在完整非截断回合上无偏，但高方差）。实践中 $\\lambda = 0.95$ 左右在连续控制与 RLHF 中取得了良好平衡。',
        whyItMatters:
          '几乎所有现代同策略（on-policy）RL 流程都将其作为默认优势估计器。',
      },
      'c-ppo-clip': {
        term: 'PPO 裁剪代理目标',
        oneLiner:
          '通过悲观最小值将重要性比率 $r_t = \\pi_{\\text{new}} / \\pi_{\\text{old}}$ 限制在 $[1 - \\varepsilon, 1 + \\varepsilon]$ 内。',
        explanation:
          '由于 RL 策略会自行生成未来的训练分布，单次过大的更新就可能导致性能不可逆坍缩。取 $\\min(r_t \\hat{A}_t, \\operatorname{clip}(r_t, 1-\\varepsilon, 1+\\varepsilon)\\hat{A}_t)$ 可以在策略偏离信赖域后消除继续推动它的梯度激励。',
        whyItMatters:
          '仅用一阶 SGD/AdamW 就达到了接近二阶 TRPO 的稳定性，广泛支撑机器人控制、游戏与对齐训练。',
      },
    },
    resources: {
      'r-4-2-ppo': {
        duration: '20 分钟',
        why: '提出精确裁剪代理目标，仅用简单一阶优化即可支持稳定的多轮小批量更新。',
        exactLocation: '第 3 节（裁剪代理目标）与图 1',
        quote:
          '最终目标取裁剪目标与未裁剪目标的最小值，构成悲观下界，惩罚概率比偏离 1 过远的更新。',
        sourceLabel: 'Schulman et al. (2017) 第 3 节意译摘要',
        figureCaption:
          '图 1 概念重绘：正优势在 $r_t = 1 + \\varepsilon$ 上方趋于平坦，负优势在 $r_t = 1 - \\varepsilon$ 下方趋于平坦。',
        provenanceNote: '根据 Schulman et al. (2017) 图 1 概念重绘。',
      },
      'r-4-2-gae': {
        duration: '20 分钟',
        why: '清晰的数学推导，通过单一旋钮 $\\lambda$ 统一 TD($0$)、$n$ 步回报与蒙特卡洛优势估计。',
        exactLocation: '第 3 节（优势函数估计，式 11–16）',
      },
      'r-4-2-spinup': {
        duration: '30 分钟',
        why: '极清晰的对照推导，涵盖 Vanilla Policy Gradient、基线无偏证明与参考 PyTorch PPO 实现。',
        exactLocation: '第 2 部分（策略优化）与 PPO 文档',
      },
    },
    codeExercise: {
      title: '用 NumPy 实现精确 GAE 与 PPO 裁剪代理损失',
      goal: '实现遵守回合终止掩码的反向 GAE 递推与精确 PPO 裁剪最小化损失，验证 TD($0$)、蒙特卡洛以及零梯度裁剪平台。',
      problemStatement: [
        '用纯 NumPy 构建现代 PPO 的两个核心数学内核：`compute_gae`（将包含奖励、评论家价值和终止标记的 rollout 缓冲区转换为优势与价值目标）和 `ppo_clip_loss`（计算取负的裁剪代理损失与激活裁剪比例）。',
        '从解析上验证回合边界（`dones[t] = 1.0`）能干净地切断自举，`lam = 0.0` 恢复精确一步 TD 误差，`lam = 1.0` 恢复蒙特卡洛回报，且将比率推至 $[1 - \\varepsilon, 1 + \\varepsilon]$ 之外时代理目标完全变平。',
      ],
      paramDescriptions: {
        'rewards, values, dones':
          '长度为 `(T,)` 的 rollout 数组，分别表示单步奖励 $r_t$、评论家估计 $V(s_t)$ 和终止标记 $d_t \\in \\{0, 1\\}$。',
        next_value: '紧接 rollout 最后一步之后的自举评论家价值 $V(s_T)$。',
        'logp_new, logp_old':
          '传入 `ppo_clip_loss(logp_new, logp_old, advantages, clip_eps=0.2)` 的动作对数概率。',
        clip_eps: '信赖域半径 $\\varepsilon > 0$（默认 `0.2`）。',
      },
      returns:
        '`compute_gae` 返回形状为 `(T,)` 的浮点数组 `(advantages, returns)`；`ppo_clip_loss` 返回 Python 浮点数 `(loss, clip_frac)`。',
      requirements: [
        '从 `t = T - 1` 反向遍历至 `0`，计算 `mask = 1.0 - dones[t]` 以免终止步从下一回合自举。',
        '计算评论家回归目标 `returns = advantages + values`。',
        '在 `ppo_clip_loss` 中于对数空间计算 `ratio = np.exp(logp_new - logp_old)` 以保障数值稳定性。',
        '对最小代理目标均值取负以适配标准梯度下降最小化，并计算 `clip_frac = mean(|ratio - 1| > clip_eps)`。',
      ],
      edgeCases: [
        '在 `dones[t] = 1.0` 处，无论 `gamma`、`lam` 或 `next_value` 取何值，`advantages[t]` 都必须精确等于 `rewards[t] - values[t]`。',
        '当 `advantages > 0` 且 `ratio > 1 + clip_eps` 时，继续增大 `logp_new` 必须使 `loss` 严格保持不变（零梯度平台）。',
        '当 `advantages < 0` 且 `ratio < 1 - clip_eps` 时，继续减小 `logp_new` 同样必须使 `loss` 保持不变。',
      ],
      researchExtension:
        '加入优势标准化 `(adv - adv.mean()) / (adv.std() + 1e-8)`，并在同一批 rollout 的多轮 SGD 更新中跟踪近似 KL 散度 `mean((ratio - 1) - log(ratio))` 以观察早停触发时机。',
    },
  },

  'm4-3': {
    title: '系统感知的研究素养',
    subtitle: 'Roofline 直觉、BF16 混合精度、VRAM 显存核算与分块在线 softmax（FlashAttention）。',
    estimatedTime: '55 分钟',
    masteryCriteria: {
      explain:
        '相对于 GPU Roofline 脊点对 prefill、decode、朴素注意力与 FlashAttention 进行分类，并估算 BF16 AdamW 静态 VRAM（$16P$ 字节）。',
      implement:
        '用纯 NumPy 编写 `tiled_online_attention`，利用动态维护的 $(m_i, \\ell_i)$ 在线 softmax 缩放，全程不分配 $N_q \\times N_{kv}$ 矩阵。',
      verify:
        '在不可整除分块尾部与 `50x` 极端 logit 尺度下，与朴素精确注意力的误差均在 `1e-12` 以内。',
    },
    transferExercise: {
      title: '估算 H100 上解码阶段的算术强度',
      prompt:
        '对于 8B 稠密 BF16 模型的单批次自回归解码（$B = 1$），生成 1 个 token 大约执行 $2P$ FLOPs，同时需从 HBM 读取一次全部 $2P$ 字节权重。请计算该算子的算术强度 $I$，与 H100 SXM 脊点（$\\approx 295\\text{ FLOP/B}$）对比，并计算忽略 KV 缓存时解码从 HBM 受限转向算力受限的最大批大小 $B^*$。',
      hints: [
        '批大小为 $B$ 时，权重仍只读取一次（$2P$ 字节），而 FLOPs 线性扩展为 $2 B P$。',
        '令 $I(B) = B \\approx I^* = 295$。',
      ],
      verificationChecklist: [
        '计算出 $I(1) = 1\\text{ FLOP/B}$（比 H100 脊点低近 $300\\times$）。',
        '解释了为何连续批处理（continuous batching）能显著提升硬件利用率而不拖慢单次权重读取。',
        '指出了 KV 缓存读取会增加 $O(B \\cdot L)$ 的 HBM 流量，在长上下文下压低实际算力天花板。',
      ],
      referenceOutline:
        '当 $B = 1$ 时，$I = 2P / 2P = 1\\text{ FLOP/B}$，因 HBM 带宽限制吞吐，仅利用不到 $0.4\\%$ 的 H100 Tensor Core 峰值算力。将 $B$ 条序列合批可让 $B$ 个 token 共享同一次权重读取，使 $I \\approx B\\text{ FLOP/B}$，直至 $B^* \\approx 295$（未计入不断增长的 KV 缓存读取）。',
    },
    keyQuestions: [
      '为何 FLOPs 更少的算法在现代 GPU 上反而可能跑得更慢？',
      '如何在参数、梯度、AdamW 状态与激活值之间快速估算训练 VRAM？',
      'FlashAttention 如何在不做 softmax 近似的前提下消除 $O(N^2)$ 的 HBM 读写？',
    ],
    justInTimeMath: [
      '算术强度：$I = \\text{FLOPs} / \\text{Byte}$ 对比脊点 $I^* = P_{\\text{peak}} / \\text{BW}$',
      '在线 softmax 缩放：$\\ell_{\\text{new}} = e^{m_i - m_{\\text{new}}} \\ell_i + \\sum_k e^{S_{ik} - m_{\\text{new}}}$',
      'BF16 AdamW 静态显存：$2 + 2 + 12 = 16$ 字节/参数',
    ],
    concepts: {
      'c-roofline': {
        term: 'Roofline 屋顶线模型',
        oneLiner:
          '将算子的算术强度（$\\text{FLOPs}/\\text{Byte}$）与 GPU 脊点 $P_{\\text{peak}} / \\text{BW}$ 进行对比。',
        explanation:
          '现代 Tensor Core 执行矩阵乘的速度比 HBM 搬运字节快数百倍。大尺寸 prefill 矩阵乘位于脊点右侧（算力受限）；归一化、逐元素算子与单 token 解码远在脊点左侧（显存带宽受限）。',
        whyItMatters:
          '避免盲目削减 FLOPs，结果因为算子卡在 HBM 带宽瓶颈而导致真实挂钟延迟纹丝不动。',
      },
      'c-flashattn': {
        term: 'FlashAttention（IO 感知分块）',
        oneLiner:
          '在片上 SRAM 分块内利用在线 softmax 缩放计算精确注意力，避免 $N \\times N$ HBM 流量。',
        explanation:
          '朴素注意力在矩阵乘与 softmax 之间会将完整的 $N \\times N$ logit 和概率矩阵写回慢速 HBM。FlashAttention 在 SRAM 中遍历 $(K_j, V_j)$ 分块，维护动态最大值 $m_i$ 与归一化因子 $\\ell_i$，将 HBM IO 从 $O(N^2)$ 降至 $O(N)$。',
        whyItMatters:
          '教科书级示范：算法与硬件协同设计可以在零数学近似的前提下解锁长上下文。',
      },
      'c-bf16': {
        term: 'BF16 混合精度训练',
        oneLiner: '16 位浮点格式保留了 FP32 的 8 位指数范围，无需动态损失缩放即可避免溢出。',
        explanation:
          '从 FP32 减半至 BF16 可将有效显存带宽与 Tensor Core 吞吐翻倍，同时在深度 Transformer 训练中维持完整动态范围。主权重与 AdamW 动量仍保留 FP32 以免丢失微小更新累加精度。',
        whyItMatters:
          '在有限 GPU 显存与算力预算下跑通现实研究实验的必备默认配置。',
      },
      'c-vram-budget': {
        term: 'VRAM 静态状态与激活核算',
        oneLiner: '静态 AdamW 状态按 $16P$ 字节扩展，而激活值与 KV 缓存随 $B \\cdot L \\cdot d$ 线性增长。',
        explanation:
          '一个 $7\\text{B}$ 参数模型做 BF16 推理仅需 $14\\text{ GB}$ 存放权重，但在 BF16 AdamW 训练中仅静态状态就要消耗 $\\approx 112\\text{ GB}$——这还未计入激活值、梯度或 CUDA 工作区缓冲区。',
        whyItMatters:
          '让你在租用集群或修改架构之前，花 10 秒钟就能在纸上预判 OOM 崩溃。',
      },
    },
    resources: {
      'r-4-3-flash': {
        duration: '20 分钟',
        why: '教会研究者剖析 GPU 存储层级（HBM 与 SRAM），而不是只盯着抽象的 FLOP 计数。',
        exactLocation: '第 2 节与 Algorithm 1（分块与在线 softmax）',
        quote:
          '通过将 Q、K、V 分块放入高速片上 SRAM 并在线跟踪 softmax 归一化统计量，精确注意力完全避免了在 HBM 中物化 $N \\times N$ 矩阵。',
        sourceLabel: 'Dao et al. (2022) 第 2–3 节意译摘要',
        figureCaption:
          '概念重绘：将注意力从受限于 HBM 的朴素执行跨过脊点推向算力受限的 SRAM 分块 FlashAttention。',
        provenanceNote: '根据 Dao et al. (2022) 概念示意重绘；Roofline 仅作说明。',
      },
      'r-4-3-brrr': {
        duration: '25 分钟',
        why: '从第一性原理出发讲解 PyTorch 与 CUDA 中算力、显存带宽与调度开销瓶颈最透彻的直觉文章。',
        exactLocation: '章节：Compute、Memory Bandwidth 与 Operator Fusion',
      },
    },
    codeExercise: {
      title: '分块在线 Softmax 注意力（FlashAttention 风格）',
      goal: '用纯 NumPy 实现精确的分块在线 softmax 注意力，全程不物化 $N_q \\times N_{kv}$ 矩阵，即使在极端 logit 尺度下也与朴素注意力的误差小于 $10^{-12}$。',
      problemStatement: [
        '给定查询矩阵 $Q \\in \\mathbb{R}^{N_q \\times d}$、键矩阵 $K \\in \\mathbb{R}^{N_{kv} \\times d}$ 与值矩阵 $V \\in \\mathbb{R}^{N_{kv} \\times d_v}$，仅通过遍历尺寸为 `(block_q, block_kv)` 的分块来计算精确的缩放点积注意力 $\\operatorname{softmax}(QK^\\top / \\sqrt{d}) V$。',
        '内层循环仅允许计算形状为 `(bq, bkv)` 的局部分数块 `scores`，并在新分块出现更大行最大值时对累加器 `acc` 与归一化因子 `l_i` 执行重缩放。',
      ],
      paramDescriptions: {
        Q: '头维度为 $d$ 的查询矩阵，形状 `(N_q, d)`。',
        K: '与 $Q$ 共享维度 $d$ 的键矩阵，形状 `(N_kv, d)`。',
        V: '输出宽度为 $d_v$ 的值矩阵，形状 `(N_kv, d_v)`。',
        'block_q, block_kv': '控制最大中间分数块 `(block_q, block_kv)` 尺寸的分块大小。',
      },
      returns: '形状为 `(N_q, d_v)` 的输出数组 `out`，与精确缩放点积注意力的误差在 $10^{-12}$ 以内。',
      requirements: [
        '对每个查询分块初始化 `m_i = np.full(bq, -np.inf)`、`l_i = np.zeros(bq)` 与 `acc = np.zeros((bq, d_v))`。',
        '除验证用的 `naive_attention` 外，禁止分配或计算完整的 `(N_q, N_kv)` 矩阵。',
        '通过切片 `Q[i : i + block_q]` 并使用 `bq = q_tile.shape[0]` 自然处理不可整除的分块尾部。',
        '在完成当前查询块对所有键值分块的遍历后，仅执行一次 `acc / l_i[:, None]`。',
      ],
      edgeCases: [
        '不可整除的序列长度，例如 `N_q = 13, N_kv = 17` 搭配 `block_q = 4, block_kv = 5`。',
        '极端 logit 量级（`Q * 50, K * 50`）：减去 `m_new` 可防止 `exp()` 溢出产生 `inf`/`nan`，且 `exp(-inf - m_new) == 0.0` 可干净地完成首个分块初始化。',
        '确认正常输入与极端尺度输入下的 `max_err < 1e-12`。',
      ],
      researchExtension:
        '添加 `causal=True` 标志以跳过最小索引超过查询分块最大索引的任意键分块，实测因果分块跳过如何将 FLOPs 与内层循环次数削减近一半。',
    },
  },

  'm4-4': {
    title: '研究方法论与论文复现',
    subtitle: '受控消融、可证伪假设、配对多种子 Bootstrap 置信区间与规避挑拣偏差。',
    estimatedTime: '50 分钟',
    masteryCriteria: {
      explain:
        '设计包含可证伪预测的单变量受控消融实验，并解释为何选最好种子（best-of-$k$）会大幅抬高零假设假阳性率。',
      implement:
        '用纯 NumPy 实现配对标准误（SE）、向量化百分位 Bootstrap $95\\%$ CI 以及零假设蒙特卡洛挑拣审计。',
      verify:
        '确认零假设 CI 跨过零点而 `best_seed_diff > 1.5`，并验证常数 `+1.5` 偏移时得到 `se=0.0, significant=1.0`。',
    },
    transferExercise: {
      title: '审计真实消融表中的混淆因素',
      prompt:
        '假设某论文声称方法 X 在 3 个种子（`+1.6, +1.5, +1.1`）上将 MMLU 较基线 B 提升了 `+1.4%`，但同时增加了 warmup 步数、修改了批大小，且仅为方法 X 调了学习率。请起草一个紧凑的 3 组对照实验方案，在相同总 GPU 预算下公平隔离方法 X 的真实贡献，并写明你的精确证伪阈值。',
      hints: [
        '将超参数调参预算的公平性与架构本身的优势分离开来。',
        '在实验运行前明确配对种子与算力匹配对比准则。',
      ],
      verificationChecklist: [
        '识别出全部三个混淆因素（warmup、批大小、不对称的 LR 调参预算）。',
        '规定了相同的种子数量、匹配的 FLOPs/token 数以及给予基线 B 同等的调参次数。',
        '在执行前预先定义了明确的配对 Bootstrap CI 证伪规则。',
      ],
      referenceOutline:
        '保持 warmup、批大小、数据顺序与总 token 数完全一致，并赋予基线 B 与方法 X 相同的 LR 搜索预算。在 $n \\ge 5$ 个共享种子上评估配对差值的 $95\\%$ Bootstrap CI；若 CI 包含 $0$ 或低于预注册的实际阈值（如 `+0.5%`），则拒绝“方法 X 提升泛化能力”的声明。',
    },
    keyQuestions: [
      '如何快速锁定真正支撑论文核心主张的那一张消融表？',
      '为何从 $k$ 个种子中挑选最佳结果会让零假设假阳性率飙升至远超 $5\\%$？',
      '如何将一次干净的阴性结果转化为高信噪比的科学进展？',
    ],
    justInTimeMath: [
      '配对差值：$d_i = y_i^{\\text{cand}} - y_i^{\\text{base}}$，抵消共享的数据集难度噪声',
      '标准误：$\\text{SE}(\\bar{d}) = s_d / \\sqrt{n}$',
      'Bootstrap $95\\%$ CI：重采样均值的 $2.5\\%$ 与 $97.5\\%$ 分位数',
    ],
    concepts: {
      'c-ablation': {
        term: '受控消融实验',
        oneLiner: '在固定算力预算、数据顺序与基线调参力度的前提下，每次仅改变单一设计选择。',
        explanation:
          '缺乏严格控制时，报告的增益常常藏着额外参数、更幸运的学习率或更长的训练。优秀的消融同时检验必要性（移除该模块）与充分性（仅将该模块加入干净基线）。',
        whyItMatters:
          '将可复现的科学结论与排行榜噪声及意外混淆因素区分开来。',
      },
      'c-falsifiable': {
        term: '可证伪假设',
        oneLiner: '在实验前明确写下何种具体结果会推翻该想法的定量预测。',
        explanation:
          '模糊的目标只会浪费算力。写下“在 $2\\times$ 长度外推上，将绝对位置编码替换为 RoPE 可在相同 FLOPs 下将困惑度降低 $> 15\\%$”，能让紧凑的先导实验在数小时内验证或证伪该假设。',
        whyItMatters:
          '通过尽早、果断地砍掉弱方向，最大化研究迭代速度。',
      },
      'c-bootstrap-ci': {
        term: '配对 Bootstrap 置信区间（CI）',
        oneLiner: '对配对种子差值 $d_i$ 做非参数重采样，无需正态假设即可量化不确定度。',
        explanation:
          '深度学习与 RL 的得分往往偏斜且样本量小（$n = 3\\text{–}10$ 个种子）。对配对差值有放回重采样能直接暴露区间究竟是排除零点还是仅反映了幸运噪声。',
        whyItMatters:
          '`rliable` 等现代评测工具的核心基石，用于消除单种子发表偏差。',
      },
      'c-3pass': {
        term: '三遍论文阅读法',
        oneLiner:
          '粗读结构（$5$ 分钟）$\\to$ 审视消融图表（$30$ 分钟）$\\to$ 有选择地重搭机制（$2$ 小时）。',
        explanation:
          '绝大多数论文只需第一遍。把第三遍的推导与最小代码复现专门留给奠基性支柱论文以及你当前研究问题的直接竞争工作。',
        whyItMatters:
          '保护注意力，同时培养对瓶颈、假设与失效模式的敏锐研究品味。',
      },
    },
    resources: {
      'r-4-4-schulman-talk': {
        duration: '55 分钟',
        why: '务实的实验手册，系统讲解如何排查静默的 RL Bug、设计快速理智检查基线并信任定量消融。',
        exactLocation: '05:00 – 38:00（调试心智与实验纪律）',
      },
      'r-4-4-rliable': {
        duration: '20 分钟',
        why: '定量证明为何小样本种子点估计极易误导，并提供 Bootstrap CI / IQM 报告标准（`rliable`）。',
        exactLocation: '第 3 节（统计悬崖）与第 4 节（区间估计）',
        quote:
          '在少数种子上报告点估计或最佳运行掩盖了巨大的统计不确定度；分层 Bootstrap 置信区间能让对比更加可靠。',
        sourceLabel: 'Agarwal et al. (NeurIPS 2021) 意译摘要',
        figureCaption:
          '概念重绘：单个挑拣种子（`+1.60`）制造了进步的假象，而诚实的多种子 $95\\%$ CI 能将噪声（跨过 $0$）与稳健增益清晰区分。',
        provenanceNote: '根据 Agarwal et al. (NeurIPS 2021) 概念示意重绘；CI 仅作说明。',
      },
      'r-4-4-karpathy': {
        duration: '15 分钟',
        why: '历久弥新的实战检查清单：检查数据、验证初始化损失、过拟合极小批量以及系统化正则化。',
        exactLocation: '全文（第 1–6 步）',
      },
    },
    codeExercise: {
      title: '配对多种子 CI、Bootstrap 与挑拣偏差审计',
      goal: '实现配对均值 $\\pm$ SE、百分位 Bootstrap $95\\%$ CI 以及零假设蒙特卡洛审计，展示选 8 种子最佳结果（best-of-8）如何将假阳性率从 $1.3\\%$ 放大至 $84.5\\%$。',
      problemStatement: [
        '给定基线与候选方法在相同 $n$ 个随机种子上的配对基准得分，计算配对均值差 $\\bar{d}$、标准误 $\\text{SE}(\\bar{d})$、非参数 Bootstrap $95\\%$ 置信区间，以及具误导性的单最佳种子差值。',
        '随后模拟 $2{,}000$ 次零假设实验（$\\Delta = 0$，$n = 8$ 个种子，$\\sigma = 1.0$），对比报告 `max(diffs) > 0.8` 与对全部 $8$ 个种子取平均 `mean(diffs) > 0.8` 的假阳性率。',
      ],
      paramDescriptions: {
        'baseline, candidate': '在相同随机种子上评估得到的配对指标得分数组。',
        n_boot: 'Bootstrap 重采样次数 $B$（默认 `4000`）。',
        seed: '用于 `np.random.default_rng(seed)` 的确定性随机种子。',
      },
      returns:
        '`paired_summary` 返回包含键 `mean_diff`、`se_diff`、`ci_low`、`ci_high`、`best_seed_diff` 和 `significant` 的字典；`cherry_pick_rates` 返回 `(fp_best, fp_mean)`。',
      requirements: [
        '使用贝塞尔校正 `ddof=1` 并除以 `np.sqrt(n)` 计算样本标准误（当 `n <= 1` 时返回 `0.0`）。',
        '通过 `rng.integers(0, n, size=(n_boot, n))` 向量化抽取 Bootstrap 索引，并计算 `[2.5, 97.5]` 百分位数。',
        '标记 `significant = float(ci_low > 0.0 or ci_high < 0.0)`。',
        '在 `cherry_pick_rates(n_trials=2000, n_seeds=8, sigma=1.0, threshold=0.8, seed=42)` 中从 `N(0, sigma)` 采样形状为 `(n_trials, n_seeds)` 的数组。',
      ],
      edgeCases: [
        '在零假设测试集上，`mean_diff` 恰好为 `0.000` 且 `95% CI` 跨过零点，但 `best_seed_diff` 却高达 `+1.600`——定量揭示单最佳种子标题为何具有欺骗性。',
        '当所有种子上均满足 `candidate = baseline + 1.5` 时，`se_diff` 必须为 `0.0`，`ci_low == ci_high == 1.5` 且 `significant == 1.0`。',
      ],
      researchExtension:
        '实现四分位均值（IQM，仅对排序后居中的 $50\\%$ 差值取平均），并在某个发散种子崩溃至 `-15.0` 时对比它与普通均值的鲁棒性差异。',
    },
  },
};
