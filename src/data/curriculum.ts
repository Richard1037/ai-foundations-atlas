import type { ModuleMeta, StageMeta } from '../types/curriculum';
import { STAGE0_META, STAGE0_MODULES } from './stage0Modules';
import { STAGE2_MODULES } from './stage2Modules';
import { STAGE3_MODULES } from './stage3Modules';
import { STAGE4_MODULES } from './stage4Modules';

export const STAGES: StageMeta[] = [
  STAGE0_META,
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
    title: 'Deep Learning Dynamics',
    duration: '4–6 weeks',
    summary:
      'Follow a prediction backward through a network. Compare normalization, residual paths and optimizers by changing one assumption at a time.',
    status: 'live',
  },
  {
    id: 'stage-3',
    order: 3,
    title: 'Modern General Foundations',
    duration: '6–8 weeks',
    summary:
      'Master the universal research pillars of modern AI: Transformers, scaling laws, post-training alignment/reasoning, diffusion/flow matching, and self-supervised representations.',
    status: 'live',
  },
  {
    id: 'stage-4',
    order: 4,
    title: 'Decision Making (RL) & Research Craft',
    duration: '4–6 weeks',
    summary:
      'Complete the foundation with reinforcement learning, GPU roofline systems intuition, controlled ablation design, and paper reproduction discipline.',
    status: 'live',
  },
];

export const MODULES: ModuleMeta[] = [
  // =========================================================================
  // STAGE 0 — FROM DATA TO LEARNING
  // =========================================================================
  ...STAGE0_MODULES,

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
    prerequisites: ['m0-1'],
    masteryCriteria: {
      explain: 'Distinguish converging ($\\eta < 2/\\kappa$), exact critical oscillation ($\\eta = 2/\\kappa$), and geometric divergence ($\\eta > 2/\\kappa$) on an SPD quadratic valley.',
      verify: 'Confirm `gd_loss=0.014166` and `mom_loss=1e-06` at $(2.0, 1.0), \\kappa=25, \\eta=0.06, \\beta=0.65, T=40$, plus exact equivalence when $\\beta=0$.',
    },
    transferExercise: {
      title: 'Analyze Nesterov Lookahead & Over-Damped Ringing',
      prompt: 'For the same anisotropic quadratic $f(x, y) = \\tfrac{1}{2}(x^2 + \\kappa y^2)$ with $\\kappa = 25$, derive the 2x2 state-transition matrix of Heavy Ball momentum along the $y$ coordinate in $(y_t, v_t)$ space, then predict whether $\\beta = 0.90, \\eta = 0.06$ converges faster or slower than $\\beta = 0.65, \\eta = 0.06$ over the first 40 steps.',
      hints: [
        'Write the recurrence $[y_{t+1}, v_{t+1}]^\\top = M [y_t, v_t]^\\top$ with $M = [[1 - \\eta\\kappa, -\\eta\\beta], [\\kappa, \\beta]]$.',
        'Check the spectral radius $\\rho(M)$ and whether the eigenvalues are real or complex conjugates (complex eigenvalues cause ringing).',
      ],
      verificationChecklist: [
        'Matrix $M$ correctly reproduces $y_{t+1} = (1 - \\eta\\kappa) y_t - \\eta\\beta v_t$ and $v_{t+1} = \\kappa y_t + \\beta v_t$.',
        'Identified complex eigenvalues when the discriminant is negative and linked them to overshoot oscillations.',
        'Compared empirical step-40 loss against $\\beta = 0.65$ in Python or the interactive lab.',
      ],
      referenceOutline: 'Substituting $v_{t+1} = \\beta v_t + \\kappa y_t$ yields $y_{t+1} = (1 - \\eta\\kappa)y_t - \\eta\\beta v_t$. Its eigenvalues are roots of $\\lambda^2 - (1 + \\beta - \\eta\\kappa)\\lambda + \\beta = 0$. When $\\beta = 0.90, \\eta = 0.06, \\kappa = 25$, the discriminant $(1 + 0.9 - 1.5)^2 - 3.6 < 0$, giving complex conjugate roots with modulus $\\sqrt{\\beta} \\approx 0.949$—slower asymptotic decay than $\\beta = 0.65$ ($\\sqrt{0.65} \\approx 0.806$), explaining visible ringing.',
    },
    keyQuestions: [
      'What bottleneck makes naive gradient descent slow or unstable on real optimization surfaces?',
      'What single change does classical momentum introduce to the update rule?',
      'What new failure mode (overshoot / tuning sensitivity) does momentum introduce?',
    ],
    justInTimeMath: [
      'Partial derivatives $\\nabla f(\\theta)$ pointing along steepest ascent',
      'Condition number $\\kappa = \\lambda_{\\max} / \\lambda_{\\min}$ for an SPD Hessian $H \\succ 0$ (or $\\sigma_{\\max}/\\sigma_{\\min}$ for general matrices)',
      'Exponential moving average $v_t = \\beta v_{t-1} + g_t$ as velocity memory',
    ],
    keyConcepts: [
      {
        id: 'c-loss-function',
        term: 'Loss Function (Objective)',
        oneLiner: 'A scalar score $\\mathcal{L}(\\theta)$ measuring how badly model predictions disagree with targets.',
        explanation:
          'Training turns learning into optimization by mapping any parameter vector $\\theta$ to a single non-negative error number. Regression typically uses Mean Squared Error (MSE), which penalizes large outliers quadratically; classification uses single-sample Cross-Entropy $\\ell = -\\log p_{\\text{true}}$, which grows logarithmically to $+\\infty$ as $p_{\\text{true}} \\to 0^+$ (and asymptotically linearly in the wrong logit margin).',
        whyItMatters:
          'Most breakthroughs in AI research start by reshaping the objective, from contrastive losses (CLIP) to KL-constrained preference losses (DPO / GRPO).',
        zhTerm: '损失函数（目标函数）',
        zhNote: '将参数映射为标量误差；回归常用 MSE，分类常用交叉熵 $-\\log p_{\\text{true}}$（随 $p_{\\text{true}} \\to 0^+$ 对数趋于 $+\\infty$，而非指数惩罚）。',
      },
      {
        id: 'c-condition-number',
        term: 'Condition Number ($\\kappa$)',
        oneLiner: 'For an SPD Hessian $H \\succ 0$, ratio $\\kappa = \\lambda_{\\max} / \\lambda_{\\min}$ between steepest and flattest curvature eigenvalues.',
        explanation:
          'Imagine a narrow canyon: walls drop steeply in one direction while the floor slopes gently toward the exit. High $\\kappa$ forces vanilla gradient descent to pick a tiny learning rate so it does not diverge across the canyon walls, making progress painfully slow along the gentle floor. For general non-symmetric or indefinite matrices, replace eigenvalues with singular values $\\sigma_{\\max} / \\sigma_{\\min}$.',
        whyItMatters:
          'Feature normalization, LayerNorm/RMSNorm, residual connections, and Adam preconditioning all help reduce effective ill-conditioning in deep networks.',
        zhTerm: '条件数',
        zhNote: '对对称正定 Hessian ($H \\succ 0$) 定义为最大与最小特征值之比 $\\lambda_{\\max}/\\lambda_{\\min}$；一般矩阵使用奇异值比 $\\sigma_{\\max}/\\sigma_{\\min}$。',
      },
      {
        id: 'c-momentum',
        term: 'Momentum (Heavy Ball)',
        oneLiner: 'An exponential moving average of past gradients that damps oscillations and accelerates flat directions.',
        explanation:
          'When gradients repeatedly flip sign across steep canyon walls, their running average $v_t = \\beta v_{t-1} + g_t$ cancels out. Meanwhile, components pointing consistently down the shallow floor reinforce one another and build speed. Think of a heavy ball rolling down a trough instead of an ant teleporting sideways every step.',
        whyItMatters:
          'Momentum is the conceptual bridge between vanilla SGD and adaptive optimizers (Adam/AdamW, Lion, Muon) used across modern foundation-model training.',
        zhTerm: '动量（重球法）',
        zhNote: '用历史梯度的指数滑动平均 $v_t$ 抵消陡峭方向往复震荡，同时累积平坦方向的速度。',
      },
      {
        id: 'c-lr-stability',
        term: 'Learning Rate Stability Limit',
        oneLiner: 'On an SPD quadratic axis, $\\eta = 2 / \\lambda_{\\max}$ produces constant-amplitude oscillation; $\\eta > 2 / \\lambda_{\\max}$ diverges geometrically.',
        explanation:
          'Since $y_{t+1} = (1 - \\eta\\lambda_{\\max}) y_t$, setting $\\eta = 2 / \\lambda_{\\max}$ flips sign every step ($y_{t+1} = -y_t$) with constant loss along that axis. Exceeding $2 / \\lambda_{\\max}$ gives $|1 - \\eta\\lambda_{\\max}| > 1$, so each update lands higher on the opposite wall and grows geometrically. In neural networks, local curvature changes during training, which is why warmup helps prevent early divergence.',
        whyItMatters:
          'Diagnosing spikes in training loss commonly starts by separating optimization instability (too high $\\eta$ or curvature burst) from data issues.',
        zhTerm: '学习率稳定边界',
        zhNote: '区分临界震荡（$\\eta = 2/\\lambda_{\\max}$，等幅往返）与发散（$\\eta > 2/\\lambda_{\\max}$，几何级增长）。',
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
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after Distill.pub (Goh, 2017); not an empirical plot.',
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
    prerequisites: ['m0-1'],
    masteryCriteria: {
      explain: 'Explain the bias-variance tradeoff, why $L_2$ regularization equals weight decay strictly in vanilla SGD (not Adam), and why double descent peaks near $P \\approx N$.',
      verify: 'Confirm intercept shift invariance ($y + 10 \\implies w_0 + 10$, $w_{1:}$ unchanged) and lower validation MSE vs. unregularized degree-10 fit.',
    },
    transferExercise: {
      title: 'Feature Standardization vs. Uniform Penalty',
      prompt: 'Suppose sensor feature $x_1$ is measured in kilometers ($x_1 \\in [-1, 1]$) while $x_2$ is measured in millimeters ($x_2 \\in [-10^6, 10^6]$). Show mathematically why applying a single scalar Ridge penalty $\\lambda \\|w\\|_2^2$ without standardizing inputs penalizes $x_1$ dramatically harder than $x_2$, and propose the exact preprocessing fix inside cross-validation.',
      hints: [
        'Compare the weight magnitude $|w_1|$ vs. $|w_2|$ needed to produce the same output contribution $\\Delta \\hat{y} = 1$.',
        'Ensure scaler statistics ($\\mu, \\sigma$) are computed strictly on the training fold.',
      ],
      verificationChecklist: [
        'Computed how rescaling $x_j \\mapsto c x_j$ rescales the effective penalty on that feature by $1/c^2$.',
        'Explained why unpenalized intercept preserves translation equivariance.',
        'Specified fitting `StandardScaler` inside each train fold to prevent leakage.',
      ],
      referenceOutline: 'To keep predictions unchanged under $x_2\' = 10^6 x_2$, its weight shrinks to $w_2\' = 10^{-6} w_2$, lowering its penalty contribution $\\lambda (w_2\')^2$ by $10^{12}\\times$ relative to $x_1$. Thus isotropic $L_2$ treats large-unit features as nearly free while heavily shrinking small-unit features. Standardizing each feature to zero mean and unit variance using only training-fold statistics restores scale-invariant regularization.',
    },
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
          'A model with zero training error might simply have memorized training noise. Generalization measures whether the learned rule predicts new observations drawn from the same distribution. Hold out validation and test sets untouched by fitting or feature scaling.',
        whyItMatters:
          'Every benchmark dispute, from data contamination in LLMs to spurious correlations in vision, is fundamentally about mismeasuring generalization.',
        zhTerm: '泛化差距',
        zhNote: '验证集与训练集误差之差，衡量模型是学到规律还是记住噪声。',
      },
      {
        id: 'c-bias-variance',
        term: 'Bias–Variance Tradeoff',
        oneLiner: 'Underfitting stems from rigid model assumptions (bias); overfitting stems from sensitivity to noise (variance).',
        explanation:
          'Imagine re-collecting your training set ten times. High-bias models consistently miss the true curved trend across all datasets. High-variance models fit every random noise blip differently each time, creating wildly unstable predictions between training points.',
        whyItMatters:
          'Bias–variance provides a quick diagnostic lens in experiments: increase capacity/training for high bias; add data, regularization, or ensembling for high variance.',
        zhTerm: '偏差–方差权衡',
        zhNote: '高偏差对应欠拟合（假设过死），高方差对应过拟合（对样本噪声过度敏感）。',
      },
      {
        id: 'c-weight-decay',
        term: 'Weight Decay ($L_2$ Regularization)',
        oneLiner: 'A quadratic penalty $\\lambda \\|w\\|_2^2$ pulling weights toward zero unless data reduction justifies larger magnitudes.',
        explanation:
          'High-degree curves oscillate wildly between points by pairing huge positive and negative weights that nearly cancel. Penalizing $\\lambda \\|w\\|_2^2$ suppresses those cancelling giants and biases optimization toward smoother, lower-norm solutions. Note: we normally skip regularizing the bias term $w_0$, and $L_2$ penalty matches decoupled weight decay strictly in vanilla SGD (not Adam; see Module 2.3).',
        whyItMatters:
          'Decoupled weight decay in AdamW is a default ingredient in almost every frontier Transformer training recipe.',
        zhTerm: '权重衰减（$L_2$ 正则化）',
        zhNote: '仅在普通 SGD 下严格等价于 $L_2$ 惩罚；在 Adam 等自适应优化器中需解耦为 AdamW。',
      },
      {
        id: 'c-double-descent',
        term: 'Double Descent',
        oneLiner: 'Test error peaks at the interpolation threshold ($P \\approx N$) and can fall again in overparameterized regimes.',
        explanation:
          'Classical U-curves stop where training error hits zero. Yet modern deep networks have far more parameters than training samples. Among infinitely many interpolating solutions, SGD and initialization implicitly prefer smoother, minimum-norm ones, causing test error to descend a second time.',
        whyItMatters:
          'Helps explain why scaling laws keep rewarding larger neural networks instead of collapsing into textbook overfitting.',
        zhTerm: '双下降现象',
        zhNote: '测试误差在插值阈值 $P \\approx N$ 处达峰，随后在过参数化区借助隐式正则化再次下降。',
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
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after UDL Ch. 8.3 (Prince, 2023); not empirical data.',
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
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after Belkin et al. (2019), Fig. 1; not empirical data.',
        },
      },
    ],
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
    prerequisites: ['m0-2'],
    masteryCriteria: {
      explain: 'Contrast global linear half-spaces, axis-aligned tree partitions, and bootstrap variance reduction across correlated trees.',
      verify: 'Confirm linear and depth-1 stump stay below `0.65` on 4-quadrant XOR while a depth-4 tree exceeds `0.90` accuracy.',
    },
    transferExercise: {
      title: 'Oblique vs. Axis-Aligned XOR Under Rotation',
      prompt: 'Rotate the 4-quadrant XOR dataset by $45^\\circ$. Explain why the minimum depth required by an axis-aligned tree jumps sharply compared to an unrotated XOR, whereas a 2-unit ReLU/tanh MLP or an RBF kernel SVM handles the rotation with unchanged capacity.',
      hints: [
        'After a $45^\\circ$ rotation, the four cluster centers lie on the axes: $(+r, 0), (-r, 0), (0, +r), (0, -r)$.',
        'Sketch how many horizontal/vertical cuts isolate the positive pair from the negative pair without diagonal lines.',
      ],
      verificationChecklist: [
        'Identified the rotated class centers along the coordinate axes.',
        'Explained why axis-aligned splits lack rotational invariance and require staircase approximations.',
        'Connected rotational symmetry to why linear/inner-product models remain rotation-invariant.',
      ],
      referenceOutline: 'At $45^\\circ$, class 1 sits at $(\\pm r, 0)$ and class 0 at $(0, \\pm r)$. An axis-aligned split $x_1 \\le t$ still separates them cleanly only if it encloses a diamond with staircase cuts—requiring more nodes as boundary noise increases. Dot-product layers ($w^\\top x$) and isotropic kernels ($\\exp(-\\gamma\\|x-x\'\\|^2)$) are rotation-invariant, preserving identical margins under any orthogonal transform.',
    },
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
        zhTerm: '归纳偏置',
        zhNote: '模型内置的对数据结构的先验偏好，决定有限样本下如何向未见点外推。',
      },
      {
        id: 'c-gini-split',
        term: 'Axis-Aligned Split (Gini Impurity)',
        oneLiner: 'Greedy tree rule minimizing weighted $G(p) = 2p(1-p)$ along one coordinate axis at a time.',
        explanation:
          'At each node, a decision tree scans candidate thresholds along individual features and picks the cut minimizing weighted child impurity. Because each split is strictly horizontal or vertical, trees naturally handle mixed-scale tabular features without normalization.',
        whyItMatters:
          'Explains why gradient-boosted trees (XGBoost/LightGBM) remain formidable baselines on structured tabular research datasets.',
        zhTerm: '轴对齐切分（基尼不纯度）',
        zhNote: '贪心沿单特征阈值切分，最小化加权基尼系数 $2p(1-p)$，天然不敏感于特征量纲缩放。',
      },
      {
        id: 'c-bagging',
        term: 'Bagging (Random Forests)',
        oneLiner: 'Training $M$ trees on bootstrap resamples and averaging their votes to cut variance.',
        explanation:
          'A single deep tree memorizes quirky pockets of the training set (low bias, high variance). Training $M$ trees on resampled subsets—and averaging their probabilities—cancels out idiosyncratic mistakes while preserving non-linear expressivity.',
        whyItMatters:
          'Variance reduction via ensembling resurfaces across modern AI: model soups, multi-sample majority voting (self-consistency), and Mixture-of-Experts.',
        zhTerm: '装袋集成（随机森林）',
        zhNote: '通过自助重采样训练多棵低相关树并平均输出，在几乎不增偏差的前提下压低方差。',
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
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after Grinsztajn et al. (NeurIPS 2022); not empirical data.',
        },
      },
    ],
  },
  {
    id: 'm1-4',
    stageId: 'stage-1',
    order: '1.4',
    slug: 'evaluation-rigor',
    title: 'Evaluation Rigor, Class Imbalance & Leakage',
    subtitle: 'Separating ranking quality (ROC-AUC) from prevalence-dependent precision, cost asymmetry, and leakage traps.',
    estimatedTime: '45 min',
    status: 'live',
    prerequisites: ['m0-1', 'm1-2'],
    masteryCriteria: {
      explain: 'Contrast prevalence-invariant ranking ($\\Pr(S_+ > S_-)$ via ROC-AUC) against prevalence-sensitive Precision, PR-AUC baseline $\\pi$, and asymmetric FP/FN expected decision cost.',
      verify: 'Confirm ROC-AUC changes by $< 0.03$ between $1:1$ and $1:20$ skew while PR-AUC drops by $> 0.35$ toward the $\\pi = 0.048$ baseline.',
    },
    transferExercise: {
      title: 'Bayes-Optimal Threshold Under Asymmetric Costs',
      prompt: 'For a calibrated probability classifier outputting $p = P(y=1 \\mid x)$ with false-positive cost $C_{\\text{FP}}$ and false-negative cost $C_{\\text{FN}}$, derive the exact threshold $p^*$ minimizing expected decision cost. Then plug in $(C_{\\text{FP}}, C_{\\text{FN}}) = (1, 50)$ and explain why optimizing $F_1$ can pick a dramatically worse operating point.',
      hints: [
        'Compare expected cost of predicting positive: $(1 - p) C_{\\text{FP}}$ vs. predicting negative: $p C_{\\text{FN}}$.',
        'Plug $C_{\\text{FP}}=1, C_{\\text{FN}}=50$ into $p^* = C_{\\text{FP}} / (C_{\\text{FP}} + C_{\\text{FN}})$.',
      ],
      verificationChecklist: [
        'Derived $p^* = C_{\\text{FP}} / (C_{\\text{FP}} + C_{\\text{FN}})$ directly from expected cost equality.',
        'Computed $p^* \\approx 0.0196$ for `1:50` cost ratio.',
        'Explained that $F_1$ weights precision and recall symmetrically without incorporating real error costs or prevalence.',
      ],
      referenceOutline: 'Predicting positive incurs expected cost $(1 - p)C_{\\text{FP}}$; predicting negative incurs $p C_{\\text{FN}}$. Predict positive iff $(1 - p)C_{\\text{FP}} \\le p C_{\\text{FN}}$, yielding $p^* = C_{\\text{FP}}/(C_{\\text{FP}} + C_{\\text{FN}}) = 1/51 \\approx 0.0196$. By contrast, $F_1$ ignores TN and true monetary asymmetry, pushing the threshold too high and incurring catastrophic FN costs.',
    },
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
        oneLiner: 'ROC-AUC measures prevalence-invariant ranking separation ($\\Pr(S_+ > S_-)$); PR-AUC reflects precision at the actual class prevalence $\\pi$.',
        explanation:
          'ROC-AUC asks how well a model ranks a random positive above a random negative ($\\Pr(S_+ > S_-)$), which is invariant to prevalence $\\pi$. However, operational Precision $\\frac{\\text{TP}}{\\text{TP} + \\text{FP}}$ depends explicitly on $\\pi$ and interacts with asymmetric FP/FN decision costs. A random ranker scores ROC-AUC $= 0.50$, whereas its PR-AUC baseline equals prevalence $\\pi$.',
        whyItMatters:
          'Rare-event tasks (medical screening, anomaly detection, safety filters) require pairing ranking metrics with prevalence-aware Precision, PR-AUC, and cost-weighted thresholds.',
        zhTerm: 'PR-AUC 与 ROC-AUC',
        zhNote: 'ROC-AUC 刻画与类别先验无关的排序区分度 $\\Pr(S_+ > S_-)$；PR-AUC 随机基线等于正例占比 $\\pi$，直接反映低先验下的误报压力。',
      },
      {
        id: 'c-data-leakage',
        term: 'Data Leakage',
        oneLiner: 'Any path by which information from validation or test data influences training or feature preparation.',
        explanation:
          'Common silent culprits include fitting scalers or imputers before splitting, allowing duplicate/near-duplicate entities across train and test (e.g., same patient or same document), or picking hyperparameters repeatedly against the final test set.',
        whyItMatters:
          'A leaked baseline destroys scientific validity faster than any bug. Check for leakage first whenever a result looks suspiciously effortless.',
        zhTerm: '数据泄漏',
        zhNote: '验证/测试集信息通过预处理、重复实体或反复调参间接进入训练流程，虚高离线指标。',
      },
      {
        id: 'c-multi-seed',
        term: 'Multi-Seed Variance Reporting',
        oneLiner: 'Report $\\text{mean} \\pm \\text{std}$ across independent random seeds rather than cherry-picking the best run.',
        explanation:
          'Data shuffling, initialization, and SGD noise can easily shift validation scores by $1\\text{–}3$ percentage points. Without dispersion bars across multiple seeds, an apparent $+0.8\\%$ improvement is indistinguishable from lucky noise.',
        whyItMatters:
          'Credible empirical papers isolate one variable at a time in controlled ablations and state variance explicitly.',
        zhTerm: '多种子方差报告',
        zhNote: '跨独立随机种子报告均值与离散区间（标准差或置信区间），避免单次最好结果制造虚假增益。',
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
        why: 'Shows clearly how prevalence-invariant ROC ranking differs from prevalence-sensitive Precision–Recall curves on rare-event datasets.',
        exactLocation: 'Introduction & Simulation Results (Balanced vs. Imbalanced)',
        excerpt: {
          quote:
            'Because ROC curves normalize false positives by the abundant negative class, high ranking AUC can coexist with low precision when positive prevalence is small.',
          sourceLabel: 'Paraphrased summary of Saito & Rehmsmeier (2015)',
          figureId: 'roc-vs-pr-imbalance',
          figureCaption:
            'Redrawn comparison at identical classifier separability ($d\' = 1.6$): under $1:20$ skew ROC-AUC stays $\\approx 0.87$ while PR-AUC drops toward $\\approx 0.37$ (random baseline $\\pi = 0.048$).',
          provenance: 'schematic',
          provenanceNote: 'Conceptual schematic after Saito & Rehmsmeier (2015); exact Gaussian curves are computed interactively in the lab above.',
        },
      },
    ],
  },

  // =========================================================================
  // STAGES 2–4 — LIVE INTERACTIVE MODULES
  // =========================================================================
  ...STAGE2_MODULES,
  ...STAGE3_MODULES,
  ...STAGE4_MODULES,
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
