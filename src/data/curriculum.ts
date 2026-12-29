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
      'Partial derivatives and gradient vector direction of steepest ascent',
      'Condition number κ = λ_max / λ_min for quadratic curvature intuition',
      'Exponential moving average (EMA) as velocity memory',
    ],
    keyConcepts: [
      {
        id: 'c-loss-function',
        term: 'Loss Function (Objective)',
        oneLiner: 'A scalar score measuring how badly model predictions disagree with targets.',
        explanation:
          'Training turns learning into optimization by mapping any parameter vector θ to a single non-negative error number. Regression typically uses Mean Squared Error (MSE), which penalizes large outliers quadratically; classification uses Cross-Entropy, which penalizes confident wrong probabilities exponentially.',
        whyItMatters:
          'Most breakthroughs in AI research start by reshaping the objective—from contrastive losses (CLIP) to KL-constrained preference losses (DPO/GRPO).',
      },
      {
        id: 'c-condition-number',
        term: 'Condition Number (κ)',
        oneLiner: 'Ratio between the steepest and flattest curvature directions of a loss valley.',
        explanation:
          'Imagine a narrow canyon: walls drop steeply in one direction while the floor slopes gently toward the exit. High κ forces vanilla gradient descent to pick a tiny learning rate so it does not explode across the canyon walls, making progress painfully slow along the gentle floor.',
        whyItMatters:
          'Feature normalization, LayerNorm/RMSNorm, residual connections, and Adam preconditioning all exist largely to reduce effective ill-conditioning in deep networks.',
      },
      {
        id: 'c-momentum',
        term: 'Momentum (Heavy Ball)',
        oneLiner: 'An exponential moving average of past gradients that damps oscillations and accelerates flat directions.',
        explanation:
          'When gradients repeatedly flip sign across steep canyon walls, their running average cancels out. Meanwhile, components pointing consistently down the shallow floor reinforce one another and build speed. Think of a heavy ball rolling down a trough instead of an ant teleporting sideways every step.',
        whyItMatters:
          'Momentum is the conceptual bridge between vanilla SGD and adaptive optimizers (Adam/AdamW, Lion, Muon) used across modern foundation-model training.',
      },
      {
        id: 'c-lr-stability',
        term: 'Learning Rate Stability Limit',
        oneLiner: 'Above η = 2/λ_max on a quadratic axis, gradient steps overshoot and diverge.',
        explanation:
          'If a step size moves farther than twice the distance to the valley bottom along the sharpest direction, each update lands strictly higher on the opposite wall. In neural networks, local curvature changes during training, which is why warmup prevents early divergence.',
        whyItMatters:
          'Diagnosing spikes in training loss almost always starts by separating optimization instability (too high η or curvature burst) from data issues.',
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
            'Redrawn schematic: anisotropic contour ellipses illustrating how vanilla GD zig-zags perpendicular to the valley floor while Momentum tracks smoothly toward w*.',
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
      goal: 'Implement 40 optimization steps on f(x, y) = 0.5 * (x^2 + κ * y^2) and verify that classical momentum reaches a dramatically lower loss than vanilla GD.',
      estimatedMinutes: 15,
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

    return round(float(loss(*p_gd)), 6), round(float(loss(*p_mom)), 6)

if __name__ == "__main__":
    gd_l, mom_l = run_gd_vs_momentum(2.0, 1.0)
    print(f"gd_loss={gd_l}, mom_loss={mom_l}")`,
      sampleIO: {
        input: 'run_gd_vs_momentum(2.0, 1.0, kappa=25.0, lr=0.06, beta=0.65, steps=40)',
        expectedOutput: 'gd_loss=0.014166, mom_loss=1e-06',
      },
      assertions: `gd_l, mom_l = run_gd_vs_momentum(2.0, 1.0, kappa=25.0, lr=0.06, beta=0.65, steps=40)
assert mom_l < gd_l, "Momentum should reach lower loss than vanilla GD"
assert mom_l < 0.05, f"Expected mom_l < 0.05, got {mom_l}"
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
        'Test beta=0.90 with lr=0.06 on the same valley. Plot loss vs. step on a log scale and note why higher momentum rings/overshoots before settling—this trade-off motivates Nesterov momentum and adaptive scaling.',
    },
  },
  {
    id: 'm1-2',
    stageId: 'stage-1',
    order: '1.2',
    slug: 'overfitting-weight-decay',
    title: 'Generalization, Overfitting & Weight Decay',
    subtitle: 'Understand why training error deceives, how L2 penalty smooths weights, and when the U-curve breaks.',
    estimatedTime: '50 min',
    status: 'live',
    keyQuestions: [
      'Why does minimizing training loss alone fail to produce useful predictions on unseen data?',
      'How does penalizing ||w||₂² suppress wild oscillations in high-capacity models?',
      'Under what modern regime can adding even more parameters actually reduce test error again?',
    ],
    justInTimeMath: [
      'Bias–Variance decomposition intuition (no long proof needed)',
      'Ridge (L2) closed-form normal equation: (XᵀX + NλI)⁻¹Xᵀy',
      'Weight shrinkage factor (1 − 2ηλ) per SGD step',
    ],
    keyConcepts: [
      {
        id: 'c-generalization',
        term: 'Generalization Gap',
        oneLiner: 'The difference between validation/test error and training error on unseen samples.',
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
        term: 'Weight Decay (L2 Regularization)',
        oneLiner: 'A quadratic penalty pulling parameters toward zero unless data reduction justifies larger magnitudes.',
        explanation:
          'High-degree curves oscillate wildly between points by pairing huge positive and negative weights that nearly cancel. Penalizing λ||w||₂² suppresses those cancelling giants and biases optimization toward smoother, lower-norm solutions. Note: we normally skip regularizing the bias term.',
        whyItMatters:
          'Decoupled weight decay in AdamW is a default ingredient in almost every frontier Transformer training recipe.',
      },
      {
        id: 'c-double-descent',
        term: 'Double Descent',
        oneLiner: 'Test error peaks at the interpolation threshold (P ≈ N) and can fall again in overparameterized regimes.',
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
        why: 'Crisp visual breakdown of error decomposition and explicit L2 weight penalty.',
        exactLocation: 'Section 8.3 (Bias–Variance) & Section 9.1 (Explicit Regularization)',
        excerpt: {
          quote:
            'Total expected squared error decomposes into bias squared (inability to express the true function), variance (sensitivity to finite noisy samples), and irreducible noise.',
          sourceLabel: 'Paraphrased summary of UDL Ch. 8.3 (Prince, 2023)',
          figureId: 'udl-bias-variance',
          figureCaption:
            'Redrawn schematic: classical decomposition of expected test error into Bias², Variance, and the irreducible noise floor.',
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
            'Redrawn schematic of Fig. 1: the classical U-curve spikes sharply at the interpolation threshold (P ≈ N) and descends again in the overparameterized regime.',
        },
      },
    ],
    codeExercise: {
      id: 'lab-1-2',
      title: 'Ridge Polynomial Regression & Weight-Norm Check',
      goal: 'Implement closed-form Ridge regression (excluding the bias term w[0] from the penalty) and prove that L2 regularization shrinks ||w||₂ and lowers validation MSE on a noisy degree-10 polynomial.',
      estimatedMinutes: 15,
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
assert eval_mse(w_reg, x_va, y_va) < eval_mse(w_raw, x_va, y_va)
assert np.linalg.norm(w_reg[1:]) < np.linalg.norm(w_raw[1:])
print("PASS: Lab 1.2 verified")`,
      referenceSolution: `import numpy as np

def fit_ridge_poly(x, y, degree, lam=0.0):
    X = np.vander(x, N=degree + 1, increasing=True)
    reg = lam * len(x) * np.eye(degree + 1)
    reg[0, 0] = 0.0  # Do not regularize bias term
    return np.linalg.solve(X.T @ X + reg, X.T @ y)`,
      researchExtension:
        'Sweep across 20 random seeds and plot mean ± std of validation MSE against degree=1..14 for lam=0 and lam=1e-3. Notice where single-seed variance makes one run look deceptively lucky.',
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
      'Linear half-space geometry: wᵀx + b = 0',
      'Gini impurity: 1 − p² − (1 − p)² for choosing greedy splits',
      'Variance reduction of averaging weakly correlated estimators',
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
        oneLiner: 'Greedy tree rule that partitions one feature at a time to maximize child class purity.',
        explanation:
          'At each node, a decision tree scans candidate thresholds along individual features and picks the cut minimizing weighted child impurity. Because each split is strictly horizontal or vertical, trees naturally handle mixed-scale tabular features without normalization.',
        whyItMatters:
          'Explains why gradient-boosted trees (XGBoost/LightGBM) remain formidable baselines on structured tabular research datasets.',
      },
      {
        id: 'c-bagging',
        term: 'Bagging (Random Forests)',
        oneLiner: 'Training many diverse trees on bootstrap resamples and averaging their votes to cut variance.',
        explanation:
          'A single deep tree memorizes quirky pockets of the training set (low bias, high variance). Training dozens of trees on resampled subsets—and averaging their probabilities—cancels out idiosyncratic mistakes while preserving non-linear expressivity.',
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
      title: 'Linear Classifier vs. Depth-3 Axis-Aligned Tree on XOR',
      goal: 'Implement a greedy Gini decision stump and recursive depth-3 tree in NumPy, proving it solves a 4-quadrant XOR dataset where logistic regression fails near chance.',
      estimatedMinutes: 20,
      starterCode: `import numpy as np

def best_stump(X, y):
    n, d = X.shape
    best = (float("inf"), 0, 0.0, 1, -1)
    for feat in range(d):
        for t in np.unique(X[:, feat]):
            left = X[:, feat] <= t
            if left.all() or (~left).all():
                continue
            # TODO: compute weighted Gini impurity and update best
            pass
    return best

def build_tree(X, y, depth=0, max_depth=3):
    if depth >= max_depth or len(y) <= 4 or y.min() == y.max():
        return ("leaf", int(y.mean() >= 0.5))
    _, feat, t, _, _ = best_stump(X, y)
    mask = X[:, feat] <= t
    if mask.all() or (~mask).all():
        return ("leaf", int(y.mean() >= 0.5))
    return ("split", feat, t, build_tree(X[mask], y[mask], depth + 1, max_depth), build_tree(X[~mask], y[~mask], depth + 1, max_depth))`,
      sampleIO: {
        input: 'rng=default_rng(7), 4 XOR quadrant Gaussian clusters (std=0.22), n=120',
        expectedOutput: 'linear_acc=0.608, stump_acc=0.600, depth3_tree_acc=0.983',
      },
      assertions: `assert lin_acc < 0.65, "Linear model cannot solve XOR"
assert tree_acc > 0.90, f"Depth-3 axis-aligned tree should solve XOR, got {tree_acc}"
print("PASS: Lab 1.3 verified")`,
      referenceSolution: `def best_stump(X, y):
    n, d = X.shape
    best = (float("inf"), 0, 0.0, 1, -1)
    for feat in range(d):
        for t in np.unique(X[:, feat]):
            left = X[:, feat] <= t
            if left.all() or (~left).all():
                continue
            p_l = y[left].mean()
            p_r = y[~left].mean()
            gini_l = 1.0 - p_l**2 - (1 - p_l)**2
            gini_r = 1.0 - p_r**2 - (1 - p_r)**2
            score = (left.sum() * gini_l + (~left).sum() * gini_r) / n
            if score < best[0]:
                best = (score, feat, float(t), 1 if p_l >= 0.5 else 0, 1 if p_r >= 0.5 else 0)
    return best`,
      researchExtension:
        'Rotate the XOR clusters by 45 degrees and re-run the same depth-3 tree. Observe how performance degrades because axis-aligned splits lose alignment with the true coordinate frame.',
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
      'Why can a classifier score 95% accuracy or 0.86 ROC-AUC while producing mostly false alarms?',
      'When must you report Precision–Recall AUC instead of ROC-AUC?',
      'How does subtle data leakage sneak into normalization, splits, or repeated seed tuning?',
    ],
    justInTimeMath: [
      'Confusion matrix ratios: TPR (Recall), FPR, Precision, F1',
      'Trapezoidal integration for ROC-AUC vs. step-weighted PR-AUC',
      'Why FPR divides by N_neg while Precision divides by TP + FP',
    ],
    keyConcepts: [
      {
        id: 'c-pr-auc',
        term: 'PR-AUC vs. ROC-AUC',
        oneLiner: 'ROC-AUC is insensitive to class skew; PR-AUC directly exposes false-positive flooding on rare classes.',
        explanation:
          'False Positive Rate divides FP by the total number of negatives—so when negatives outnumber positives 20:1, even huge FP counts look tiny on an ROC curve. Precision divides TP by (TP + FP), immediately revealing when true alerts are drowned in false alarms.',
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
        oneLiner: 'Always report mean ± std across independent random seeds rather than cherry-picking the best run.',
        explanation:
          'Data shuffling, initialization, and SGD noise can easily shift validation scores by 1–3 percentage points. Without dispersion bars across multiple seeds, an apparent +0.8% improvement is indistinguishable from lucky noise.',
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
            'Redrawn comparison at identical classifier separability (d′ = 1.6): under 1:20 skew ROC-AUC stays ~0.86 while PR-AUC drops sharply below 0.40.',
        },
      },
    ],
    codeExercise: {
      id: 'lab-1-4',
      title: 'Compute ROC-AUC and PR-AUC Across 1:1 vs. 1:20 Skew',
      goal: 'Implement ROC-AUC and PR-AUC from sorted scores in NumPy (zero sklearn imports) and verify that ROC stays invariant while PR collapses under 1:20 imbalance.',
      estimatedMinutes: 15,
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
        expectedOutput: `balanced(1:1)   ROC-AUC=0.871, PR-AUC=0.867
imbalanced(1:20) ROC-AUC=0.861, PR-AUC=0.379`,
      },
      assertions: `assert abs(roc_bal - roc_imb) < 0.03, "ROC-AUC should stay nearly invariant under skew"
assert pr_imb < pr_bal - 0.35, "PR-AUC should drop sharply under 1:20 imbalance"
print("PASS: Lab 1.4 verified")`,
      referenceSolution: `def roc_auc_and_pr_auc(y_true, scores):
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
        'Check what happens to precision at 80% recall in the 1:20 regime, and write a short English note listing three leakage traps to audit before running your next ML experiment.',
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
        oneLiner: 'Computes the backward gradient contraction without ever materializing the huge full Jacobian matrix.',
        explanation:
          'For a layer mapping ℝⁿ → ℝᵐ, the full Jacobian has m×n entries. During backprop we only need vᵀJ, multiplying the upstream gradient row vector directly through the linear operation.',
        whyItMatters:
          'Understanding VJPs unlocks writing custom Triton/CUDA backward kernels and memory-saving activation checkpointing.',
      },
      {
        id: 'c-grad-check',
        term: 'Numerical Gradient Checking',
        oneLiner: 'Validating custom backward code against centered finite differences (f(x+ε) − f(x−ε)) / 2ε.',
        explanation:
          'Silent sign or broadcasting bugs in backward passes still often allow loss to decrease slightly, masking broken math. Comparing analytic gradients against finite differences on small float64 inputs catches errors instantly.',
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
    justInTimeMath: ['Variance of independent dot products: Var(Σ wᵢxᵢ) = d·Var(w)·Var(x)'],
    keyConcepts: [
      {
        id: 'c-kaiming',
        term: 'Kaiming (He) Initialization',
        oneLiner: 'Scales initial weights by √(2/fan_in) so ReLU layers preserve variance across depth.',
        explanation:
          'ReLU zeroes out half the distribution, halving signal variance per layer. Multiplying weight variance by 2/d_in compensates so neither forward activations nor backward gradients collapse prematurely.',
        whyItMatters:
          'Initialization theory connects directly to µP (Maximal Update Parametrization) for transferring hyperparameters across model scales.',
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
        oneLiner: 'Repeated multiplication of Jacobians drives gradient norms exponentially to zero or infinity.',
        explanation:
          'A deep network composes dozens of matrix transforms. If average singular values sit slightly below or above 1, depth compounds that factor exponentially—freezing early layers or triggering NaNs.',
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
      'Why does naive L2 penalty behave differently inside Adam than decoupled weight decay (AdamW)?',
      'What is grokking and why does it reveal optimization’s hidden generalization bias?',
    ],
    justInTimeMath: ['Adaptive second-moment preconditioning (AdamW update rule)', 'Cosine decay schedule formula'],
    keyConcepts: [
      {
        id: 'c-resnet',
        term: 'Residual Connection (Skip Pathway)',
        oneLiner: 'Computes x + F(x) so gradients flow straight back across depth through an identity highway.',
        explanation:
          'Instead of forcing layers to learn an entire mapping H(x) from scratch, skip pathways let layers learn small additive refinements F(x). During backprop, the derivative adds an identity term +1, eliminating depth decay.',
        whyItMatters:
          'Enabled scaling CNNs to 100+ layers and forms the persistent “residual stream” conceptualized in Transformer mechanistic interpretability.',
      },
      {
        id: 'c-adamw',
        term: 'AdamW (Decoupled Weight Decay)',
        oneLiner: 'Applies weight shrinkage directly to parameters rather than mixing it into Adam’s adaptive denominator.',
        explanation:
          'Standard Adam divides the L2 gradient by running gradient magnitude, unintentionally shrinking large-gradient weights less. AdamW decouples shrinkage so every parameter decays at a consistent proportional rate.',
        whyItMatters:
          'Standard baseline optimizer across nearly all LLM and vision foundation-model papers.',
      },
      {
        id: 'c-grokking',
        term: 'Grokking',
        oneLiner: 'Delayed generalization long after a network has already memorized its training set to 100% accuracy.',
        explanation:
          'On algorithmic tasks (e.g., modular arithmetic), validation accuracy can sit at chance for thousands of steps after train loss hits zero, then suddenly jump to 100% as weight decay pushes the network from a memorizing circuit to a compact generalizing circuit.',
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
    justInTimeMath: ['Equivariance vs. invariance', 'Convolution as Toeplitz sparse weight sharing'],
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
        oneLiner: 'Compress sequence history into a fixed-size state vector for O(1) per-token inference.',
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
      'Why do we divide QKᵀ by √d_k before softmax?',
      'How does RoPE encode relative token distance without adding a learned lookup table?',
      'Why does KV Cache shift decoding from compute-bound to memory-bandwidth-bound?',
    ],
    justInTimeMath: ['Softmax variance scaling (1/√d_k)', '2D rotation matrix inside RoPE'],
    keyConcepts: [
      {
        id: 'c-rope',
        term: 'RoPE (Rotary Position Embedding)',
        oneLiner: 'Rotates Q and K pairs by position-dependent angles so their dot product depends only on relative offset.',
        explanation:
          'Rather than adding position vectors to token embeddings, RoPE twists query and key subspaces at multi-frequency angles. Because rotations preserve inner products up to angle difference (m − n), attention scores naturally sense relative distance.',
        whyItMatters:
          'Dominates modern open-weight LLMs and anchors research on context-length extension (YaRN, PI).',
      },
      {
        id: 'c-kv-cache',
        term: 'KV Cache & GQA',
        oneLiner: 'Stores past Key/Value tensors during autoregressive generation; GQA shares KV heads across query groups.',
        explanation:
          'Without caching, generating token t recomputes keys and values for all t − 1 prior tokens. Caching saves FLOPs but explodes memory bandwidth at long contexts; Grouped-Query Attention (GQA) reduces KV footprint by sharing each KV head across multiple query heads.',
        whyItMatters:
          'Primary systems lever for inference latency, long-context serving, and KV-compression research.',
      },
      {
        id: 'c-moe',
        term: 'Mixture of Experts (MoE)',
        oneLiner: 'Sparse FFN layers that route each token to only top-k experts, decoupling parameter count from FLOPs.',
        explanation:
          'An MoE Transformer stores huge total capacity across dozens of parallel MLP experts, yet activates only a small subset (e.g., 2 out of 8 or 8 out of 64) per token—cutting training/inference compute per step.',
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
    plannedLab: 'Interactive Chinchilla compute-budget allocator balancing parameters N vs. tokens D under fixed FLOPs ≈ 6ND.',
    keyQuestions: [
      'Why does subword tokenization (BPE) create surprising failure modes on arithmetic and rare languages?',
      'Given a fixed FLOP budget, how should you split compute between model size N and tokens D?',
      'How does simple next-token prediction induce emergent in-context learning?',
    ],
    justInTimeMath: ['Cross-entropy loss & perplexity = exp(loss)', 'Power-law scaling C ≈ 6ND'],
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
        oneLiner: 'Under fixed training FLOPs, parameters N and training tokens D should scale roughly proportionally.',
        explanation:
          'Earlier models were severely under-trained relative to their parameter count. Hoffmann et al. showed loss follows a predictable power law recommending ~20 tokens per parameter for compute-optimal training (though inference-heavy deployment intentionally over-trains smaller models).',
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
    plannedLab: 'Interactive DPO vs. SFT probability-shift visual comparing chosen/rejected margins under KL penalty β.',
    keyQuestions: [
      'Why does SFT teach format and style well yet lag behind RL on preference or verifiable reasoning?',
      'How does DPO bypass training an explicit reward model?',
      'How does scaling test-time compute trade inference FLOPs for harder problem solving?',
    ],
    justInTimeMath: ['KL divergence penalty D_KL(π || π_ref)', 'Bradley–Terry pairwise preference likelihood'],
    keyConcepts: [
      {
        id: 'c-dpo',
        term: 'DPO (Direct Preference Optimization)',
        oneLiner: 'Reparameterizes KL-constrained RLHF into a closed-form binary classification loss on chosen vs. rejected pairs.',
        explanation:
          'Instead of fitting a separate reward model and running unstable PPO loops, DPO shows the optimal policy relates analytically to the log-ratio against a frozen reference policy—enabling simple offline preference optimization.',
        whyItMatters:
          'Clarified the exact math of alignment objectives and sparked rapid offline/online preference variants.',
      },
      {
        id: 'c-grpo',
        term: 'GRPO (Group Relative Policy Optimization)',
        oneLiner: 'Replaces PPO’s learned value critic with a group average baseline over multiple sampled completions.',
        explanation:
          'For verifiable tasks (math, code), sample G answers to the same prompt, score each deterministically, and normalize advantages relative to the group mean/std. Memory drops sharply because no critic model is needed.',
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
    justInTimeMath: ['ELBO decomposition (reconstruction − KL)', 'Linear interpolation velocity target u_t = x₁ − x₀'],
    keyConcepts: [
      {
        id: 'c-elbo',
        term: 'ELBO (Evidence Lower Bound)',
        oneLiner: 'Tractable lower bound on intractable log-likelihood trading off reconstruction fidelity against latent KL regularity.',
        explanation:
          'Integrating over continuous latent variables z is usually impossible. Variational inference introduces a tractable encoder q(z|x) and maximizes reconstruction accuracy minus D_KL(q(z|x) || p(z)).',
        whyItMatters:
          'Foundational mathematical tool underlying VAEs, classic diffusion derivations, and variational Bayes.',
      },
      {
        id: 'c-flow-matching',
        term: 'Flow Matching & Diffusion',
        oneLiner: 'Learn a continuous vector field (or noise predictor) transporting simple Gaussian noise into complex data.',
        explanation:
          'Rather than generating an image in one fragile shot, Flow Matching interpolates linearly between noise x₀ and data x₁ and regresses a network onto the velocity vector pointing toward the data manifold—producing straighter, faster ODE sampling trajectories.',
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
    plannedLab: 'Interactive GridWorld showing value iteration updates and discount factor γ changing optimal paths.',
    keyQuestions: [
      'How does learning from delayed, sparse rewards differ from supervised learning on i.i.d. pairs?',
      'What makes bootstrapping (TD) faster than Monte Carlo yet prone to instability with neural networks?',
      'Why does DQN need both replay buffers and frozen target networks?',
    ],
    justInTimeMath: ['Bellman optimality expectation recursion', 'Discounted return G_t = Σ γᵏ r_{t+k}'],
    keyConcepts: [
      {
        id: 'c-bellman',
        term: 'Bellman Optimality Equation',
        oneLiner: 'Breaks optimal long-term value into immediate reward plus the discounted value of the best next state.',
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
          'An agent that only exploits its current best guess can remain trapped in a mediocre loop forever. Controlled randomness (ε-greedy, entropy bonuses, optimism) buys information needed for global optimality.',
        whyItMatters:
          'Directly parallels entropy Collapse and diversity challenges in LLM RL post-training.',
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
    plannedLab: 'Interactive PPO clipping curve visualizing how ε caps policy-ratio updates for positive vs. negative advantages.',
    keyQuestions: [
      'Why does naive REINFORCE suffer catastrophic gradient variance?',
      'Why does subtracting a state-only baseline reduce variance without introducing bias?',
      'How does PPO’s clipping prevent a single bad batch from collapsing policy performance?',
    ],
    justInTimeMath: ['Log-derivative trick: ∇ log π(a|s)', 'Advantage A(s,a) = Q(s,a) − V(s)'],
    keyConcepts: [
      {
        id: 'c-policy-grad',
        term: 'Policy Gradient (REINFORCE)',
        oneLiner: 'Increases log-probability of actions proportional to the return they achieved.',
        explanation:
          'Because environment rewards are non-differentiable black boxes, the log-derivative trick turns expected reward gradients into an expectation over trajectory scores multiplied by ∇ log π(a|s).',
        whyItMatters:
          'Forms the exact mathematical foundation behind RLHF, PPO, and reasoning-model RL.',
      },
      {
        id: 'c-advantage',
        term: 'Advantage & Variance Baseline',
        oneLiner: 'Centers reward feedback by asking whether an action beat the average expected value of that state.',
        explanation:
          'If every action in a winning state returns +100, raw REINFORCE pushes all actions up noisily. Subtracting V(s) zeroes the mean so only better-than-expected actions receive positive updates.',
        whyItMatters:
          'Directly explains why both critic networks (PPO) and group-mean centering (GRPO) stabilize RL training.',
      },
      {
        id: 'c-ppo-clip',
        term: 'PPO Clipped Objective',
        oneLiner: 'Bounds probability ratio r_t = π_new / π_old within [1−ε, 1+ε] to keep updates inside a safe trust region.',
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
    justInTimeMath: ['Arithmetic intensity (FLOPs / Byte)', 'BF16 dynamic range vs. FP16 overflow'],
    keyConcepts: [
      {
        id: 'c-roofline',
        term: 'Roofline Model (Compute vs. Memory Bound)',
        oneLiner: 'Compares an operation’s arithmetic intensity (FLOPs/byte) against the GPU’s hardware ridge point.',
        explanation:
          'Modern GPUs compute tensor matrix multiplies far faster than they load bytes from HBM memory. Large matmuls are compute-bound; elementwise ops, norms, and single-token decoding are memory-bandwidth-bound.',
        whyItMatters:
          'Prevents designing research methods that look elegant in FLOP counts yet bottleneck miserably in real wall-clock speed.',
      },
      {
        id: 'c-flashattn',
        term: 'FlashAttention (IO-Aware Tiling)',
        oneLiner: 'Computes exact softmax attention in fast on-chip SRAM tiles without writing the N×N matrix to slow HBM.',
        explanation:
          'Using online softmax rescaling, FlashAttention keeps intermediate attention logits in tiny SRAM caches, slashing HBM reads/writes from O(N²) to O(N) while remaining mathematically exact.',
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
        why: 'Teaches researchers to think in memory hierarchy rather than naive big-O FLOPs.',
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
    justInTimeMath: ['Standard error of the mean & paired multi-seed comparisons'],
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
          '“My method improves attention” is vague. “On length extrapolation above 2× training length, replacing absolute positions with RoPE cuts perplexity by >15% at matched FLOPs” lets reality test you quickly.',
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

export function getAdjacentModules(slug: string): { prev?: ModuleMeta; next?: ModuleMeta } {
  const idx = MODULES.findIndex((m) => m.slug === slug);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? MODULES[idx - 1] : undefined,
    next: idx < MODULES.length - 1 ? MODULES[idx + 1] : undefined,
  };
}
