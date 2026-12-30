export type LabProvenanceKind = 'computed' | 'parametric' | 'schematic';

export interface LabPromptSpec {
  labId: string;
  moduleId: string;
  moduleOrder: string;
  labTitle: string;
  provenance: LabProvenanceKind;
  provenanceNote: string;
  predictQuestion: string;
  predictOptions: string[];
  canonicalCheck: string;
}

export const LAB_PROMPTS: Record<string, LabPromptSpec> = {
  'lab-0-1': {
    labId: 'lab-0-1',
    moduleId: 'm0-1',
    moduleOrder: '0.1',
    labTitle: 'Unified Sensor Dataset, OLS & Logistic Regression',
    provenance: 'computed',
    provenanceNote:
      'Exact OLS normal equations and full-batch logistic gradient descent on fixed-seed synthetic data (70/30 split).',
    predictQuestion:
      'In Logistic (BCE) mode, when label noise $\\sigma$ increases from $0.15$ to $0.85$ at fixed $\\eta = 0.30$, what happens to validation BCE loss and the learned weight norm $\\|w\\|_2$?',
    predictOptions: [
      'Validation BCE rises and weights shrink toward a softer probability boundary.',
      'Validation BCE drops because noisy points act like random smoothing.',
      'Validation BCE rises while $\\|w\\|_2$ grows monotonically to infinity.',
    ],
    canonicalCheck:
      'Higher label noise lowers class separability, creating irreducible cross-entropy floor loss. Because points overlap near the hyperplane, confident large weights get heavily penalized by $-\\log p_{\\text{true}}$, so optimal MLE weights stay finite and produce softer probabilities.',
  },
  'lab-0-2': {
    labId: 'lab-0-2',
    moduleId: 'm0-2',
    moduleOrder: '0.2',
    labTitle: 'Classical Model Families, K-means & PCA',
    provenance: 'computed',
    provenanceNote:
      'Exact in-browser KNN, subgradient Linear SVM, Gini Decision Tree, Lloyd K-means, and 2D covariance eigen-decomposition.',
    predictQuestion:
      'On the `rings` geometry, if you switch from Linear SVM to KNN ($k = 1$) and then increase $k$ to $15$, how do train and validation accuracy move?',
    predictOptions: [
      'SVM sits near chance; KNN ($k=1$) hits 100% train with higher variance; $k=15$ smooths boundaries.',
      'SVM separates concentric rings cleanly because hinge loss is non-linear.',
      'Increasing $k$ from $1$ to $15$ always lowers validation accuracy monotonically.',
    ],
    canonicalCheck:
      'A linear hyperplane cannot separate concentric rings, so Linear SVM underfits strongly. KNN with $k=1$ memorizes every training point (100% train accuracy, jagged variance), whereas moderate $k$ averages local neighborhoods; too large a $k$ eventually oversmooths across the inner and outer ring boundary.',
  },
  'lab-0-3': {
    labId: 'lab-0-3',
    moduleId: 'm0-3',
    moduleOrder: '0.3',
    labTitle: 'Vectorized 2-Layer MLP & 5-Step Training Loop',
    provenance: 'computed',
    provenanceNote:
      'Exact mini-batch forward, BCEWithLogits, zero_grad, backward, and SGD step trace for a 2-8-1 MLP on concentric rings.',
    predictQuestion:
      'With fixed seed $7$, batch size $B = 16$, and learning rate $\\eta = 0.30$, how does switching the hidden activation from `tanh` to `sigmoid` change loss reduction over 80 steps?',
    predictOptions: [
      '`tanh` converges faster because zero-centered outputs give stronger gradients than `sigmoid`.',
      '`sigmoid` converges faster because outputs lie in $(0, 1)$ matching BCE probabilities.',
      'Both activations trace identical loss curves because the output layer uses logits.',
    ],
    canonicalCheck:
      '`tanh` has peak derivative $1.0$ and zero-centered activations, avoiding systematic positive bias in downstream weights. `sigmoid` saturates with peak derivative $0.25$, attenuating gradients into $W_1$ and slowing early convergence on the same step budget.',
  },
  'lab-1-1': {
    labId: 'lab-1-1',
    moduleId: 'm1-1',
    moduleOrder: '1.1',
    labTitle: 'Anisotropic Contours & Momentum',
    provenance: 'computed',
    provenanceNote:
      'Exact vanilla GD and Heavy Ball momentum updates on $f(x, y) = \\tfrac{1}{2}(x^2 + \\kappa y^2)$ with unclamped loss tracking.',
    predictQuestion:
      'For vanilla GD on $f(x, y) = \\tfrac{1}{2}(x^2 + \\kappa y^2)$ starting at $(2.0, 1.0)$, what happens to $y_t$ exactly at $\\eta = 2/\\kappa$ vs. $\\eta > 2/\\kappa$?',
    predictOptions: [
      'At $\\eta = 2/\\kappa$, $y_t$ flips sign with constant amplitude; for $\\eta > 2/\\kappa$, $|y_t|$ grows geometrically.',
      'At $\\eta = 2/\\kappa$, $y_t$ converges to $0$ in one step; for $\\eta > 2/\\kappa$, it oscillates boundedly.',
      'Both values converge slowly because $x_t$ still satisfies $\\eta < 2$.',
    ],
    canonicalCheck:
      'The closed-form update along the steep axis is $y_{t+1} = (1 - \\eta \\kappa) y_t$. At $\\eta = 2/\\kappa$, the multiplier is $-1$, causing perpetual sign-flipping oscillation at constant amplitude $|y_t| = 1.0$. For $\\eta > 2/\\kappa$, $|1 - \\eta \\kappa| > 1$, so both $|y_t|$ and the unclamped loss diverge exponentially.',
  },
  'lab-1-2': {
    labId: 'lab-1-2',
    moduleId: 'm1-2',
    moduleOrder: '1.2',
    labTitle: 'Capacity vs. Weight Decay (L2)',
    provenance: 'computed',
    provenanceNote:
      'Exact ridge polynomial normal-equation solution and validation MSE sweep across degrees 1 to 11 on seeded samples.',
    predictQuestion:
      'Starting at degree $d = 9$ and $\\lambda = 0$, what happens to $\\|w\\|_2$, training MSE, and validation MSE as you raise $\\lambda$ toward $10^{-2}$?',
    predictOptions: [
      '$\\|w\\|_2$ drops sharply, train MSE rises slightly, and validation MSE falls before rising again if $\\lambda$ gets too large.',
      'Both train MSE and validation MSE fall monotonically as $\\lambda$ increases.',
      '$\\|w\\|_2$ stays fixed while only the intercept shifts.',
    ],
    canonicalCheck:
      'Without regularization, high-degree monomials cancel each other with huge alternating weights to interpolate sample noise. Moderate $\\lambda > 0$ shrinks $\\|w\\|_2$ dramatically, trading a small increase in training bias for a large drop in validation variance. Excessive $\\lambda$ eventually drives weights toward zero and reintroduces underfitting.',
  },
  'lab-1-3': {
    labId: 'lab-1-3',
    moduleId: 'm1-3',
    moduleOrder: '1.3',
    labTitle: 'Inductive Bias & Decision Geometry',
    provenance: 'computed',
    provenanceNote:
      'Exact logistic regression, greedy Gini decision tree, and bootstrap bagged ensemble trained on fixed-seed 2D benchmarks.',
    predictQuestion:
      'On `xor`, comparing `Logistic`, `Decision tree` ($d_{\\max}=6$), and `Bagged ensemble` ($d_{\\max}=6, M=17$), which pattern do you expect in train vs. validation accuracy?',
    predictOptions: [
      'Logistic stays near 50%; deep single tree widens the train-val gap; bagging shrinks variance and improves val.',
      'Logistic beats trees because L2 regularization solves XOR automatically.',
      'Deep single tree achieves higher validation accuracy than bagging because averaging blurs axis cuts.',
    ],
    canonicalCheck:
      'XOR is not linearly separable, so logistic regression stays near chance. Axis-aligned trees match XOR quadrants cleanly, yet at $d_{\\max}=6$ a single tree memorizes noisy border pockets. Bootstrap averaging reduces variance across trees without discarding the axis-aligned inductive bias.',
  },
  'lab-1-4': {
    labId: 'lab-1-4',
    moduleId: 'm1-4',
    moduleOrder: '1.4',
    labTitle: 'Ranking Separation, Prevalence & Decision Cost',
    provenance: 'parametric',
    provenanceNote:
      'Exact analytic Gaussian score densities $S_- \\sim \\mathcal{N}(0, 1)$, $S_+ \\sim \\mathcal{N}(d\', 1)$, CDF-based ROC/PR curves, and asymmetric expected cost.',
    predictQuestion:
      'At fixed separability $d\' = 1.6$ and threshold $\\tau = 1.2$, when imbalance shifts from $1:1$ to $1:20$, how do ROC-AUC, PR-AUC, and Precision behave?',
    predictOptions: [
      'ROC-AUC stays unchanged while Precision and PR-AUC fall sharply alongside prevalence $\\pi$.',
      'Both ROC-AUC and PR-AUC drop identically because both plots use false positives.',
      'Precision stays constant because TPR and FPR are fixed by $\\tau$.',
    ],
    canonicalCheck:
      'ROC axes (TPR and FPR) condition on true class and are therefore invariant to class prevalence $\\pi$. Under $1:20$ skew, the same FPR generates $20\\times$ more false positives relative to positives, dragging Precision and the random PR baseline $\\pi$ down sharply even though ranking separation $d\'$ never changed.',
  },
  'lab-2-1': {
    labId: 'lab-2-1',
    moduleId: 'm2-1',
    moduleOrder: '2.1',
    labTitle: 'Reverse-Mode Autodiff DAG',
    provenance: 'computed',
    provenanceNote:
      'Exact scalar forward evaluation, reverse-mode VJP adjoints, and centered finite-difference verification ($\\epsilon = 10^{-6}$).',
    predictQuestion:
      'If you push $w_1$ from $0.4$ to $1.5$ so pre-activation $|z|$ grows large inside $\\tanh(z)$, what happens to the gradient magnitudes $\\partial \\mathcal{L}/\\partial w_1$ and $\\partial \\mathcal{L}/\\partial b$?',
    predictOptions: [
      'Both vanish toward $0$ because the local derivative $1 - \\tanh^2(z)$ saturates near $0$.',
      'Both increase proportionally with $|w_1|$ because the upstream error $2e$ grows.',
      'Only $\\partial \\mathcal{L}/\\partial w_1$ vanishes while $\\partial \\mathcal{L}/\\partial b$ stays at $1$.',
    ],
    canonicalCheck:
      'In reverse-mode autodiff, the $\\tanh$ gate multiplies the upstream adjoint $\\bar{a}$ by $1 - a^2 = 1 - \\tanh^2(z)$. As $|z|$ becomes large, $a^2 \\to 1$, throttling the gradient flowing to every ancestor ($z, s, b, p_1, p_2, w_1, w_2, x_1, x_2$).',
  },
  'lab-2-2': {
    labId: 'lab-2-2',
    moduleId: 'm2-2',
    moduleOrder: '2.2',
    labTitle: '24-Layer Signal & Gradient Propagation',
    provenance: 'computed',
    provenanceNote:
      'Exact 24-layer width-64 MLP simulation measuring pre-activation std and exact analytic VJP gradient std across depth.',
    predictQuestion:
      'With `ReLU` and `Xavier` ($1/\\sqrt{d}$) initialization (Pre-RMSNorm OFF), what happens to the forward activation std by layer 24 compared to `Kaiming` ($\\sqrt{2/d}$)?',
    predictOptions: [
      'Xavier decays by roughly $(1/\\sqrt{2})^{24} \\approx 2^{-12}$ because ReLU zeros half the variance.',
      'Xavier stays flat at $1.0$ across depth because it already normalizes by fan-in.',
      'Xavier explodes exponentially because ReLU is unbounded for positive inputs.',
    ],
    canonicalCheck:
      'ReLU zeroes negative pre-activations, cutting variance roughly in half at every layer. Xavier assumes linear/tanh unit gain and omits the factor of $2$, causing exponential decay (~$2^{-L/2}$). Kaiming restores unit variance gain with $\\sqrt{2/d}$, keeping signals near $O(1)$.',
  },
  'lab-2-3': {
    labId: 'lab-2-3',
    moduleId: 'm2-3',
    moduleOrder: '2.3',
    labTitle: 'AdamW vs. Coupled L2 & LR Schedules',
    provenance: 'computed',
    provenanceNote:
      'Deterministic 120-step trajectories on $f(w_1, w_2) = \\tfrac{1}{2}(w_1^2 + 20 w_2^2)$ under warmup + cosine LR decay.',
    predictQuestion:
      'At nonzero weight decay ($\\lambda = 0.60$), why does `AdamW` track the pure decay curve $\\prod(1 - \\eta_t \\lambda)$ more closely along flat and steep axes than coupled `Adam+L2`?',
    predictOptions: [
      'AdamW shrinks weights directly by $(1 - \\eta_t \\lambda)$ outside Adam\'s gradient variance normalizer.',
      'AdamW removes momentum from the flat direction while keeping it on the steep direction.',
      'Coupled Adam+L2 ignores weight decay during cosine annealing.',
    ],
    canonicalCheck:
      'Coupled L2 injects $\\lambda w$ into the gradient before dividing by $\\sqrt{\\hat{v}_t}$. Along high-curvature directions where historical gradient magnitude is large, the effective shrinkage on $w$ is attenuated relative to flat directions. Decoupled AdamW applies exact multiplicative shrinkage independent of gradient scale.',
  },
  'lab-2-4': {
    labId: 'lab-2-4',
    moduleId: 'm2-4',
    moduleOrder: '2.4',
    labTitle: 'Receptive-Field & Connectivity Matrix',
    provenance: 'computed',
    provenanceNote:
      'Deterministic $12 \\times 12$ connectivity matrices for MLP, Toeplitz 1D Conv, Causal RNN/SSM, and content-keyed Attention.',
    predictQuestion:
      'When switching from `1D Conv` ($k = 5$) to `Causal Attention` on token $i = 8$ ("it"), what changes in the receptive field and weight-sharing structure?',
    predictOptions: [
      'The receptive field spans all prior tokens $j \\le 8$ with dynamic content-dependent weights rather than a fixed local band.',
      'The receptive field expands symmetrically to future tokens $j > 8$ as well.',
      'Every $(i, j)$ pair still requires a distinct static matrix parameter.',
    ],
    canonicalCheck:
      '1D Conv restricts each output to a fixed local window of width $k$ with static offset-shared weights (translation equivariance). Causal Attention computes dynamic routing weights via shared $Q, K, V$ projections over the entire causal prefix $j \\le i$, letting token 8 ("it") directly attend to token 1 ("cat").',
  },
  'lab-3-1': {
    labId: 'lab-3-1',
    moduleId: 'm3-1',
    moduleOrder: '3.1',
    labTitle: 'Attention Scaling, RoPE & KV Cache',
    provenance: 'computed',
    provenanceNote:
      'Exact $6 \\times 6$ scaled dot-product attention, 2D RoPE inner products, and BF16 KV-cache byte calculation (32 layers, $d_{\\text{head}}=128$).',
    predictQuestion:
      'With `Scale 1/sqrt(d_k)` turned OFF, what happens to the attention logit std $\\sigma_{\\text{logit}}$ and row-6 entropy as $d_k$ increases from $4$ to $128$?',
    predictOptions: [
      'Logit std grows as $\\sqrt{d_k}$, pushing softmax toward saturation and collapsing row entropy toward $0$.',
      'Row entropy increases toward uniform $\\ln(6)$ because larger $d_k$ averages out dot products.',
      'Logit std stays near $1.0$ independent of $d_k$.',
    ],
    canonicalCheck:
      'For independent unit-variance query/key coordinates, $\\operatorname{Var}(q^\\top k) = d_k$, so $\\sigma_{\\text{logit}} \\propto \\sqrt{d_k}$. Without dividing by $\\sqrt{d_k}$, large logits saturate softmax onto a single token (low entropy, tiny gradients). Meanwhile, RoPE dot products remain invariant under global shift $s$.',
  },
  'lab-3-2': {
    labId: 'lab-3-2',
    moduleId: 'm3-2',
    moduleOrder: '3.2',
    labTitle: 'Chinchilla IsoFLOP Allocation',
    provenance: 'parametric',
    provenanceNote:
      'Hoffmann et al. (2022) Approach 3 parametric fit: $L(N, D) = 1.69 + 406.4 N^{-0.34} + 410.7 D^{-0.28}$ with $C = 6ND$.',
    predictQuestion:
      'At fixed training budget $C = 10^{22}$ FLOPs, what happens to the excess loss $\\Delta L$ when you choose `4x Over-train` ($N = 0.25 N^*$, $D = 4 D^*$) instead of the optimum $(N^*, D^*)$?',
    predictOptions: [
      'Loss rises modestly ($\\Delta L$ stays small) while cutting model size and inference cost by $4\\times$.',
      'Loss drops below $L(N^*, D^*)$ because seeing $4\\times$ more tokens always dominates.',
      'Loss diverges sharply because $N$ falls below the irreducible entropy floor.',
    ],
    canonicalCheck:
      'The IsoFLOP U-curve is relatively flat near its minimum $(N^*, D^*)$. Shifting to $0.25 N^*$ and $4 D^*$ incurs only a modest excess pre-training loss $\\Delta L$ while producing a $4\\times$ smaller model that is far cheaper to serve at inference time, explaining modern over-training practice.',
  },
  'lab-3-3': {
    labId: 'lab-3-3',
    moduleId: 'm3-3',
    moduleOrder: '3.3',
    labTitle: 'DPO Margin & GRPO Group Normalizer',
    provenance: 'computed',
    provenanceNote:
      'Exact DPO softplus objective, gradient weight $\\sigma(-\\beta(\\Delta_w - \\Delta_l))$, and GRPO group z-score advantage calculation ($G = 8$).',
    predictQuestion:
      'In GRPO with $G = 8$ binary rewards, what happens to every completion\'s advantage when you set all rewards to `All 0` or `All 1` compared to `1/8`?',
    predictOptions: [
      '`All 0` and `All 1` yield zero advantage (no gradient); `1/8` assigns a large positive spike to the single passing rollout.',
      '`All 0` yields strong negative advantages to push all completions down equally.',
      '`1/8` and `All 1` give identical normalized advantages.',
    ],
    canonicalCheck:
      'Because GRPO subtracts the group mean and divides by group std $\\sigma$, homogeneous batches (`All 0` or `All 1`) have $\\sigma = 0$ and emit zero policy gradient. Sparse success (`1/8`) concentrates a large positive advantage on the lone winner while weakly penalizing the seven failures.',
  },
  'lab-3-4': {
    labId: 'lab-3-4',
    moduleId: 'm3-4',
    moduleOrder: '3.4',
    labTitle: 'Flow Matching ODE vs. DDPM SDE',
    provenance: 'computed',
    provenanceNote:
      'Closed-form marginal velocity field for linear Flow Matching and exact VP score field integrated via Euler / Euler-Maruyama.',
    predictQuestion:
      'When you lower Euler integration steps $K$ from $16$ down to $4$, which sampler maintains a smaller mean distance to the 4 target modes at $t = 1$?',
    predictOptions: [
      'Deterministic Flow Matching ODE stays closer because straighter transport paths incur less discretization error.',
      'Reverse DDPM SDE stays closer because extra noise cancels coarse step error.',
      'Both collapse identically to the origin at $K = 4$.',
    ],
    canonicalCheck:
      'Flow Matching learns straighter marginal transport paths $x_t = (1-t)x_0 + t x_1$, so coarse Euler steps stay closer to the target modes. The reverse DDPM SDE follows curved variance-preserving drift with additive Brownian noise, which compounds discretization error at low step counts.',
  },
  'lab-4-1': {
    labId: 'lab-4-1',
    moduleId: 'm4-1',
    moduleOrder: '4.1',
    labTitle: '5x5 GridWorld Value Iteration',
    provenance: 'computed',
    provenanceNote:
      'Exact synchronous Bellman optimality sweeps on an editable $5 \\times 5$ stochastic GridWorld with slip probability $p_{\\text{slip}}$.',
    predictQuestion:
      'When slip noise $p_{\\text{slip}}$ rises from $0.00$ to $0.45$ at $\\gamma = 0.90$, how do the start-state value $V(s_0)$ and greedy arrows next to hazards change?',
    predictOptions: [
      '$V(s_0)$ drops and the optimal policy routes farther away from hazard cells to hedge against perpendicular slips.',
      '$V(s_0)$ rises because random slips occasionally shortcut around walls.',
      'Arrows remain identical while only the numeric values scale linearly.',
    ],
    canonicalCheck:
      'Higher $p_{\\text{slip}}$ increases the expected probability of accidentally entering a $-1$ hazard or bouncing off walls, lowering $V^*(s_0)$. Once the hazard risk outweighs the shorter path length, Bellman optimality switches greedy actions toward safer detour corridors.',
  },
  'lab-4-2': {
    labId: 'lab-4-2',
    moduleId: 'm4-2',
    moduleOrder: '4.2',
    labTitle: 'PPO Clipped Surrogate & Baseline Variance',
    provenance: 'computed',
    provenanceNote:
      'Exact PPO clipped surrogate curve plus seeded 60-draw Monte-Carlo REINFORCE gradient estimator with and without value baseline.',
    predictQuestion:
      'If you raise the reward offset $R_0$ from $0$ to $20$ while holding the true action gap fixed, what happens to the mean and variance of raw REINFORCE vs. baseline-subtracted gradients?',
    predictOptions: [
      'Both stay unbiased around $E[g]=+0.5$, while raw variance explodes quadratically with $R_0$ and baseline variance stays flat.',
      'Raising $R_0$ biases the baseline-subtracted gradient toward zero.',
      'Both raw and baseline variance scale identically with $R_0$.',
    ],
    canonicalCheck:
      'Adding a constant offset $R_0$ to rewards leaves $E[g] = +0.5$ unchanged because $E[\\nabla \\log \\pi] = 0$. However, raw score-function gradients multiply $R_0$ by $\\pm 0.5$, inflating variance quadratically. Subtracting the baseline $V(s) = R_0$ cancels the offset completely with zero bias.',
  },
  'lab-4-3': {
    labId: 'lab-4-3',
    moduleId: 'm4-3',
    moduleOrder: '4.3',
    labTitle: 'GPU Roofline & VRAM Budget',
    provenance: 'parametric',
    provenanceNote:
      'First-principles arithmetic intensity and 24-layer Transformer memory model ($1\\text{ GB} = 10^9\\text{ B}$) for A100, H100, and RTX 4090 specs.',
    predictQuestion:
      'On A100 80GB ($I^* \\approx 153$ FLOP/B), when sequence length $L$ doubles from $2048$ to $4096$, how does `FlashAttn` arithmetic intensity compare against `Naive Attn`?',
    predictOptions: [
      '`FlashAttn` scales far past the ridge point by avoiding $O(L^2)$ HBM read/writes; `Naive Attn` stays memory-bound.',
      'Both drop identically because $L^2$ FLOPs always mean $L^2$ HBM bytes.',
      '`Decode FFN` overtakes `Prefill FFN` because batch size stays fixed.',
    ],
    canonicalCheck:
      'Naive attention materializes $S$ and $P$ of size $O(B H L^2)$ in HBM, capping arithmetic intensity near a constant independent of $L$. Tiled FlashAttention keeps intermediate scores in SRAM, reading only $O(B L d)$ bytes from HBM so arithmetic intensity grows linearly with $L$ into the compute-bound plateau.',
  },
  'lab-4-4': {
    labId: 'lab-4-4',
    moduleId: 'm4-4',
    moduleOrder: '4.4',
    labTitle: 'Multi-Seed Ablations & Statistical Power',
    provenance: 'computed',
    provenanceNote:
      'Seeded paired Student-$t$ 95% confidence intervals, Monte-Carlo null false-positive rate (400 trials), and power curve across $n = 3..20$ seeds.',
    predictQuestion:
      'Set true effect $\\Delta = 0.0$ and $n = 5$ seeds. When you toggle `Cherry-pick: ON (best of 5)`, what happens to the null false-positive rate relative to the nominal $5\\%$?',
    predictOptions: [
      'It jumps sharply above $5\\%$ (often $15\\%$ to $25\\%+$) because selecting the highest mean exploits positive noise.',
      'It stays fixed at $5\\%$ because each candidate uses a valid two-sided Student-$t$ interval.',
      'It drops below $5\\%$ because picking the best reduces variance.',
    ],
    canonicalCheck:
      'Running 5 null candidates and reporting only the winner turns one 5% test into a multiple-comparisons maximum. Random positive draws inflate both the point estimate and the apparent $t$-statistic, raising the false-positive rate well above the nominal 5% alpha level.',
  },
};
