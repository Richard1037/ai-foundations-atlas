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
      implement: 'Implement synchronous Bellman Value Iteration in pure NumPy on a stochastic 4x4 GridWorld.',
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
    codeExercise: {
      id: 'lab-4-1',
      title: 'Exact Bellman Value Iteration on a $4 \\times 4$ GridWorld',
      goal: 'Implement synchronous Value Iteration in NumPy, verify convergence to Bellman residual $< 10^{-8}$, and quantify how discount factor $\\gamma$ and slip noise reshape $V^*(s_0)$.',
      estimatedMinutes: 20,
      difficulty: 'Foundational',
      problemStatement: [
        'Solve a classic stochastic $4 \\times 4$ GridWorld with a wall at $(1, 1)$, a $+1.0$ goal at $(0, 3)$, a $-1.0$ hazard at $(1, 3)$, and step reward $-0.04$ for every move entering a non-terminal cell.',
        'Each intended action succeeds with probability $1 - p_{\\text{slip}}$ and slips perpendicular (left or right of intended heading) with probability $p_{\\text{slip}}/2$ each. Bumping into walls or grid boundaries leaves the agent in place.',
      ],
      mathSpec: [
        'V_{k+1}(s) = \\max_{a \\in \\{0,1,2,3\\}} \\sum_{s\'} P(s\' \\mid s, a)\\,\\Bigl[R(s, a, s\') + \\gamma\\,\\mathbb{1}_{s\' \\notin \\mathcal{T}}\\,V_k(s\')\\Bigr]',
        '\\Delta_k = \\max_{s \\in \\mathcal{S}} \\bigl|V_{k+1}(s) - V_k(s)\\bigr| < \\text{tol}',
        '\\pi^*(s) = \\arg\\max_{a} Q^*(s, a)',
      ],
      functionSpec: {
        signature: 'value_iteration_grid(gamma=0.9, slip=0.1, tol=1e-10, max_iters=1000) -> tuple[np.ndarray, np.ndarray, int]',
        parameters: [
          { name: 'gamma', type: 'float', description: 'Discount factor $\\gamma \\in [0, 1)$ weighting future value.' },
          { name: 'slip', type: 'float', description: 'Total perpendicular slip probability $p_{\\text{slip}} \\in [0, 1]$.' },
          { name: 'tol', type: 'float', description: 'Convergence threshold on $\\|V_{k+1} - V_k\\|_\\infty$ (default `1e-10`).' },
          { name: 'max_iters', type: 'int', description: 'Safety cap on Bellman sweeps (default `1000`).' },
        ],
        returns: 'Tuple `(V, policy, iters)` with float array `V (4, 4)`, integer greedy actions `policy (4, 4)` (`0=Up, 1=Right, 2=Down, 3=Left`, `-1` for wall/terminal), and sweep count `iters`.',
      },
      requirements: [
        'Keep terminal cells `(0, 3)` and `(1, 3)` and wall `(1, 1)` fixed at value `0.0` and policy `-1`.',
        'Assign transition reward `+1.0` when entering `(0, 3)`, `-1.0` when entering `(1, 3)`, and `-0.04` otherwise, with zero bootstrap from terminal next states.',
        'Perform synchronous updates into a fresh `V_new` array each sweep and stop as soon as `max_delta < tol`.',
        'Extract the greedy policy `np.argmax(q_vals)` after convergence using the converged `V`.',
      ],
      edgeCases: [
        'When `slip=0.0`, deterministic shortest-path values must converge in only $7$ sweeps across the $4 \\times 4$ grid.',
        'Dropping $\\gamma$ from `0.90` to `0.50` shrinks discounted goal reward enough that `V[3, 0]` turns strictly negative due to cumulative `-0.04` step penalties.',
        'Skip transitions with `prob == 0.0` cleanly so deterministic runs do zero wasted evaluations.',
      ],
      starterCode: `import numpy as np

def value_iteration_grid(gamma=0.9, slip=0.1, tol=1e-10, max_iters=1000):
    rows, cols = 4, 4
    wall = (1, 1)
    goal = (0, 3)
    hazard = (1, 3)
    terminals = {goal: 1.0, hazard: -1.0}
    step_reward = -0.04
    # Actions: 0=Up, 1=Right, 2=Down, 3=Left
    deltas = [(-1, 0), (0, 1), (1, 0), (0, -1)]

    def step(r, c, a):
        dr, dc = deltas[a]
        nr, nc = r + dr, c + dc
        if not (0 <= nr < rows and 0 <= nc < cols) or (nr, nc) == wall:
            nr, nc = r, c
        reward = terminals[(nr, nc)] if (nr, nc) in terminals else step_reward
        return nr, nc, reward

    V = np.zeros((rows, cols), dtype=float)
    iters = 0

    for it in range(1, max_iters + 1):
        iters = it
        V_new = np.zeros_like(V)
        max_delta = 0.0
        for r in range(rows):
            for c in range(cols):
                if (r, c) == wall or (r, c) in terminals:
                    continue
                # TODO 1: compute Q(s, a) over actions a in 0..3 with intended prob (1-slip)
                #         and perpendicular probs slip/2 each, zero bootstrap on terminals.
                # TODO 2: set V_new[r, c] = max_a Q(s, a) and update max_delta.
                raise NotImplementedError
        V = V_new
        if max_delta < tol:
            break

    policy = np.full((rows, cols), -1, dtype=int)
    # TODO 3: populate greedy argmax_a Q(s, a) for every non-wall, non-terminal cell
    return V, policy, iters`,
      sampleIO: {
        input: 'value_iteration_grid(gamma=0.9, slip=0.1) vs gamma=0.5 vs slip=0.0',
        expectedOutput: `gamma=0.90: iters=28, V_start=0.3649, V_adj_goal=0.9728, pi_adj=1
gamma=0.50: iters=18, V_start=-0.0553, V_adj_goal=0.9276
det(slip=0): iters=7, V_start=0.4267`,
      },
      assertions: `V_high, pi_high, it_high = value_iteration_grid(gamma=0.9, slip=0.1)
V_low, pi_low, it_low = value_iteration_grid(gamma=0.5, slip=0.1)
V_det, pi_det, it_det = value_iteration_grid(gamma=0.9, slip=0.0)

print(f"gamma=0.90: iters={it_high}, V_start={V_high[3, 0]:.4f}, V_adj_goal={V_high[0, 2]:.4f}, pi_adj={pi_high[0, 2]}")
print(f"gamma=0.50: iters={it_low}, V_start={V_low[3, 0]:.4f}, V_adj_goal={V_low[0, 2]:.4f}")
print(f"det(slip=0): iters={it_det}, V_start={V_det[3, 0]:.4f}")

# Verify exact Bellman optimality residual < 1e-8
wall = (1, 1)
terminals = {(0, 3): 1.0, (1, 3): -1.0}
deltas = [(-1, 0), (0, 1), (1, 0), (0, -1)]
residual = 0.0
for r in range(4):
    for c in range(4):
        if (r, c) == wall or (r, c) in terminals:
            assert V_high[r, c] == 0.0 and pi_high[r, c] == -1
            continue
        qs = []
        for a in range(4):
            q = 0.0
            for act, prob in ((a, 0.9), ((a - 1) % 4, 0.05), ((a + 1) % 4, 0.05)):
                dr, dc = deltas[act]
                nr, nc = r + dr, c + dc
                if not (0 <= nr < 4 and 0 <= nc < 4) or (nr, nc) == wall:
                    nr, nc = r, c
                rew = terminals[(nr, nc)] if (nr, nc) in terminals else -0.04
                boot = 0.0 if (nr, nc) in terminals else 0.9 * V_high[nr, nc]
                q += prob * (rew + boot)
            qs.append(q)
        residual = max(residual, abs(V_high[r, c] - max(qs)))
        assert pi_high[r, c] == int(np.argmax(qs))

assert residual < 1e-8, f"Bellman residual too large: {residual}"
assert V_high[3, 0] > V_low[3, 0] and V_low[3, 0] < 0.0
assert it_det == 7 and pi_high[0, 2] == 1
print("PASS: Lab 4.1 verified")`,
      referenceSolution: `import numpy as np

def value_iteration_grid(gamma=0.9, slip=0.1, tol=1e-10, max_iters=1000):
    rows, cols = 4, 4
    wall = (1, 1)
    goal = (0, 3)
    hazard = (1, 3)
    terminals = {goal: 1.0, hazard: -1.0}
    step_reward = -0.04
    deltas = [(-1, 0), (0, 1), (1, 0), (0, -1)]

    def step(r, c, a):
        dr, dc = deltas[a]
        nr, nc = r + dr, c + dc
        if not (0 <= nr < rows and 0 <= nc < cols) or (nr, nc) == wall:
            nr, nc = r, c
        reward = terminals[(nr, nc)] if (nr, nc) in terminals else step_reward
        return nr, nc, reward

    V = np.zeros((rows, cols), dtype=float)
    iters = 0
    for it in range(1, max_iters + 1):
        iters = it
        V_new = np.zeros_like(V)
        max_delta = 0.0
        for r in range(rows):
            for c in range(cols):
                if (r, c) == wall or (r, c) in terminals:
                    continue
                best = -float("inf")
                for a in range(4):
                    q = 0.0
                    for act, prob in (
                        (a, 1.0 - slip),
                        ((a - 1) % 4, slip * 0.5),
                        ((a + 1) % 4, slip * 0.5),
                    ):
                        if prob == 0.0:
                            continue
                        nr, nc, rew = step(r, c, act)
                        bootstrap = 0.0 if (nr, nc) in terminals else gamma * V[nr, nc]
                        q += prob * (rew + bootstrap)
                    if q > best:
                        best = q
                V_new[r, c] = best
                max_delta = max(max_delta, abs(best - V[r, c]))
        V = V_new
        if max_delta < tol:
            break

    policy = np.full((rows, cols), -1, dtype=int)
    for r in range(rows):
        for c in range(cols):
            if (r, c) == wall or (r, c) in terminals:
                continue
            q_vals = []
            for a in range(4):
                q = 0.0
                for act, prob in (
                    (a, 1.0 - slip),
                    ((a - 1) % 4, slip * 0.5),
                    ((a + 1) % 4, slip * 0.5),
                ):
                    if prob == 0.0:
                        continue
                    nr, nc, rew = step(r, c, act)
                    bootstrap = 0.0 if (nr, nc) in terminals else gamma * V[nr, nc]
                    q += prob * (rew + bootstrap)
                q_vals.append(q)
            policy[r, c] = int(np.argmax(q_vals))

    return V, policy, iters`,
      researchExtension:
        'Test $\\text{slip} = 0.4$ alongside step penalties $-0.01$ vs. $-0.20$. Plot the iteration count to $10^{-10}$ against $\\gamma \\in [0.5, 0.99]$ and verify empirically that convergence slows as $\\frac{1}{1 - \\gamma}$.',
    },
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
      implement: 'Code backward `compute_gae` respecting termination masks and log-space `ppo_clip_loss` in pure NumPy.',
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
    codeExercise: {
      id: 'lab-4-2',
      title: 'Exact GAE & PPO Clipped Surrogate Loss in NumPy',
      goal: 'Implement backward GAE recursion respecting episode-termination masks and the exact PPO clipped minimization loss, verifying TD($0$), MC, and zero-gradient clipping plateaus.',
      estimatedMinutes: 20,
      difficulty: 'Intermediate',
      problemStatement: [
        'Build the two core mathematical kernels of modern PPO in pure NumPy: `compute_gae` (turning a rollout buffer of rewards, critic values, and done flags into advantages and value targets) and `ppo_clip_loss` (computing the negated clipped surrogate loss and active clip fraction).',
        'Verify analytically that episode boundaries (`dones[t] = 1.0`) sever bootstrapping cleanly, `lam = 0.0` recovers exact 1-step TD error, `lam = 1.0` recovers Monte-Carlo returns, and pushing ratios past $[1 - \\varepsilon, 1 + \\varepsilon]$ flattens the surrogate completely.',
      ],
      mathSpec: [
        '\\delta_t = r_t + \\gamma\\,V_{t+1}(1 - d_t) - V_t, \\qquad \\hat{A}_t = \\delta_t + \\gamma\\lambda(1 - d_t)\\hat{A}_{t+1}',
        'r_t = \\exp(\\log \\pi_{\\text{new}}(a_t \\mid s_t) - \\log \\pi_{\\text{old}}(a_t \\mid s_t))',
        '\\mathcal{L}^{\\text{PPO}} = -\\frac{1}{T}\\sum_{t=1}^{T}\\min\\!\\Bigl(r_t \\hat{A}_t,\\; \\operatorname{clip}(r_t, 1 - \\varepsilon, 1 + \\varepsilon)\\hat{A}_t\\Bigr)',
      ],
      functionSpec: {
        signature: 'compute_gae(rewards, values, dones, next_value, gamma=0.99, lam=0.95) -> tuple[np.ndarray, np.ndarray]',
        parameters: [
          { name: 'rewards, values, dones', type: 'array-like (T,)', description: 'Rollout arrays of step rewards $r_t$, critic estimates $V(s_t)$, and terminal flags $d_t \\in \\{0, 1\\}$.' },
          { name: 'next_value', type: 'float', description: 'Bootstrap critic value $V(s_T)$ immediately after the last rollout step.' },
          { name: 'logp_new, logp_old', type: 'array-like (T,)', description: 'Action log-probabilities passed to `ppo_clip_loss(logp_new, logp_old, advantages, clip_eps=0.2)`.' },
          { name: 'clip_eps', type: 'float', description: 'Trust-region radius $\\varepsilon > 0$ (default `0.2`).' },
        ],
        returns: '`compute_gae` returns `(advantages, returns)` float arrays of shape `(T,)`; `ppo_clip_loss` returns `(loss, clip_frac)` as Python floats.',
      },
      requirements: [
        'Iterate backward from `t = T - 1` down to `0`, computing `mask = 1.0 - dones[t]` so terminal steps do not bootstrap from the next episode.',
        'Compute `returns = advantages + values` (the critic regression target).',
        'In `ppo_clip_loss`, form `ratio = np.exp(logp_new - logp_old)` in log space for numerical stability.',
        'Negate the mean minimum surrogate so standard gradient descent minimizes loss, and compute `clip_frac = mean(|ratio - 1| > clip_eps)`.',
      ],
      edgeCases: [
        'At `dones[t] = 1.0`, `advantages[t]` must equal exactly `rewards[t] - values[t]` regardless of `gamma`, `lam`, or `next_value`.',
        'When `advantages > 0` and `ratio > 1 + clip_eps`, increasing `logp_new` further must leave `loss` strictly unchanged (zero gradient plateau).',
        'When `advantages < 0` and `ratio < 1 - clip_eps`, decreasing `logp_new` further must likewise leave `loss` unchanged.',
      ],
      starterCode: `import numpy as np

def compute_gae(rewards, values, dones, next_value, gamma=0.99, lam=0.95):
    rewards = np.asarray(rewards, dtype=float)
    values = np.asarray(values, dtype=float)
    dones = np.asarray(dones, dtype=float)
    T = len(rewards)
    advantages = np.zeros(T, dtype=float)
    gae = 0.0
    nv = float(next_value)

    for t in range(T - 1, -1, -1):
        # TODO 1: compute mask, 1-step TD residual delta, and update gae
        # TODO 2: store advantages[t] and shift nv = values[t]
        raise NotImplementedError

    returns = advantages + values
    return advantages, returns

def ppo_clip_loss(logp_new, logp_old, advantages, clip_eps=0.2):
    logp_new = np.asarray(logp_new, dtype=float)
    logp_old = np.asarray(logp_old, dtype=float)
    advantages = np.asarray(advantages, dtype=float)
    # TODO 3: compute ratio, surr1, surr2, negated mean min loss, and clip_frac
    raise NotImplementedError`,
      sampleIO: {
        input: 'T=6 rollout with done at t=2, gamma=0.99, lam=0.95, clip_eps=0.2',
        expectedOutput: 'adv_0=2.5156, adv_2=1.0000, loss=-1.6147, clip_frac=0.6667',
      },
      assertions: `rewards = np.array([1.0, 0.5, 2.0, -1.0, 0.0, 1.5])
values = np.array([0.8, 0.6, 1.0, 0.2, 0.1, 0.4])
dones = np.array([0.0, 0.0, 1.0, 0.0, 0.0, 0.0])
adv, ret = compute_gae(rewards, values, dones, next_value=0.5, gamma=0.99, lam=0.95)
logp_old = np.array([-1.2, -0.7, -1.5, -0.9, -1.1, -0.5])
logp_new = np.array([-0.8, -0.65, -2.1, -1.3, -1.05, -0.1])
loss, clip_frac = ppo_clip_loss(logp_new, logp_old, adv, clip_eps=0.2)
print(f"adv_0={adv[0]:.4f}, adv_2={adv[2]:.4f}, loss={loss:.4f}, clip_frac={clip_frac:.4f}")

# Edge cases: lam=0 == TD(0), lam=1 == Monte Carlo, done masks episode boundary
adv_td, _ = compute_gae(rewards, values, dones, 0.5, gamma=0.99, lam=0.0)
_, ret_mc = compute_gae(rewards, values, dones, 0.5, gamma=0.99, lam=1.0)
assert abs(adv_td[2] - (rewards[2] - values[2])) < 1e-12
assert abs(ret_mc[0] - (1.0 + 0.99 * 0.5 + (0.99 ** 2) * 2.0)) < 1e-12

# Clipping plateaus for A > 0 and A < 0
la, _ = ppo_clip_loss([np.log(1.5)], [0.0], [2.0], clip_eps=0.2)
lb, _ = ppo_clip_loss([np.log(2.5)], [0.0], [2.0], clip_eps=0.2)
lc, _ = ppo_clip_loss([np.log(0.5)], [0.0], [-2.0], clip_eps=0.2)
ld, _ = ppo_clip_loss([np.log(0.2)], [0.0], [-2.0], clip_eps=0.2)
assert abs(la - lb) < 1e-12 and abs(lc - ld) < 1e-12
print("PASS: Lab 4.2 verified")`,
      referenceSolution: `import numpy as np

def compute_gae(rewards, values, dones, next_value, gamma=0.99, lam=0.95):
    rewards = np.asarray(rewards, dtype=float)
    values = np.asarray(values, dtype=float)
    dones = np.asarray(dones, dtype=float)
    T = len(rewards)
    advantages = np.zeros(T, dtype=float)
    gae = 0.0
    nv = float(next_value)
    for t in range(T - 1, -1, -1):
        mask = 1.0 - dones[t]
        delta = rewards[t] + gamma * nv * mask - values[t]
        gae = delta + gamma * lam * mask * gae
        advantages[t] = gae
        nv = values[t]
    returns = advantages + values
    return advantages, returns

def ppo_clip_loss(logp_new, logp_old, advantages, clip_eps=0.2):
    logp_new = np.asarray(logp_new, dtype=float)
    logp_old = np.asarray(logp_old, dtype=float)
    advantages = np.asarray(advantages, dtype=float)
    ratio = np.exp(logp_new - logp_old)
    surr1 = ratio * advantages
    surr2 = np.clip(ratio, 1.0 - clip_eps, 1.0 + clip_eps) * advantages
    loss = -float(np.mean(np.minimum(surr1, surr2)))
    clip_frac = float(np.mean(np.abs(ratio - 1.0) > clip_eps))
    return loss, clip_frac`,
      researchExtension:
        'Add advantage normalization `(adv - adv.mean()) / (adv.std() + 1e-8)` and track the approximate KL divergence `mean((ratio - 1) - log(ratio))` over multiple SGD epochs on the same rollout to observe early stopping.',
    },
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
      implement: 'Code `tiled_online_attention` in pure NumPy using running $(m_i, \\ell_i)$ online softmax rescaling without allocating an $N_q \\times N_{kv}$ matrix.',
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
    codeExercise: {
      id: 'lab-4-3',
      title: 'Tiled Online Softmax Attention (FlashAttention-Style)',
      goal: 'Implement exact tiled online softmax attention in pure NumPy without ever materializing an $N_q \\times N_{kv}$ matrix, matching naive attention within $10^{-12}$ even under extreme logit scales.',
      estimatedMinutes: 20,
      difficulty: 'Intermediate',
      problemStatement: [
        'Given query matrix $Q \\in \\mathbb{R}^{N_q \\times d}$, key matrix $K \\in \\mathbb{R}^{N_{kv} \\times d}$, and value matrix $V \\in \\mathbb{R}^{N_{kv} \\times d_v}$, compute exact scaled dot-product attention $\\operatorname{softmax}(QK^\\top / \\sqrt{d}) V$ purely by iterating over tiles of size `(block_q, block_kv)`.',
        'Your inner loop may only compute local score tiles `scores` of shape `(bq, bkv)`, rescaling the running accumulator `acc` and normalizer `l_i` whenever a tile discovers a larger row maximum.',
      ],
      mathSpec: [
        'S_{ij} = \\frac{Q_i K_j^\\top}{\\sqrt{d}} \\in \\mathbb{R}^{B_q \\times B_{kv}}',
        'm_{\\text{new}} = \\max\\bigl(m_i,\\; \\max_{\\text{col}} S_{ij}\\bigr), \\qquad \\alpha = e^{m_i - m_{\\text{new}}}, \\qquad P_{ij} = e^{S_{ij} - m_{\\text{new}}}',
        '\\ell_i \\leftarrow \\alpha \\ell_i + \\sum_{\\text{col}} P_{ij}, \\qquad \\text{acc}_i \\leftarrow \\alpha\\,\\text{acc}_i + P_{ij} V_j, \\qquad O_i = \\frac{\\text{acc}_i}{\\ell_i}',
      ],
      functionSpec: {
        signature: 'tiled_online_attention(Q, K, V, block_q=4, block_kv=4) -> np.ndarray',
        parameters: [
          { name: 'Q', type: 'np.ndarray (N_q, d)', description: 'Query matrix with head dimension $d$.' },
          { name: 'K', type: 'np.ndarray (N_kv, d)', description: 'Key matrix sharing dimension $d$ with $Q$.' },
          { name: 'V', type: 'np.ndarray (N_kv, d_v)', description: 'Value matrix with output width $d_v$.' },
          { name: 'block_q, block_kv', type: 'int', description: 'Tile sizes controlling the maximum intermediate score block `(block_q, block_kv)`.' },
        ],
        returns: 'Output array `out` of shape `(N_q, d_v)` matching exact scaled dot-product attention within $10^{-12}$.',
      },
      requirements: [
        'Initialize `m_i = np.full(bq, -np.inf)`, `l_i = np.zeros(bq)`, and `acc = np.zeros((bq, d_v))` per query tile.',
        'Do not allocate or compute the full `(N_q, N_kv)` matrix outside `naive_attention` (used only in verification).',
        'Handle non-divisible tile tails naturally by slicing `Q[i : i + block_q]` and using `bq = q_tile.shape[0]`.',
        'Divide `acc` by `l_i[:, None]` exactly once after completing all key/value tiles for the current query block.',
      ],
      edgeCases: [
        'Non-divisible sequence lengths such as `N_q = 13, N_kv = 17` with `block_q = 4, block_kv = 5`.',
        'Extreme logit magnitude (`Q * 50, K * 50`): subtracting `m_new` prevents `exp()` overflow (`inf`/`nan`) while `exp(-inf - m_new) == 0.0` cleanly initializes the first tile.',
        'Check that `max_err < 1e-12` across both normal and extreme-scale inputs.',
      ],
      starterCode: `import numpy as np

def tiled_online_attention(Q, K, V, block_q=4, block_kv=4):
    n_q, d = Q.shape
    n_kv = K.shape[0]
    d_v = V.shape[1]
    scale = 1.0 / np.sqrt(d)
    out = np.empty((n_q, d_v), dtype=float)

    for i in range(0, n_q, block_q):
        q_tile = Q[i : i + block_q]
        bq = q_tile.shape[0]
        m_i = np.full(bq, -np.inf, dtype=float)
        l_i = np.zeros(bq, dtype=float)
        acc = np.zeros((bq, d_v), dtype=float)

        for j in range(0, n_kv, block_kv):
            k_tile = K[j : j + block_kv]
            v_tile = V[j : j + block_kv]
            # TODO 1: compute tile scores (bq, bkv) scaled by 1/sqrt(d)
            # TODO 2: compute m_new, alpha = exp(m_i - m_new), and p_tile = exp(scores - m_new[:, None])
            # TODO 3: rescale l_i and acc by alpha, then accumulate p_tile sums and p_tile @ v_tile
            raise NotImplementedError

        out[i : i + block_q] = acc / l_i[:, None]
    return out`,
      sampleIO: {
        input: 'Q (13, 8), K (17, 8), V (17, 6), block_q=4, block_kv=5 (and 50x extreme logits)',
        expectedOutput: 'max_err=2.78e-16, extreme_err=1.11e-16',
      },
      assertions: `def naive_attention(Q, K, V):
    scores = (Q @ K.T) / np.sqrt(Q.shape[1])
    scores = scores - np.max(scores, axis=1, keepdims=True)
    probs = np.exp(scores)
    probs = probs / np.sum(probs, axis=1, keepdims=True)
    return probs @ V

rng = np.random.default_rng(7)
Q = rng.normal(size=(13, 8))
K = rng.normal(size=(17, 8))
V = rng.normal(size=(17, 6))

ref = naive_attention(Q, K, V)
tiled = tiled_online_attention(Q, K, V, block_q=4, block_kv=5)
max_err = float(np.max(np.abs(tiled - ref)))

ref_ext = naive_attention(Q * 50.0, K * 50.0, V)
tiled_ext = tiled_online_attention(Q * 50.0, K * 50.0, V, block_q=3, block_kv=7)
ext_err = float(np.max(np.abs(tiled_ext - ref_ext)))

print(f"max_err={max_err:.2e}, extreme_err={ext_err:.2e}")
assert max_err < 1e-12, f"Tiled mismatch: {max_err}"
assert ext_err < 1e-12, f"Extreme logit mismatch: {ext_err}"
assert np.isfinite(tiled_ext).all(), "Output must remain finite"
print("PASS: Lab 4.3 verified")`,
      referenceSolution: `import numpy as np

def tiled_online_attention(Q, K, V, block_q=4, block_kv=4):
    n_q, d = Q.shape
    n_kv = K.shape[0]
    d_v = V.shape[1]
    scale = 1.0 / np.sqrt(d)
    out = np.empty((n_q, d_v), dtype=float)

    for i in range(0, n_q, block_q):
        q_tile = Q[i : i + block_q]
        bq = q_tile.shape[0]
        m_i = np.full(bq, -np.inf, dtype=float)
        l_i = np.zeros(bq, dtype=float)
        acc = np.zeros((bq, d_v), dtype=float)

        for j in range(0, n_kv, block_kv):
            k_tile = K[j : j + block_kv]
            v_tile = V[j : j + block_kv]
            scores = (q_tile @ k_tile.T) * scale
            m_new = np.maximum(m_i, np.max(scores, axis=1))
            alpha = np.exp(m_i - m_new)
            p_tile = np.exp(scores - m_new[:, None])
            l_i = l_i * alpha + np.sum(p_tile, axis=1)
            acc = acc * alpha[:, None] + p_tile @ v_tile
            m_i = m_new

        out[i : i + block_q] = acc / l_i[:, None]
    return out`,
      researchExtension:
        'Add a `causal=True` flag skipping any key tile whose minimum index exceeds the query tile’s maximum index—measuring how causal block-skipping cuts both FLOPs and inner-loop iterations nearly in half.',
    },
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
      implement: 'Code paired SE, vectorized percentile bootstrap $95\\%$ CI, and a null Monte-Carlo cherry-picking audit in pure NumPy.',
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
    codeExercise: {
      id: 'lab-4-4',
      title: 'Paired Multi-Seed CI, Bootstrap & Cherry-Picking Audit',
      goal: 'Implement paired mean $\\pm$ SE, percentile bootstrap $95\\%$ CI, and a null Monte-Carlo audit showing how best-of-$8$ cherry-picking explodes false positives from $1.3\\%$ to $84.5\\%$.',
      estimatedMinutes: 15,
      difficulty: 'Foundational',
      problemStatement: [
        'Given paired benchmark scores across the same $n$ random seeds for a baseline and a candidate method, compute the paired mean difference $\\bar{d}$, standard error $\\text{SE}(\\bar{d})$, nonparametric bootstrap $95\\%$ confidence interval, and the misleading single-best-seed delta.',
        'Then simulate $2{,}000$ null experiments ($\\Delta = 0$, $n = 8$ seeds, $\\sigma = 1.0$) to measure how often reporting `max(diffs) > 0.8` produces a false positive compared to averaging all $8$ seeds (`mean(diffs) > 0.8`).',
      ],
      mathSpec: [
        'd_i = y_i^{\\text{cand}} - y_i^{\\text{base}}, \\qquad \\bar{d} = \\frac{1}{n}\\sum_{i=1}^{n} d_i, \\qquad \\text{SE} = \\frac{s_d}{\\sqrt{n}}',
        '\\bar{d}^{*(b)} = \\frac{1}{n}\\sum_{j=1}^{n} d_{I_{bj}}, \\qquad \\text{CI}_{95\\%} = \\bigl[Q_{0.025}(\\bar{d}^*),\\; Q_{0.975}(\\bar{d}^*)\\bigr]',
        '\\text{FP}_{\\text{max}} = P\\!\\left(\\max_{1 \\le i \\le n} d_i > \\tau \\;\\middle|\\; \\Delta = 0\\right) \\gg P\\!\\left(\\bar{d} > \\tau \\;\\middle|\\; \\Delta = 0\\right)',
      ],
      functionSpec: {
        signature: 'paired_summary(baseline, candidate, n_boot=4000, seed=0) -> dict[str, float]',
        parameters: [
          { name: 'baseline, candidate', type: 'array-like (n,)', description: 'Paired metric scores evaluated on identical random seeds.' },
          { name: 'n_boot', type: 'int', description: 'Number of bootstrap resamples $B$ (default `4000`).' },
          { name: 'seed', type: 'int', description: 'Deterministic RNG seed for `np.random.default_rng(seed)`.' },
        ],
        returns: '`paired_summary` returns a dict with keys `mean_diff`, `se_diff`, `ci_low`, `ci_high`, `best_seed_diff`, and `significant`; `cherry_pick_rates` returns `(fp_best, fp_mean)`.',
      },
      requirements: [
        'Compute sample standard error using Bessel’s correction `ddof=1` divided by `np.sqrt(n)` (returning `0.0` when `n <= 1`).',
        'Draw bootstrap indices vectorized via `rng.integers(0, n, size=(n_boot, n))` and compute percentiles `[2.5, 97.5]`.',
        'Flag `significant = float(ci_low > 0.0 or ci_high < 0.0)`.',
        'In `cherry_pick_rates(n_trials=2000, n_seeds=8, sigma=1.0, threshold=0.8, seed=42)`, sample shape `(n_trials, n_seeds)` from `N(0, sigma)`.',
      ],
      edgeCases: [
        'On our null dataset, `mean_diff` is literally `0.000` with `95% CI` spanning zero, yet `best_seed_diff` reads `+1.600`—quantifying why max-seed headlines deceive.',
        'When `candidate = baseline + 1.5` identically across all seeds, `se_diff` must be `0.0`, `ci_low == ci_high == 1.5`, and `significant == 1.0`.',
      ],
      starterCode: `import numpy as np

def paired_summary(baseline, candidate, n_boot=4000, seed=0):
    base = np.asarray(baseline, dtype=float)
    cand = np.asarray(candidate, dtype=float)
    diffs = cand - base
    n = len(diffs)
    # TODO 1: compute mean_diff and sample SE (ddof=1)
    # TODO 2: resample bootstrap means using np.random.default_rng(seed)
    # TODO 3: extract percentile [2.5, 97.5] CI and best_seed_diff
    raise NotImplementedError

def cherry_pick_rates(n_trials=2000, n_seeds=8, sigma=1.0, threshold=0.8, seed=42):
    rng = np.random.default_rng(seed)
    diffs = rng.normal(0.0, sigma, size=(n_trials, n_seeds))
    # TODO 4: compute fp_best = mean(max(diffs, axis=1) > threshold)
    #         and fp_mean = mean(mean(diffs, axis=1) > threshold)
    raise NotImplementedError`,
      sampleIO: {
        input: '8-seed paired arrays (null effect) + 2000 null trials (n_seeds=8, sigma=1.0, threshold=0.8)',
        expectedOutput: `mean=+0.000, se=0.285, ci=[-0.475, +0.575], best_seed=+1.600
null_fp_best=0.845, null_fp_mean=0.013`,
      },
      assertions: `base_null = np.array([72.1, 71.4, 73.0, 70.8, 72.6, 71.9, 73.2, 71.0])
cand_null = np.array([72.2, 70.6, 73.5, 72.4, 72.0, 71.5, 72.5, 71.3])
s = paired_summary(base_null, cand_null, n_boot=4000, seed=0)
fp_best, fp_mean = cherry_pick_rates(n_trials=2000, n_seeds=8, sigma=1.0, threshold=0.8, seed=42)

print(
    f"mean={s['mean_diff']:+.3f}, se={s['se_diff']:.3f}, "
    f"ci=[{s['ci_low']:+.3f}, {s['ci_high']:+.3f}], best_seed={s['best_seed_diff']:+.3f}"
)
print(f"null_fp_best={fp_best:.3f}, null_fp_mean={fp_mean:.3f}")

assert s["significant"] == 0.0, "Null CI must span zero"
assert s["best_seed_diff"] > 1.5, "Single best seed should look misleadingly large"
assert fp_best > 0.75 and fp_mean < 0.05, "Cherry-picking must inflate FP drastically"

# Edge case: constant positive gain has zero SE and significant CI
s_real = paired_summary(base_null, base_null + 1.5, n_boot=1000, seed=0)
assert s_real["se_diff"] == 0.0 and s_real["ci_low"] == 1.5 and s_real["significant"] == 1.0
print("PASS: Lab 4.4 verified")`,
      referenceSolution: `import numpy as np

def paired_summary(baseline, candidate, n_boot=4000, seed=0):
    base = np.asarray(baseline, dtype=float)
    cand = np.asarray(candidate, dtype=float)
    diffs = cand - base
    n = len(diffs)
    mean_diff = float(np.mean(diffs))
    se_diff = float(np.std(diffs, ddof=1) / np.sqrt(n)) if n > 1 else 0.0
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, n, size=(n_boot, n))
    boot_means = diffs[idx].mean(axis=1)
    ci_low, ci_high = np.percentile(boot_means, [2.5, 97.5])
    return {
        "mean_diff": mean_diff,
        "se_diff": se_diff,
        "ci_low": float(ci_low),
        "ci_high": float(ci_high),
        "best_seed_diff": float(np.max(diffs)),
        "significant": float(ci_low > 0.0 or ci_high < 0.0),
    }

def cherry_pick_rates(n_trials=2000, n_seeds=8, sigma=1.0, threshold=0.8, seed=42):
    rng = np.random.default_rng(seed)
    diffs = rng.normal(0.0, sigma, size=(n_trials, n_seeds))
    fp_best = float(np.mean(np.max(diffs, axis=1) > threshold))
    fp_mean = float(np.mean(np.mean(diffs, axis=1) > threshold))
    return fp_best, fp_mean`,
      researchExtension:
        'Implement the Interquartile Mean (IQM)—averaging only the middle $50\\%$ of sorted differences—and compare its robustness against standard mean when a single diverged seed crashes to $-15.0$.',
    },
  },
];
