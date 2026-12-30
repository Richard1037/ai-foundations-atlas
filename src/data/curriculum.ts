import type { ModuleMeta, StageMeta } from '../types/curriculum';

export const STAGES: StageMeta[] = [
  {
    id: 'stage-1',
    order: 1,
    title: 'ML Core Intuition',
    duration: '1–2 weeks',
    summary:
      'Build empirical intuition for optimization, generalization, inductive bias, and evaluation rigor before touching heavy neural architectures or formal proofs.',
    status: 'live',
  },
  {
    id: 'stage-2',
    order: 2,
    title: 'Deep Learning Dynamics & From-Scratch',
    duration: '4–6 weeks',
    summary:
      'Demystify backpropagation, signal propagation, residual networks, and optimizer dynamics by building autograd and deep networks directly from code.',
    status: 'skeleton',
  },
  {
    id: 'stage-3',
    order: 3,
    title: 'Modern General Foundations',
    duration: '6–8 weeks',
    summary:
      'Master the universal research pillars of modern AI: Transformers, scaling laws, post-training alignment/reasoning, diffusion/flow matching, and self-supervised representations.',
    status: 'skeleton',
  },
  {
    id: 'stage-4',
    order: 4,
    title: 'Decision Making (RL) & Research Craft',
    duration: '4–6 weeks',
    summary:
      'Complete the foundation with reinforcement learning, GPU roofline systems intuition, controlled ablation design, and paper reproduction discipline.',
    status: 'skeleton',
  },
];

export const MODULES: ModuleMeta[] = [
  // =========================================================================
  // STAGE 1 — LIVE INTERACTIVE MODULES
  // =========================================================================
  {
    id: 'm1-1',
    stageId: 'stage-1',
    order: '1.1',
    slug: 'gradient-descent',
    title: 'Loss Landscapes, Gradient Descent & Momentum',
    subtitle: 'Why naive gradient steps zig-zag in elongated valleys and how velocity fixes convergence.',
    estimatedTime: '45 min',
    status: 'live',
    keyQuestions: [
      'What bottleneck makes naive gradient descent slow or unstable on real optimization surfaces?',
      'What single change does classical momentum introduce to the update rule?',
      'What new failure mode (overshoot / tuning sensitivity) does momentum introduce?',
    ],
    justInTimeMath: [
      'Partial derivatives $\\nabla f(\\theta)$ pointing along steepest ascent',
      'Condition number $\\kappa = \\lambda_{\\max} / \\lambda_{\\min}$ for quadratic curvature intuition',
      'Exponential moving average $v_t = \\beta v_{t-1} + g_t$ as velocity memory',
    ],
    keyConcepts: [
      {
        id: 'c-loss-function',
        term: 'Loss Function (Objective)',
        oneLiner: 'A scalar score $\\mathcal{L}(\\theta)$ measuring how badly model predictions disagree with targets.',
        explanation:
          'Training turns learning into optimization by mapping any parameter vector $\\theta$ to a single non-negative error number. Regression typically uses Mean Squared Error (MSE), which penalizes large outliers quadratically; classification uses Cross-Entropy, which penalizes confident wrong probabilities exponentially.',
        whyItMatters:
          'Most breakthroughs in AI research start by reshaping the objective—from contrastive losses (CLIP) to KL-constrained preference losses (DPO / GRPO).',
      },
      {
        id: 'c-condition-number',
        term: 'Condition Number ($\\kappa$)',
        oneLiner: 'Ratio $\\kappa = \\lambda_{\\max} / \\lambda_{\\min}$ between the steepest and flattest curvature directions of a loss valley.',
        explanation:
          'Imagine a narrow canyon: walls drop steeply in one direction while the floor slopes gently toward the exit. High $\\kappa$ forces vanilla gradient descent to pick a tiny learning rate so it does not explode across the canyon walls, making progress painfully slow along the gentle floor.',
        whyItMatters:
          'Feature normalization, LayerNorm/RMSNorm, residual connections, and Adam preconditioning all exist largely to reduce effective ill-conditioning in deep networks.',
      },
      {
        id: 'c-momentum',
        term: 'Momentum (Heavy Ball)',
        oneLiner: 'An exponential moving average of past gradients that damps oscillations and accelerates flat directions.',
        explanation:
          'When gradients repeatedly flip sign across steep canyon walls, their running average $v_t = \\beta v_{t-1} + g_t$ cancels out. Meanwhile, components pointing consistently down the shallow floor reinforce one another and build speed. Think of a heavy ball rolling down a trough instead of an ant teleporting sideways every step.',
        whyItMatters:
          'Momentum is the conceptual bridge between vanilla SGD and adaptive optimizers (Adam/AdamW, Lion, Muon) used across modern foundation-model training.',
      },
      {
        id: 'c-lr-stability',
        term: 'Learning Rate Stability Limit',
        oneLiner: 'Above $\\eta = 2 / \\lambda_{\\max}$ on a quadratic axis, gradient steps overshoot and diverge.',
        explanation:
          'If a step size moves farther than twice the distance to the valley bottom along the sharpest direction, each update lands strictly higher on the opposite wall. In neural networks, local curvature changes during training, which is why warmup prevents early divergence.',
        whyItMatters:
          'Diagnosing spikes in training loss almost always starts by separating optimization instability (too high $\\eta$ or curvature burst) from data issues.',
      },
    ],
    resources: [
      {
        id: 'r-1-1-3b1b',
        kind: 'video',
        title: '3Blue1Brown: Gradient Descent, How Neural Networks Learn',
        author: 'Grant Sanderson',
        duration: '21 min',
        url: 'https://www.youtube.com/watch?v=IHZwWFHWa-w&t=405s',
        why: 'Best geometric intuition for gradients as steepest-ascent vectors and negative steps down a loss valley.',
        exactLocation: '06:45 – 12:30 (visualizing negative gradient steps)',
        videoEmbed: {
          youtubeId: 'IHZwWFHWa-w',
          startSeconds: 405,
          endSeconds: 750,
        },
      },
      {
        id: 'r-1-1-distill',
        kind: 'interactive',
        title: 'Why Momentum Really Works',
        author: 'Gabriel Goh (Distill.pub)',
        duration: '15 min',
        url: 'https://distill.pub/2017/momentum/',
        why: 'The gold-standard interactive essay explaining ill-conditioned quadratics and the exact damping behavior you see in the lab.',
        exactLocation: 'Opening section & “The Dynamics of Momentum”',
        excerpt: {
          quote:
            'Momentum accelerates progress along low-curvature directions while canceling out back-and-forth oscillations along high-curvature walls.',
          sourceLabel: 'Key takeaway from Distill.pub (Goh, 2017)',
          figureId: 'momentum-trajectory',
          figureCaption:
            'Redrawn schematic: anisotropic contour ellipses illustrating how vanilla GD zig-zags perpendicular to the valley floor while Momentum tracks smoothly toward $w^*$.',
        },
      },
      {
        id: 'r-1-1-udl',
        kind: 'book',
        title: 'Understanding Deep Learning — Ch. 6: Fitting Models',
        author: 'Simon J.D. Prince',
        duration: '20 min',
        url: 'https://udlbook.github.io/udlbook/',
        why: 'Clean, diagram-first transition from 1D/2D gradient descent to stochastic minibatches and momentum.',
        exactLocation: 'Sections 6.1 – 6.3 (Gradient Descent & Momentum)',
      },
    ],
    codeExercise: {
      id: 'lab-1-1',
      title: 'Compare Vanilla GD vs. Momentum on an Ill-Conditioned Valley',
      goal: 'Implement 40 optimization steps on $f(x, y) = \\frac{1}{2}(x^2 + \\kappa y^2)$ and verify that classical momentum achieves orders-of-magnitude lower loss than vanilla GD.',
      estimatedMinutes: 15,
      difficulty: 'Foundational',
      problemStatement: [
        'Simulate two optimizers side by side starting from the exact same coordinate $(x_0, y_0)$ on an anisotropic quadratic bowl whose vertical axis curves $\\kappa$ times more steeply than its horizontal axis.',
        'Starting from a steep valley wall, vanilla gradient descent oscillates across $y$ while slowly progressing along $x$. Classical Heavy Ball momentum accumulates velocity $v_t$ so alternating $y$-gradients cancel out while aligned $x$-gradients reinforce.',
      ],
      mathSpec: [
        'f(x, y) = \\frac{1}{2}\\left(x^2 + \\kappa y^2\\right), \\qquad \\nabla f(x, y) = \\begin{bmatrix} x \\\\ \\kappa y \\end{bmatrix}',
        '\\theta_{t+1}^{\\text{GD}} = \\theta_t^{\\text{GD}} - \\eta \\nabla f\\!\\left(\\theta_t^{\\text{GD}}\\right)',
        'v_{t+1} = \\beta v_t + \\nabla f\\!\\left(\\theta_t^{\\text{mom}}\\right), \\qquad \\theta_{t+1}^{\\text{mom}} = \\theta_t^{\\text{mom}} - \\eta v_{t+1}',
      ],
      functionSpec: {
        signature: 'run_gd_vs_momentum(x0, y0, kappa=25.0, lr=0.06, beta=0.65, steps=40) -> tuple[float, float]',
        parameters: [
          { name: 'x0, y0', type: 'float', description: 'Initial coordinates $(x_0, y_0)$ in $\\mathbb{R}^2$.' },
          { name: 'kappa', type: 'float', description: 'Condition number $\\kappa > 0$ controlling curvature along $y$ (default `25.0`).' },
          { name: 'lr', type: 'float', description: 'Step size $\\eta$ shared by both optimizers (default `0.06`).' },
          { name: 'beta', type: 'float', description: 'Momentum decay coefficient $\\beta \\in [0, 1)$ (default `0.65`).' },
          { name: 'steps', type: 'int', description: 'Number of discrete update iterations $T$ (default `40`).' },
        ],
        returns: 'Tuple `(gd_loss, mom_loss)` containing the final objective values $f(\\theta_T)$ rounded to $6$ decimal places.',
      },
      requirements: [
        'Initialize `p_gd` and `p_mom` as float NumPy arrays equal to `[x0, y0]`, and velocity `v = [0.0, 0.0]`.',
        'Run exactly `steps` iterations using the classical Heavy Ball convention (update `v` first, then step `p_mom` with the new `v`).',
        'Do not share or mutate parameter arrays between the two optimizers.',
        'Round both returned scalar losses with `round(float(...), 6)`.',
      ],
      edgeCases: [
        'When $\\beta = 0$, the momentum trajectory must match vanilla GD exactly.',
        'If $\\eta \\ge 2/\\kappa$ (e.g., $\\eta = 0.09$ at $\\kappa = 25$), vanilla GD diverges exponentially rather than converging.',
        'Keep `dtype=float` so integer inputs like `(2, 1)` never truncate during division or subtraction.',
      ],
      starterCode: `import numpy as np

def run_gd_vs_momentum(x0, y0, kappa=25.0, lr=0.06, beta=0.65, steps=40):
    def grad(x, y):
        return np.array([x, kappa * y], dtype=float)

    def loss(x, y):
        return 0.5 * (x * x + kappa * y * y)

    p_gd = np.array([x0, y0], dtype=float)
    p_mom = np.array([x0, y0], dtype=float)
    v = np.zeros(2, dtype=float)

    for _ in range(steps):
        # TODO 1: update p_gd with vanilla gradient descent
        # TODO 2: update velocity v = beta * v + grad(p_mom)
        # TODO 3: update p_mom = p_mom - lr * v
        pass

    return round(float(loss(*p_gd)), 6), round(float(loss(*p_mom)), 6)`,
      sampleIO: {
        input: 'run_gd_vs_momentum(2.0, 1.0, kappa=25.0, lr=0.06, beta=0.65, steps=40)',
        expectedOutput: 'gd_loss=0.014166, mom_loss=1e-06',
      },
      assertions: `gd_l, mom_l = run_gd_vs_momentum(2.0, 1.0, kappa=25.0, lr=0.06, beta=0.65, steps=40)
print(f"gd_loss={gd_l}, mom_loss={mom_l}")
assert abs(gd_l - 0.014166) < 1e-6, f"Unexpected gd_loss: {gd_l}"
assert abs(mom_l - 1e-06) < 1e-6, f"Unexpected mom_loss: {mom_l}"
assert mom_l < gd_l, "Momentum should reach lower loss than vanilla GD"

# Sanity check: beta=0 must reduce exactly to vanilla GD
g0, m0 = run_gd_vs_momentum(2.0, 1.0, kappa=25.0, lr=0.06, beta=0.0, steps=40)
assert g0 == m0, f"With beta=0, expected equal losses, got {g0} vs {m0}"
print("PASS: Lab 1.1 verified")`,
      referenceSolution: `import numpy as np

def run_gd_vs_momentum(x0, y0, kappa=25.0, lr=0.06, beta=0.65, steps=40):
    def grad(x, y):
        return np.array([x, kappa * y], dtype=float)

    def loss(x, y):
        return 0.5 * (x * x + kappa * y * y)

    p_gd = np.array([x0, y0], dtype=float)
    p_mom = np.array([x0, y0], dtype=float)
    v = np.zeros(2, dtype=float)

    for _ in range(steps):
        p_gd = p_gd - lr * grad(p_gd[0], p_gd[1])
        v = beta * v + grad(p_mom[0], p_mom[1])
        p_mom = p_mom - lr * v

    return round(float(loss(*p_gd)), 6), round(float(loss(*p_mom)), 6)`,
      researchExtension:
        'Test $\\beta = 0.90$ with $\\eta = 0.06$ on the same valley. Plot $\\log_{10} f$ vs. step $t$ and observe why excessive momentum rings and overshoots before settling—this tradeoff motivates Nesterov momentum and adaptive scaling.',
    },
  },
  {
    id: 'm1-2',
    stageId: 'stage-1',
    order: '1.2',
    slug: 'overfitting-weight-decay',
    title: 'Generalization, Overfitting & Weight Decay',
    subtitle: 'Understand why training error deceives, how $L_2$ penalty smooths weights, and when the U-curve breaks.',
    estimatedTime: '50 min',
    status: 'live',
    keyQuestions: [
      'Why does minimizing training loss alone fail to produce useful predictions on unseen data?',
      'How does penalizing $\\|w\\|_2^2$ suppress wild oscillations in high-capacity models?',
      'Under what modern regime can adding even more parameters actually reduce test error again?',
    ],
    justInTimeMath: [
      'Bias–Variance decomposition intuition (no long proof needed)',
      'Ridge ($L_2$) closed-form normal equation: $(X^\\top X + N\\lambda \\tilde{I})^{-1} X^\\top y$',
      'Weight shrinkage factor $(1 - 2\\eta\\lambda)$ per SGD step',
    ],
    keyConcepts: [
      {
        id: 'c-generalization',
        term: 'Generalization Gap',
        oneLiner: 'The difference $\\mathcal{L}_{\\text{val}} - \\mathcal{L}_{\\text{train}}$ between held-out and training error.',
        explanation:
          'A model with zero training error might simply have memorized training noise. Generalization measures whether the learned rule predicts new observations drawn from the same distribution. Always hold out validation and test sets untouched by fitting or feature scaling.',
        whyItMatters:
          'Every benchmark dispute—from data contamination in LLMs to spurious correlations in vision—is fundamentally about mismeasuring generalization.',
      },
      {
        id: 'c-bias-variance',
        term: 'Bias–Variance Tradeoff',
        oneLiner: 'Underfitting stems from rigid model assumptions (bias); overfitting stems from sensitivity to noise (variance).',
        explanation:
          'Imagine re-collecting your training set ten times. High-bias models consistently miss the true curved trend across all datasets. High-variance models fit every random noise blip differently each time, creating wildly unstable predictions between training points.',
        whyItMatters:
          'Bias–variance provides the quickest diagnostic lens in experiments: increase capacity/training for high bias; add data, regularization, or ensembling for high variance.',
      },
      {
        id: 'c-weight-decay',
        term: 'Weight Decay ($L_2$ Regularization)',
        oneLiner: 'A quadratic penalty $\\lambda \\|w\\|_2^2$ pulling weights toward zero unless data reduction justifies larger magnitudes.',
        explanation:
          'High-degree curves oscillate wildly between points by pairing huge positive and negative weights that nearly cancel. Penalizing $\\lambda \\|w\\|_2^2$ suppresses those cancelling giants and biases optimization toward smoother, lower-norm solutions. Note: we normally skip regularizing the bias term $w_0$.',
        whyItMatters:
          'Decoupled weight decay in AdamW is a default ingredient in almost every frontier Transformer training recipe.',
      },
      {
        id: 'c-double-descent',
        term: 'Double Descent',
        oneLiner: 'Test error peaks at the interpolation threshold ($P \\approx N$) and can fall again in overparameterized regimes.',
        explanation:
          'Classical U-curves stop where training error hits zero. Yet modern deep networks have far more parameters than training samples. Among infinitely many interpolating solutions, SGD and initialization implicitly prefer smoother, minimum-norm ones—causing test error to descend a second time.',
        whyItMatters:
          'Explains why scaling laws keep rewarding larger neural networks instead of collapsing into textbook overfitting.',
      },
    ],
    resources: [
      {
        id: 'r-1-2-statquest',
        kind: 'video',
        title: 'StatQuest: Machine Learning Fundamentals — Bias and Variance',
        author: 'Josh Starmer',
        duration: '6 min',
        url: 'https://www.youtube.com/watch?v=EuBBz3bI-aA&t=105s',
        why: 'Fastest visual intuition for underfitting vs. overfitting before opening any math textbook.',
        exactLocation: '01:45 – 06:00 (comparing squiggly vs. straight fits)',
        videoEmbed: {
          youtubeId: 'EuBBz3bI-aA',
          startSeconds: 105,
        },
      },
      {
        id: 'r-1-2-udl',
        kind: 'book',
        title: 'Understanding Deep Learning — Ch. 8 & 9 (Bias–Variance & Regularization)',
        author: 'Simon J.D. Prince',
        duration: '20 min',
        url: 'https://udlbook.github.io/udlbook/',
        why: 'Crisp visual breakdown of error decomposition and explicit $L_2$ weight penalty.',
        exactLocation: 'Section 8.3 (Bias–Variance) & Section 9.1 (Explicit Regularization)',
        excerpt: {
          quote:
            'Total expected squared error decomposes into $\\text{Bias}^2$ (inability to express the true function), variance (sensitivity to finite noisy samples), and irreducible noise.',
          sourceLabel: 'Paraphrased summary of UDL Ch. 8.3 (Prince, 2023)',
          figureId: 'udl-bias-variance',
          figureCaption:
            'Redrawn schematic: classical decomposition of expected test error into $\\text{Bias}^2$, Variance, and the irreducible noise floor.',
        },
      },
      {
        id: 'r-1-2-belkin',
        kind: 'paper',
        title: 'Reconciling Modern ML Practice and the Classical Bias–Variance Trade-Off',
        author: 'Belkin, Hsu, Ma & Mandal (2019)',
        duration: '15 min',
        url: 'https://arxiv.org/abs/1812.11118',
        why: 'Connects your Stage 1 intuition directly to why overparameterized deep networks generalize well.',
        exactLocation: 'Abstract, Section 1 & Fig. 1 (double descent risk curve)',
        excerpt: {
          quote:
            'Increasing function class capacity beyond the point of interpolating the training data frequently leads to improved test performance.',
          sourceLabel: 'Paraphrased summary of Belkin et al. (2019), Fig. 1',
          figureId: 'double-descent',
          figureCaption:
            'Redrawn schematic of Fig. 1: the classical U-curve spikes sharply at the interpolation threshold ($P \\approx N$) and descends again in the overparameterized regime.',
        },
      },
    ],
    codeExercise: {
      id: 'lab-1-2',
      title: 'Ridge Polynomial Regression & Weight-Norm Check',
      goal: 'Implement closed-form Ridge regression (excluding the intercept $w_0$) and prove that $L_2$ regularization shrinks $\\|w_{1:}\\|_2$ and lowers validation MSE on a noisy degree-$10$ polynomial.',
      estimatedMinutes: 15,
      difficulty: 'Foundational',
      problemStatement: [
        'Given $N = 14$ noisy observations sampled from $y = 0.85\\sin(1.4\\pi x) + \\varepsilon$, fit a degree-$10$ polynomial both without regularization ($\\lambda = 0$) and with Ridge penalty ($\\lambda = 10^{-3}$).',
        'Verify quantitatively that penalizing only the non-intercept coefficients drastically shrinks the coefficient norm $\\|w_{1:}\\|_2$ and reduces held-out validation MSE.',
      ],
      mathSpec: [
        'X = \\begin{bmatrix} 1 & x_1 & x_1^2 & \\cdots & x_1^d \\\\ \\vdots & \\vdots & \\vdots & \\ddots & \\vdots \\\\ 1 & x_N & x_N^2 & \\cdots & x_N^d \\end{bmatrix}',
        '\\mathcal{L}(w) = \\frac{1}{N}\\|Xw - y\\|_2^2 + \\lambda \\sum_{j=1}^{d} w_j^2',
        'w^* = \\left(X^\\top X + N\\lambda \\tilde{I}\\right)^{-1} X^\\top y, \\qquad \\tilde{I}_{00} = 0,\\; \\tilde{I}_{jj} = 1 \\;(j \\ge 1)',
      ],
      functionSpec: {
        signature: 'fit_ridge_poly(x, y, degree, lam=0.0) -> np.ndarray',
        parameters: [
          { name: 'x', type: 'np.ndarray (N,)', description: '1D array of training inputs $x_i \\in [-1, 1]$.' },
          { name: 'y', type: 'np.ndarray (N,)', description: '1D array of scalar training targets $y_i$.' },
          { name: 'degree', type: 'int', description: 'Polynomial degree $d \\ge 1$; design matrix has $d + 1$ columns.' },
          { name: 'lam', type: 'float', description: 'Non-negative penalty strength $\\lambda$ (default `0.0`).' },
        ],
        returns: '1D float array `w` of shape `(degree + 1,)` ordered as ascending powers $[w_0, w_1, \\dots, w_d]$.',
      },
      requirements: [
        'Construct the Vandermonde design matrix with `np.vander(x, N=degree + 1, increasing=True)`.',
        'Form the diagonal penalty matrix `reg = lam * len(x) * np.eye(degree + 1)` and explicitly set `reg[0, 0] = 0.0` so the intercept $w_0$ is never shrunk.',
        'Solve the normal system using `np.linalg.solve(X.T @ X + reg, X.T @ y)` rather than explicitly inverting the matrix.',
        'Keep `eval_mse(w, x, y)` computing $\\frac{1}{N}\\|Xw - y\\|_2^2$.',
      ],
      edgeCases: [
        'Shifting targets by a constant ($y \\mapsto y + 10$) must shift $w_0$ by $+10$ while leaving all higher coefficients $w_{1:}$ unchanged.',
        'Never penalize column $0$—shrinking the intercept biases predictions artificially toward zero even when data is centered away from the origin.',
      ],
      starterCode: `import numpy as np

def fit_ridge_poly(x, y, degree, lam=0.0):
    # Vandermonde matrix: [1, x, x^2, ..., x^degree]
    X = np.vander(x, N=degree + 1, increasing=True)
    # TODO 1: build reg = lam * len(x) * I, setting reg[0, 0] = 0.0
    # TODO 2: solve (X.T @ X + reg) @ w = X.T @ y using np.linalg.solve
    raise NotImplementedError

def eval_mse(w, x, y):
    X = np.vander(x, N=len(w), increasing=True)
    return float(np.mean((X @ w - y) ** 2))`,
      sampleIO: {
        input: 'rng=default_rng(42), n_train=14, n_val=60, noise=0.22, degree=10, lam=0.0 vs 1e-3',
        expectedOutput: `raw_train=0.0045, raw_val=0.0660, raw_norm=294.24
reg_train=0.0506, reg_val=0.0499, reg_norm=5.57`,
      },
      assertions: `rng = np.random.default_rng(42)
x_tr = np.linspace(-1.0, 1.0, 14)
y_tr = np.sin(1.4 * np.pi * x_tr) * 0.85 + rng.normal(0, 0.22, size=len(x_tr))
x_va = np.linspace(-0.98, 0.98, 60)
y_va = np.sin(1.4 * np.pi * x_va) * 0.85 + rng.normal(0, 0.22, size=len(x_va))

w_raw = fit_ridge_poly(x_tr, y_tr, degree=10, lam=0.0)
w_reg = fit_ridge_poly(x_tr, y_tr, degree=10, lam=1e-3)
print(f"raw_train={eval_mse(w_raw, x_tr, y_tr):.4f}, raw_val={eval_mse(w_raw, x_va, y_va):.4f}, raw_norm={np.linalg.norm(w_raw[1:]):.2f}")
print(f"reg_train={eval_mse(w_reg, x_tr, y_tr):.4f}, reg_val={eval_mse(w_reg, x_va, y_va):.4f}, reg_norm={np.linalg.norm(w_reg[1:]):.2f}")

assert eval_mse(w_reg, x_va, y_va) < eval_mse(w_raw, x_va, y_va)
assert np.linalg.norm(w_reg[1:]) < np.linalg.norm(w_raw[1:])

# Verify intercept w[0] is unpenalized
w_shift = fit_ridge_poly(x_tr, y_tr + 10.0, degree=10, lam=1e-3)
assert abs((w_shift[0] - w_reg[0]) - 10.0) < 1e-6, "Intercept must shift by +10"
assert np.max(np.abs(w_shift[1:] - w_reg[1:])) < 1e-6, "Non-intercept weights must stay invariant"
print("PASS: Lab 1.2 verified")`,
      referenceSolution: `import numpy as np

def fit_ridge_poly(x, y, degree, lam=0.0):
    X = np.vander(x, N=degree + 1, increasing=True)
    reg = lam * len(x) * np.eye(degree + 1)
    reg[0, 0] = 0.0  # Do not regularize bias term
    return np.linalg.solve(X.T @ X + reg, X.T @ y)

def eval_mse(w, x, y):
    X = np.vander(x, N=len(w), increasing=True)
    return float(np.mean((X @ w - y) ** 2))`,
      researchExtension:
        'Sweep across $20$ random seeds and plot $\\text{mean} \\pm \\text{std}$ of validation MSE against $d = 1, \\dots, 14$ for $\\lambda = 0$ and $\\lambda = 10^{-3}$. Notice where single-seed variance makes one run look deceptively lucky.',
    },
  },
  {
    id: 'm1-3',
    stageId: 'stage-1',
    order: '1.3',
    slug: 'inductive-bias',
    title: 'Inductive Bias: Linear Models vs. Trees & Ensembles',
    subtitle: 'Why every model family wins on the data geometry that matches its built-in assumptions.',
    estimatedTime: '45 min',
    status: 'live',
    keyQuestions: [
      'Why does a global linear classifier fail completely on XOR or concentric circles regardless of data size?',
      'How do axis-aligned splits solve non-linear interactions, and why do deep single trees overfit?',
      'How does bootstrap aggregation (bagging) slash variance without making individual trees shallower?',
    ],
    justInTimeMath: [
      'Linear half-space geometry: $w^\\top x + b = 0$',
      'Gini impurity: $G(p) = 1 - p^2 - (1 - p)^2 = 2p(1-p)$',
      'Variance reduction of averaging weakly correlated estimators: $\\rho\\sigma^2 + \\frac{1-\\rho}{M}\\sigma^2$',
    ],
    keyConcepts: [
      {
        id: 'c-inductive-bias',
        term: 'Inductive Bias',
        oneLiner: 'The assumptions built into a model family that guide how it generalizes beyond training points.',
        explanation:
          'No learning algorithm works well on all possible functions equally (No Free Lunch). Linear models assume additive smooth effects; trees assume rectangular axis-aligned feature thresholds; CNNs assume local translation symmetry; Transformers assume flexible token-to-token routing.',
        whyItMatters:
          'Designing new neural architectures is fundamentally the art of picking an inductive bias strong enough to generalize yet flexible enough to scale with compute.',
      },
      {
        id: 'c-gini-split',
        term: 'Axis-Aligned Split (Gini Impurity)',
        oneLiner: 'Greedy tree rule minimizing weighted $G(p) = 2p(1-p)$ along one coordinate axis at a time.',
        explanation:
          'At each node, a decision tree scans candidate thresholds along individual features and picks the cut minimizing weighted child impurity. Because each split is strictly horizontal or vertical, trees naturally handle mixed-scale tabular features without normalization.',
        whyItMatters:
          'Explains why gradient-boosted trees (XGBoost/LightGBM) remain formidable baselines on structured tabular research datasets.',
      },
      {
        id: 'c-bagging',
        term: 'Bagging (Random Forests)',
        oneLiner: 'Training $M$ trees on bootstrap resamples and averaging their votes to cut variance.',
        explanation:
          'A single deep tree memorizes quirky pockets of the training set (low bias, high variance). Training $M$ trees on resampled subsets—and averaging their probabilities—cancels out idiosyncratic mistakes while preserving non-linear expressivity.',
        whyItMatters:
          'Variance reduction via ensembling resurfaces everywhere in modern AI: model soups, multi-sample majority voting (self-consistency), and Mixture-of-Experts.',
      },
    ],
    resources: [
      {
        id: 'r-1-3-statquest-rf',
        kind: 'video',
        title: 'StatQuest: Random Forests Part 1 — Building, Using and Evaluating',
        author: 'Josh Starmer',
        duration: '10 min',
        url: 'https://www.youtube.com/watch?v=J4Wdy0Wc_xQ&t=60s',
        why: 'Crystal-clear walkthrough of bootstrapping and ensembling to lower single-tree variance.',
        exactLocation: '01:00 – 06:30 (bootstrapped dataset & tree voting)',
        videoEmbed: {
          youtubeId: 'J4Wdy0Wc_xQ',
          startSeconds: 60,
          endSeconds: 390,
        },
      },
      {
        id: 'r-1-3-grin',
        kind: 'paper',
        title: 'Why Do Tree-Based Models Still Outperform Deep Learning on Tabular Data?',
        author: 'Grinsztajn, Oyallon & Varoquaux (NeurIPS 2022)',
        duration: '15 min',
        url: 'https://arxiv.org/abs/2207.08815',
        why: 'A classic empirical research paper showing how inductive bias governs real benchmark winners.',
        exactLocation: 'Abstract & Section 4 (Inductive biases of trees vs. MLPs)',
        excerpt: {
          quote:
            'Neural networks tend to prefer overly smooth functions and struggle with uninformative features, whereas axis-aligned trees naturally capture irregular step boundaries.',
          sourceLabel: 'Paraphrased summary of Grinsztajn et al. (NeurIPS 2022)',
          figureId: 'tree-vs-linear',
          figureCaption:
            'Redrawn schematic: global linear half-space vs. axis-aligned rectangular decision regions produced by a tree.',
        },
      },
    ],
    codeExercise: {
      id: 'lab-1-3',
      title: 'Linear Classifier vs. Axis-Aligned Decision Tree on XOR',
      goal: 'Implement a greedy Gini decision stump and recursive tree in NumPy, showing that a depth-$4$ tree solves $4$-quadrant XOR where linear regression and a depth-$1$ stump stay near chance.',
      estimatedMinutes: 20,
      difficulty: 'Intermediate',
      problemStatement: [
        'Build a binary classification tree from scratch using pure NumPy. At every internal node, scan all unique thresholds across every feature column and pick the split $(j, t)$ minimizing weighted child Gini impurity.',
        'Evaluate three models on a $120$-sample $4$-quadrant XOR dataset: a linear least-squares boundary, a depth-$1$ stump, and a depth-$4$ axis-aligned tree.',
      ],
      mathSpec: [
        'G(p) = 1 - p^2 - (1 - p)^2 = 2p(1 - p)',
        '\\operatorname{Score}(j, t) = \\frac{N_L}{N} G(p_L) + \\frac{N_R}{N} G(p_R)',
        '\\hat{y}(x) = \\begin{cases} \\text{left}(x) & \\text{if } x_j \\le t \\\\ \\text{right}(x) & \\text{if } x_j > t \\end{cases}',
      ],
      functionSpec: {
        signature: 'best_stump(X, y) -> tuple[float, int, float, int, int]',
        parameters: [
          { name: 'X', type: 'np.ndarray (N, D)', description: 'Feature matrix with $N$ rows and $D$ numeric features ($D = 2$ for XOR).' },
          { name: 'y', type: 'np.ndarray (N,)', description: 'Binary integer labels in $\\{0, 1\\}$.' },
          { name: 'max_depth', type: 'int', description: 'Maximum recursion depth in `build_tree` (`4` in the verification check).' },
        ],
        returns: 'Tuple `(best_gini, feat_idx, threshold, left_label, right_label)` from `best_stump`, and integer predictions array `(N,)` from `predict_tree(tree, X)`.',
      },
      requirements: [
        'For each feature `feat` and each unique candidate threshold `t`, partition rows with `left = X[:, feat] <= t`.',
        'Skip degenerate splits where either `left` or `~left` is empty.',
        'Compute weighted Gini impurity `(left.sum() * gini_l + (~left).sum() * gini_r) / n` and keep the minimum.',
        'Implement `predict_tree` traversing `("split", feat, t, left, right)` until hitting `("leaf", label)`.',
      ],
      edgeCases: [
        'Why depth $4$ instead of depth $3$? On symmetric XOR, the root split sees nearly identical impurity ($\\approx 0.50$) across all thresholds, so a greedy stump can peel off a noisy edge slice first—meaning depth $3$ drops to $0.733$ on seed `7`, whereas depth $4$ reliably achieves $> 0.96$ across seeds `7`, `1`, and `42`!',
        'Stop recursing when `depth >= max_depth`, `len(y) <= 4`, or the node is already pure (`y.min() == y.max()`).',
      ],
      starterCode: `import numpy as np

def best_stump(X, y):
    n, d = X.shape
    best = (float("inf"), 0, 0.0, 1, 0)
    for feat in range(d):
        for t in np.unique(X[:, feat]):
            left = X[:, feat] <= t
            if left.all() or (~left).all():
                continue
            # TODO: compute p_l, p_r, gini_l, gini_r, and weighted score
            # Update best = (float(score), feat, float(t), int(p_l >= 0.5), int(p_r >= 0.5))
            pass
    return best

def build_tree(X, y, depth=0, max_depth=4):
    if depth >= max_depth or len(y) <= 4 or y.min() == y.max():
        return ("leaf", int(y.mean() >= 0.5))
    _, feat, t, _, _ = best_stump(X, y)
    mask = X[:, feat] <= t
    if mask.all() or (~mask).all():
        return ("leaf", int(y.mean() >= 0.5))
    return (
        "split",
        feat,
        t,
        build_tree(X[mask], y[mask], depth + 1, max_depth),
        build_tree(X[~mask], y[~mask], depth + 1, max_depth),
    )

def predict_tree(tree, X):
    preds = np.empty(len(X), dtype=int)
    for i, row in enumerate(X):
        node = tree
        while node[0] == "split":
            _, feat, t, left, right = node
            node = left if row[feat] <= t else right
        preds[i] = node[1]
    return preds`,
      sampleIO: {
        input: 'rng=default_rng(7), 4 XOR quadrant clusters (std=0.22), n=120, max_depth=4',
        expectedOutput: 'linear_acc=0.517, stump_acc=0.542, depth4_tree_acc=0.967',
      },
      assertions: `rng = np.random.default_rng(7)
centers = np.array([[0.6, 0.6], [-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6]])
labels = np.array([1, 1, 0, 0])
X_xor = np.vstack([c + rng.normal(0, 0.22, size=(30, 2)) for c in centers])
y_xor = np.repeat(labels, 30)

X_aug = np.column_stack([np.ones(len(X_xor)), X_xor])
w_lin, *_ = np.linalg.lstsq(X_aug, y_xor, rcond=None)
lin_acc = float(((X_aug @ w_lin >= 0.5) == y_xor).mean())
stump_acc = float((predict_tree(build_tree(X_xor, y_xor, max_depth=1), X_xor) == y_xor).mean())
tree_acc = float((predict_tree(build_tree(X_xor, y_xor, max_depth=4), X_xor) == y_xor).mean())

print(f"linear_acc={lin_acc:.3f}, stump_acc={stump_acc:.3f}, depth4_tree_acc={tree_acc:.3f}")
assert lin_acc < 0.65, f"Linear model should fail on XOR, got {lin_acc}"
assert stump_acc < 0.65, f"Single stump should fail on XOR, got {stump_acc}"
assert tree_acc > 0.90, f"Depth-4 tree should solve XOR, got {tree_acc}"
print("PASS: Lab 1.3 verified")`,
      referenceSolution: `import numpy as np

def best_stump(X, y):
    n, d = X.shape
    best = (float("inf"), 0, 0.0, 1, 0)
    for feat in range(d):
        for t in np.unique(X[:, feat]):
            left = X[:, feat] <= t
            if left.all() or (~left).all():
                continue
            p_l = y[left].mean()
            p_r = y[~left].mean()
            gini_l = 1.0 - p_l**2 - (1.0 - p_l)**2
            gini_r = 1.0 - p_r**2 - (1.0 - p_r)**2
            score = (left.sum() * gini_l + (~left).sum() * gini_r) / n
            if score < best[0]:
                best = (float(score), feat, float(t), int(p_l >= 0.5), int(p_r >= 0.5))
    return best

def build_tree(X, y, depth=0, max_depth=4):
    if depth >= max_depth or len(y) <= 4 or y.min() == y.max():
        return ("leaf", int(y.mean() >= 0.5))
    _, feat, t, _, _ = best_stump(X, y)
    mask = X[:, feat] <= t
    if mask.all() or (~mask).all():
        return ("leaf", int(y.mean() >= 0.5))
    return (
        "split",
        feat,
        t,
        build_tree(X[mask], y[mask], depth + 1, max_depth),
        build_tree(X[~mask], y[~mask], depth + 1, max_depth),
    )

def predict_tree(tree, X):
    preds = np.empty(len(X), dtype=int)
    for i, row in enumerate(X):
        node = tree
        while node[0] == "split":
            _, feat, t, left, right = node
            node = left if row[feat] <= t else right
        preds[i] = node[1]
    return preds`,
      researchExtension:
        'Rotate the XOR clusters by $45^\\circ$ and re-run the same depth-$4$ tree. Observe how performance degrades because axis-aligned splits lose alignment with the true coordinate frame.',
    },
  },
  {
    id: 'm1-4',
    stageId: 'stage-1',
    order: '1.4',
    slug: 'evaluation-rigor',
    title: 'Evaluation Rigor, Class Imbalance & Leakage',
    subtitle: 'Why accuracy and ROC-AUC lie under skew—and the hygiene checks that keep research results honest.',
    estimatedTime: '45 min',
    status: 'live',
    keyQuestions: [
      'Why can a classifier score $95\\%$ accuracy or $0.86$ ROC-AUC while producing mostly false alarms?',
      'When must you report Precision–Recall AUC instead of ROC-AUC?',
      'How does subtle data leakage sneak into normalization, splits, or repeated seed tuning?',
    ],
    justInTimeMath: [
      'Confusion matrix ratios: $\\text{TPR}$, $\\text{FPR}$, $\\text{Precision}$, and $F_1$',
      'Trapezoidal integration for ROC-AUC vs. step-weighted PR-AUC',
      'Why $\\text{FPR}$ divides by $N_-$ while $\\text{Precision}$ divides by $\\text{TP} + \\text{FP}$',
    ],
    keyConcepts: [
      {
        id: 'c-pr-auc',
        term: 'PR-AUC vs. ROC-AUC',
        oneLiner: 'ROC-AUC is insensitive to class skew; PR-AUC directly exposes false-positive flooding on rare classes.',
        explanation:
          'False Positive Rate $\\text{FPR} = \\frac{\\text{FP}}{\\text{FP} + \\text{TN}}$ divides false alarms by the total number of negatives—so when negatives outnumber positives $20:1$, even huge FP counts look tiny on an ROC curve. Precision $\\frac{\\text{TP}}{\\text{TP} + \\text{FP}}$ immediately reveals when true alerts are drowned in false alarms.',
        whyItMatters:
          'Rare-event research (medical screening, anomaly detection, hallucination flags, safety filters) can appear state-of-the-art on ROC-AUC while being practically unusable.',
      },
      {
        id: 'c-data-leakage',
        term: 'Data Leakage',
        oneLiner: 'Any path by which information from validation or test data influences training or feature preparation.',
        explanation:
          'Common silent culprits include fitting scalers or imputers before splitting, allowing duplicate/near-duplicate entities across train and test (e.g., same patient or same document), or picking hyperparameters repeatedly against the final test set.',
        whyItMatters:
          'A leaked baseline destroys scientific validity faster than any bug. Always suspect leakage first when a result looks suspiciously effortless.',
      },
      {
        id: 'c-multi-seed',
        term: 'Multi-Seed Variance Reporting',
        oneLiner: 'Always report $\\text{mean} \\pm \\text{std}$ across independent random seeds rather than cherry-picking the best run.',
        explanation:
          'Data shuffling, initialization, and SGD noise can easily shift validation scores by $1\\text{–}3$ percentage points. Without dispersion bars across multiple seeds, an apparent $+0.8\\%$ improvement is indistinguishable from lucky noise.',
        whyItMatters:
          'Credible empirical papers isolate one variable at a time in controlled ablations and state variance explicitly.',
      },
    ],
    resources: [
      {
        id: 'r-1-4-statquest-roc',
        kind: 'video',
        title: 'StatQuest: ROC and AUC, Clearly Explained',
        author: 'Josh Starmer',
        duration: '16 min',
        url: 'https://www.youtube.com/watch?v=4jRBRDbJemM&t=90s',
        why: 'Step-by-step animation linking threshold sweeping to every point plotted on the ROC curve.',
        exactLocation: '01:30 – 09:00 (threshold sweep & AUC intuition)',
        videoEmbed: {
          youtubeId: '4jRBRDbJemM',
          startSeconds: 90,
          endSeconds: 540,
        },
      },
      {
        id: 'r-1-4-saito',
        kind: 'paper',
        title: 'The Precision–Recall Plot Is More Informative than the ROC Plot',
        author: 'Saito & Rehmsmeier (PLOS ONE, 2015)',
        duration: '15 min',
        url: 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0118432',
        why: 'Definitive empirical demonstration of how ROC hides precision collapse on imbalanced datasets.',
        exactLocation: 'Introduction & Simulation Results (Balanced vs. Imbalanced)',
        excerpt: {
          quote:
            'Because ROC curves normalize false positives by the abundant negative class, visually optimistic ROC scores can mask severely degraded precision when positives are rare.',
          sourceLabel: 'Paraphrased summary of Saito & Rehmsmeier (2015)',
          figureId: 'roc-vs-pr-imbalance',
          figureCaption:
            'Redrawn comparison at identical classifier separability ($d\' = 1.6$): under $1:20$ skew ROC-AUC stays $\\approx 0.87$ while PR-AUC drops sharply below $0.40$.',
        },
      },
    ],
    codeExercise: {
      id: 'lab-1-4',
      title: 'Compute ROC-AUC and PR-AUC Across $1:1$ vs. $1:20$ Skew',
      goal: 'Implement ROC-AUC and PR-AUC from sorted scores in NumPy (zero sklearn imports) and verify that ROC stays invariant while PR collapses under $1:20$ imbalance.',
      estimatedMinutes: 15,
      difficulty: 'Foundational',
      problemStatement: [
        'Given binary ground-truth labels and continuous model scores, sweep the decision threshold across all ranked items from highest to lowest score without importing `sklearn`.',
        'Test your evaluator on two datasets drawn from the exact same score separation ($S_- \\sim \\mathcal{N}(0, 1)$, $S_+ \\sim \\mathcal{N}(1.6, 1)$): a balanced $1:1$ set ($500$ vs. $500$) and an imbalanced $1:20$ set ($500$ vs. $10{,}000$).',
      ],
      mathSpec: [
        '\\text{TPR}_k = \\frac{\\text{TP}_k}{N_+}, \\qquad \\text{FPR}_k = \\frac{\\text{FP}_k}{N_-}, \\qquad \\text{Precision}_k = \\frac{\\text{TP}_k}{\\text{TP}_k + \\text{FP}_k}',
        '\\text{ROC-AUC} = \\int_0^1 \\text{TPR}(\\text{FPR})\\, d(\\text{FPR})',
        '\\text{PR-AUC} \\approx \\sum_{k=1}^{N} \\left(R_k - R_{k-1}\\right) P_k, \\qquad R_0 = 0',
      ],
      functionSpec: {
        signature: 'roc_auc_and_pr_auc(y_true, scores) -> tuple[float, float]',
        parameters: [
          { name: 'y_true', type: 'np.ndarray (N,)', description: 'Binary integer labels in $\\{0, 1\\}$ with at least one positive and one negative.' },
          { name: 'scores', type: 'np.ndarray (N,)', description: 'Continuous ranking scores; higher values mean higher positive confidence.' },
        ],
        returns: 'Tuple `(roc_auc, pr_auc)` as Python floats in $[0, 1]$.',
      },
      requirements: [
        'Sort labels descending by score: `order = np.argsort(-scores)` and `y_sorted = y_true[order]`.',
        'Accumulate `tp = np.cumsum(y_sorted)` and `fp = np.cumsum(1 - y_sorted)`.',
        'Prepend `0.0` to both `tpr` and `fpr`, then integrate ROC-AUC with `np.trapezoid(tpr, fpr)`.',
        'Compute step-weighted PR-AUC (Average Precision convention): `np.sum((recall - prev_recall) * precision)`.',
      ],
      edgeCases: [
        'Use `np.maximum(tp + fp, 1.0)` when dividing for precision to guard against division by zero.',
        'If you run NumPy `< 2.0`, replace `np.trapezoid` with `np.trapz`.',
        'Under $1:20$ skew, a random ranker scores $\\text{ROC-AUC} = 0.50$ but only $\\text{PR-AUC} = \\frac{1}{21} \\approx 0.048$.',
      ],
      starterCode: `import numpy as np

def roc_auc_and_pr_auc(y_true, scores):
    order = np.argsort(-scores)
    y_sorted = y_true[order]
    pos = float(y_sorted.sum())
    neg = float(len(y_sorted) - pos)

    tp = np.cumsum(y_sorted)
    fp = np.cumsum(1 - y_sorted)

    # TODO 1: build tpr and fpr arrays prepended with 0.0, integrate with np.trapezoid
    # TODO 2: compute precision = tp / np.maximum(tp + fp, 1.0) and recall = tp / pos
    # TODO 3: integrate PR-AUC using recall step widths * precision
    raise NotImplementedError`,
      sampleIO: {
        input: 'Neg ~ N(0, 1), Pos ~ N(1.6, 1), seed=0: (500, 500) vs (500, 10000)',
        expectedOutput: `balanced(1:1)    ROC-AUC=0.886, PR-AUC=0.888
imbalanced(1:20) ROC-AUC=0.867, PR-AUC=0.367`,
      },
      assertions: `rng = np.random.default_rng(0)
y_bal = np.concatenate([np.ones(500, dtype=int), np.zeros(500, dtype=int)])
s_bal = np.concatenate([rng.normal(1.6, 1.0, 500), rng.normal(0.0, 1.0, 500)])
roc_bal, pr_bal = roc_auc_and_pr_auc(y_bal, s_bal)

rng = np.random.default_rng(0)
y_imb = np.concatenate([np.ones(500, dtype=int), np.zeros(10000, dtype=int)])
s_imb = np.concatenate([rng.normal(1.6, 1.0, 500), rng.normal(0.0, 1.0, 10000)])
roc_imb, pr_imb = roc_auc_and_pr_auc(y_imb, s_imb)

print(f"balanced(1:1)    ROC-AUC={roc_bal:.3f}, PR-AUC={pr_bal:.3f}")
print(f"imbalanced(1:20) ROC-AUC={roc_imb:.3f}, PR-AUC={pr_imb:.3f}")

assert abs(roc_bal - roc_imb) < 0.03, "ROC-AUC should stay nearly invariant under skew"
assert pr_imb < pr_bal - 0.35, "PR-AUC should drop sharply under 1:20 imbalance"
print("PASS: Lab 1.4 verified")`,
      referenceSolution: `import numpy as np

def roc_auc_and_pr_auc(y_true, scores):
    order = np.argsort(-scores)
    y_sorted = y_true[order]
    pos = float(y_sorted.sum())
    neg = float(len(y_sorted) - pos)
    tp = np.cumsum(y_sorted)
    fp = np.cumsum(1 - y_sorted)
    tpr = np.concatenate([[0.0], tp / pos])
    fpr = np.concatenate([[0.0], fp / neg])
    roc_auc = float(np.trapezoid(tpr, fpr))
    precision = tp / np.maximum(tp + fp, 1.0)
    recall = tp / pos
    pr_auc = float(np.sum((recall - np.concatenate([[0.0], recall[:-1]])) * precision))
    return roc_auc, pr_auc`,
      researchExtension:
        'Check what happens to precision at $80\\%$ recall in the $1:20$ regime, and write a short English note listing three leakage traps to audit before running your next ML experiment.',
    },
  },

  // =========================================================================
  // STAGE 2 — DEEP LEARNING DYNAMICS (SKELETON + FULL KEY CONCEPTS)
  // =========================================================================
  {
    id: 'm2-1',
    stageId: 'stage-2',
    order: '2.1',
    slug: 'autodiff-computational-graphs',
    title: 'Automatic Differentiation & Computational Graphs',
    subtitle: 'Reverse-mode autodiff from scalar micrograd up to tensor VJPs.',
    estimatedTime: '4–5 hrs',
    status: 'skeleton',
    plannedLab: 'Interactive dynamic computation graph where you edit input values and step forward/backward gradients node by node.',
    keyQuestions: [
      'Why is backpropagation strictly cheaper than finite differences or forward-mode AD for scalar losses?',
      'What graph state must be cached during the forward pass to compute backward gradients?',
      'What memory bottleneck does storing activations create in deep networks?',
    ],
    justInTimeMath: ['Multivariate chain rule', 'Jacobian–Vector Product (JVP) vs. Vector–Jacobian Product (VJP)'],
    keyConcepts: [
      {
        id: 'c-reverse-ad',
        term: 'Reverse-Mode AD (Backpropagation)',
        oneLiner: 'Propagates adjoints backward from a single scalar loss to every parameter in one sweep.',
        explanation:
          'When a model has millions of parameters but one scalar loss, reverse-mode automatic differentiation computes all partial derivatives simultaneously using local backward rules composed via topological reverse traversal.',
        whyItMatters:
          'Every modern deep-learning framework (PyTorch, JAX) is built around dynamic reverse-mode AD engines.',
      },
      {
        id: 'c-vjp',
        term: 'Vector–Jacobian Product (VJP)',
        oneLiner: 'Computes the backward gradient contraction $v^\\top J$ without ever materializing the full Jacobian.',
        explanation:
          'For a layer mapping $\\mathbb{R}^n \\to \\mathbb{R}^m$, the full Jacobian has $m \\times n$ entries. During backprop we only need $v^\\top J$, multiplying the upstream gradient row vector directly through the linear operation.',
        whyItMatters:
          'Understanding VJPs unlocks writing custom Triton/CUDA backward kernels and memory-saving activation checkpointing.',
      },
      {
        id: 'c-grad-check',
        term: 'Numerical Gradient Checking',
        oneLiner: 'Validating custom backward code against centered finite differences $\\frac{f(x+\\varepsilon) - f(x-\\varepsilon)}{2\\varepsilon}$.',
        explanation:
          'Silent sign or broadcasting bugs in backward passes still often allow loss to decrease slightly, masking broken math. Comparing analytic gradients against finite differences on small `float64` inputs catches errors instantly.',
        whyItMatters:
          'Essential defensive habit whenever you implement custom layers or research loss terms.',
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
        why: 'The single best code-first introduction to backpropagation on Earth.',
        exactLocation: 'Full lecture + follow-along coding',
      },
    ],
  },
  {
    id: 'm2-2',
    stageId: 'stage-2',
    order: '2.2',
    slug: 'signal-propagation-normalization',
    title: 'Signal Propagation, Initialization & Normalization',
    subtitle: 'Keeping activations and gradients healthy across dozens of stacked layers.',
    estimatedTime: '4 hrs',
    status: 'skeleton',
    plannedLab: 'Layer-by-layer activation & gradient variance histogram explorer comparing naive, Xavier, Kaiming, and RMSNorm.',
    keyQuestions: [
      'Why do activations exponentially explode or vanish in deep unnormalized networks?',
      'Why do Transformers choose LayerNorm/RMSNorm over BatchNorm?',
      'What compute overhead does RMSNorm save over full LayerNorm?',
    ],
    justInTimeMath: ['Variance of independent dot products: $\\operatorname{Var}\\!\\left(\\sum_i w_i x_i\\right) = d \\cdot \\operatorname{Var}(w)\\operatorname{Var}(x)$'],
    keyConcepts: [
      {
        id: 'c-kaiming',
        term: 'Kaiming (He) Initialization',
        oneLiner: 'Scales initial weights by $\\sqrt{2 / d_{\\text{in}}}$ so ReLU layers preserve variance across depth.',
        explanation:
          'ReLU zeroes out half the distribution, halving signal variance per layer. Multiplying weight variance by $2 / d_{\\text{in}}$ compensates so neither forward activations nor backward gradients collapse prematurely.',
        whyItMatters:
          'Initialization theory connects directly to $\\mu\\text{P}$ (Maximal Update Parametrization) for transferring hyperparameters across model scales.',
      },
      {
        id: 'c-rmsnorm',
        term: 'LayerNorm vs. RMSNorm',
        oneLiner: 'Normalizes each token independently across feature channels; RMSNorm drops mean-centering.',
        explanation:
          'Unlike BatchNorm (which couples samples across a batch and breaks during autoregressive decoding), LayerNorm stabilizes every vector individually. RMSNorm scales solely by root-mean-square magnitude, matching quality with simpler, faster kernels.',
        whyItMatters:
          'RMSNorm paired with Pre-Norm residual placement is the standard stability backbone of Llama-style LLMs.',
      },
      {
        id: 'c-vanishing',
        term: 'Vanishing & Exploding Gradients',
        oneLiner: 'Repeated multiplication of Jacobians drives gradient norms exponentially to $0$ or $\\infty$.',
        explanation:
          'A deep network composes dozens of matrix transforms. If average singular values sit slightly below or above $1$, depth compounds that factor exponentially—freezing early layers or triggering NaNs.',
        whyItMatters:
          'Diagnostic plotting of per-layer gradient norms catches broken architectures in minutes instead of days.',
      },
    ],
    resources: [
      {
        id: 'r-2-2-udl',
        kind: 'book',
        title: 'Understanding Deep Learning — Ch. 7 & 11',
        author: 'Simon J.D. Prince',
        duration: '40 min',
        url: 'https://udlbook.github.io/udlbook/',
        why: 'Superb visual diagrams of gradient initialization and residual pathways.',
        exactLocation: 'Ch. 7.5 (Initialization) & Ch. 11 (Residual Networks)',
      },
    ],
  },
  {
    id: 'm2-3',
    stageId: 'stage-2',
    order: '2.3',
    slug: 'optimization-dynamics',
    title: 'Optimization Dynamics & Loss Landscapes',
    subtitle: 'Skip connections, AdamW decoupled decay, warmup + cosine schedules, and grokking.',
    estimatedTime: '4–5 hrs',
    status: 'skeleton',
    plannedLab: 'Mini-ResNet ablation comparison: removing skip connections, toggling AdamW vs. Adam, and inspecting warmup schedules.',
    keyQuestions: [
      'Why do residual connections turn deep loss landscapes dramatically smoother?',
      'Why does naive $L_2$ penalty behave differently inside Adam than decoupled weight decay (AdamW)?',
      'What is grokking and why does it reveal optimization’s hidden generalization bias?',
    ],
    justInTimeMath: ['Adaptive second-moment preconditioning (AdamW update rule)', 'Cosine decay schedule: $\\eta_t = \\eta_{\\min} + \\frac{1}{2}(\\eta_{\\max} - \\eta_{\\min})(1 + \\cos(\\pi t / T))$'],
    keyConcepts: [
      {
        id: 'c-resnet',
        term: 'Residual Connection (Skip Pathway)',
        oneLiner: 'Computes $x + F(x)$ so gradients flow straight back across depth through an identity highway.',
        explanation:
          'Instead of forcing layers to learn an entire mapping $H(x)$ from scratch, skip pathways let layers learn small additive refinements $F(x)$. During backprop, the derivative adds an identity term $+1$, eliminating depth decay.',
        whyItMatters:
          'Enabled scaling CNNs to $100+$ layers and forms the persistent “residual stream” conceptualized in Transformer mechanistic interpretability.',
      },
      {
        id: 'c-adamw',
        term: 'AdamW (Decoupled Weight Decay)',
        oneLiner: 'Applies weight shrinkage directly to parameters rather than mixing it into Adam’s adaptive denominator.',
        explanation:
          'Standard Adam divides the $L_2$ gradient by running gradient magnitude, unintentionally shrinking large-gradient weights less. AdamW decouples shrinkage so every parameter decays at a consistent proportional rate.',
        whyItMatters:
          'Standard baseline optimizer across nearly all LLM and vision foundation-model papers.',
      },
      {
        id: 'c-grokking',
        term: 'Grokking',
        oneLiner: 'Delayed generalization long after a network has already memorized its training set to $100\\%$ accuracy.',
        explanation:
          'On algorithmic tasks (e.g., modular arithmetic), validation accuracy can sit at chance for thousands of steps after train loss hits zero, then suddenly jump to $100\\%$ as weight decay pushes the network from a memorizing circuit to a compact generalizing circuit.',
        whyItMatters:
          'A vivid research testbed showing that generalization depends on optimization trajectory, not just training loss.',
      },
    ],
    resources: [
      {
        id: 'r-2-3-resnet',
        kind: 'paper',
        title: 'Deep Residual Learning for Image Recognition (ResNet)',
        author: 'He, Zhang, Ren & Sun (2015)',
        duration: '25 min',
        url: 'https://arxiv.org/abs/1512.03385',
        why: 'Foundational paper illustrating the degradation problem (not overfitting) solved by skip connections.',
        exactLocation: 'Sections 1–3 & Fig. 1',
      },
    ],
  },
  {
    id: 'm2-4',
    stageId: 'stage-2',
    order: '2.4',
    slug: 'architectural-inductive-biases',
    title: 'Architectural Inductive Biases',
    subtitle: 'From MLPs through CNNs, RNNs/SSMs, and GNNs to content-based Attention routing.',
    estimatedTime: '4 hrs',
    status: 'skeleton',
    plannedLab: 'Interactive matrix view contrasting connectivity masks of dense MLP, local conv, causal recurrence, and full attention.',
    keyQuestions: [
      'What structural symmetry does each architecture bake in (translation, sequence order, permutation)?',
      'Why do RNNs struggle to parallelize across sequence length during training?',
      'What computational cost does Attention pay to gain global content-based routing?',
    ],
    justInTimeMath: ['Equivariance vs. invariance: $f(g \\cdot x) = g \\cdot f(x)$', 'Convolution as Toeplitz sparse weight sharing'],
    keyConcepts: [
      {
        id: 'c-translation-eq',
        term: 'Translation Equivariance (CNN)',
        oneLiner: 'Shifting an input image shifts its convolutional feature map by the exact same offset.',
        explanation:
          'Weight sharing across spatial locations encodes the prior that an edge or texture detector useful in the top-left corner is equally useful in the bottom-right, dramatically improving sample efficiency.',
        whyItMatters:
          'Helps clarify when vision inductive biases beat ViTs (small data) vs. when flexibility wins (massive pre-training).',
      },
      {
        id: 'c-ssm',
        term: 'Recurrent / State Space Models (SSM)',
        oneLiner: 'Compress sequence history into a fixed-size state vector for $O(1)$ per-token inference.',
        explanation:
          'Modern linear recurrences (e.g., Mamba) retain constant memory per generated token while using parallel prefix scans during training—trading away Attention’s exact lossless recall of arbitrary distant tokens.',
        whyItMatters:
          'Central open research question: hybridizing quadratic Attention with sub-quadratic state-space layers for extreme long contexts.',
      },
      {
        id: 'c-content-routing',
        term: 'Content-Based Routing (Attention)',
        oneLiner: 'Computes dynamic interaction weights directly from token similarity rather than fixed spatial offsets.',
        explanation:
          'Instead of wiring fixed neighbors together, queries search keys across the entire context to pull relevant values. That data-dependent routing handles syntax, reasoning, and cross-modal matching effortlessly.',
        whyItMatters:
          'Core reason the Transformer unified NLP, vision, audio, and code under a single scalable architecture.',
      },
    ],
    resources: [
      {
        id: 'r-2-4-uva',
        kind: 'interactive',
        title: 'UvA Deep Learning Course Notebooks',
        author: 'Phillip Lippe (University of Amsterdam)',
        duration: '2 hrs',
        url: 'https://uvadlc-notebooks.readthedocs.io/en/latest/',
        why: 'Clean PyTorch notebooks contrasting CNN, GNN, and Transformer blocks side by side.',
        exactLocation: 'Tutorials 5 (Inception/ResNet) & 6 (Transformers)',
      },
    ],
  },

  // =========================================================================
  // STAGE 3 — MODERN GENERAL FOUNDATIONS (SKELETON + FULL KEY CONCEPTS)
  // =========================================================================
  {
    id: 'm3-1',
    stageId: 'stage-3',
    order: '3.1',
    slug: 'transformer-internals',
    title: 'Transformer Internals & Modern Architecture',
    subtitle: 'Scaled dot-product attention, RoPE, SwiGLU, Pre-Norm, GQA, KV Cache, and MoE.',
    estimatedTime: '6–8 hrs',
    status: 'skeleton',
    plannedLab: 'Interactive Attention head visualizer + RoPE relative-distance rotation angle dial + KV Cache VRAM calculator.',
    keyQuestions: [
      'Why do we divide $QK^\\top$ by $\\sqrt{d_k}$ before $\\operatorname{softmax}$?',
      'How does RoPE encode relative token distance $(m - n)$ without adding a learned lookup table?',
      'Why does KV Cache shift decoding from compute-bound to memory-bandwidth-bound?',
    ],
    justInTimeMath: ['Softmax variance scaling: $\\frac{QK^\\top}{\\sqrt{d_k}}$', '2D rotation matrix $R_\\theta(m)$ inside RoPE'],
    keyConcepts: [
      {
        id: 'c-rope',
        term: 'RoPE (Rotary Position Embedding)',
        oneLiner: 'Rotates $Q$ and $K$ pairs by position-dependent angles so dot products depend only on relative offset $(m - n)$.',
        explanation:
          'Rather than adding position vectors to token embeddings, RoPE twists query and key subspaces at multi-frequency angles. Because rotations satisfy $R_m^\\top R_n = R_{n - m}$, attention scores naturally sense relative distance.',
        whyItMatters:
          'Dominates modern open-weight LLMs and anchors research on context-length extension (YaRN, PI).',
      },
      {
        id: 'c-kv-cache',
        term: 'KV Cache & GQA',
        oneLiner: 'Stores past Key/Value tensors during autoregressive generation; GQA shares KV heads across query groups.',
        explanation:
          'Without caching, generating token $t$ recomputes keys and values for all $t - 1$ prior tokens. Caching saves FLOPs but explodes memory bandwidth at long contexts; Grouped-Query Attention (GQA) reduces KV footprint by sharing each KV head across multiple query heads.',
        whyItMatters:
          'Primary systems lever for inference latency, long-context serving, and KV-compression research.',
      },
      {
        id: 'c-moe',
        term: 'Mixture of Experts (MoE)',
        oneLiner: 'Sparse FFN layers that route each token to only $\\text{top-}k$ experts, decoupling parameter count from FLOPs.',
        explanation:
          'An MoE Transformer stores huge total capacity across dozens of parallel MLP experts, yet activates only a small subset (e.g., $2$ out of $8$ or $8$ out of $64$) per token—cutting training and inference compute per step.',
        whyItMatters:
          'Raises key active research problems in load-balancing, router collapse, and expert specialization.',
      },
    ],
    resources: [
      {
        id: 'r-3-1-cs336',
        kind: 'interactive',
        title: 'Stanford CS336: Language Modeling from Scratch',
        author: 'Percy Liang & Tatsunori Hashimoto',
        duration: 'Multi-week',
        url: 'https://stanford-cs336.github.io/',
        why: 'The single best modern research-oriented course building a Transformer from first principles.',
        exactLocation: 'Lectures 1–3 & Assignment 1 (Basics)',
      },
      {
        id: 'r-3-1-attn',
        kind: 'paper',
        title: 'Attention Is All You Need',
        author: 'Vaswani et al. (2017)',
        duration: '30 min',
        url: 'https://arxiv.org/abs/1706.03762',
        why: 'Origin paper for multi-head scaled dot-product attention and parallel sequence training.',
        exactLocation: 'Section 3.2 (Attention) & Fig. 1–2',
      },
    ],
  },
  {
    id: 'm3-2',
    stageId: 'stage-3',
    order: '3.2',
    slug: 'pretraining-scaling-laws',
    title: 'Pre-training, Tokenization & Scaling Laws',
    subtitle: 'BPE, next-token prediction, Chinchilla compute-optimal ratios, and in-context learning.',
    estimatedTime: '5 hrs',
    status: 'skeleton',
    plannedLab: 'Interactive Chinchilla compute-budget allocator balancing parameters $N$ vs. tokens $D$ under fixed $C \\approx 6ND$.',
    keyQuestions: [
      'Why does subword tokenization (BPE) create surprising failure modes on arithmetic and rare languages?',
      'Given a fixed FLOP budget $C$, how should you split compute between model size $N$ and tokens $D$?',
      'How does simple next-token prediction induce emergent in-context learning?',
    ],
    justInTimeMath: ['Cross-entropy loss & perplexity: $\\text{PPL} = \\exp(\\mathcal{L})$', 'Power-law compute scaling: $C \\approx 6ND$'],
    keyConcepts: [
      {
        id: 'c-bpe',
        term: 'BPE Tokenization',
        oneLiner: 'Greedy frequency-based merge algorithm turning raw UTF-8 bytes into compact subword tokens.',
        explanation:
          'Starting from single bytes, Byte-Pair Encoding repeatedly merges the most frequent adjacent pair into a new vocabulary symbol. Common English words become single tokens while rare words split into smaller pieces.',
        whyItMatters:
          'Tokenization boundaries dictate compute efficiency, spelling/digit bugs, and multilingual fairness.',
      },
      {
        id: 'c-chinchilla',
        term: 'Chinchilla Scaling Laws',
        oneLiner: 'Under fixed training FLOPs, parameters $N$ and training tokens $D$ should scale roughly proportionally.',
        explanation:
          'Earlier models were severely under-trained relative to their parameter count. Hoffmann et al. showed loss follows a predictable power law recommending $\\approx 20$ tokens per parameter ($D \\approx 20N$) for compute-optimal training (though inference-heavy deployment intentionally over-trains smaller models).',
        whyItMatters:
          'Scaling laws let researchers validate ideas cheaply at small scale and extrapolate whether gains persist at frontier scale.',
      },
      {
        id: 'c-icl',
        term: 'In-Context Learning (ICL)',
        oneLiner: 'Adapting behavior to a new task purely from prompt examples with zero gradient updates.',
        explanation:
          'Pre-trained Transformers recognize task patterns across few-shot demonstrations inside their forward pass—mechanistically linked to induction heads and implicit gradient-like updates inside attention layers.',
        whyItMatters:
          'Blurred the classical boundary between training time and inference time.',
      },
    ],
    resources: [
      {
        id: 'r-3-2-chinchilla',
        kind: 'paper',
        title: 'Training Compute-Optimal Large Language Models (Chinchilla)',
        author: 'Hoffmann et al. (2022)',
        duration: '25 min',
        url: 'https://arxiv.org/abs/2203.15556',
        why: 'Defines the quantitative framework for reasoning about training budgets and isoFLOP curves.',
        exactLocation: 'Sections 2–3 & Fig. 1–2',
      },
    ],
  },
  {
    id: 'm3-3',
    stageId: 'stage-3',
    order: '3.3',
    slug: 'post-training-reasoning',
    title: 'Post-training, Alignment & Reasoning',
    subtitle: 'SFT, preference optimization (RLHF / DPO), verifiable rewards (GRPO), and test-time compute.',
    estimatedTime: '5 hrs',
    status: 'skeleton',
    plannedLab: 'Interactive DPO vs. SFT probability-shift visual comparing chosen/rejected margins under KL penalty $\\beta$.',
    keyQuestions: [
      'Why does SFT teach format and style well yet lag behind RL on preference or verifiable reasoning?',
      'How does DPO bypass training an explicit reward model?',
      'How does scaling test-time compute trade inference FLOPs for harder problem solving?',
    ],
    justInTimeMath: ['KL divergence penalty: $D_{\\text{KL}}(\\pi \\,\\|\\, \\pi_{\\text{ref}})$', 'Bradley–Terry pairwise preference likelihood'],
    keyConcepts: [
      {
        id: 'c-dpo',
        term: 'DPO (Direct Preference Optimization)',
        oneLiner: 'Reparameterizes KL-constrained RLHF into a closed-form binary loss on chosen vs. rejected pairs.',
        explanation:
          'Instead of fitting a separate reward model and running unstable PPO loops, DPO shows the optimal policy relates analytically to the log-ratio $\\beta \\log \\frac{\\pi(y \\mid x)}{\\pi_{\\text{ref}}(y \\mid x)}$ against a frozen reference policy—enabling simple offline preference optimization.',
        whyItMatters:
          'Clarified the exact math of alignment objectives and sparked rapid offline/online preference variants.',
      },
      {
        id: 'c-grpo',
        term: 'GRPO (Group Relative Policy Optimization)',
        oneLiner: 'Replaces PPO’s learned value critic with a group average baseline over $G$ sampled completions.',
        explanation:
          'For verifiable tasks (math, code), sample $G$ answers to the same prompt, score each deterministically, and normalize advantages relative to the group mean and standard deviation. Memory drops sharply because no critic model is needed.',
        whyItMatters:
          'Powers modern open reasoning-model pipelines using Reinforcement Learning with Verifiable Rewards (RLVR).',
      },
      {
        id: 'c-ttc',
        term: 'Test-Time Compute Scaling',
        oneLiner: 'Spending more inference steps (chain-of-thought, search, verification) to solve harder tasks with the same weights.',
        explanation:
          'Longer deliberative trajectories and verifier-guided sampling turn accuracy into an increasing function of inference budget, complementing pre-training parameter scaling.',
        whyItMatters:
          'One of the fastest-moving frontiers in general AI capability and efficiency.',
      },
    ],
    resources: [
      {
        id: 'r-3-3-dpo',
        kind: 'paper',
        title: 'Direct Preference Optimization (DPO)',
        author: 'Rafailov et al. (2023)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/2305.18290',
        why: 'Clean derivation bridging RLHF objectives and supervised pairwise ranking.',
        exactLocation: 'Section 4 (Direct Preference Optimization)',
      },
    ],
  },
  {
    id: 'm3-4',
    stageId: 'stage-3',
    order: '3.4',
    slug: 'generative-ssl',
    title: 'Generative Models & Self-Supervised Representations',
    subtitle: 'VAE (ELBO), score-based diffusion, flow matching, MAE, CLIP, and JEPA.',
    estimatedTime: '6–7 hrs',
    status: 'skeleton',
    plannedLab: '2D toy distribution Flow Matching / DDPM sampler animating straight ODE paths vs. stochastic SDE denoising.',
    keyQuestions: [
      'Why do VAEs blur images while Diffusion / Flow Matching synthesize sharp multi-modal distributions?',
      'What single simplification makes Flow Matching easier to train and sample than classic DDPM?',
      'How do contrastive (CLIP) and predictive (MAE/JEPA) SSL learn representations without human labels?',
    ],
    justInTimeMath: ['ELBO decomposition: $\\mathbb{E}_q[\\log p(x \\mid z)] - D_{\\text{KL}}(q(z \\mid x) \\,\\|\\, p(z))$', 'Linear interpolation velocity target: $u_t = x_1 - x_0$'],
    keyConcepts: [
      {
        id: 'c-elbo',
        term: 'ELBO (Evidence Lower Bound)',
        oneLiner: 'Tractable lower bound on intractable log-likelihood trading off reconstruction fidelity against latent KL regularity.',
        explanation:
          'Integrating over continuous latent variables $z$ is usually impossible. Variational inference introduces a tractable encoder $q(z \\mid x)$ and maximizes reconstruction accuracy minus $D_{\\text{KL}}(q(z \\mid x) \\,\\|\\, p(z))$.',
        whyItMatters:
          'Foundational mathematical tool underlying VAEs, classic diffusion derivations, and variational Bayes.',
      },
      {
        id: 'c-flow-matching',
        term: 'Flow Matching & Diffusion',
        oneLiner: 'Learn a continuous vector field $v_\\theta(x_t, t)$ transporting simple Gaussian noise into complex data.',
        explanation:
          'Rather than generating an image in one fragile shot, Flow Matching interpolates linearly between noise $x_0$ and data $x_1$ and regresses a network onto the velocity vector $u_t = x_1 - x_0$ pointing toward the data manifold—producing straighter, faster ODE sampling trajectories.',
        whyItMatters:
          'Unifies state-of-the-art image, video, audio, and robotic action-policy generation.',
      },
      {
        id: 'c-clip',
        term: 'Contrastive Alignment (CLIP)',
        oneLiner: 'Pulls matched image–text embeddings together while pushing unmatched batch pairs apart.',
        explanation:
          'Using a symmetric InfoNCE objective over massive web image–caption pairs produces a shared semantic space where images can be queried zero-shot via natural language.',
        whyItMatters:
          'Serves as the visual backbone connecting perception to modern Vision-Language Models (VLMs).',
      },
    ],
    resources: [
      {
        id: 'r-3-4-mit',
        kind: 'interactive',
        title: 'MIT 6.S184: Flow Matching and Diffusion Models',
        author: 'Peter Holderrieth & Ezra Erives',
        duration: 'Multi-week',
        url: 'https://diffusion.csail.mit.edu/',
        why: 'The cleanest modern lecture notes unifying score-based diffusion and flow matching.',
        exactLocation: 'Lecture 1–4 notes & labs',
      },
    ],
  },

  // =========================================================================
  // STAGE 4 — RL & RESEARCH CRAFT (SKELETON + FULL KEY CONCEPTS)
  // =========================================================================
  {
    id: 'm4-1',
    stageId: 'stage-4',
    order: '4.1',
    slug: 'mdps-value-methods',
    title: 'MDPs, Bellman Equations & Value Methods',
    subtitle: 'Sequential decision making under uncertainty, bootstrapping, TD learning, and DQN.',
    estimatedTime: '4 hrs',
    status: 'skeleton',
    plannedLab: 'Interactive GridWorld showing value iteration updates and discount factor $\\gamma$ changing optimal paths.',
    keyQuestions: [
      'How does learning from delayed, sparse rewards differ from supervised learning on i.i.d. pairs?',
      'What makes bootstrapping (TD) faster than Monte Carlo yet prone to instability with neural networks?',
      'Why does DQN need both replay buffers and frozen target networks?',
    ],
    justInTimeMath: ['Bellman optimality recursion: $Q^*(s,a) = \\mathbb{E}[r + \\gamma \\max_{a\'} Q^*(s\',a\')]$', 'Discounted return: $G_t = \\sum_{k=0}^{\\infty} \\gamma^k r_{t+k}$'],
    keyConcepts: [
      {
        id: 'c-bellman',
        term: 'Bellman Optimality Equation',
        oneLiner: 'Breaks optimal long-term value into immediate reward plus discounted value of the best next state.',
        explanation:
          'Instead of unrolling entire future trajectories, the Bellman equation defines consistency between neighboring time steps—turning long-horizon planning into local iterative updates.',
        whyItMatters:
          'Core recursive identity behind dynamic programming, Q-learning, and actor-critic value estimators.',
      },
      {
        id: 'c-td',
        term: 'Bootstrapping (TD Error)',
        oneLiner: 'Updates a current value estimate toward a one-step reward plus the model’s own next-state guess.',
        explanation:
          'Temporal-Difference (TD) learning updates immediately without waiting for an episode to end. Combining bootstrapping with function approximation and off-policy data creates the notorious “deadly triad” instability.',
        whyItMatters:
          'Explains why stabilizing critics remains a delicate engineering and research challenge.',
      },
      {
        id: 'c-explore',
        term: 'Exploration vs. Exploitation',
        oneLiner: 'Balancing taking actions known to yield reward against trying uncertain actions that may reveal better rewards.',
        explanation:
          'An agent that only exploits its current best guess can remain trapped in a mediocre loop forever. Controlled randomness ($\\varepsilon$-greedy, entropy bonuses, optimism) buys information needed for global optimality.',
        whyItMatters:
          'Directly parallels entropy collapse and diversity challenges in LLM RL post-training.',
      },
    ],
    resources: [
      {
        id: 'r-4-1-sutton',
        kind: 'book',
        title: 'Reinforcement Learning: An Introduction (2nd ed.)',
        author: 'Sutton & Barto',
        duration: 'Reference',
        url: 'http://incompleteideas.net/book/the-book-2nd.html',
        why: 'The timeless conceptual reference for MDPs, Bellman equations, and TD learning.',
        exactLocation: 'Ch. 3 (MDPs) & Ch. 6 (TD Learning)',
      },
    ],
  },
  {
    id: 'm4-2',
    stageId: 'stage-4',
    order: '4.2',
    slug: 'policy-gradients-ppo',
    title: 'Policy Gradients, Actor-Critic & PPO',
    subtitle: 'Optimizing actions directly via REINFORCE, variance reduction baselines, and clipped surrogates.',
    estimatedTime: '4–5 hrs',
    status: 'skeleton',
    plannedLab: 'Interactive PPO clipping curve visualizing how $\\varepsilon$ caps policy-ratio updates for positive vs. negative advantages.',
    keyQuestions: [
      'Why does naive REINFORCE suffer catastrophic gradient variance?',
      'Why does subtracting a state-only baseline $V(s)$ reduce variance without introducing bias?',
      'How does PPO’s clipping prevent a single bad batch from collapsing policy performance?',
    ],
    justInTimeMath: ['Log-derivative trick: $\\nabla_\\theta \\log \\pi_\\theta(a \\mid s)$', 'Advantage function: $A(s, a) = Q(s, a) - V(s)$'],
    keyConcepts: [
      {
        id: 'c-policy-grad',
        term: 'Policy Gradient (REINFORCE)',
        oneLiner: 'Increases log-probability of actions proportional to the return they achieved.',
        explanation:
          'Because environment rewards are non-differentiable black boxes, the log-derivative trick turns expected reward gradients into an expectation over trajectory scores multiplied by $\\nabla_\\theta \\log \\pi_\\theta(a \\mid s)$.',
        whyItMatters:
          'Forms the exact mathematical foundation behind RLHF, PPO, and reasoning-model RL.',
      },
      {
        id: 'c-advantage',
        term: 'Advantage & Variance Baseline',
        oneLiner: 'Centers reward feedback by asking whether an action beat the average expected value $V(s)$ of that state.',
        explanation:
          'If every action in a winning state returns $+100$, raw REINFORCE pushes all actions up noisily. Subtracting $V(s)$ zeroes the mean so only better-than-expected actions receive positive updates.',
        whyItMatters:
          'Directly explains why both critic networks (PPO) and group-mean centering (GRPO) stabilize RL training.',
      },
      {
        id: 'c-ppo-clip',
        term: 'PPO Clipped Objective',
        oneLiner: 'Bounds ratio $r_t = \\pi_{\\text{new}} / \\pi_{\\text{old}}$ within $[1 - \\varepsilon, 1 + \\varepsilon]$ to stay inside a safe trust region.',
        explanation:
          'Unlike supervised data, RL policies change the distribution of their own future training data. Over-updating ruins policy quality irreversibly; clipping removes incentive to move too far in one step.',
        whyItMatters:
          'Still the most widely deployed general-purpose policy optimization algorithm in robotics, games, and alignment.',
      },
    ],
    resources: [
      {
        id: 'r-4-2-spinup',
        kind: 'interactive',
        title: 'OpenAI Spinning Up in Deep RL',
        author: 'Joshua Achiam',
        duration: '3–4 hrs',
        url: 'https://spinningup.openai.com/',
        why: 'Concise derivations paired with crystal-clear reference PyTorch code for VPG and PPO.',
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
    subtitle: 'Roofline intuition, BF16 precision, VRAM accounting, and why FlashAttention beats naive attention.',
    estimatedTime: '3–4 hrs',
    status: 'skeleton',
    plannedLab: 'Interactive GPU VRAM & Roofline estimator for Transformer parameter/optimizer/KV budgets.',
    keyQuestions: [
      'Why can an algorithm with fewer FLOPs still run slower on a modern GPU?',
      'How do you back-of-the-envelope estimate training VRAM for parameters + gradients + Adam states?',
      'What IO bottleneck does FlashAttention eliminate without approximating softmax?',
    ],
    justInTimeMath: ['Arithmetic intensity: $\\text{FLOPs} / \\text{Byte}$', 'BF16 dynamic range vs. FP16 overflow'],
    keyConcepts: [
      {
        id: 'c-roofline',
        term: 'Roofline Model (Compute vs. Memory Bound)',
        oneLiner: 'Compares an operation’s arithmetic intensity ($\\text{FLOPs}/\\text{Byte}$) against the GPU’s hardware ridge point.',
        explanation:
          'Modern GPUs compute tensor matrix multiplies far faster than they load bytes from HBM memory. Large matmuls are compute-bound; elementwise ops, norms, and single-token decoding are memory-bandwidth-bound.',
        whyItMatters:
          'Prevents designing research methods that look elegant in FLOP counts yet bottleneck miserably in real wall-clock speed.',
      },
      {
        id: 'c-flashattn',
        term: 'FlashAttention (IO-Aware Tiling)',
        oneLiner: 'Computes exact softmax attention in fast on-chip SRAM tiles without writing the $N \\times N$ matrix to slow HBM.',
        explanation:
          'Using online softmax rescaling, FlashAttention keeps intermediate attention logits in tiny SRAM caches, slashing HBM reads/writes from $O(N^2)$ to $O(N)$ while remaining mathematically exact.',
        whyItMatters:
          'Classic lesson in modern AI research: hardware-aware algorithm co-design unlocks long contexts effortlessly.',
      },
      {
        id: 'c-bf16',
        term: 'BF16 Mixed Precision',
        oneLiner: '16-bit format keeping FP32’s full exponent range so gradients avoid underflow/overflow without loss scaling.',
        explanation:
          'BF16 halves activation and weight bandwidth compared to FP32 while sacrificing only mantissa precision, preserving numerical dynamic range critical during large-scale Transformer training.',
        whyItMatters:
          'Baseline requirement for running realistic experiments under limited student/lab GPU budgets.',
      },
    ],
    resources: [
      {
        id: 'r-4-3-flash',
        kind: 'paper',
        title: 'FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness',
        author: 'Dao, Fu, Ermon, Rudra & Ré (2022)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/2205.14135',
        why: 'Teaches researchers to think in memory hierarchy rather than naive big-$O$ FLOPs.',
        exactLocation: 'Section 2 & Fig. 1 (HBM vs. SRAM)',
      },
    ],
  },
  {
    id: 'm4-4',
    stageId: 'stage-4',
    order: '4.4',
    slug: 'research-methodology',
    title: 'Research Methodology & Paper Reproduction',
    subtitle: 'Three-pass reading, falsifiable hypotheses, controlled ablations, and turning negative results into insight.',
    estimatedTime: 'Ongoing',
    status: 'skeleton',
    plannedLab: 'Structured 5-question paper deconstruction checklist integrated directly with your Research Log.',
    keyQuestions: [
      'How do you spot which ablation table actually proves a paper’s core claim?',
      'What makes a scientific hypothesis falsifiable before you launch a GPU run?',
      'How do you turn a failed mini-reproduction into useful empirical insight?',
    ],
    justInTimeMath: ['Standard error of the mean: $\\text{SE} = \\sigma / \\sqrt{n}$ & paired multi-seed comparisons'],
    keyConcepts: [
      {
        id: 'c-ablation',
        term: 'Controlled Ablation',
        oneLiner: 'Changing exactly one component or hypothesis while holding data, compute, and tuning fixed.',
        explanation:
          'Without controlled ablations, gains claimed from a new method might actually come from extra parameters, a better learning rate schedule, or longer training. Good ablations isolate necessity and sufficiency.',
        whyItMatters:
          'Separates solid empirical science from leaderboard noise and accidental confounding.',
      },
      {
        id: 'c-falsifiable',
        term: 'Falsifiable Hypothesis',
        oneLiner: 'A specific prediction defining in advance which experimental outcome would prove your idea wrong.',
        explanation:
          '“My method improves attention” is vague. “On length extrapolation above $2\\times$ training length, replacing absolute positions with RoPE cuts perplexity by $> 15\\%$ at matched FLOPs” lets reality test you quickly.',
        whyItMatters:
          'Dramatically raises research iteration velocity by killing weak ideas in hours rather than months.',
      },
      {
        id: 'c-3pass',
        term: 'Three-Pass Paper Reading',
        oneLiner: 'Skim structure (5m) → verify figures & claims (30m) → rebuild derivations/assumptions (2h) selectively.',
        explanation:
          'Most papers only deserve pass 1. Reserve deep pass 3 reconstructions for foundational works and direct baselines of your current question.',
        whyItMatters:
          'Protects focus while building a wide, accurate mental map of the field.',
      },
    ],
    resources: [
      {
        id: 'r-4-4-schulman',
        kind: 'paper',
        title: 'An Opinionated Guide to ML Research',
        author: 'John Schulman',
        duration: '15 min',
        url: 'http://joschu.net/blog/opinionated-guide-ml-research.html',
        why: 'Actionable playbook on problem selection, debugging, and scientific taste.',
        exactLocation: 'Full essay',
      },
      {
        id: 'r-4-4-karpathy',
        kind: 'paper',
        title: 'A Recipe for Training Neural Networks',
        author: 'Andrej Karpathy',
        duration: '15 min',
        url: 'https://karpathy.github.io/2019/04/25/recipe/',
        why: 'Checklist to catch subtle deep-learning bugs before scaling up runs.',
        exactLocation: 'Full post',
      },
    ],
  },
];

export function getStageById(id: StageMeta['id']): StageMeta {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}

export function getModuleBySlug(slug: string): ModuleMeta | undefined {
  return MODULES.find((m) => m.slug === slug);
}

export function getCodeLabModules(): ModuleMeta[] {
  return MODULES.filter((m) => Boolean(m.codeExercise));
}

export function getAdjacentModules(slug: string): { prev?: ModuleMeta; next?: ModuleMeta } {
  const idx = MODULES.findIndex((m) => m.slug === slug);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? MODULES[idx - 1] : undefined,
    next: idx < MODULES.length - 1 ? MODULES[idx + 1] : undefined,
  };
}
