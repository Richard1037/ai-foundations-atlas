import type { ModuleMeta } from '../types/curriculum';

export const STAGE2_MODULES: ModuleMeta[] = [
  // =========================================================================
  // MODULE 2.1 — AUTOMATIC DIFFERENTIATION & COMPUTATIONAL GRAPHS
  // =========================================================================
  {
    id: 'm2-1',
    stageId: 'stage-2',
    order: '2.1',
    slug: 'autodiff-computational-graphs',
    title: 'Automatic Differentiation & Computational Graphs',
    subtitle: 'Trace a change along two paths, add their contributions and check the result with finite differences.',
    estimatedTime: '45 min',
    status: 'live',
    prerequisites: ['m0-3', 'm1-1'],
    masteryCriteria: {
      explain: 'Explain why reverse-mode AD beats finite differences and forward mode for scalar losses, and why fan-out nodes require `+=` accumulation.',
      verify: 'Pass centered finite-difference gradient check within `1e-8` and reproduce `dz/da = 24.0` on reused node `z = (a + a) * a^2` at `a = 2`.',
    },
    transferExercise: {
      title: 'Derive the Softmax + Cross-Entropy Fused VJP',
      prompt: 'For logits $z \\in \\mathbb{R}^C$ and target class index $y$, derive the analytic gradient $\\partial \\mathcal{L} / \\partial z_i$ of $\\mathcal{L} = -\\log \\operatorname{softmax}(z)_y$ directly without forming the $C \\times C$ softmax Jacobian. Explain why frameworks fuse softmax and log-likelihood into one kernel.',
      hints: [
        'Write $\\mathcal{L} = -z_y + \\log \\sum_j e^{z_j}$ and differentiate with respect to $z_i$ directly.',
        'Compare memory and numerical stability vs. separately materializing `softmax(z)` and `log(p)`.',
      ],
      verificationChecklist: [
        'Derived $\\partial \\mathcal{L} / \\partial z_i = p_i - \\mathbb{1}[i = y]$ cleanly.',
        'Verified against centered finite differences in `float64` (or reasoned about extreme logit shifting).',
        'Explained how fusion avoids $O(C)$ near-zero log overflow and cancels intermediate Jacobian work.',
      ],
      referenceOutline: 'Using the log-sum-exp identity $\\mathcal{L} = -z_y + \\log \\sum_j e^{z_j}$, differentiating gives $\\partial \\mathcal{L} / \\partial z_i = \\frac{e^{z_i}}{\\sum_j e^{z_j}} - \\mathbb{1}[i = y] = p_i - y_i$. Fusing cancels the division by small probabilities $p_y$ (preventing gradient blow-up) and eliminates storing an extra intermediate vector.',
    },
    keyQuestions: [
      'Why is reverse-mode backpropagation asymptotically cheaper than finite differences or forward-mode AD for scalar losses?',
      'Which intermediate primal values must be cached during the forward pass to evaluate backward rules?',
      'What GPU memory bottleneck does caching activations create in deep Transformer training?',
    ],
    justInTimeMath: [
      'Multivariate chain rule over directed acyclic graphs: $\\bar{u} = \\sum_{c} \\frac{\\partial c}{\\partial u}\\,\\bar{c}$',
      'Jacobian–Vector Product (JVP: $J v$) vs. Vector–Jacobian Product (VJP: $v^\\top J$)',
      'Centered finite difference check: $\\frac{\\mathcal{L}(\\theta + \\varepsilon) - \\mathcal{L}(\\theta - \\varepsilon)}{2\\varepsilon}$',
    ],
    keyConcepts: [
      {
        id: 'c-reverse-ad',
        term: 'Reverse-Mode AD (Backpropagation)',
        oneLiner: 'Propagates adjoints backward from one scalar loss $\\mathcal{L}$ to every parameter in a single sweep.',
        explanation:
          'When a neural network maps $P$ parameters to a single scalar loss $\\mathcal{L} \\in \\mathbb{R}$, reverse-mode AD records elementary operations in a DAG and walks backward in reverse topological order—computing all $P$ partial derivatives at $O(1)$ small constant multiple of forward cost.',
        whyItMatters:
          'Every modern deep-learning framework (PyTorch autograd, JAX `grad`) is built around reverse-mode AD.',
        zhTerm: '反向模式自动微分（反向传播）',
        zhNote: '从标量损失出发按拓扑逆序一次回传，以常数倍前向开销同时求出全部参数梯度。',
      },
      {
        id: 'c-vjp',
        term: 'Vector–Jacobian Product (VJP)',
        oneLiner: 'Computes the backward gradient contraction $v^\\top J$ without ever materializing the full Jacobian $J$.',
        explanation:
          'For a layer mapping $\\mathbb{R}^n \\to \\mathbb{R}^m$, the full Jacobian $J$ contains $m \\times n$ entries. During backpropagation we only need $v^\\top J$ against the upstream adjoint row vector $v$, turning huge matrix formations into fast linear contractions.',
        whyItMatters:
          'Understanding VJPs unlocks writing custom Triton/CUDA backward kernels and memory-optimal activation checkpointing.',
        zhTerm: '向量–雅可比积（VJP）',
        zhNote: '直接计算上游伴随向量与局部雅可比矩阵的乘积 $v^\\top J$，无需显式构造完整雅可比矩阵。',
      },
      {
        id: 'c-topo-accum',
        term: 'Fan-Out Adjoint Accumulation',
        oneLiner: 'Reused graph nodes must sum incoming backward gradients via `+=`, not overwrite via `=`.',
        explanation:
          'Whenever a scalar variable or weight tensor feeds multiple downstream branches (e.g., residual paths, tied weights, or $a + a$), the multivariate chain rule demands summing sensitivities along every path reaching that node.',
        whyItMatters:
          'Forgetting `+=` in custom backward implementations creates silent gradient corruption that still lets loss drop slightly.',
        zhTerm: '扇出节点梯度累加',
        zhNote: '多元链式法则要求同一节点被多分支复用时使用 `+=` 求和全部路径回传的伴随量。',
      },
      {
        id: 'c-grad-check',
        term: 'Numerical Gradient Checking',
        oneLiner: 'Auditing analytic backward code against centered finite differences in `float64` precision.',
        explanation:
          'Perturbing each coordinate by $\\pm \\varepsilon$ ($\\varepsilon = 10^{-6}$) yields $O(\\varepsilon^2)$ truncation error. Comparing analytic VJP outputs against centered finite differences catches sign flips, missing factors, or broken broadcasting immediately.',
        whyItMatters:
          'First defensive sanity check before spending GPU hours training any new loss term or custom layer.',
        zhTerm: '数值梯度校验',
        zhNote: '用 `float64` 中心差分（$O(\\varepsilon^2)$ 精度）交叉核对自定义反向代码，排查符号或广播错误。',
      },
    ],
    resources: [
      {
        id: 'r-2-1-karpathy',
        kind: 'video',
        title: 'Andrej Karpathy: Building micrograd from Scratch',
        author: 'Andrej Karpathy',
        duration: '2.5 hrs',
        url: 'https://www.youtube.com/watch?v=VMj-3S1tku0',
        why: 'The single best code-first walkthrough building a scalar reverse-mode autograd engine line by line.',
        exactLocation: 'Full lecture + live coding (Value class & backward)',
        videoEmbed: {
          youtubeId: 'VMj-3S1tku0',
          startSeconds: 0,
        },
      },
      {
        id: 'r-2-1-3b1b',
        kind: 'video',
        title: '3Blue1Brown: Backpropagation Calculus',
        author: 'Grant Sanderson',
        duration: '10 min',
        url: 'https://www.youtube.com/watch?v=Ilg3gGewQ5U',
        why: 'Concise geometric intuition connecting local slopes along a network chain to reverse-mode updates.',
        exactLocation: 'Deep Learning Chapter 4 (full video)',
        videoEmbed: {
          youtubeId: 'Ilg3gGewQ5U',
          startSeconds: 0,
        },
      },
      {
        id: 'r-2-1-baydin',
        kind: 'paper',
        title: 'Automatic Differentiation in Machine Learning: a Survey',
        author: 'Baydin, Pearlmutter, Radul & Siskind (JMLR, 2018)',
        duration: '25 min',
        url: 'https://arxiv.org/abs/1502.05767',
        why: 'Definitive survey clarifying how AD differs from numerical finite differences and symbolic expression swell.',
        exactLocation: 'Sections 2–3 (Forward vs. Reverse Mode AD)',
        excerpt: {
          quote:
            'Automatic differentiation evaluates derivatives of computer programs exact to machine precision by decomposing execution into elementary ops and accumulating chain-rule adjoints.',
          sourceLabel: 'Paraphrased summary of Baydin et al. (2018)',
          figureId: 'autodiff-vjp-graph',
          figureCaption:
            'Redrawn schematic: forward evaluation caches primal intermediates ($z, a$) so a single reverse VJP sweep produces exact gradients for every parameter simultaneously.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual schematic after Baydin et al. (2018); illustrative DAG.',
        },
      },
    ],
  },

  // =========================================================================
  // MODULE 2.2 — SIGNAL PROPAGATION, INITIALIZATION & NORMALIZATION
  // =========================================================================
  {
    id: 'm2-2',
    stageId: 'stage-2',
    order: '2.2',
    slug: 'signal-propagation-normalization',
    title: 'Signal Propagation, Initialization & Normalization',
    subtitle: 'Keeping activations and gradients $O(1)$ across dozens of stacked layers.',
    estimatedTime: '50 min',
    status: 'live',
    prerequisites: ['m2-1'],
    masteryCriteria: {
      explain: 'State the zero-mean symmetry assumption behind Kaiming $\\sqrt{2/d_{\\text{in}}}$ and explain why Transformers prefer RMSNorm over BatchNorm.',
      verify: 'Confirm layer-20 pre-activation std explodes under `naive`, vanishes under `too_small`, and stays $O(1)$ under Kaiming/RMSNorm with scale-invariant `rmsnorm(7.5*x) == rmsnorm(x)`.',
    },
    transferExercise: {
      title: 'Residual Variance Growth Without Branch Scaling',
      prompt: 'Consider an $L$-layer Pre-RMSNorm residual stack $x_{\\ell+1} = x_\\ell + F_\\ell(\\operatorname{RMSNorm}(x_\\ell))$ where each residual branch $F_\\ell$ outputs uncorrelated unit-variance vectors. Compute $\\operatorname{Var}(x_L)$ as a function of $L$, and derive the standard GPT-2 output-projection init factor $1/\\sqrt{2L}$ (counting attention + MLP sublayers).',
      hints: [
        'Independent variances add across the residual sum: $\\operatorname{Var}(x_{\\ell+1}) = \\operatorname{Var}(x_\\ell) + \\operatorname{Var}(F_\\ell)$.',
        'If each Transformer block has 2 residual additions (Attention and FFN), there are $2L$ sublayers in total.',
      ],
      verificationChecklist: [
        'Showed $\\operatorname{Var}(x_L)$ grows linearly as $O(L)$ without scaling.',
        'Derived branch variance $1/(2L)$ so std scales as $1/\\sqrt{2L}$.',
        'Connected this to why Pre-Norm models tolerate large depth early in training.',
      ],
      referenceOutline: 'With uncorrelated unit-variance increments, $\\operatorname{Var}(x_L) = \\operatorname{Var}(x_0) + 2L \\cdot \\sigma_F^2$. Setting $\\sigma_F = 1/\\sqrt{2L}$ on the residual output projections (`W_o`, `W_down`) keeps total residual-stream variance bounded at $\\operatorname{Var}(x_0) + 1 = O(1)$ independent of depth $L$.',
    },
    keyQuestions: [
      'Why can activations and gradients grow or vanish geometrically with depth in plain unnormalized networks?',
      'Why do Transformers favor LayerNorm or RMSNorm over BatchNorm?',
      'What exact compute and memory operations does RMSNorm eliminate compared to LayerNorm?',
    ],
    justInTimeMath: [
      'Variance recursion: $\\operatorname{Var}\\!\\left(\\sum_{j=1}^{d} w_{ij} x_j\\right) = d\\,\\operatorname{Var}(w)\\,\\mathbb{E}[x^2]$',
      'Kaiming (He) gain for ReLU: $\\sigma_w = \\sqrt{2 / d_{\\text{in}}}$ vs. Xavier: $\\sigma_w = 1 / \\sqrt{d_{\\text{in}}}$',
      'RMSNorm scaling: $\\hat{x} = x / \\sqrt{\\frac{1}{d}\\sum_j x_j^2 + \\varepsilon}$',
    ],
    keyConcepts: [
      {
        id: 'c-kaiming',
        term: 'Kaiming (He) Initialization',
        oneLiner: 'Scales initial weights by $\\sqrt{2 / d_{\\text{in}}}$ so ReLU networks preserve second-moment scale across depth.',
        explanation:
          'Under a zero-mean symmetric pre-activation distribution, ReLU zeroes out half the energy at every layer ($\\mathbb{E}[\\operatorname{ReLU}(z)^2] = \\tfrac{1}{2}\\operatorname{Var}(z)$). Multiplying weight variance by $2 / d_{\\text{in}}$ offsets that halving so forward activations stay $O(1)$ even at $20+$ layers.',
        whyItMatters:
          'Direct foundation of modern width-invariant scaling theories such as Maximal Update Parametrization ($\\mu\\text{P}$).',
        zhTerm: 'Kaiming（He）初始化',
        zhNote: '假设零均值对称预激活分布时，ReLU 截掉一半能量；用 $\\sqrt{2/d_{\\text{in}}}$ 缩放权重维持前向二阶矩量级。',
      },
      {
        id: 'c-rmsnorm',
        term: 'LayerNorm vs. RMSNorm',
        oneLiner: 'Normalizes each token independently across feature channels; RMSNorm drops mean-centering.',
        explanation:
          'BatchNorm couples examples across a batch and breaks during single-token autoregressive decoding. LayerNorm normalizes each vector independently across features; RMSNorm removes the mean-subtraction pass, keeping scale invariance at lower kernel latency.',
        whyItMatters:
          'Pre-RMSNorm residual blocks are the standard stability backbone across Llama, Mistral, Qwen, and Gemma families.',
        zhTerm: 'LayerNorm 与 RMSNorm',
        zhNote: '按单 token 特征维独立归一化，解耦批大小依赖；RMSNorm 省去均值平移，减少访存开销。',
      },
      {
        id: 'c-vanishing',
        term: 'Vanishing & Exploding Gradients',
        oneLiner: 'In plain stacks without skip paths, repeated Jacobian products can drive norms geometrically toward $0$ or $\\infty$.',
        explanation:
          'If each layer scales norms by factor $c \\neq 1$, $L$ stacked layers scale them by $c^L$. Even mild miscalibration ($c = 0.7$ or $c = 1.4$) makes layer $1$ either nearly frozen or overflowing to `NaN` within two dozen layers.',
        whyItMatters:
          'Plotting per-layer activation and gradient std catches broken initializations in minutes instead of wasted GPU days.',
        zhTerm: '梯度消失与梯度爆炸',
        zhNote: '无残差跳连的深层网络中，连乘雅可比矩阵若缩放因子 $c \\neq 1$，梯度范数会按 $c^L$ 几何衰减或发散。',
      },
      {
        id: 'c-mup',
        term: 'Maximal Update Parametrization ($\\mu$P)',
        oneLiner: 'Co-scales initialization and learning rates with width $d$ so optimal hyperparameters transfer across model sizes.',
        explanation:
          'Even if activations start $O(1)$ at initialization, gradient step magnitudes can shift with width during training. $\\mu$P derives exact width-dependent scaling rules so tuning a small proxy network predicts the optimal learning rate at $10\\times$ width.',
        whyItMatters:
          'Reduces costly hyperparameter sweeps when scaling foundation models.',
        zhTerm: '极大更新参数化（$\\mu$P）',
        zhNote: '随宽度联合缩放初始化与学习率，使小模型的最优超参数可迁移至大模型。',
      },
    ],
    resources: [
      {
        id: 'r-2-2-karpathy',
        kind: 'video',
        title: 'Andrej Karpathy: Activations & Gradients, BatchNorm',
        author: 'Andrej Karpathy',
        duration: '1.9 hrs',
        url: 'https://www.youtube.com/watch?v=P6sfmUTpUmc',
        why: 'Unmatched hands-on diagnostic tour of saturated activations, dead neurons, Kaiming scaling, and normalization layers.',
        exactLocation: 'makemore Part 3 (full lecture)',
        videoEmbed: {
          youtubeId: 'P6sfmUTpUmc',
          startSeconds: 0,
        },
      },
      {
        id: 'r-2-2-he',
        kind: 'paper',
        title: 'Delving Deep into Rectifiers (Kaiming Initialization)',
        author: 'He, Zhang, Ren & Sun (ICCV, 2015)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/1502.01852',
        why: 'Exact derivation proving why Xavier stalls on ReLU and how $\\sqrt{2 / d_{\\text{in}}}$ unlocks very deep networks.',
        exactLocation: 'Section 2.2 (Initialization of Filter Weights)',
        excerpt: {
          quote:
            'Under zero-mean symmetric pre-activations, accounting for the rectifier zeroing half its input distribution yields a variance factor of $2 / n_l$ that prevents geometric decay or blow-up across depth.',
          sourceLabel: 'Paraphrased summary of He et al. (2015)',
          figureId: 'signal-variance-depth',
          figureCaption:
            'Redrawn schematic: log-scale activation variance over 24 layers comparing exploding, vanishing, and Kaiming + RMSNorm stable propagation.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after He et al. (2015); not empirical data.',
        },
      },
      {
        id: 'r-2-2-rmsnorm',
        kind: 'paper',
        title: 'Root Mean Square Layer Normalization (RMSNorm)',
        author: 'Zhang & Sennrich (NeurIPS, 2019)',
        duration: '15 min',
        url: 'https://arxiv.org/abs/1910.07467',
        why: 'Shows that re-scaling invariance—not mean re-centering—explains LayerNorm stability while accelerating kernels.',
        exactLocation: 'Sections 2–3 (RMSNorm formulation)',
      },
    ],
  },

  // =========================================================================
  // MODULE 2.3 — OPTIMIZATION DYNAMICS & LOSS LANDSCAPES
  // =========================================================================
  {
    id: 'm2-3',
    stageId: 'stage-2',
    order: '2.3',
    slug: 'optimization-dynamics',
    title: 'Optimization Dynamics & Loss Landscapes',
    subtitle: 'Skip connections, AdamW decoupled decay, warmup + cosine schedules, and grokking.',
    estimatedTime: '55 min',
    status: 'live',
    prerequisites: ['m1-1', 'm2-1'],
    masteryCriteria: {
      explain: 'Contrast coupled Adam+$L_2$ vs. decoupled AdamW mathematically and explain why skip connections widen loss basins.',
      verify: 'Confirm uniform fractional shrinkage $\\eta\\lambda = 0.001000$ in AdamW across $100\\times$ gradient ratios vs. strongly asymmetric shrinkage in Adam+$L_2$.',
    },
    transferExercise: {
      title: 'Why Weight Decay Should Skip 1D Norms & Biases',
      prompt: 'Explain why standard LLM training recipes put `RMSNorm` scales $\\gamma$ and biases $b$ into a `weight_decay=0.0` parameter group while applying decoupled weight decay to 2D linear matrices $W$. What happens geometrically to a Pre-RMSNorm block if you aggressively decay $\\gamma$ while keeping $W$ fixed?',
      hints: [
        'Recall that RMSNorm divides by $\\sqrt{\\text{mean}(x^2) + \\varepsilon}$ before multiplying by $\\gamma$.',
        'Think about effective step size when weights shrink toward zero vs. scale parameters controlling residual gain.',
      ],
      verificationChecklist: [
        'Recognized that decaying $W$ changes directional balance / effective learning rate on scale-invariant layers.',
        'Explained why decaying biases shifts baseline offsets unnecessarily and decaying $\\gamma$ fights residual output magnitude.',
        'Named standard PyTorch/nanoGPT rule: apply decay to `p.dim() >= 2` tensors (excluding embeddings if tied).',
      ],
      referenceOutline: 'Biases and 1D normalization gains shift or rescale activations directly without increasing matrix spectral capacity. Decaying $\\gamma$ shrinks the residual branch relative to the identity skip path (and interacts with $\\varepsilon$ when activations are small), hurting expressivity. Modern recipes separate parameter groups so decoupled weight decay applies only to 2D projection matrices.',
    },
    keyQuestions: [
      'Why does adding $L_2$ regularization inside Adam produce dramatically different shrinkage than decoupled AdamW?',
      'How do residual skip connections smooth chaotic deep loss landscapes?',
      'What does grokking reveal about the interplay between memorization, weight decay, and generalization?',
    ],
    justInTimeMath: [
      'Decoupled AdamW step: $w_{t+1} = (1 - \\eta_t \\lambda) w_t - \\eta_t \\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t} + \\varepsilon}$',
      'Bias-corrected moments: $\\hat{m}_t = m_t / (1 - \\beta_1^t)$, $\\hat{v}_t = v_t / (1 - \\beta_2^t)$',
      'Cosine decay: $\\eta_t = \\eta_{\\min} + \\frac{1}{2}(\\eta_{\\max} - \\eta_{\\min})(1 + \\cos(\\pi \\tau))$',
    ],
    keyConcepts: [
      {
        id: 'c-adamw',
        term: 'AdamW (Decoupled Weight Decay)',
        oneLiner: 'Applies multiplicative shrinkage $(1 - \\eta \\lambda)$ directly to weights outside Adam’s adaptive denominator.',
        explanation:
          'In coupled Adam + $L_2$, the penalty $\\lambda w$ is divided by $\\sqrt{\\hat{v}_t}$. Parameters with large historical gradients barely decay at all, while rare-gradient weights shrink aggressively. Decoupling restores uniform proportional decay independent of gradient scale.',
        whyItMatters:
          'Default baseline optimizer for essentially every frontier LLM, ViT, and diffusion training pipeline.',
        zhTerm: 'AdamW（解耦权重衰减）',
        zhNote: '将 $(1 - \\eta\\lambda)$ 移出自适应分母 $\\sqrt{\\hat{v}_t}$，使衰减比例与梯度历史大小无关。',
      },
      {
        id: 'c-resnet',
        term: 'Residual Connection (Skip Pathway)',
        oneLiner: 'Computes $x + F(x)$ so gradients travel backward through an unattenuated identity term $+1$.',
        explanation:
          'Instead of learning an entire map $H(x)$ from scratch, each block learns a small residual refinement $F(x)$. Filter-normalized loss visualizations show skip pathways erase chaotic ravines and create wide, smooth basins.',
        whyItMatters:
          'Enabled $100+$-layer vision models and forms the “residual stream” central to Transformer interpretability.',
        zhTerm: '残差连接（跳跃路径）',
        zhNote: '通过 $x + F(x)$ 为反向传播提供恒等项 $+1$ 通道，显著平滑深层损失地形。',
      },
      {
        id: 'c-warmup-cosine',
        term: 'Warmup + Cosine LR Schedule',
        oneLiner: 'Ramps $\\eta_t$ linearly at the start to avoid early divergence, then decays smoothly along a half-cosine.',
        explanation:
          'Early in training, second-moment estimates $v_t$ are noisy and local curvature changes sharply. Warmup protects early steps before cosine annealing slows motion so parameters settle deep inside flatter regions.',
        whyItMatters:
          'Almost every stable large-scale pre-training run pairs AdamW with linear warmup and cosine (or WSD) decay.',
        zhTerm: '预热 + 余弦退火学习率调度',
        zhNote: '初期线性升温避开二阶矩噪声与高曲率区，后期沿余弦曲线平滑降温收敛。',
      },
      {
        id: 'c-grokking',
        term: 'Grokking',
        oneLiner: 'Abrupt delayed generalization long after the model has memorized $100\\%$ of its training set.',
        explanation:
          'On modular arithmetic tasks, validation accuracy can remain at chance for thousands of steps past zero training loss, then suddenly leap to $100\\%$. Steady weight decay penalizes high-norm memorizing circuits until a compact general circuit wins.',
        whyItMatters:
          'Demonstrates vividly that optimization trajectory and regularization shape which algorithm a network implements.',
        zhTerm: '顿悟现象（Grokking）',
        zhNote: '训练集已完全记忆很久后，权重衰减驱动高范数记忆回路让位于低范数泛化回路，验证准确率突然跃升。',
      },
    ],
    resources: [
      {
        id: 'r-2-3-landscape',
        kind: 'paper',
        title: 'Visualizing the Loss Landscape of Neural Nets',
        author: 'Li, Xu, Taylor, Studer & Goldstein (NeurIPS, 2018)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/1712.09913',
        why: 'Introduces filter-wise normalization and reveals how ResNet skip connections flatten chaotic loss surfaces.',
        exactLocation: 'Sections 3–4 (Filter Normalization & Skip Connections)',
        excerpt: {
          quote:
            'Without skip connections, deep neural loss landscapes fracture into chaotic ravines; adding residual shortcuts smoothly restores a nearly convex global basin.',
          sourceLabel: 'Paraphrased summary of Li et al. (2018)',
          figureId: 'resnet-landscape-skip',
          figureCaption:
            'Redrawn schematic after Li et al. (2018): filter-normalized 1D loss slices comparing a plain deep network against a residual architecture.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after Li et al. (2018); not a real loss-surface scan.',
        },
      },
      {
        id: 'r-2-3-adamw',
        kind: 'paper',
        title: 'Decoupled Weight Decay Regularization (AdamW)',
        author: 'Loshchilov & Hutter (ICLR, 2019)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/1711.05101',
        why: 'Shows why $L_2$ regularization and weight decay are not equivalent inside adaptive optimizers and fixes the mismatch with AdamW.',
        exactLocation: 'Sections 2–3 (Algorithm 2: AdamW vs. Adam+L2)',
      },
      {
        id: 'r-2-3-grokking',
        kind: 'paper',
        title: 'Grokking: Generalization Beyond Overfitting on Small Algorithmic Datasets',
        author: 'Power, Burda, Edwards, Babuschkin & Misra (2022)',
        duration: '15 min',
        url: 'https://arxiv.org/abs/2201.02177',
        why: 'Clean empirical window into delayed phase transitions driven by weight decay and long optimization.',
        exactLocation: 'Sections 1–3 & Fig. 1',
      },
    ],
  },

  // =========================================================================
  // MODULE 2.4 — ARCHITECTURAL INDUCTIVE BIASES
  // =========================================================================
  {
    id: 'm2-4',
    stageId: 'stage-2',
    order: '2.4',
    slug: 'architectural-inductive-biases',
    title: 'Architectural Inductive Biases',
    subtitle: 'Dense MLPs, Toeplitz convolutions, causal RNNs/SSMs, and content-based Attention.',
    estimatedTime: '50 min',
    status: 'live',
    prerequisites: ['m1-3', 'm2-2'],
    masteryCriteria: {
      explain: 'Compare Dense MLP, 1D Conv, Causal RNN/SSM, and Attention through connectivity masks, equivariance, and associative-recall capacity.',
      verify: 'Confirm Toeplitz equivalence and cyclic shift equivariance to `< 1e-12` (including negative and zero shifts) vs. broken equivariance for a dense matrix.',
    },
    transferExercise: {
      title: 'Why Fixed-State SSMs Struggle on Needle-in-a-Haystack',
      prompt: 'Suppose a model receives $L$ random key-value pairs followed by a query key from early in the prompt. Using the pigeonhole / information-capacity bound on a fixed-size hidden state $h_t \\in \\mathbb{R}^{d_s}$, explain why a pure SSM/RNN cannot guarantee exact recall as $L \\to \\infty$, whereas causal Attention can retrieve any key directly.',
      hints: [
        'Compare the number of bits needed to store $L$ arbitrary values vs. fixed bits in $h_t \\in \\mathbb{R}^{d_s}$.',
        'Notice KV-cache size grows as $O(L d)$ while SSM state stays $O(d_s)$.',
      ],
      verificationChecklist: [
        'Contrasted $O(1)$ SSM state memory vs. $O(L)$ Attention KV-cache memory.',
        'Applied the information-capacity bound for arbitrary random pairs.',
        'Connected this tradeoff to hybrid Attention + SSM architectures.',
      ],
      referenceOutline: 'Storing $L$ independent $b$-bit values requires $\\Omega(Lb)$ bits. A pure recurrent/SSM layer compresses the entire prefix into a fixed $d_s$-float vector ($O(d_s)$ bits), so lossless retrieval must fail once $L \\gg d_s$. Attention retains all $L$ keys/values in its KV cache ($O(Ld)$ memory), trading linear memory growth for exact content-based random access.',
    },
    keyQuestions: [
      'What exact symmetry prior separates MLPs, CNNs, RNNs/SSMs, and Transformers?',
      'Why does circular convolution commute with shift operators while dense linear layers do not?',
      'What compute and recall tradeoff separates $O(N)$ state-space models from $O(N^2)$ self-attention?',
    ],
    justInTimeMath: [
      'Equivariance condition: $f(S_s x) = S_s f(x)$ for cyclic shift operator $S_s$',
      'Circular 1D convolution as circulant Toeplitz product: $y_i = \\sum_{j=0}^{K-1} k_j x_{(i - j) \\bmod N} = (T x)_i$',
      'Sequential depth vs. context cost: $O(1)$ parallel depth vs. $O(N)$ recurrent steps',
    ],
    keyConcepts: [
      {
        id: 'c-translation-eq',
        term: 'Translation Equivariance (CNN)',
        oneLiner: 'Shifting an input signal by $s$ shifts the convolutional output by the exact same offset $s$.',
        explanation:
          'Weight sharing along diagonals turns a dense $N \\times N$ matrix into a sparse Toeplitz band using only $K$ unique weights. A detector learned at one location automatically generalizes to every other location in the signal.',
        whyItMatters:
          'Explains why convolutional priors win on small visual/audio datasets while flexible attention wins at web scale.',
        zhTerm: '平移等变性（CNN）',
        zhNote: '输入平移 $s$，输出同步平移 $s$；通过沿对角线共享卷积核权重将参数从 $N^2$ 降至 $K$。',
      },
      {
        id: 'c-toeplitz',
        term: 'Toeplitz / Circulant Matrix',
        oneLiner: 'A matrix whose entries depend strictly on offset $(i - c)$, encoding exact convolutional weight sharing.',
        explanation:
          'Writing convolution explicitly as matrix multiplication $T x$ reveals it is a strictly constrained subset of linear layers. Constraining $T$ reduces parameters from $N^2$ to $K$ and guarantees shift equivariance algebraically.',
        whyItMatters:
          'Connects spatial signal processing directly to deep neural architectures and FFT-based long convolutions.',
        zhTerm: 'Toeplitz / 循环矩阵',
        zhNote: '矩阵元素仅依赖于相对偏移 $(i-c)$，代数上刻画卷积权重共享并可借 FFT 实现 $O(N\\log N)$ 计算。',
      },
      {
        id: 'c-ssm',
        term: 'Recurrent / State Space Models (SSM)',
        oneLiner: 'Compress sequence history into a fixed-size state vector for $O(1)$ per-token inference memory.',
        explanation:
          'Modern selective SSMs (such as Mamba) use input-dependent gating and hardware-aware parallel scans to train in $O(N)$ time—trading away Attention’s exact lossless recall of arbitrary distant tokens.',
        whyItMatters:
          'Drives active research into hybrid Attention + SSM architectures for million-token contexts.',
        zhTerm: '循环 / 状态空间模型（SSM）',
        zhNote: '将历史压缩至定长状态向量，推理单步内存 $O(1)$，但与注意力相比存在精确召回容量权衡。',
      },
      {
        id: 'c-content-routing',
        term: 'Content-Based Routing (Attention)',
        oneLiner: 'Computes dynamic interaction weights from query–key similarity instead of fixed spatial offsets.',
        explanation:
          'Rather than wiring fixed neighbor bands, every token inspects candidate keys across the entire sequence to retrieve relevant values. This data-dependent connectivity handles syntax, coreference, and cross-modal reasoning natively.',
        whyItMatters:
          'Core reason the Transformer unified language, vision, audio, code, and robotics under one backbone.',
        zhTerm: '基于内容的动态路由（注意力）',
        zhNote: '由查询–键相似度动态决定连接权重，取代固定位置邻域约束。',
      },
    ],
    resources: [
      {
        id: 'r-2-4-gdl',
        kind: 'paper',
        title: 'Geometric Deep Learning: Grids, Groups, Graphs, Geodesics, and Gauges',
        author: 'Bronstein, Bruna, Cohen & Veličković (2021)',
        duration: '30 min',
        url: 'https://arxiv.org/abs/2104.13478',
        why: 'Unifies CNNs, GNNs, RNNs, and Transformers through one crisp lens: symmetry groups and equivariance.',
        exactLocation: 'Sections 3–4 (Geometric Priors & Blueprint)',
        excerpt: {
          quote:
            'Inductive bias is formalized by requiring neural layers to be equivariant or invariant to the symmetry transformations inherent in the data domain.',
          sourceLabel: 'Paraphrased summary of Bronstein et al. (2021)',
          figureId: 'arch-inductive-masks',
          figureCaption:
            'Redrawn schematic comparing connectivity masks across the inductive-bias spectrum: unshared dense MLP, shared-diagonal 1D Conv, causal triangular RNN, and dynamic Attention.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual schematic after Bronstein et al. (2021); illustrative 4x4 masks.',
        },
      },
      {
        id: 'r-2-4-mamba',
        kind: 'paper',
        title: 'Mamba: Linear-Time Sequence Modeling with Selective State Spaces',
        author: 'Gu & Dao (2023 / COLM 2024)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/2312.00752',
        why: 'Shows how adding input-dependent selection unlocks content-aware reasoning inside linear-time recurrent SSMs.',
        exactLocation: 'Sections 2–3 (Selective SSMs)',
      },
      {
        id: 'r-2-4-uva',
        kind: 'interactive',
        title: 'UvA Deep Learning Course Notebooks',
        author: 'Phillip Lippe (University of Amsterdam)',
        duration: '2 hrs',
        url: 'https://uvadlc-notebooks.readthedocs.io/en/latest/',
        why: 'Clean side-by-side PyTorch implementations of CNN, GNN, and Transformer blocks.',
        exactLocation: 'Tutorials 5 (ConvNets) & 6 (Transformers)',
      },
    ],
  },
];
