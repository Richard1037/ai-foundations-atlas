import type { ModuleMeta } from '../types/curriculum';

export const STAGE3_MODULES: ModuleMeta[] = [
  // =========================================================================
  // 3.1 — TRANSFORMER INTERNALS & MODERN ARCHITECTURE
  // =========================================================================
  {
    id: 'm3-1',
    stageId: 'stage-3',
    order: '3.1',
    slug: 'transformer-internals',
    title: 'Transformer Internals & Modern Architecture',
    subtitle: 'Scaled dot-product attention, RoPE, SwiGLU, Pre-Norm, GQA, KV Cache, and MoE.',
    estimatedTime: '60 min',
    status: 'live',
    prerequisites: ['m2-2', 'm2-4'],
    masteryCriteria: {
      explain: 'Derive why $\\sqrt{d_k}$ stabilizes softmax variance, why RoPE yields relative displacement inner products, and how GQA reduces KV-cache memory pressure.',
      verify: 'Confirm zero upper-triangular attention mass, invariance to perturbing future value rows, and exact RoPE shift invariance across $+7$ offset.',
    },
    transferExercise: {
      title: 'Compute KV-Cache Footprint & GQA Memory Break-Even',
      prompt: 'For a 32-layer BF16 model with $n_q = 32, d_{\\text{head}} = 128$, compute total KV-cache GB at batch size $B = 16$ and context length $L = 32{,}768$ for MHA ($n_{\\text{kv}} = 32$), GQA ($n_{\\text{kv}} = 8$), and MQA ($n_{\\text{kv}} = 1$). Identify which configurations fit inside a single 80 GB H100 after subtracting 16 GB for 8B BF16 weights.',
      hints: [
        'Use $2 \\cdot n_{\\text{layers}} \\cdot B \\cdot L \\cdot n_{\\text{kv}} \\cdot d_{\\text{head}} \\cdot 2$ bytes ($2$ for K and V, $2$ bytes for BF16).',
        'Express result in decimal GB ($10^9$) or GiB ($2^{30}$) and state the convention explicitly.',
      ],
      verificationChecklist: [
        'Computed exact factor-of-4 drop from MHA to GQA and factor-of-32 drop to MQA.',
        'Accounted for both K and V tensors plus 2 bytes per BF16 element.',
        'Evaluated total VRAM against the 80 GB H100 budget after subtracting weights.',
      ],
      referenceOutline: 'Using GiB ($2^{30}$ bytes), MQA takes $2 \\cdot 32 \\cdot 16 \\cdot 32768 \\cdot 1 \\cdot 128 \\cdot 2 / 2^{30} = 8$ GiB, GQA takes $64$ GiB, and MHA takes $256$ GiB. After ~15–16 GB for 8B BF16 weights, only MQA fits comfortably at $B=16, L=32\\text{K}$; GQA is right at the 80 GB edge (leaving no room for activations/workspace), and MHA OOMs by over $3\\times$.',
    },
    keyQuestions: [
      'Why do we divide $QK^\\top$ by $\\sqrt{d_k}$ before $\\operatorname{softmax}$?',
      'How does RoPE encode relative token distance $(m - n)$ without adding a learned lookup table?',
      'Why does KV Cache shift decoding from compute-bound to memory-bandwidth-bound?',
    ],
    justInTimeMath: [
      'Softmax variance scaling: $\\frac{QK^\\top}{\\sqrt{d_k}}$ keeps logit variance near $1$',
      '2D orthogonal rotation matrix $R(\\theta_i m)$ satisfying $R_m^\\top R_n = R_{n - m}$',
      'KV Cache byte count: $2 \\cdot n_{\\text{layers}} \\cdot B \\cdot L \\cdot n_{\\text{kv}} \\cdot d_{\\text{head}} \\cdot b$',
    ],
    keyConcepts: [
      {
        id: 'c-scaled-attn',
        term: 'Scaled Dot-Product Attention',
        oneLiner: 'Divides pairwise similarity scores $QK^\\top$ by $\\sqrt{d_k}$ before causal masking and $\\operatorname{softmax}$.',
        explanation:
          'When query and key entries have zero mean and unit variance, summing $d_k$ products produces logits with variance $d_k$. Without the $1/\\sqrt{d_k}$ divisor, large widths push $\\operatorname{softmax}$ into saturated one-hot corners where gradients vanish almost completely.',
        whyItMatters:
          'Proper logit scaling enables stable training of wide attention heads and anchors modern variants like QK-Norm and soft-capping.',
        zhTerm: '缩放点积注意力',
        zhNote: '将 $QK^\\top$ 除以 $\\sqrt{d_k}$，使点积方差维持在 $O(1)$，避免 softmax 饱和导致梯度消失。',
      },
      {
        id: 'c-rope',
        term: 'RoPE (Rotary Position Embedding)',
        oneLiner: 'Rotates $Q$ and $K$ pairs by position-dependent angles so dot products depend only on relative offset $(m - n)$.',
        explanation:
          'Rather than adding position vectors to token embeddings, RoPE twists query and key subspaces at multi-frequency angles. Because 2D rotations satisfy $R_m^\\top R_n = R_{n - m}$, attention scores naturally sense relative token distance without learned absolute lookup tables.',
        whyItMatters:
          'Dominates modern open-weight LLMs and anchors active research on context-length extension such as PI and YaRN.',
        zhTerm: '旋转位置编码（RoPE）',
        zhNote: '对 $Q/K$ 二维子空间施加与位置相关的正交旋转，利用 $R_m^\\top R_n = R_{n-m}$ 自然引入相对位置偏移。',
      },
      {
        id: 'c-kv-cache',
        term: 'KV Cache & GQA',
        oneLiner: 'Stores past Key/Value tensors during autoregressive generation; GQA shares KV heads across query groups.',
        explanation:
          'Without caching, generating token $t$ recomputes keys and values for all $t - 1$ prior tokens. Caching saves FLOPs but saturates HBM memory bandwidth at long contexts; Grouped-Query Attention (GQA) cuts KV footprint by sharing each KV head across $n_q / n_{\\text{kv}}$ query heads.',
        whyItMatters:
          'Primary systems lever for inference latency, long-context serving concurrency, and KV-compression research.',
        zhTerm: 'KV 缓存与分组查询注意力（GQA）',
        zhNote: '缓存历史键值省去重复计算但受限于显存带宽；GQA 让多组查询共享 KV 头以成倍压缩显存。',
      },
      {
        id: 'c-moe',
        term: 'Mixture of Experts (MoE)',
        oneLiner: 'Sparse FFN layers that route each token to only $\\text{top-}k$ experts, decoupling parameter count from FLOPs.',
        explanation:
          'An MoE Transformer stores huge total capacity across dozens of parallel SwiGLU MLP experts, yet activates only a small subset (e.g., $k = 2$ out of $8$ or $8$ out of $64$) per token—cutting training and inference compute per step while preserving high capacity.',
        whyItMatters:
          'Raises key active research problems in load-balancing auxiliary losses, router collapse, and expert specialization.',
        zhTerm: '混合专家模型（MoE）',
        zhNote: '每个 token 仅激活 $\\text{top-}k$ 个稀疏 FFN 专家，解耦总参数容量与单步计算量。',
      },
    ],
    resources: [
      {
        id: 'r-3-1-3b1b',
        kind: 'video',
        title: '3Blue1Brown: Attention in Transformers, Step-by-Step',
        author: 'Grant Sanderson',
        duration: '26 min',
        url: 'https://www.youtube.com/watch?v=eMlx5fFNoYc',
        why: 'Crystal-clear geometric visualization of query–key dot products, causal masking, and multi-head value updates.',
        exactLocation: 'Full video (queries, keys, masking & values)',
        videoEmbed: {
          youtubeId: 'eMlx5fFNoYc',
          startSeconds: 0,
        },
      },
      {
        id: 'r-3-1-rope',
        kind: 'paper',
        title: 'RoFormer: Enhanced Transformer with Rotary Position Embedding',
        author: 'Su, Lu, Pan, Wen & Liu (2021)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/2104.09864',
        why: 'Concise derivation showing how absolute 2D rotations induce exact relative position inner products.',
        exactLocation: 'Section 3.1–3.2 & Fig. 1 (RoPE formulation)',
        excerpt: {
          quote:
            'By rotating query and key pairs with position-dependent orthogonal matrices $R_m$ and $R_n$, their inner product depends solely on the relative displacement $m - n$.',
          sourceLabel: 'Paraphrased summary of Su et al. (2021)',
          figureId: 'rope-relative-rotation',
          figureCaption:
            'Redrawn schematic: shifting both positions by $+s$ rotates $q_m$ and $k_n$ equally around the unit circle, leaving the relative angle $\\Delta\\theta = (m - n)\\theta$ and dot product invariant.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual schematic after Su et al. (2021); illustrative 2D rotation pair.',
        },
      },
      {
        id: 'r-3-1-cs336',
        kind: 'interactive',
        title: 'Stanford CS336: Language Modeling from Scratch',
        author: 'Percy Liang & Tatsunori Hashimoto',
        duration: 'Multi-week',
        url: 'https://stanford-cs336.github.io/',
        why: 'The single best modern research-oriented course building a Transformer, RoPE, SwiGLU, and GQA from first principles.',
        exactLocation: 'Lectures 1–3 & Assignment 1 (Basics)',
      },
    ],
  },

  // =========================================================================
  // 3.2 — PRE-TRAINING, TOKENIZATION & SCALING LAWS
  // =========================================================================
  {
    id: 'm3-2',
    stageId: 'stage-3',
    order: '3.2',
    slug: 'pretraining-scaling-laws',
    title: 'Pre-training, Tokenization & Scaling Laws',
    subtitle: 'BPE, next-token prediction, Chinchilla compute-optimal ratios, and in-context learning.',
    estimatedTime: '50 min',
    status: 'live',
    prerequisites: ['m3-1', 'm1-2'],
    masteryCriteria: {
      explain: 'Explain why perplexity requires matched tokenizers (or bits-per-byte), state Hoffmann et al. (2022) Approach 3, and note that $C \\approx 6ND$ omits $O(L^2 d)$ attention FLOPs.',
      verify: 'Confirm `[1,1,1] -> [99,1]` merge behavior, exact `6ND = C` budget satisfaction, and strict local optimality vs. $\\pm 5\\%$ perturbations.',
    },
    transferExercise: {
      title: 'When Does Long Context Break $C \\approx 6ND$?',
      prompt: 'For a dense decoder Transformer with $L$ layers, hidden width $d$, and context length $S$, compare the per-token linear/FFN FLOPs ($\\approx 6N$ with $N \\approx 12 L d^2$) against self-attention score/value FLOPs ($\\approx 12 L S d$ forward+backward per token). At what context length $S$ does attention match linear FLOPs for a Llama-style model with $d = 4096$?',
      hints: [
        'Write total per-token FLOPs as $72 L d^2 + 12 L S d$ (check factor: $2 \\cdot 2 L S d$ forward, $\\times 3$ fwd+bwd $= 12 L S d$).',
        'Set $12 L S d = 72 L d^2$ and solve for $S$ in terms of $d$.',
      ],
      verificationChecklist: [
        'Showed $L$ cancels cleanly from the ratio between attention and dense MLP/proj FLOPs.',
        'Derived crossover scale $S \\approx 6d$ (or noted exact causal $\\tfrac{1}{2}$ factor giving $S \\approx 12d$).',
        'Explained why long-context training invalidates naive $6ND$ IsoFLOP budgeting.',
      ],
      referenceOutline: 'Using full causal attention ($6 L S d$ fwd+bwd per token, half of bidirectional) vs. dense weights ($\\approx 72 L d^2$ per token for $N \\approx 12 L d^2$), parity occurs around $S \\approx 12 d \\approx 49{,}152$ tokens at $d = 4096$ (or $S \\approx 6d$ without causal halving). Beyond this scale, scaling laws must explicitly include sequence length $S$.',
    },
    keyQuestions: [
      'Why does subword tokenization (BPE) create surprising failure modes on arithmetic and rare languages?',
      'Given a fixed FLOP budget $C$, how should you split compute between model size $N$ and tokens $D$?',
      'How does simple next-token prediction induce emergent in-context learning?',
    ],
    justInTimeMath: [
      'Cross-entropy loss & perplexity: $\\operatorname{PPL} = \\exp(\\mathcal{L})$',
      'Compute approximation for dense decoders at moderate context: $C \\approx 6ND$ (omits $O(L^2 d)$ attention FLOPs)',
      'Hoffmann et al. (2022) Approach 3 parametric loss law: $L(N, D) = E + A N^{-\\alpha} + B D^{-\\beta}$',
    ],
    keyConcepts: [
      {
        id: 'c-bpe',
        term: 'BPE Tokenization',
        oneLiner: 'Greedy frequency-based merge algorithm turning raw UTF-8 bytes into compact subword tokens.',
        explanation:
          'Starting from $256$ single-byte symbols, Byte-Pair Encoding repeatedly merges the most frequent adjacent pair into a new vocabulary token. Common English words compress into single tokens while rare strings fall back cleanly to UTF-8 bytes without unknown-token errors.',
        whyItMatters:
          'Tokenization boundaries dictate compute efficiency, character-level spelling errors, arithmetic splits, and multilingual cost fairness.',
        zhTerm: '字节对编码（BPE）分词',
        zhNote: '从 256 个字节出发贪心合并最高频相邻对，兼顾高频词压缩率与罕见词零未登录词回退。',
      },
      {
        id: 'c-perplexity',
        term: 'Cross-Entropy & Perplexity',
        oneLiner: 'Negative log-likelihood per token $\\mathcal{L}$; exponentiating yields effective branching factor $\\operatorname{PPL} = \\exp(\\mathcal{L})$.',
        explanation:
          'A perplexity of $10$ means the model is on average as uncertain about the next token as rolling a fair $10$-sided die. Compare perplexities using the same tokenizer—otherwise finer vocabularies appear artificially lower in per-token loss.',
        whyItMatters:
          'Evaluating bits-per-byte removes tokenizer bias when comparing pre-training architectures or vocab sizes fairly.',
        zhTerm: '交叉熵与困惑度（PPL）',
        zhNote: '单 token 负对数似然取指数得到等效分支数；跨分词器比较应改用 bits-per-byte。',
      },
      {
        id: 'c-chinchilla',
        term: 'Chinchilla Scaling Laws',
        oneLiner: 'Under fixed training FLOPs $C \\approx 6ND$ (moderate context), parameters $N$ and tokens $D$ scale jointly.',
        explanation:
          'Hoffmann et al. (2022) Approach 3 fit $L(N, D) = E + AN^{-\\alpha} + BD^{-\\beta}$ and showed earlier LLMs were under-trained relative to parameter count. Their headline empirical rule targets $\\approx 20$ tokens per parameter ($D \\approx 20N$), while note $6ND$ omits quadratic $O(L^2 d)$ attention FLOPs at long contexts and inference-heavy deployments intentionally over-train smaller models past that ratio.',
        whyItMatters:
          'Scaling laws let researchers validate hypotheses cheaply at small compute budgets and forecast performance orders of magnitude ahead.',
        zhTerm: 'Chinchilla 缩放律',
        zhNote: 'Hoffmann et al. (2022) 方法 3 拟合 $L(N,D)$；注意 $C \\approx 6ND$ 省略了长上下文二次注意力开销。',
      },
      {
        id: 'c-icl',
        term: 'In-Context Learning (ICL)',
        oneLiner: 'Adapting behavior to a new task purely from prompt demonstrations with zero gradient updates.',
        explanation:
          'Pre-trained Transformers infer latent task structure directly across few-shot examples inside their forward pass—mechanistically linked to induction heads that copy and transform repeating prefix patterns across context.',
        whyItMatters:
          'Blurred the classical boundary between training time and inference time, motivating prompting and long-context retrieval research.',
        zhTerm: '上下文学习（ICL）',
        zhNote: '无需梯度更新，仅靠提示中的少样本示例在前向传播内推断并执行新任务。',
      },
    ],
    resources: [
      {
        id: 'r-3-2-karpathy-bpe',
        kind: 'video',
        title: "Andrej Karpathy: Let's Build the GPT Tokenizer",
        author: 'Andrej Karpathy',
        duration: '2 hrs 13 min',
        url: 'https://www.youtube.com/watch?v=zduSFxRajkE',
        why: 'Best hands-on walkthrough of byte-level BPE, regex pre-tokenization, and why LLMs struggle with spelling and arithmetic.',
        exactLocation: 'Opening hour (UTF-8, pair counts & merge loop)',
        videoEmbed: {
          youtubeId: 'zduSFxRajkE',
          startSeconds: 0,
        },
      },
      {
        id: 'r-3-2-chinchilla',
        kind: 'paper',
        title: 'Training Compute-Optimal Large Language Models (Chinchilla)',
        author: 'Hoffmann et al. (2022)',
        duration: '25 min',
        url: 'https://arxiv.org/abs/2203.15556',
        why: 'Defines the quantitative IsoFLOP and parametric loss framework for allocating compute between $N$ and $D$.',
        exactLocation: 'Sections 2–3 & Fig. 1–2 (IsoFLOP curves)',
        excerpt: {
          quote:
            'For every doubling of model size under a fixed compute-optimal recipe, training tokens should also roughly double to avoid wasting FLOPs on under-trained capacity.',
          sourceLabel: 'Paraphrased summary of Hoffmann et al. (2022)',
          figureId: 'chinchilla-isoflop',
          figureCaption:
            'Redrawn schematic: IsoFLOP U-curves at budgets $C_1 < C_2 < C_3$. The dashed locus connects minima $(N^*, D^*)$; shifting left yields inference-efficient over-trained models.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after Hoffmann et al. (2022), Fig. 2; not empirical runs.',
        },
      },
    ],
  },

  // =========================================================================
  // 3.3 — POST-TRAINING, ALIGNMENT & REASONING
  // =========================================================================
  {
    id: 'm3-3',
    stageId: 'stage-3',
    order: '3.3',
    slug: 'post-training-reasoning',
    title: 'Post-training, Alignment & Reasoning',
    subtitle: 'SFT, preference optimization (RLHF / DPO), verifiable rewards (GRPO), and test-time compute.',
    estimatedTime: '55 min',
    status: 'live',
    prerequisites: ['m3-1', 'm3-2', 'm4-1', 'm4-2'],
    optionalFrontier: true,
    masteryCriteria: {
      explain: 'Connect KL-regularized RLHF to DPO’s closed-form log-ratio loss and explain how GRPO removes PPO’s learned critic (building on Modules 4.1–4.2).',
      verify: 'Confirm DPO loss equals `ln(2)` when $\\pi_\\theta = \\pi_{\\text{ref}}$, stays finite at margin `-1000`, and returns exact zeros for all-0 / all-1 GRPO groups.',
    },
    transferExercise: {
      title: 'Analyze Length & Difficulty Bias in Standard GRPO',
      prompt: 'Compare standard GRPO advantage normalization $A_i = (r_i - \\mu) / (\\sigma + \\varepsilon)$ against Dr. GRPO ($A_i = r_i - \\mu$) for two binary-reward prompts: an easy prompt ($7/8$ pass) and a balanced prompt ($4/8$ pass). Compute exact advantage magnitudes on winning vs. losing rollouts and explain why dividing by $\\sigma$ amplifies noisy or extreme-difficulty prompts.',
      hints: [
        'For Bernoulli probability $p = k/G$, mean is $p$ and population std is $\\sqrt{p(1 - p)}$.',
        'Check how $1 / \\sqrt{p(1 - p)}$ behaves as $p \\to 1/8$ or $7/8$ vs. $p = 1/2$.',
      ],
      verificationChecklist: [
        'Computed exact numerical values for both $p = 7/8$ and $p = 4/8$ (and noted symmetry with $1/8$).',
        'Showed that dividing by $\\sigma$ makes a single outlier failure on a `7/8` prompt carry magnitude $\\approx 2.65$ vs. `1.0` at `4/8`.',
        'Discussed how per-sequence length averaging vs. constant normalization interacts with verbosity hacking.',
      ],
      referenceOutline: 'At `4/8`, $\\sigma = 0.5$, giving $A_{\\text{win}} = +1.0, A_{\\text{lose}} = -1.0$. At `7/8`, $\\sigma = \\sqrt{7}/8 \\approx 0.331$, so the single failure receives $A_{\\text{lose}} = -0.875 / 0.331 \\approx -2.65$—nearly $2.65\\times$ larger weight than balanced prompts! Removing the $1/\\sigma$ factor in Dr. GRPO eliminates difficulty-dependent gradient reweighting.',
    },
    keyQuestions: [
      'Why does SFT teach format and style well yet lag behind RL on preference or verifiable reasoning?',
      'How does DPO bypass training an explicit reward model?',
      'How does scaling test-time compute trade inference FLOPs for harder problem solving?',
    ],
    justInTimeMath: [
      'KL divergence penalty: $D_{\\text{KL}}(\\pi_\\theta \\,\\|\\, \\pi_{\\text{ref}})$',
      'DPO binary preference loss: $-\\log\\sigma(\\beta(\\Delta_w - \\Delta_l))$',
      'GRPO group advantage: $A_i = (r_i - \\mu) / (\\sigma + \\varepsilon)$',
    ],
    keyConcepts: [
      {
        id: 'c-sft-vs-rl',
        term: 'SFT vs. Preference / RL Post-training',
        oneLiner: 'SFT imitates demonstrations with positive likelihood; preference and RL methods explicitly push down errors.',
        explanation:
          'Cross-entropy imitation only rewards exact gold tokens, struggling to penalize plausible reasoning slips. Contrastive preference losses and online RL compare winning vs. losing completions directly, sculpting decision boundaries around mistakes (see Modules 4.1–4.2 for MDPs and policy gradients).',
        whyItMatters:
          'Modern frontier training recipes pair a short SFT warm-start with large-scale preference tuning or verifiable RL.',
        zhTerm: '监督微调与偏好/强化学习后训练',
        zhNote: 'SFT 仅做正样本似然模仿；偏好优化与在线 RL 同时显式压低错误回答概率。',
      },
      {
        id: 'c-dpo',
        term: 'DPO (Direct Preference Optimization)',
        oneLiner: 'Reparameterizes KL-constrained RLHF into a closed-form binary loss on chosen vs. rejected pairs.',
        explanation:
          'Instead of fitting a separate reward model and running unstable PPO loops, DPO derives the optimal policy analytically via log-ratios $\\beta \\log \\frac{\\pi_\\theta(y \\mid x)}{\\pi_{\\text{ref}}(y \\mid x)}$ against a frozen reference policy—enabling simple offline preference optimization.',
        whyItMatters:
          'Clarified the exact math of alignment objectives and sparked fast offline/online variants (SimPO, IPO, KTO).',
        zhTerm: '直接偏好优化（DPO）',
        zhNote: '利用 KL 约束 RLHF 的解析解将奖励建模化为偏好对相对参考策略的对数比分类损失。',
      },
      {
        id: 'c-grpo',
        term: 'GRPO (Group Relative Policy Optimization)',
        oneLiner: 'Replaces PPO’s learned value critic with a group-normalized baseline over $G$ sampled completions.',
        explanation:
          'For verifiable tasks (math, code), sample $G$ completions per prompt, score each deterministically, and normalize rewards by the group mean and standard deviation. Memory drops sharply because no separate value critic network is stored.',
        whyItMatters:
          'Powers open reasoning-model pipelines built on Reinforcement Learning with Verifiable Rewards (RLVR).',
        zhTerm: '组相对策略优化（GRPO）',
        zhNote: '用同一提示下 $G$ 条采样的组内统计量取代 PPO 的独立价值 Critic，大幅节省显存。',
      },
      {
        id: 'c-ttc',
        term: 'Test-Time Compute Scaling',
        oneLiner: 'Spending more inference steps (chain-of-thought, search, verification) to solve harder tasks with fixed weights.',
        explanation:
          'Longer deliberative traces, majority voting, and verifier-guided search turn problem accuracy into an increasing function of inference FLOPs—complementing pre-training parameter scaling.',
        whyItMatters:
          'One of the fastest-moving axes for pushing capability when pre-training compute or clean text data saturates.',
        zhTerm: '测试时算力扩展',
        zhNote: '固定模型权重，通过更长推理链、多次采样投票或验证器搜索将推理 FLOP 转化为准确率提升。',
      },
    ],
    resources: [
      {
        id: 'r-3-3-dpo',
        kind: 'paper',
        title: 'Direct Preference Optimization: Your Language Model is Secretly a Reward Model',
        author: 'Rafailov et al. (2023)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/2305.18290',
        why: 'Clean derivation bridging KL-constrained RLHF objectives and supervised pairwise ranking.',
        exactLocation: 'Section 4 (Direct Preference Optimization)',
        excerpt: {
          quote:
            'The optimal policy under a KL-regularized reward objective induces an exact closed-form implicit reward proportional to the log-ratio against the reference policy.',
          sourceLabel: 'Paraphrased summary of Rafailov et al. (2023)',
          figureId: 'dpo-grpo-pipeline',
          figureCaption:
            'Redrawn schematic contrasting offline DPO (pairwise log-ratio margin against frozen $\\pi_{\\text{ref}}$) with online critic-free GRPO (group-normalized verifiable rollouts).',
          provenance: 'schematic',
          provenanceNote: 'Conceptual pipeline after Rafailov et al. (2023) & Shao et al. (2024).',
        },
      },
      {
        id: 'r-3-3-grpo',
        kind: 'paper',
        title: 'DeepSeekMath: Pushing the Limits of Mathematical Reasoning (GRPO)',
        author: 'Shao et al. (2024)',
        duration: '25 min',
        url: 'https://arxiv.org/abs/2402.03300',
        why: 'Introduces critic-free Group Relative Policy Optimization (GRPO) for verifiable reasoning benchmarks.',
        exactLocation: 'Section 4.1 (Group Relative Policy Optimization)',
      },
    ],
  },

  // =========================================================================
  // 3.4 — GENERATIVE MODELS & SELF-SUPERVISED REPRESENTATIONS
  // =========================================================================
  {
    id: 'm3-4',
    stageId: 'stage-3',
    order: '3.4',
    slug: 'generative-ssl',
    title: 'Generative Models & Self-Supervised Representations',
    subtitle: 'VAE (ELBO), score-based diffusion, flow matching, MAE, CLIP, and JEPA.',
    estimatedTime: '65 min',
    status: 'live',
    prerequisites: ['m2-1', 'm3-1'],
    optionalFrontier: true,
    masteryCriteria: {
      explain: 'Contrast ELBO variational bounds, straight Flow Matching ODE transport vs. curved DDPM SDE chains, and contrastive (CLIP) vs. predictive (JEPA) SSL.',
      verify: 'Confirm exact endpoint recovery on constant fields, reduced Euler error from 4 to 40 steps on $dx/dt=-x$, symmetry, and $\\ln 4$ uniform CLIP baseline.',
    },
    transferExercise: {
      title: 'Why Independent Noise-Data Couplings Curve the Marginal Field',
      prompt: 'Even though every conditional linear path $x_t = (1 - t)x_0 + tx_1$ is perfectly straight, explain why the optimal learned marginal velocity field $v^*(x, t) = \\mathbb{E}[x_1 - x_0 \\mid x_t = x]$ still curves whenever independent $(x_0, x_1)$ pairs cross in space. How does minibatch Optimal Transport coupling alleviate crossing paths?',
      hints: [
        'Consider two pairs $(x_0^{(1)}, x_1^{(1)})$ and $(x_0^{(2)}, x_1^{(2)})$ that intersect at $t = 0.5$.',
        'An ODE trajectory cannot cross itself, so the conditional expectation averages the two velocities at the intersection.',
      ],
      verificationChecklist: [
        'Distinguished conditional velocity $u_t(x_t \\mid x_0, x_1)$ from marginal velocity $v^*(x, t)$.',
        'Explained why averaging crossing conditional velocities bends trajectories away from modes.',
        'Linked OT coupling (or Reflow) to shorter, non-crossing paths needing fewer Euler steps.',
      ],
      referenceOutline: 'At any crossing point $x_t = x$ shared by two independent $(x_0, x_1)$ segments, the $L_2$-optimal marginal vector field outputs the average velocity of all passing segments, forcing deterministic ODE trajectories to bend around intersections instead of crossing. Minibatch OT pairs nearby noise samples to nearby data modes, eliminating most crossings and straightening $v^*(x, t)$.',
    },
    keyQuestions: [
      'Why do VAEs blur images while Diffusion / Flow Matching synthesize sharp multi-modal distributions?',
      'What single simplification makes Flow Matching easier to train and sample than classic DDPM?',
      'How do contrastive (CLIP) and predictive (MAE/JEPA) SSL learn representations without human labels?',
    ],
    justInTimeMath: [
      'ELBO decomposition: $\\mathbb{E}_q[\\log p(x \\mid z)] - D_{\\text{KL}}(q(z \\mid x) \\,\\|\\, p(z))$',
      'Linear Flow Matching velocity target: $u_t = x_1 - x_0$',
      'Symmetric InfoNCE loss: $\\frac{1}{2}[\\operatorname{CE}(S, y) + \\operatorname{CE}(S^\\top, y)]$',
    ],
    keyConcepts: [
      {
        id: 'c-elbo',
        term: 'ELBO (Evidence Lower Bound)',
        oneLiner: 'Tractable lower bound on log-likelihood trading off reconstruction fidelity against latent KL regularity.',
        explanation:
          'Integrating over continuous latents $z$ is usually intractable. Variational inference introduces an encoder $q(z \\mid x)$ and maximizes expected reconstruction minus $D_{\\text{KL}}(q(z \\mid x) \\,\\|\\, p(z))$.',
        whyItMatters:
          'Foundational mathematical tool underlying VAEs, classic DDPM bounds, and latent diffusion autoencoders.',
        zhTerm: '证据下界（ELBO）',
        zhNote: '将难积分的对数似然下界拆为重建期望项与后验对先验的 KL 正则项。',
      },
      {
        id: 'c-flow-matching',
        term: 'Flow Matching & Diffusion',
        oneLiner: 'Learns a continuous vector field $v_\\theta(x_t, t)$ transporting Gaussian noise into complex data.',
        explanation:
          'Flow Matching interpolates linearly between noise $x_0$ and data $x_1$ and regresses a network onto the velocity vector $u_t = x_1 - x_0$—producing straighter, simulation-free training objectives and much faster ODE sampling than curved DDPM SDE chains.',
        whyItMatters:
          'Unifies state-of-the-art image, video, audio, and robotic action-policy generation backbones.',
        zhTerm: '流匹配与扩散模型',
        zhNote: '回归噪声到数据的线性插值速度场 $x_1 - x_0$，相比弯曲随机去噪轨迹可用更少步数完成 ODE 采样。',
      },
      {
        id: 'c-clip',
        term: 'Contrastive Alignment (CLIP)',
        oneLiner: 'Pulls matched image–text embeddings together while pushing unmatched batch pairs apart on the hypersphere.',
        explanation:
          'Using a symmetric InfoNCE objective over large-scale image–caption pairs produces a shared semantic space where images can be classified or retrieved zero-shot via natural language prompts.',
        whyItMatters:
          'Serves as the primary visual encoder bridge connecting perception to modern Vision-Language Models (VLMs).',
        zhTerm: '对比学习对齐（CLIP）',
        zhNote: '通过批内对称 InfoNCE 在单位超球面上拉近配对图文、推远负样本对。',
      },
      {
        id: 'c-jepa',
        term: 'Predictive SSL (MAE & JEPA)',
        oneLiner: 'Masks parts of an input and predicts missing content—in pixels (MAE) or abstract latent embeddings (JEPA).',
        explanation:
          'Masked Autoencoders reconstruct masked image patches directly; Joint-Embedding Predictive Architectures predict target encoder representations instead, discarding unpredictable low-level texture noise to focus on semantic structure.',
        whyItMatters:
          'Leading alternative to generative pixel prediction for video understanding and self-supervised world models.',
        zhTerm: '预测式自监督（MAE 与 JEPA）',
        zhNote: 'MAE 在像素空间重建掩码区域；JEPA 在抽象表征空间预测目标特征以舍弃低层随机纹理。',
      },
    ],
    resources: [
      {
        id: 'r-3-4-fm',
        kind: 'paper',
        title: 'Flow Matching for Generative Modeling',
        author: 'Lipman, Chen, Ben-Hamu, Nickel & Le (ICLR 2023)',
        duration: '25 min',
        url: 'https://arxiv.org/abs/2210.02747',
        why: 'Introduces simulation-free velocity regression and straight Optimal Transport probability paths.',
        exactLocation: 'Sections 3–4 (Conditional Flow Matching & OT paths)',
        excerpt: {
          quote:
            'Regressing onto conditional optimal-transport velocity vectors yields straighter trajectories that train stably without ODE simulation and sample accurately in far fewer steps.',
          sourceLabel: 'Paraphrased summary of Lipman et al. (2023)',
          figureId: 'flow-matching-ode-vs-sde',
          figureCaption:
            'Redrawn schematic comparing straight deterministic Flow Matching ODE trajectories against jittery stochastic reverse DDPM SDE paths.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual schematic after Lipman et al. (2023); illustrative 2D paths.',
        },
      },
      {
        id: 'r-3-4-clip',
        kind: 'paper',
        title: 'Learning Transferable Visual Models From Natural Language Supervision (CLIP)',
        author: 'Radford et al. (2021)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/2103.00020',
        why: 'Classic symmetric InfoNCE contrastive alignment paper unlocking zero-shot visual transfer.',
        exactLocation: 'Section 2.2–2.3 & Fig. 1 (Contrastive pre-training)',
      },
      {
        id: 'r-3-4-mit',
        kind: 'interactive',
        title: 'MIT 6.S184: Flow Matching and Diffusion Models',
        author: 'Peter Holderrieth & Ezra Erives',
        duration: 'Multi-week',
        url: 'https://diffusion.csail.mit.edu/',
        why: 'Cleanest modern lecture notes unifying SDE score matching and ODE flow matching.',
        exactLocation: 'Lectures 1–4 notes & labs',
      },
    ],
  },
];
