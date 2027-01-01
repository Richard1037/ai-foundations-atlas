import type { ModuleMeta } from '../types/curriculum';

export const STAGE4_MODULES: ModuleMeta[] = [
  {
    id: 'm4-1',
    stageId: 'stage-4',
    order: '4.1',
    slug: 'mdps-value-methods',
    title: 'MDPs, Bellman Equations & Value Methods',
    subtitle: 'Sequential decision making under uncertainty, contraction mappings, TD bootstrapping, and DQN.',
    estimatedTime: '60 min',
    status: 'live',
    prerequisites: ['m0-1', 'm1-1'],
    masteryCriteria: {
      explain: 'Explain the Markov property, Banach $\\gamma$-contraction convergence of Bellman backups, and why DQN pairs replay buffers with frozen target networks.',
      verify: 'Confirm Bellman residual `< 1e-8`, exact `7` sweeps at `slip=0.0`, and negative `V_start` when $\\gamma$ drops from `0.90` to `0.50`.',
    },
    transferExercise: {
      title: 'Reward Shaping Invariance (Ng et al., 1999)',
      prompt: 'Suppose you replace GridWorld step reward $R(s, a, s\')$ with $R\'(s, a, s\') = R(s, a, s\') + \\gamma \\Phi(s\') - \\Phi(s)$ for an arbitrary bounded potential function $\\Phi(s)$ (with $\\Phi(\\text{terminal}) = 0$). Show algebraically that the optimal policy $\\pi^*$ stays strictly unchanged while $V\'^*(s) = V^*(s) - \\Phi(s)$. Contrast this with naive positive bonus shaping on intermediate steps.',
      hints: [
        'Telescope $\\sum_k \\gamma^k (\\gamma \\Phi(s_{k+1}) - \\Phi(s_k))$ along any trajectory starting at $s_0$.',
        'Notice naive positive rewards on non-terminal cells can incentivize looping forever to collect shaping points.',
      ],
      verificationChecklist: [
        'Showed telescoping sum cancels all intermediate $\\Phi(s_k)$ terms leaving only $-\\Phi(s_0)$.',
        'Verified optimal action ordering $Q\'^*(s, a) = Q^*(s, a) - \\Phi(s)$ does not change $\\arg\\max_a$.',
        'Identified why non-potential reward bonuses induce reward hacking / cyclic trajectories.',
      ],
      referenceOutline: 'Along any trajectory, $\\sum_{k=0}^{T-1} \\gamma^k [\\gamma\\Phi(s_{k+1}) - \\Phi(s_k)] = \\gamma^T \\Phi(s_T) - \\Phi(s_0) = -\\Phi(s_0)$ since terminal potential is zero. Thus every action-value shifts by the state-only constant $-\\Phi(s)$, leaving $\\arg\\max_a Q^*(s, a)$ invariant. Arbitrary positive bonuses fail to telescope and let agents farm infinite return via loops.',
    },
    keyQuestions: [
      'How does learning from delayed, sparse rewards differ from supervised learning on i.i.d. pairs?',
      'Why does applying the Bellman optimality backup repeatedly converge uniquely for any $\\gamma \\in [0, 1)$?',
      'Why does DQN need both replay buffers and frozen target networks to stabilize bootstrapping?',
    ],
    justInTimeMath: [
      'Discounted return: $G_t = \\sum_{k=0}^{\\infty} \\gamma^k r_{t+k}$',
      'Bellman optimality backup: $V^*(s) = \\max_a \\sum_{s\'} P(s\' \\mid s, a)\\,[R(s, a, s\') + \\gamma V^*(s\')]$',
      'Contraction property: $\\|\\mathcal{T}^* V - \\mathcal{T}^* U\\|_\\infty \\le \\gamma \\|V - U\\|_\\infty$',
    ],
    keyConcepts: [
      {
        id: 'c-mdp-markov',
        term: 'Markov Decision Process (MDP)',
        oneLiner: 'A tuple $(\\mathcal{S}, \\mathcal{A}, P, R, \\gamma)$ where next transitions are conditionally independent of history given $(s_t, a_t)$.',
        explanation:
          'Unlike supervised learning where inputs are independent, actions in an MDP reshape future states and rewards. The Markov property guarantees that $s_t$ summarizes all history relevant to predicting $s_{t+1}$ and $r_t$, enabling recursive planning and learning.',
        whyItMatters:
          'Every RL environment—from robotics control to multi-turn tool use and reasoning rollouts—maps back to formulating the right state, action, and reward tuple.',
        zhTerm: '马尔可夫决策过程（MDP）',
        zhNote: '给定当前状态与动作 $(s_t, a_t)$ 后，未来转移与历史条件独立，支持递归规划与学习。',
      },
      {
        id: 'c-bellman',
        term: 'Bellman Optimality Equation',
        oneLiner: 'Breaks optimal long-term value into immediate reward plus discounted value of the best next state.',
        explanation:
          'Instead of unrolling every exponentially branching trajectory, the Bellman backup enforces one-step consistency between neighboring states. Because future values are shrunk by $\\gamma < 1$, repeated sweeps form a contraction that converges uniquely to $V^*$ from any initialization.',
        whyItMatters:
          'Core recursive identity behind dynamic programming, Q-learning, DQN, and actor-critic value estimators.',
        zhTerm: '贝尔曼最优方程',
        zhNote: '利用折扣因子 $\\gamma < 1$ 的压缩映射性质，迭代回溯唯一收敛至最优价值函数 $V^*$。',
      },
      {
        id: 'c-td',
        term: 'Bootstrapping (TD Error)',
        oneLiner: 'Updates a current value estimate toward $r_t + \\gamma V(s_{t+1})$ instead of waiting for episode termination.',
        explanation:
          'Temporal-Difference (TD) learning trades slight bias from an imperfect next-state guess for vastly lower variance and online updates. Combining bootstrapping, function approximation, and off-policy data triggers the notorious “deadly triad” instability unless carefully stabilized.',
        whyItMatters:
          'Explains why replay buffers, target networks, and double Q-estimation remain essential across modern off-policy RL.',
        zhTerm: '自举与时序差分误差（TD）',
        zhNote: '用一步估计值 $r_t + \\gamma V(s_{t+1})$ 在线更新价值，以微小偏差换取显著更低方差。',
      },
      {
        id: 'c-explore',
        term: 'Exploration vs. Exploitation',
        oneLiner: 'Balancing actions known to yield reward against uncertain actions that may unlock higher returns.',
        explanation:
          'A purely greedy agent can lock onto the first mediocre loop it discovers and fail to discover better paths hidden behind initial penalties. Controlled randomness ($\\varepsilon$-greedy, entropy bonuses, or optimistic initialization) buys information required for global optimality.',
        whyItMatters:
          'Directly parallels entropy collapse and diversity loss during RL post-training of reasoning models.',
        zhTerm: '探索与利用权衡',
        zhNote: '纯贪心策略易陷入次优局部回路，需借助随机探索或熵正则维持发现更高回报的能力。',
      },
    ],
    resources: [
      {
        id: 'r-4-1-silver',
        kind: 'video',
        title: 'RL Course by David Silver — Lecture 2: Markov Decision Processes',
        author: 'David Silver (DeepMind / UCL)',
        duration: '90 min',
        url: 'https://www.youtube.com/watch?v=baNBthCHkQA&t=600s',
        why: 'The clearest lecture derivation of Markov reward processes, Bellman expectation equations, and optimal value backups.',
        exactLocation: '10:00 – 48:00 (Bellman equations & optimality)',
        videoEmbed: {
          youtubeId: 'baNBthCHkQA',
          startSeconds: 600,
          endSeconds: 2880,
        },
      },
      {
        id: 'r-4-1-sutton',
        kind: 'book',
        title: 'Reinforcement Learning: An Introduction (2nd ed.) — Ch. 3 & 4',
        author: 'Richard S. Sutton & Andrew G. Barto',
        duration: '30 min',
        url: 'http://incompleteideas.net/book/the-book-2nd.html',
        why: 'The foundational textbook framing dynamic programming, backup diagrams, and Value Iteration with timeless clarity.',
        exactLocation: 'Ch. 3 (Finite MDPs) & Section 4.4 (Value Iteration)',
        excerpt: {
          quote:
            'The Bellman optimality equation decomposes the value of an optimal decision into an immediate reward plus the discounted expected value of the optimal continuation.',
          sourceLabel: 'Paraphrased summary of Sutton & Barto (2nd ed.), Ch. 3.6',
          figureId: 'bellman-backup-tree',
          figureCaption:
            'Redrawn backup diagram: state $s$ maximizes over candidate actions $a_1, a_2$, each averaging over stochastic transition outcomes $s\'$ weighted by $P(s\' \\mid s, a)$.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after Sutton & Barto (2nd ed.), Ch. 3.6.',
        },
      },
      {
        id: 'r-4-1-dqn',
        kind: 'paper',
        title: 'Playing Atari with Deep Reinforcement Learning',
        author: 'Mnih, Kavukcuoglu, Silver, Graves et al. (2013)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/1312.5602',
        why: 'Landmark paper bridging tabular Bellman optimality updates to deep convolutional Q-networks trained from raw pixels via experience replay.',
        exactLocation: 'Section 4 (Deep Reinforcement Learning & Algorithm 1)',
      },
    ],
  },
  {
    id: 'm4-2',
    stageId: 'stage-4',
    order: '4.2',
    slug: 'policy-gradients-ppo',
    title: 'Policy Gradients, Actor-Critic & PPO',
    subtitle: 'Log-derivative optimization, baseline variance reduction, GAE bias-variance control, and clipped surrogates.',
    estimatedTime: '65 min',
    status: 'live',
    prerequisites: ['m4-1', 'm2-1'],
    optionalFrontier: true,
    masteryCriteria: {
      explain: 'Prove why state-only baselines add zero bias, note GAE $\\lambda=1$ recovers unbiased MC advantages only on complete (non-truncated) episodes, and explain PPO’s pessimistic clip plateau.',
      verify: 'Confirm exact TD($0$) at `lam=0`, exact MC return at `lam=1`, severed bootstrap at `dones[t]=1`, and flat clipping plateaus for both $A > 0$ and $A < 0$.',
    },
    transferExercise: {
      title: 'Distinguish True Termination vs. Time-Limit Truncation',
      prompt: 'Suppose an environment cuts an episode off strictly because a 500-step wall clock timer expired (`truncated = True`, `terminated = False`), NOT because the agent reached a goal or failed. Explain mathematically what bias you introduce in `compute_gae` if you merge both into `dones[t] = 1.0`, and write the exact modified 1-step residual $\\delta_t$ that handles truncation properly.',
      hints: [
        'At a true terminal state, future return is $0$; at a time-limit cutoff, the MDP still continues from $s_{t+1}$.',
        'Separate `terminated` (no bootstrap) from `truncated` (still bootstrap $\\gamma V(s_{t+1})$, stop GAE recursion across episode buffer boundary).',
      ],
      verificationChecklist: [
        'Explained why zeroing $\\gamma V(s_{t+1})$ at arbitrary cutoffs penalizes surviving to step 500.',
        'Wrote $\\delta_t = r_t + \\gamma V(s_{t+1})(1 - \\text{terminated}_t) - V(s_t)$.',
        'Kept recursion cut `(1 - max(terminated_t, truncated_t))` so advantages do not bleed into the next reset episode.',
      ],
      referenceOutline: 'Using `done = terminated or truncated` falsely sets the true continuation value after step 500 to zero, injecting severe negative bias near time limits. Instead, bootstrap with `(1 - terminated[t])` inside $\\delta_t$ while cutting the backward GAE accumulation with `(1 - episode_end[t])` so the next reset episode never leaks backward.',
    },
    keyQuestions: [
      'Why does naive REINFORCE suffer catastrophic gradient variance when rewards are shifted positive?',
      'How does Generalized Advantage Estimation interpolate smoothly between TD($0$) and Monte Carlo?',
      'How does PPO’s pessimistic clipping prevent destructive policy collapse during multi-epoch updates?',
    ],
    justInTimeMath: [
      'Log-derivative trick: $\\nabla_\\theta \\mathbb{E}[R] = \\mathbb{E}\\bigl[\\nabla_\\theta \\log \\pi_\\theta(a \\mid s)\\,A(s, a)\\bigr]$',
      'GAE recursion: $\\hat{A}_t = \\delta_t + \\gamma \\lambda (1 - d_t) \\hat{A}_{t+1}$',
      'Clipped surrogate: $L^{\\text{CLIP}} = \\mathbb{E}\\bigl[\\min(r_t \\hat{A}_t,\\, \\operatorname{clip}(r_t, 1-\\varepsilon, 1+\\varepsilon)\\hat{A}_t)\\bigr]$',
    ],
    keyConcepts: [
      {
        id: 'c-policy-grad',
        term: 'Policy Gradient (REINFORCE)',
        oneLiner: 'Raises log-probability of sampled actions proportional to the return they achieved.',
        explanation:
          'Because environment dynamics and reward functions are typically non-differentiable black boxes, the log-derivative identity turns expected reward differentiation into a score-function expectation weighting $\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)$ by trajectory feedback.',
        whyItMatters:
          'Serves as the direct optimization backbone behind RLHF, PPO, and verifiable-reward LLM reasoning.',
        zhTerm: '策略梯度（REINFORCE）',
        zhNote: '借助对数导数恒等式绕开不可微环境动力学，按回报权重提升采样动作的对数概率。',
      },
      {
        id: 'c-advantage',
        term: 'Advantage & Variance Baseline',
        oneLiner: 'Measures how much better an action performed relative to the state’s expected value $V(s)$.',
        explanation:
          'Subtracting any state-only baseline $b(s)$ adds zero bias because $\\mathbb{E}_{a \\sim \\pi}[\\nabla_\\theta \\log \\pi(a \\mid s)\\,b(s)] = 0$. Yet centering feedback around $V(s)$ eliminates huge $O(R_0^2)$ variance spikes caused by constant reward offsets.',
        whyItMatters:
          'Explains why both learned value critics (PPO) and group-mean centering (GRPO) dramatically stabilize policy gradients.',
        zhTerm: '优势函数与方差基线',
        zhNote: '减去仅依赖状态的基线 $V(s)$ 保持梯度无偏，同时消除回报整体偏移带来的巨幅方差。',
      },
      {
        id: 'c-gae',
        term: 'Generalized Advantage Estimation (GAE)',
        oneLiner: 'Exponentially averages $k$-step TD residuals using decay $\\lambda \\in [0, 1]$ to trade bias against variance.',
        explanation:
          'Setting $\\lambda = 0$ yields the 1-step TD error (low variance, critic-biased); setting $\\lambda = 1$ yields the full Monte-Carlo return minus $V(s_t)$ (unbiased on complete non-truncated episodes, high variance). Values around $\\lambda = 0.95$ strike a strong balance in continuous control and RLHF.',
        whyItMatters:
          'Used as the default advantage estimator across nearly every modern on-policy RL pipeline.',
        zhTerm: '广义优势估计（GAE）',
        zhNote: '用 $\\lambda \\in [0,1]$ 在低方差 TD(0) 与无偏蒙特卡洛估计（完整非截断回合）间平滑权衡。',
      },
      {
        id: 'c-ppo-clip',
        term: 'PPO Clipped Surrogate',
        oneLiner: 'Caps importance ratio $r_t = \\pi_{\\text{new}} / \\pi_{\\text{old}}$ inside $[1 - \\varepsilon, 1 + \\varepsilon]$ via a pessimistic min.',
        explanation:
          'Because RL policies generate their own future training distribution, a single oversized step can collapse performance irrecoverably. Taking $\\min(r_t \\hat{A}_t, \\operatorname{clip}(r_t, 1-\\varepsilon, 1+\\varepsilon)\\hat{A}_t)$ removes gradient incentive once the policy drifts outside the trust region.',
        whyItMatters:
          'Matches the stability of second-order TRPO using only first-order SGD/AdamW, powering robotics, games, and alignment.',
        zhTerm: 'PPO 裁剪代理目标',
        zhNote: '对新旧策略概率比取悲观最小值并裁剪至 $[1-\\varepsilon, 1+\\varepsilon]$，抑制单步更新失稳。',
      },
    ],
    resources: [
      {
        id: 'r-4-2-ppo',
        kind: 'paper',
        title: 'Proximal Policy Optimization Algorithms',
        author: 'Schulman, Wolski, Dhariwal, Radford & Klimov (2017)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/1707.06347',
        why: 'Introduces the exact clipped surrogate objective enabling stable multi-epoch minibatch updates with simple first-order optimization.',
        exactLocation: 'Section 3 (Clipped Surrogate Objective) & Fig. 1',
        excerpt: {
          quote:
            'The final objective takes the minimum of the clipped and unclipped objectives, forming a pessimistic lower bound that penalizes moving the probability ratio too far from 1.',
          sourceLabel: 'Paraphrased summary of Schulman et al. (2017), Section 3',
          figureId: 'ppo-clip-surrogate',
          figureCaption:
            'Redrawn schematic of Fig. 1: positive advantages flatten above $r_t = 1 + \\varepsilon$, while negative advantages flatten below $r_t = 1 - \\varepsilon$.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after Schulman et al. (2017), Fig. 1.',
        },
      },
      {
        id: 'r-4-2-gae',
        kind: 'paper',
        title: 'High-Dimensional Continuous Control Using Generalized Advantage Estimation',
        author: 'Schulman, Moritz, Levine, Jordan & Abbeel (ICLR 2016)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/1506.02438',
        why: 'Clean mathematical derivation unifying TD($0$), $n$-step returns, and Monte-Carlo advantages through a single $\\lambda$ knob.',
        exactLocation: 'Section 3 (Advantage Function Estimation, Eq. 11–16)',
      },
      {
        id: 'r-4-2-spinup',
        kind: 'interactive',
        title: 'OpenAI Spinning Up in Deep RL — Policy Optimization & PPO',
        author: 'Joshua Achiam',
        duration: '30 min',
        url: 'https://spinningup.openai.com/',
        why: 'Crystal-clear side-by-side derivations of Vanilla Policy Gradient, baseline proofs, and reference PyTorch PPO code.',
        exactLocation: 'Part 2 (Policy Optimization) & PPO docs',
      },
    ],
  },
  {
    id: 'm4-3',
    stageId: 'stage-4',
    order: '4.3',
    slug: 'systems-aware-research',
    title: 'Systems-Aware Research Literacy',
    subtitle: 'Roofline intuition, BF16 mixed precision, VRAM accounting, and tiled online softmax (FlashAttention).',
    estimatedTime: '55 min',
    status: 'live',
    prerequisites: ['m0-3', 'm3-1'],
    optionalFrontier: true,
    masteryCriteria: {
      explain: 'Classify prefill, decode, naive attention, and FlashAttention relative to the GPU roofline ridge point, and budget BF16 AdamW static VRAM ($16P$ bytes).',
      verify: 'Match naive exact attention within `1e-12` on non-divisible tile tails and `50x` extreme logit scales.',
    },
    transferExercise: {
      title: 'Estimate Decode Arithmetic Intensity on an H100',
      prompt: 'For single-batch autoregressive decoding ($B = 1$) of an 8B dense BF16 model, generating 1 token performs roughly $2P$ FLOPs while reading all $2P$ bytes of weights from HBM once. Compute the kernel arithmetic intensity $I$, compare it to an H100 SXM ridge point ($\\approx 295\\text{ FLOP/B}$), and compute the maximum batch size $B^*$ before decoding transitions from HBM-bound to compute-bound (ignoring KV cache).',
      hints: [
        'At batch size $B$, weights are read once ($2P$ bytes) while FLOPs scale linearly as $2 B P$.',
        'Set $I(B) = B \\approx I^* = 295$.',
      ],
      verificationChecklist: [
        'Computed $I(1) = 1\\text{ FLOP/B}$ (nearly $300\\times$ below H100 ridge point).',
        'Explained why continuous batching dramatically boosts hardware utilization without slowing per-token reads.',
        'Noted KV-cache reads add $O(B \\cdot L)$ HBM traffic, shifting the real ceiling down at long contexts.',
      ],
      referenceOutline: 'For $B = 1$, $I = 2P / 2P = 1\\text{ FLOP/B}$, utilizing $< 0.4\\%$ of H100 Tensor Core peak because HBM bandwidth caps throughput. Batching $B$ sequences shares the weight read across $B$ tokens, raising $I \\approx B\\text{ FLOP/B}$ until $B^* \\approx 295$ (before accounting for growing KV-cache reads).',
    },
    keyQuestions: [
      'Why can an algorithm with fewer FLOPs still run slower on a modern GPU?',
      'How do you estimate training VRAM quickly across parameters, gradients, AdamW states, and activations?',
      'How does FlashAttention eliminate $O(N^2)$ HBM reads/writes without approximating softmax?',
    ],
    justInTimeMath: [
      'Arithmetic intensity: $I = \\text{FLOPs} / \\text{Byte}$ vs. ridge point $I^* = P_{\\text{peak}} / \\text{BW}$',
      'Online softmax rescaling: $\\ell_{\\text{new}} = e^{m_i - m_{\\text{new}}} \\ell_i + \\sum_k e^{S_{ik} - m_{\\text{new}}}$',
      'BF16 AdamW static memory: $2 + 2 + 12 = 16$ bytes/parameter',
    ],
    keyConcepts: [
      {
        id: 'c-roofline',
        term: 'Roofline Model',
        oneLiner: 'Compares a kernel’s arithmetic intensity ($\\text{FLOPs}/\\text{Byte}$) against the GPU ridge point $P_{\\text{peak}} / \\text{BW}$.',
        explanation:
          'Modern Tensor Cores execute matrix multiplies hundreds of times faster per second than HBM transfers bytes. Large prefill matmuls sit right of the ridge (compute-bound); norms, elementwise ops, and single-token decoding sit far left (memory-bandwidth-bound).',
        whyItMatters:
          'Prevents chasing FLOP reductions that leave real wall-clock latency unchanged because the kernel is starving for HBM bandwidth.',
        zhTerm: 'Roofline 屋顶线模型',
        zhNote: '用算术强度（FLOP/Byte）对比硬件脊点 $P_{\\text{peak}}/\\text{BW}$，判断算子受限于算力还是显存带宽。',
      },
      {
        id: 'c-flashattn',
        term: 'FlashAttention (IO-Aware Tiling)',
        oneLiner: 'Computes exact attention inside on-chip SRAM tiles using online softmax rescaling, avoiding $N \\times N$ HBM traffic.',
        explanation:
          'Naive attention writes the full $N \\times N$ logit and probability matrices back to slow HBM between matmul and softmax. FlashAttention loops over $(K_j, V_j)$ blocks in SRAM, maintaining running max $m_i$ and normalizer $\\ell_i$ to cut HBM IO from $O(N^2)$ to $O(N)$.',
        whyItMatters:
          'A textbook demonstration that algorithm–hardware co-design unlocks long contexts with zero mathematical approximation.',
        zhTerm: 'FlashAttention（IO 感知分块）',
        zhNote: '在片上 SRAM 分块维护在线 softmax 统计量，避免将 $N \\times N$ 中间矩阵写入慢速 HBM。',
      },
      {
        id: 'c-bf16',
        term: 'BF16 Mixed Precision',
        oneLiner: '16-bit floating-point format retaining FP32’s 8-bit exponent range to avoid overflow without dynamic loss scaling.',
        explanation:
          'Halving precision from FP32 to BF16 doubles effective memory bandwidth and Tensor Core throughput while maintaining full dynamic range during deep Transformer training. Master weights and AdamW moments remain in FP32 to preserve tiny update accumulation.',
        whyItMatters:
          'Essential default for fitting realistic research runs under finite GPU memory and compute budgets.',
        zhTerm: 'BF16 混合精度训练',
        zhNote: '保留 FP32 的 8 位指数动态范围同时将访存减半，主权重与优化器状态仍保留 FP32 累加精度。',
      },
      {
        id: 'c-vram-budget',
        term: 'VRAM Static vs. Activation Accounting',
        oneLiner: 'Static AdamW state scales as $16P$ bytes, while activations and KV caches grow linearly with $B \\cdot L \\cdot d$.',
        explanation:
          'A $7\\text{B}$ parameter model needs only $14\\text{ GB}$ to store BF16 weights for inference, yet consumes $\\approx 112\\text{ GB}$ in static state alone during BF16 AdamW training—before counting activations, gradients, or CUDA workspace buffers.',
        whyItMatters:
          'Lets you predict OOM crashes on paper in 10 seconds before renting a cluster or modifying architectures.',
        zhTerm: '显存静态状态与激活预算',
        zhNote: 'BF16+AdamW 训练静态显存约 $16P$ 字节，激活值与 KV 缓存随批大小与上下文长度线性增长。',
      },
    ],
    resources: [
      {
        id: 'r-4-3-flash',
        kind: 'paper',
        title: 'FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness',
        author: 'Dao, Fu, Ermon, Rudra & Ré (NeurIPS 2022)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/2205.14135',
        why: 'Teaches researchers to profile GPU memory hierarchy (HBM vs. SRAM) rather than relying solely on abstract FLOP counts.',
        exactLocation: 'Section 2 & Algorithm 1 (Tiling & Online Softmax)',
        excerpt: {
          quote:
            'By tiling Q, K, V blocks into fast on-chip SRAM and tracking softmax normalization statistics online, exact attention avoids ever materializing the $N \\times N$ matrix in HBM.',
          sourceLabel: 'Paraphrased summary of Dao et al. (2022), Section 2–3',
          figureId: 'gpu-roofline-hbm-sram',
          figureCaption:
            'Redrawn schematic: shifting attention from HBM-bound naive execution across the ridge point into compute-bound SRAM-tiled FlashAttention.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual schematic after Dao et al. (2022); illustrative roofline.',
        },
      },
      {
        id: 'r-4-3-brrr',
        kind: 'interactive',
        title: 'Making Deep Learning Go Brrrr From First Principles',
        author: 'Horace He',
        duration: '25 min',
        url: 'https://horace.io/brrr_intro.html',
        why: 'The single clearest mental model of compute vs. memory bandwidth vs. overhead bottlenecks in PyTorch and CUDA.',
        exactLocation: 'Sections: Compute, Memory Bandwidth & Operator Fusion',
      },
    ],
  },
  {
    id: 'm4-4',
    stageId: 'stage-4',
    order: '4.4',
    slug: 'research-methodology',
    title: 'Research Methodology & Paper Reproduction',
    subtitle: 'Controlled ablations, falsifiable hypotheses, paired multi-seed bootstrap CIs, and avoiding cherry-picking.',
    estimatedTime: '50 min',
    status: 'live',
    prerequisites: ['m1-4', 'm3-2'],
    optionalFrontier: true,
    masteryCriteria: {
      explain: 'Design a single-variable controlled ablation with a falsifiable prediction and explain why best-of-$k$ selection inflates null false positives.',
      verify: 'Confirm null CI spans zero while `best_seed_diff > 1.5`, and verify constant `+1.5` offset gives `se=0.0, significant=1.0`.',
    },
    transferExercise: {
      title: 'Audit a Real Ablation Table for Confounders',
      prompt: 'Suppose a paper claims Method X improves MMLU by `+1.4%` over Baseline B using 3 seeds each (`+1.6, +1.5, +1.1`), but simultaneously increased warmup steps, changed batch size, and tuned learning rate only for Method X. Draft a compact 3-run control experiment plan that isolates Method X honestly within the same total GPU budget, specifying your exact falsification threshold.',
      hints: [
        'Separate hyperparameter-budget fairness from architectural advantage.',
        'Include paired seeds and compute-matched comparison criteria before running.',
      ],
      verificationChecklist: [
        'Identified all three confounders (warmup, batch size, asymmetric LR tuning budget).',
        'Specified matched seed count, matched FLOPs/tokens, and equal tuning trials for Baseline B.',
        'Defined an explicit paired bootstrap CI falsification rule ahead of execution.',
      ],
      referenceOutline: 'Hold warmup, batch size, data order, and total tokens identical, and grant Baseline B the same LR sweep budget as Method X. Evaluate paired differences across $n \\ge 5$ shared seeds with a $95\\%$ bootstrap CI; reject the claim that Method X improves generalization if the CI includes $0$ or falls below a pre-registered practical threshold (e.g., `+0.5%`).',
    },
    keyQuestions: [
      'How do you isolate which ablation table actually supports a paper’s central claim?',
      'Why does selecting the best run out of $k$ seeds push null false positives drastically above $5\\%$?',
      'How do you turn a clean negative result into high-signal scientific progress?',
    ],
    justInTimeMath: [
      'Paired differences: $d_i = y_i^{\\text{cand}} - y_i^{\\text{base}}$ cancelling shared seed difficulty',
      'Standard error: $\\text{SE}(\\bar{d}) = s_d / \\sqrt{n}$',
      'Bootstrap $95\\%$ CI: $2.5\\%$ and $97.5\\%$ quantiles of resampled means',
    ],
    keyConcepts: [
      {
        id: 'c-ablation',
        term: 'Controlled Ablation',
        oneLiner: 'Varying exactly one design choice while keeping compute budget, data order, and baseline tuning fixed.',
        explanation:
          'Without strict control, reported gains often hide extra parameters, a luckier learning rate, or longer training. Good ablations test both necessity (remove the piece) and sufficiency (add only the piece to a clean baseline).',
        whyItMatters:
          'Separates reproducible scientific claims from leaderboard noise and accidental confounding.',
        zhTerm: '受控消融实验',
        zhNote: '固定算力预算、数据顺序与基线调参力度，每次仅改动单一设计变量检验必要性与充分性。',
      },
      {
        id: 'c-falsifiable',
        term: 'Falsifiable Hypothesis',
        oneLiner: 'A specific prediction specifying beforehand which experimental outcome disproves the idea.',
        explanation:
          'Vague goals waste compute. Writing “On $2\\times$ length extrapolation, replacing absolute embeddings with RoPE cuts perplexity by $> 15\\%$ at matched FLOPs” lets a compact pilot run validate or refute the thesis in hours.',
        whyItMatters:
          'Maximizes research iteration speed by killing weak directions decisively early.',
        zhTerm: '可证伪假设',
        zhNote: '实验前明确量化预期与证伪阈值，避免事后找补与无效算力浪费。',
      },
      {
        id: 'c-bootstrap-ci',
        term: 'Paired Bootstrap Confidence Intervals',
        oneLiner: 'Nonparametric resampling of paired seed differences $d_i$ to quantify uncertainty without normality assumptions.',
        explanation:
          'Deep learning and RL scores are frequently skewed and small-sample ($n = 3\\text{–}10$ seeds). Resampling paired differences with replacement directly exposes whether an interval excludes zero or reflects lucky noise.',
        whyItMatters:
          'Core tool behind modern evaluation suites like `rliable` that eliminate single-seed publication bias.',
        zhTerm: '配对自助法置信区间',
        zhNote: '对配对种子差值进行有放回重采样，在小样本非正态分布下稳健评估不确定度。',
      },
      {
        id: 'c-3pass',
        term: 'Three-Pass Paper Reading',
        oneLiner: 'Skim structure ($5$ min) $\\to$ audit figures and ablations ($30$ min) $\\to$ rebuild mechanism ($2$ hrs) selectively.',
        explanation:
          'Most papers warrant only Pass 1. Reserve Pass 3 derivations and minimal code reproductions exclusively for foundational pillars and direct competitors of your active research question.',
        whyItMatters:
          'Protects attention while cultivating sharp taste for bottlenecks, assumptions, and failure modes.',
        zhTerm: '三遍论文阅读法',
        zhNote: '粗读结构（5 分钟）→ 审视消融图表（30 分钟）→ 仅对核心基石论文复现核心机制（2 小时）。',
      },
    ],
    resources: [
      {
        id: 'r-4-4-schulman-talk',
        kind: 'video',
        title: 'Deep RL Bootcamp Lecture 6: Nuts and Bolts of Deep RL Experimentation',
        author: 'John Schulman (UC Berkeley)',
        duration: '55 min',
        url: 'https://www.youtube.com/watch?v=8mdvZuLkJio&t=300s',
        why: 'Pragmatic lab playbook on debugging silent RL failures, designing fast sanity baselines, and trusting quantitative ablations.',
        exactLocation: '05:00 – 38:00 (debugging mindset & experimental discipline)',
        videoEmbed: {
          youtubeId: '8mdvZuLkJio',
          startSeconds: 300,
          endSeconds: 2280,
        },
      },
      {
        id: 'r-4-4-rliable',
        kind: 'paper',
        title: 'Deep Reinforcement Learning at the Edge of the Statistical Precipice',
        author: 'Agarwal, Schwarzer, Castro, Courville & Bellemare (NeurIPS 2021)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/2108.13264',
        why: 'Demonstrates quantitatively why small-seed point estimates mislead and provides bootstrap CI / IQM reporting standards (`rliable`).',
        exactLocation: 'Section 3 (Statistical Precipice) & Section 4 (Interval Estimates)',
        excerpt: {
          quote:
            'Reporting point estimates or best runs across a handful of seeds masks massive statistical uncertainty; stratified bootstrap confidence intervals make comparisons reliable.',
          sourceLabel: 'Paraphrased summary of Agarwal et al. (NeurIPS 2021)',
          figureId: 'ablation-seed-ci',
          figureCaption:
            'Redrawn schematic: a single cherry-picked seed (`+1.60`) creates an illusion of progress, whereas honest multi-seed $95\\%$ CIs separate noise (spanning $0$) from robust gains.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual schematic after Agarwal et al. (NeurIPS 2021); illustrative CIs.',
        },
      },
      {
        id: 'r-4-4-karpathy',
        kind: 'interactive',
        title: 'A Recipe for Training Neural Networks',
        author: 'Andrej Karpathy',
        duration: '15 min',
        url: 'https://karpathy.github.io/2019/04/25/recipe/',
        why: 'Timeless checklist for inspecting data, verifying loss at initialization, overfitting a tiny batch, and regularizing systematically.',
        exactLocation: 'Full essay (Steps 1–6)',
      },
    ],
  },
];
