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
    estimatedTime: '6–8 hrs',
    status: 'live',
    prerequisites: ['m2-2', 'm2-4'],
    masteryCriteria: {
      explain: 'Derive why $\\sqrt{d_k}$ stabilizes softmax variance, why RoPE yields relative displacement inner products, and how GQA reduces KV-cache memory pressure.',
      implement: 'Implement `rope_2d` and numerically stable `causal_scaled_dot_product_attention` in pure NumPy.',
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
    codeExercise: {
      id: 'lab-3-1',
      title: 'Causal Scaled Dot-Product Attention & 2D RoPE Shift Invariance',
      goal: 'Implement numerically stable causal attention and 2D RoPE rotation in NumPy, proving zero future leakage and exact shift invariance $\\langle R_m q, R_n k \\rangle = \\langle R_{m+s} q, R_{n+s} k \\rangle$.',
      estimatedMinutes: 20,
      difficulty: 'Intermediate',
      problemStatement: [
        'Write two core decoder Transformer primitives in pure NumPy: `rope_2d(x, pos, theta=10000.0)` and `causal_scaled_dot_product_attention(Q, K, V)`.',
        'Verify three invariants simultaneously: strict zero attention mass above the main diagonal, row-wise probability sums equal to $1$, immunity of earlier outputs to perturbations in future value rows, and exact dot-product invariance when shifting both positions $(m, n)$ by $+s$.',
      ],
      mathSpec: [
        '\\operatorname{Attn}(Q, K, V) = \\operatorname{softmax}\\!\\left(\\frac{QK^\\top}{\\sqrt{d_k}} + M\\right) V, \\qquad M_{ij} = \\begin{cases} 0 & j \\le i \\\\ -\\infty & j > i \\end{cases}',
        '\\omega_i = \\theta^{-2i / d}, \\qquad \\begin{bmatrix} x_{2i}^{\\prime} \\\\ x_{2i+1}^{\\prime} \\end{bmatrix} = \\begin{bmatrix} \\cos(m\\omega_i) & -\\sin(m\\omega_i) \\\\ \\sin(m\\omega_i) & \\cos(m\\omega_i) \\end{bmatrix} \\begin{bmatrix} x_{2i} \\\\ x_{2i+1} \\end{bmatrix}',
        '\\langle R_m q, R_n k \\rangle = \\langle R_{m+s} q, R_{n+s} k \\rangle \\qquad \\forall s \\in \\mathbb{R}',
      ],
      functionSpec: {
        signature: 'rope_2d(x, pos, theta=10000.0) -> np.ndarray; causal_scaled_dot_product_attention(Q, K, V) -> tuple[np.ndarray, np.ndarray]',
        parameters: [
          { name: 'x', type: 'np.ndarray (..., d)', description: 'Input vector or tensor with even last dimension $d$.' },
          { name: 'pos', type: 'int | float', description: 'Token sequence position $m$.' },
          { name: 'theta', type: 'float', description: 'RoPE base frequency parameter (default `10000.0`).' },
          { name: 'Q, K, V', type: 'np.ndarray (L, d_k)', description: 'Query, Key, and Value matrices for sequence length $L$.' },
        ],
        returns: '`rope_2d` returns the rotated float array of shape matching `x`; `causal_scaled_dot_product_attention` returns `(out, weights)` of shapes `(L, d_k)` and `(L, L)`.',
      },
      requirements: [
        'In `rope_2d`, pair consecutive even/odd channels (`x[..., 0::2]`, `x[..., 1::2]`) with frequencies `theta ** (-np.arange(0, d, 2) / d)`.',
        'In `causal_scaled_dot_product_attention`, divide `Q @ K.T` by `np.sqrt(dk)` and mask strictly upper-triangular entries (`np.triu(..., k=1)`) with `-np.inf`.',
        'Subtract row-wise maximum before `np.exp` so softmax never overflows on large logits.',
        'Do not mutate input arrays `x`, `Q`, `K`, or `V`.',
      ],
      edgeCases: [
        'Assert `d % 2 == 0` in `rope_2d` because RoPE acts on 2D coordinate pairs.',
        'Row $0$ can only attend to key $0$, so `weights[0, 0]` must equal `1.0` and `weights[0, 1:]` must equal `0.0`.',
        'Avoid multiplying `-np.inf * 0`—mask logits before softmax, where `exp(-np.inf) == 0.0` cleanly.',
      ],
      starterCode: `import numpy as np

def rope_2d(x, pos, theta=10000.0):
    x = np.asarray(x, dtype=float)
    d = x.shape[-1]
    assert d % 2 == 0, "Last dimension must be even"
    # TODO 1: compute freqs = 1.0 / (theta ** (np.arange(0, d, 2) / d)) and angles = pos * freqs
    # TODO 2: rotate (x[..., 0::2], x[..., 1::2]) by (cos(angles), sin(angles))
    raise NotImplementedError

def causal_scaled_dot_product_attention(Q, K, V):
    Q = np.asarray(Q, dtype=float)
    K = np.asarray(K, dtype=float)
    V = np.asarray(V, dtype=float)
    L, dk = Q.shape
    # TODO 1: scores = (Q @ K.T) / np.sqrt(dk), mask upper triangle k=1 with -np.inf
    # TODO 2: stable row-wise softmax -> weights, return weights @ V, weights
    raise NotImplementedError`,
      sampleIO: {
        input: 'rng=default_rng(1), Q/K/V shape (4, 8), rope m=2, n=5, shift s=7',
        expectedOutput: 'upper_max=0.0, row_sum_min=1.0000, rope_diff_ok=True',
      },
      assertions: `rng = np.random.default_rng(1)
Q = rng.normal(0, 1, size=(4, 8))
K = rng.normal(0, 1, size=(4, 8))
V = rng.normal(0, 1, size=(4, 8))

out, attn = causal_scaled_dot_product_attention(Q, K, V)
upper_max = float(np.max(np.triu(attn, k=1)))
row_sum_min = float(attn.sum(axis=-1).min())

# Future perturbation must not affect earlier rows
V_future = V.copy()
V_future[3] += 100.0
out2, _ = causal_scaled_dot_product_attention(Q, K, V_future)
assert np.allclose(out[:3], out2[:3], atol=1e-12), "Causal leak detected"

# RoPE shift invariance check
q, k = Q[0], K[1]
d1 = float(np.dot(rope_2d(q, 2), rope_2d(k, 5)))
d2 = float(np.dot(rope_2d(q, 2 + 7), rope_2d(k, 5 + 7)))
rope_diff_ok = abs(d1 - d2) < 1e-12

print(f"upper_max={upper_max:.1f}, row_sum_min={row_sum_min:.4f}, rope_diff_ok={rope_diff_ok}")
assert np.allclose(np.triu(attn, k=1), 0.0, atol=1e-12), "Upper triangle must be zero"
assert np.allclose(attn.sum(axis=-1), 1.0, atol=1e-12), "Rows must sum to 1"
assert rope_diff_ok, f"RoPE shift invariance failed: {d1} vs {d2}"
print("PASS: Lab 3.1 verified")`,
      referenceSolution: `import numpy as np

def rope_2d(x, pos, theta=10000.0):
    x = np.asarray(x, dtype=float)
    d = x.shape[-1]
    assert d % 2 == 0, "Last dimension must be even"
    freqs = 1.0 / (theta ** (np.arange(0, d, 2, dtype=float) / d))
    angles = pos * freqs
    c, s = np.cos(angles), np.sin(angles)
    x_even, x_odd = x[..., 0::2], x[..., 1::2]
    out = np.empty_like(x)
    out[..., 0::2] = x_even * c - x_odd * s
    out[..., 1::2] = x_even * s + x_odd * c
    return out

def causal_scaled_dot_product_attention(Q, K, V):
    Q = np.asarray(Q, dtype=float)
    K = np.asarray(K, dtype=float)
    V = np.asarray(V, dtype=float)
    L, dk = Q.shape
    scores = (Q @ K.T) / np.sqrt(dk)
    mask = np.triu(np.ones((L, L), dtype=bool), k=1)
    scores = np.where(mask, -np.inf, scores)
    scores = scores - np.max(scores, axis=-1, keepdims=True)
    exp_s = np.exp(scores)
    weights = exp_s / np.sum(exp_s, axis=-1, keepdims=True)
    return weights @ V, weights`,
      researchExtension:
        'Test how `dot(rope_2d(q, 0), rope_2d(q, m))` decays on average as relative distance $m$ grows from $0$ to $2048$ across all frequencies—this long-term decay property explains why RoPE generalizes cleanly across contexts.',
    },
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
    estimatedTime: '5 hrs',
    status: 'live',
    prerequisites: ['m3-1', 'm1-2'],
    masteryCriteria: {
      explain: 'Explain why perplexity requires matched tokenizers (or bits-per-byte), state Hoffmann et al. (2022) Approach 3, and note that $C \\approx 6ND$ omits $O(L^2 d)$ attention FLOPs.',
      implement: 'Implement deterministic non-overlapping BPE merging and the closed-form Chinchilla $(N^*, D^*)$ solver.',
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
    codeExercise: {
      id: 'lab-3-2',
      title: 'Minimal BPE Pair-Merge Trainer & Chinchilla Optimal Solver',
      goal: 'Implement deterministic byte-level BPE merging and the exact closed-form Chinchilla compute-optimal solver $(N^*, D^*)$ under $6ND = C$.',
      estimatedMinutes: 20,
      difficulty: 'Intermediate',
      problemStatement: [
        'Part A implements a minimal Byte-Pair Encoding trainer: repeatedly count adjacent token pairs, pick the most frequent pair (breaking ties lexicographically), and replace non-overlapping occurrences with a fresh token ID starting at `256`.',
        'Part B solves Hoffmann et al. (2022) Approach 3 analytically under the budget constraint $C = 6ND$ to find $(N^*, D^*, L^*)$, verifying both budget satisfaction and strict local optimality against neighboring allocations.',
      ],
      mathSpec: [
        'L(N, D) = E + \\frac{A}{N^\\alpha} + \\frac{B}{D^\\beta}, \\qquad C = 6ND',
        'N^* = \\left(\\frac{\\alpha A}{\\beta B} \\left(\\frac{C}{6}\\right)^\\beta\\right)^{\\frac{1}{\\alpha + \\beta}}, \\qquad D^* = \\frac{C}{6N^*}',
      ],
      functionSpec: {
        signature: 'train_bpe(ids, num_merges, start_id=256) -> tuple[list[int], list[tuple[tuple[int, int], int]]]; chinchilla_optimal(flops, ...) -> tuple[float, float, float]',
        parameters: [
          { name: 'ids', type: 'list[int]', description: 'Sequence of integer byte/token IDs to compress.' },
          { name: 'num_merges', type: 'int', description: 'Number of greedy adjacent-pair merges to execute.' },
          { name: 'flops', type: 'float', description: 'Total pre-training FLOP budget $C > 0$.' },
          { name: 'a, b, alpha, beta, e', type: 'float', description: 'Chinchilla parametric fit constants ($A=406.4, B=410.7, \\alpha=0.34, \\beta=0.28, E=1.69$).' },
        ],
        returns: '`train_bpe` returns `(compressed_ids, merges)`; `chinchilla_optimal` returns `(n_star, d_star, loss_star)` as Python floats.',
      },
      requirements: [
        'In `bpe_merge_step`, advance index by `2` on a match so merges are strictly left-to-right and non-overlapping (e.g., `[1, 1, 1]` with pair `(1, 1)` becomes `[new_id, 1]`).',
        'In `train_bpe`, break frequency ties deterministically via `min(counts.keys(), key=lambda p: (-counts[p], p))`.',
        'In `chinchilla_optimal`, compute the exact closed-form `(n_star, d_star, loss_star)` rather than coarse grid search.',
      ],
      edgeCases: [
        'Stop `train_bpe` early if fewer than $2$ tokens remain (`not counts`).',
        'Copy the caller’s `ids` list with `list(ids)` at the start of `train_bpe` to avoid mutating input.',
        'Use floating-point division `6.0` so huge budgets like `1e22` keep full IEEE-754 precision.',
      ],
      starterCode: `def bpe_merge_step(ids, pair, new_id):
    out = []
    i = 0
    while i < len(ids):
        # TODO: if (ids[i], ids[i+1]) == pair, append new_id and skip 2; else append ids[i] and skip 1
        pass
    return out

def train_bpe(ids, num_merges, start_id=256):
    cur = list(ids)
    merges = []
    for k in range(num_merges):
        # TODO 1: count adjacent pairs in cur; break if empty
        # TODO 2: pick most frequent pair (tie-break lexicographically), merge with start_id + k
        pass
    return cur, merges

def chinchilla_optimal(flops, a=406.4, b=410.7, alpha=0.34, beta=0.28, e=1.69):
    # TODO: closed-form N*, D* = flops / (6.0 * N*), and L(N*, D*)
    raise NotImplementedError`,
      sampleIO: {
        input: "ids=list(b'ababa ababa cabab'), num_merges=3, flops=1e22",
        expectedOutput: 'bpe_len=17->6, N*=5.160B, D*=322.97B, L*=2.1386',
      },
      assertions: `raw_ids = list(b"ababa ababa cabab")
comp_ids, merges = train_bpe(raw_ids, num_merges=3)
n_s, d_s, l_s = chinchilla_optimal(1e22)
print(f"bpe_len={len(raw_ids)}->{len(comp_ids)}, N*={n_s/1e9:.3f}B, D*={d_s/1e9:.2f}B, L*={l_s:.4f}")

assert len(merges) == 3, f"Expected 3 merges, got {len(merges)}"
assert bpe_merge_step([1, 1, 1], (1, 1), 99) == [99, 1], "Non-overlapping left-to-right merge failed"
assert len(comp_ids) == 6, f"Expected length 6, got {len(comp_ids)}"
assert abs(6.0 * n_s * d_s - 1e22) / 1e22 < 1e-12, "Budget 6ND = C violated"

# Strict local optimality check against perturbed allocations
for mult in [0.95, 1.05]:
    nn = n_s * mult
    dd = 1e22 / (6.0 * nn)
    ll = 1.69 + 406.4 * (nn ** -0.34) + 410.7 * (dd ** -0.28)
    assert l_s < ll, f"Expected optimum {l_s} < neighbor {ll}"
print("PASS: Lab 3.2 verified")`,
      referenceSolution: `def bpe_merge_step(ids, pair, new_id):
    out = []
    i = 0
    while i < len(ids):
        if i + 1 < len(ids) and ids[i] == pair[0] and ids[i + 1] == pair[1]:
            out.append(new_id)
            i += 2
        else:
            out.append(ids[i])
            i += 1
    return out

def train_bpe(ids, num_merges, start_id=256):
    cur = list(ids)
    merges = []
    for k in range(num_merges):
        counts = {}
        for i in range(len(cur) - 1):
            p = (cur[i], cur[i + 1])
            counts[p] = counts.get(p, 0) + 1
        if not counts:
            break
        best_pair = min(counts.keys(), key=lambda p: (-counts[p], p))
        new_id = start_id + k
        cur = bpe_merge_step(cur, best_pair, new_id)
        merges.append((best_pair, new_id))
    return cur, merges

def chinchilla_optimal(flops, a=406.4, b=410.7, alpha=0.34, beta=0.28, e=1.69):
    factor = (alpha * a) / (beta * b)
    n_star = (factor * (flops / 6.0) ** beta) ** (1.0 / (alpha + beta))
    d_star = flops / (6.0 * n_star)
    loss_star = e + a * (n_star ** (-alpha)) + b * (d_star ** (-beta))
    return float(n_star), float(d_star), float(loss_star)`,
      researchExtension:
        'Add an inference-cost term `serve_flops = 2 * N * T_infer` to the total lifetime FLOP budget and numerically solve for the optimal `N` as total served tokens $T_{\\text{infer}}$ grows from $10^{11}$ to $10^{15}$.',
    },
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
    estimatedTime: '5 hrs',
    status: 'live',
    prerequisites: ['m3-1', 'm3-2', 'm4-1', 'm4-2'],
    optionalFrontier: true,
    masteryCriteria: {
      explain: 'Connect KL-regularized RLHF to DPO’s closed-form log-ratio loss and explain how GRPO removes PPO’s learned critic (building on Modules 4.1–4.2).',
      implement: 'Implement overflow-safe `dpo_loss_and_margins` using `np.logaddexp` and zero-variance-safe `grpo_advantages`.',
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
    codeExercise: {
      id: 'lab-3-3',
      title: 'Exact DPO Margin Loss & GRPO Zero-Variance Advantage Normalizer',
      goal: 'Implement numerically stable DPO loss/implicit rewards via `np.logaddexp` and critic-free GRPO group advantage normalization handling the all-equal zero-variance case.',
      estimatedMinutes: 15,
      difficulty: 'Intermediate',
      problemStatement: [
        'Implement `dpo_loss_and_margins(pi_w, ref_w, pi_l, ref_l, beta=0.1)` taking sequence log-probabilities under the active policy $\\pi_\\theta$ and frozen reference policy $\\pi_{\\text{ref}}$, returning the exact DPO loss, both implicit rewards, and their margin.',
        'Implement `grpo_advantages(rewards, eps=1e-6)` converting a group of rollout scores into zero-mean unit-scale advantages while returning exact zeros when all rollouts earn identical reward ($\\sigma = 0$).',
      ],
      mathSpec: [
        '\\Delta_w = \\log \\pi_\\theta(y_w \\mid x) - \\log \\pi_{\\text{ref}}(y_w \\mid x), \\qquad \\Delta_l = \\log \\pi_\\theta(y_l \\mid x) - \\log \\pi_{\\text{ref}}(y_l \\mid x)',
        'r_w = \\beta \\Delta_w, \\qquad r_l = \\beta \\Delta_l, \\qquad \\mathcal{L}_{\\text{DPO}} = \\log\\!\\left(1 + \\exp(-(r_w - r_l))\\right)',
        'A_i = \\begin{cases} 0 & \\text{if } \\sigma(r) = 0 \\\\ \\dfrac{r_i - \\mu(r)}{\\sigma(r) + \\varepsilon} & \\text{otherwise} \\end{cases}',
      ],
      functionSpec: {
        signature: 'dpo_loss_and_margins(pi_w, ref_w, pi_l, ref_l, beta=0.1) -> tuple[float, float, float, float]; grpo_advantages(rewards, eps=1e-6) -> np.ndarray',
        parameters: [
          { name: 'pi_w, ref_w', type: 'float', description: 'Summed log-probabilities of the chosen completion $y_w$.' },
          { name: 'pi_l, ref_l', type: 'float', description: 'Summed log-probabilities of the rejected completion $y_l$.' },
          { name: 'beta', type: 'float', description: 'Inverse KL regularization temperature $\\beta > 0$ (default `0.1`).' },
          { name: 'rewards', type: 'Sequence[float]', description: 'Verifier scores for $G$ sampled completions.' },
        ],
        returns: '`dpo_loss_and_margins` returns `(loss, r_w, r_l, margin)`; `grpo_advantages` returns a float NumPy array of length $G$.',
      },
      requirements: [
        'Compute `loss = float(np.logaddexp(0.0, -margin))` to avoid overflow when `margin` is strongly negative (e.g., `-500`).',
        'Use population standard deviation `np.std(r)` (default `ddof=0`) matching the standard GRPO formulation.',
        'Explicitly guard `if std < 1e-12: return np.zeros_like(r)` so all-0 or all-1 groups emit exact zero advantages.',
      ],
      edgeCases: [
        'When $\\pi_\\theta = \\pi_{\\text{ref}}$ (`pi_w == ref_w` and `pi_l == ref_l`), margin is `0` and loss equals $\\ln 2 \\approx 0.6931$.',
        'When `rewards = [0, 0, ..., 0]` or `[1, 1, ..., 1]`, advantages must all equal `0.0` with no NaNs.',
        'Rare passing rollouts (`1/8`) must produce strictly higher positive advantage than common wins (`4/8`).',
      ],
      starterCode: `import numpy as np

def dpo_loss_and_margins(pi_w, ref_w, pi_l, ref_l, beta=0.1):
    # TODO 1: compute dw, dl, rw = beta * dw, rl = beta * dl, margin = rw - rl
    # TODO 2: compute stable softplus loss with np.logaddexp(0.0, -margin)
    raise NotImplementedError

def grpo_advantages(rewards, eps=1e-6):
    r = np.asarray(rewards, dtype=float)
    # TODO: guard zero-variance (std < 1e-12), else return (r - mean) / (std + eps)
    raise NotImplementedError`,
      sampleIO: {
        input: 'dpo(-10.0, -11.5, -14.0, -12.5, beta=0.2); grpo([1,0,0,1,0,0,0,0]) & all-1s',
        expectedOutput: 'dpo_loss=0.4375, margin=0.60, adv_win=1.732, adv_zero_max=0.0',
      },
      assertions: `loss, rw, rl, m = dpo_loss_and_margins(-10.0, -11.5, -14.0, -12.5, beta=0.2)
adv_mix = grpo_advantages([1, 0, 0, 1, 0, 0, 0, 0])
adv_zero = grpo_advantages([1, 1, 1, 1, 1, 1, 1, 1])
adv_all0 = grpo_advantages([0, 0, 0, 0, 0, 0, 0, 0])
print(f"dpo_loss={loss:.4f}, margin={m:.2f}, adv_win={adv_mix[0]:.3f}, adv_zero_max={np.max(np.abs(adv_zero)):.1f}")

assert abs(dpo_loss_and_margins(-5.0, -5.0, -7.0, -7.0, beta=0.1)[0] - np.log(2.0)) < 1e-12
assert np.isfinite(dpo_loss_and_margins(-500.0, 0.0, 500.0, 0.0, beta=1.0)[0]), "Overflow on extreme margin"
assert abs(adv_mix.mean()) < 1e-12, "Advantages must be zero-mean"
assert np.allclose(adv_zero, 0.0) and np.allclose(adv_all0, 0.0), "Zero-variance groups must return zeros"
assert grpo_advantages([1, 0, 0, 0, 0, 0, 0, 0])[0] > adv_mix[0], "Rarer win should carry larger advantage"
print("PASS: Lab 3.3 verified")`,
      referenceSolution: `import numpy as np

def dpo_loss_and_margins(pi_w, ref_w, pi_l, ref_l, beta=0.1):
    dw = float(pi_w - ref_w)
    dl = float(pi_l - ref_l)
    rw = beta * dw
    rl = beta * dl
    margin = rw - rl
    loss = float(np.logaddexp(0.0, -margin))
    return loss, rw, rl, margin

def grpo_advantages(rewards, eps=1e-6):
    r = np.asarray(rewards, dtype=float)
    std = float(np.std(r))
    if std < 1e-12:
        return np.zeros_like(r)
    return (r - float(np.mean(r))) / (std + eps)`,
      researchExtension:
        'Implement Dr. GRPO (`r - mean(r)` without dividing by `std`) and compare gradient scale on a `1/8` hard prompt vs. a `4/8` balanced prompt—discussing when variance normalization helps vs. injects difficulty bias.',
    },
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
    estimatedTime: '6–7 hrs',
    status: 'live',
    prerequisites: ['m2-1', 'm3-1'],
    optionalFrontier: true,
    masteryCriteria: {
      explain: 'Contrast ELBO variational bounds, straight Flow Matching ODE transport vs. curved DDPM SDE chains, and contrastive (CLIP) vs. predictive (JEPA) SSL.',
      implement: 'Code `cfm_target_velocity`, `cfm_sample_euler`, and numerically stable `symmetric_infonce_loss` in pure NumPy.',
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
    codeExercise: {
      id: 'lab-3-4',
      title: '2D Conditional Flow Matching Euler Sampler & Symmetric InfoNCE (CLIP)',
      goal: 'Implement the linear Conditional Flow Matching velocity target, Euler ODE sampler, and numerically stable symmetric InfoNCE loss in pure NumPy.',
      estimatedMinutes: 20,
      difficulty: 'Intermediate',
      problemStatement: [
        'Part A implements `cfm_target_velocity(x0, x1)` and `cfm_sample_euler(v_fn, x0, steps=20)`, confirming exact recovery along constant straight-line fields and first-order convergence on a curved decaying field.',
        'Part B implements `symmetric_infonce_loss(image_embeds, text_embeds, temperature=0.07)` with $\\ell_2$ row normalization and shifted log-softmax, verifying symmetry and the uniform random baseline $\\ln N$.',
      ],
      mathSpec: [
        'x_t = (1 - t) x_0 + t x_1, \\qquad u_t = x_1 - x_0, \\qquad x_{t+\\Delta t} = x_t + \\Delta t\\, v_\\theta(x_t, t)',
        '\\hat{I}_i = \\frac{I_i}{\\|I_i\\|_2}, \\qquad \\hat{T}_j = \\frac{T_j}{\\|T_j\\|_2}, \\qquad S_{ij} = \\frac{\\hat{I}_i^\\top \\hat{T}_j}{\\tau}',
        '\\mathcal{L}_{\\text{CLIP}} = \\frac{1}{2}\\left(\\operatorname{CE}(S, y) + \\operatorname{CE}(S^\\top, y)\\right), \\qquad y_i = i',
      ],
      functionSpec: {
        signature: 'cfm_target_velocity(x0, x1) -> np.ndarray; cfm_sample_euler(v_fn, x0, steps=20) -> np.ndarray; symmetric_infonce_loss(image_embeds, text_embeds, temperature=0.07) -> float',
        parameters: [
          { name: 'x0, x1', type: 'np.ndarray', description: 'Source noise sample and target data sample of matching shape.' },
          { name: 'v_fn', type: 'Callable[[np.ndarray, float], np.ndarray]', description: 'Velocity field evaluating $v(x_t, t)$.' },
          { name: 'steps', type: 'int', description: 'Number of Euler integration steps $K$ on $t \\in [0, 1]$ (default `20`).' },
          { name: 'image_embeds, text_embeds', type: 'np.ndarray (N, D)', description: 'Paired embedding batches of equal row count $N$.' },
          { name: 'temperature', type: 'float', description: 'Softmax temperature $\\tau > 0$ (default `0.07`).' },
        ],
        returns: 'Target velocity array, integrated endpoint array $x_1$, and scalar symmetric InfoNCE loss float.',
      },
      requirements: [
        'Use step size `dt = 1.0 / steps` and step time `t = k * dt` for `k in range(steps)` inside `cfm_sample_euler`.',
        'Copy `x0` as float so the caller’s initial noise array is never mutated in place.',
        'L2-normalize rows of both embedding matrices along `axis=-1` before taking `I @ T.T / temperature`.',
        'Subtract row max before `np.exp` inside `row_ce` for overflow-safe log-softmax.',
      ],
      edgeCases: [
        'When all image and text embeddings are identical (`np.ones((N, D))`), every logit ties and the loss must equal $\\ln N$ exactly.',
        'Swapping `image_embeds` and `text_embeds` must leave `symmetric_infonce_loss` unchanged.',
        'For a constant velocity `u = x1 - x0`, Euler sampling recovers `x1` exactly even for `steps=1` or `steps=4`.',
      ],
      starterCode: `import numpy as np

def cfm_target_velocity(x0, x1):
    # TODO: return x1 - x0 as float numpy array
    raise NotImplementedError

def cfm_sample_euler(v_fn, x0, steps=20):
    x = np.asarray(x0, dtype=float).copy()
    dt = 1.0 / steps
    # TODO: integrate x = x + dt * v_fn(x, k * dt) for k in range(steps)
    return x

def symmetric_infonce_loss(image_embeds, text_embeds, temperature=0.07):
    I = np.asarray(image_embeds, dtype=float)
    T = np.asarray(text_embeds, dtype=float)
    # TODO 1: L2-normalize rows of I and T
    # TODO 2: logits = (I @ T.T) / temperature
    # TODO 3: return 0.5 * (row_ce(logits) + row_ce(logits.T))
    raise NotImplementedError`,
      sampleIO: {
        input: 'x0=[1,-2], x1=[3,2], steps=4; CLIP eye(4) & ones((4,3)) at tau=0.2',
        expectedOutput: 'x_hat=[3.0, 2.0], clip_eye=0.0200, clip_uni=1.3863',
      },
      assertions: `x0 = np.array([1.0, -2.0])
x1 = np.array([3.0, 2.0])
u = cfm_target_velocity(x0, x1)
x_hat = cfm_sample_euler(lambda x, t: u, x0, steps=4)
clip_eye = symmetric_infonce_loss(np.eye(4), np.eye(4), temperature=0.2)
clip_uni = symmetric_infonce_loss(np.ones((4, 3)), np.ones((4, 3)), temperature=0.2)

print(f"x_hat={[round(float(v), 1) for v in x_hat]}, clip_eye={clip_eye:.4f}, clip_uni={clip_uni:.4f}")
assert np.allclose(x_hat, x1, atol=1e-12), f"Expected {x1}, got {x_hat}"

# Non-constant decaying field dx/dt = -x converges toward exp(-1) * x0
e_coarse = abs(float(cfm_sample_euler(lambda x, t: -x, np.array([1.0]), steps=4)[0]) - np.exp(-1.0))
e_fine = abs(float(cfm_sample_euler(lambda x, t: -x, np.array([1.0]), steps=40)[0]) - np.exp(-1.0))
assert e_fine < e_coarse, "More Euler steps should cut ODE discretization error"

# InfoNCE uniform & symmetry checks
assert abs(clip_uni - np.log(4.0)) < 1e-12, f"Expected log(4), got {clip_uni}"
rng = np.random.default_rng(3)
A = rng.normal(0, 1, size=(5, 6))
B = rng.normal(0, 1, size=(5, 6))
assert abs(symmetric_infonce_loss(A, B, 0.1) - symmetric_infonce_loss(B, A, 0.1)) < 1e-12, "Loss must be symmetric"
print("PASS: Lab 3.4 verified")`,
      referenceSolution: `import numpy as np

def cfm_target_velocity(x0, x1):
    return np.asarray(x1, dtype=float) - np.asarray(x0, dtype=float)

def cfm_sample_euler(v_fn, x0, steps=20):
    x = np.asarray(x0, dtype=float).copy()
    dt = 1.0 / steps
    for k in range(steps):
        x = x + dt * np.asarray(v_fn(x, k * dt), dtype=float)
    return x

def symmetric_infonce_loss(image_embeds, text_embeds, temperature=0.07):
    I = np.asarray(image_embeds, dtype=float)
    T = np.asarray(text_embeds, dtype=float)
    I = I / np.linalg.norm(I, axis=-1, keepdims=True)
    T = T / np.linalg.norm(T, axis=-1, keepdims=True)
    logits = (I @ T.T) / temperature
    labels = np.arange(len(I))

    def row_ce(mat):
        shifted = mat - np.max(mat, axis=-1, keepdims=True)
        log_probs = shifted - np.log(np.sum(np.exp(shifted), axis=-1, keepdims=True))
        return -float(np.mean(log_probs[labels, labels]))

    return 0.5 * (row_ce(logits) + row_ce(logits.T))`,
      researchExtension:
        'Replace independent $(x_0, x_1)$ pairs with mini-batch optimal transport coupling in 2D and measure how much straighter trajectories get—and how many fewer Euler steps are needed to match baseline sample quality.',
    },
  },
];
