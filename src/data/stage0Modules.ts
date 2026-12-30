import type { ModuleMeta, StageMeta } from '../types/curriculum';

export const STAGE0_META: StageMeta = {
  id: 'stage-0',
  order: 0,
  title: 'From Data to Learning',
  duration: '1–2 weeks',
  summary:
    'Connect data and features to objective functions, parameter fitting, validation splits, classical model families, and vectorized NumPy/PyTorch training loops on one unified 2D sensor dataset.',
  status: 'live',
};

export const STAGE0_MODULES: ModuleMeta[] = [
  // =========================================================================
  // MODULE 0.1: DATA, OBJECTIVES, LINEAR & LOGISTIC MODELS
  // =========================================================================
  {
    id: 'm0-1',
    stageId: 'stage-0',
    order: '0.1',
    slug: 'data-objectives-linear-models',
    title: 'Data, Features, Linear & Logistic Models',
    subtitle: 'One unified 2D sensor dataset linking features, MLE objectives, fitting, prediction, and validation.',
    estimatedTime: '50 min',
    status: 'live',
    prerequisites: [],
    keyQuestions: [
      'How do Gaussian and Bernoulli noise assumptions produce MSE and exact Cross-Entropy?',
      'Why does ordinary least squares have a closed-form solve while logistic regression uses gradient descent?',
      'Why must generalization always be scored on a held-out validation split rather than training residuals?',
    ],
    justInTimeMath: [
      'Design matrix with intercept column $A = [X, \\mathbf{1}] \\in \\mathbb{R}^{N \\times (d+1)}$',
      'Normal equations: $(A^\\top A)\\,\\theta = A^\\top y$ (ridge jitter only on feature columns if singular)',
      'Exact binary cross-entropy: $\\mathcal{L} = -\\frac{1}{N}\\sum \\log p_{\\text{true}}$, computed stably as $\\max(t, 0) - tz + \\log(1 + e^{-|t|})$',
    ],
    keyConcepts: [
      {
        id: 'c-s0-pipeline',
        term: 'Supervised Learning Pipeline',
        zhTerm: '监督学习流程',
        zhNote: '从特征表示、目标函数、参数拟合到验证集评估的完整闭环。',
        oneLiner: 'Data $(x_i, y_i)$ feeds a model family, an objective scores errors, an optimizer fits parameters, and a held-out split tests generalization.',
        explanation:
          'Think of training a model like calibrating a numerical solver: you first fix the input representation (two sensor readings $x_1, x_2$), choose a scalar error score (loss), fit weights $(w, b)$ to minimize that score on the 70% training split, and finally measure out-of-sample error on the unseen 30% validation split.',
        whyItMatters:
          'Nearly every architecture later in this atlas, from MLPs to Transformers, preserves this exact five-part contract and swaps only the representation and objective.',
      },
      {
        id: 'c-s0-mse-mle',
        term: 'Gaussian MLE and MSE',
        zhTerm: '高斯最大似然与均方误差',
        zhNote: '假设观测噪声服从正态分布时，最大化对数似然等价于最小化平方误差。',
        oneLiner: 'Assuming additive Gaussian noise $y_i = w^\\top x_i + b + \\varepsilon_i$ turns maximum likelihood directly into minimizing mean squared error.',
        explanation:
          'Because the Gaussian density contains $\\exp\\bigl(-\\frac{(y - \\hat{y})^2}{2\\sigma^2}\\bigr)$, taking the negative log turns the product over independent samples into a sum of squared residuals. Differentiating that convex quadratic with respect to $\\theta = [w; b]$ yields the linear normal equations $(A^\\top A)\\theta = A^\\top y$.',
        whyItMatters:
          'Understanding MLE explains why squared error struggles with heavy-tailed outliers and tells you exactly what assumption changes when you swap to L1 or Huber loss.',
      },
      {
        id: 'c-s0-bce-mle',
        term: 'Bernoulli MLE and Cross-Entropy',
        zhTerm: '伯努利最大似然与交叉熵',
        zhNote: '精确形式为 −log p_true，数值实现通过 log1p(exp(-|t|)) 避免溢出。',
        oneLiner: 'For binary labels $z_i \\in \\{0, 1\\}$ and predicted probability $p_i = \\sigma(t_i)$, negative log-likelihood is $-\\log p_{\\text{true}}$.',
        explanation:
          'Logistic regression passes a linear logit $t_i = w^\\top x_i + b$ through the sigmoid $\\sigma(t) = 1/(1 + e^{-t})$ to represent $P(z_i = 1 \\mid x_i)$. Evaluating $-\\log p_{\\text{true}}$ directly on logits via $\\max(t, 0) - tz + \\log(1 + e^{-|t|})$ prevents floating-point overflow and $\\log(0)$ NaNs while keeping the objective strictly convex.',
        whyItMatters:
          'Multi-class softmax cross-entropy used to pretrain language models is simply the categorical generalization of this exact Bernoulli likelihood formula.',
      },
      {
        id: 'c-s0-split',
        term: 'Train/Validation Split',
        zhTerm: '训练集与验证集划分',
        zhNote: '严格隔离 70/30 数据，防止模型把随机噪声当作规律。',
        oneLiner: 'Evaluating on data unseen during parameter fitting separates true signal capture from noise memorization.',
        explanation:
          'Because every finite sample contains random measurement noise $\\varepsilon_i$, training loss is systematically optimistic. Holding out 30% of sensor readings untouched until after fitting gives an unbiased check of how closely predictions generalize to fresh readings.',
        whyItMatters:
          'Leakage between training and evaluation invalidates benchmark claims faster than any modeling bug.',
      },
    ],
    resources: [
      {
        id: 'r-0-1-cs229',
        kind: 'book',
        title: 'Stanford CS229 Lecture Notes: Supervised Learning',
        author: 'Andrew Ng & Tengyu Ma',
        duration: '25 min',
        url: 'https://cs229.stanford.edu/main_notes.pdf',
        why: 'Rigorous side-by-side derivation of OLS normal equations, Gaussian MLE, and logistic regression gradients.',
        exactLocation: 'Part I: Linear Regression & Classification / Logistic Regression',
        excerpt: {
          quote:
            'Under independent Gaussian errors, maximizing the conditional likelihood reduces identically to minimizing the least-squares objective.',
          sourceLabel: 'Paraphrased summary of CS229 Lecture Notes, Part I',
          figureId: 'stage0-pipeline-mle',
          figureCaption:
            'Schematic diagram of the unified Stage 0 pipeline linking raw 2D sensor readings to Gaussian MLE (MSE) and Bernoulli MLE (exact BCE).',
          provenance: 'schematic',
          provenanceNote: 'Concept diagram redrawn for Stage 0; numerical values live in the interactive lab below.',
        },
      },
      {
        id: 'r-0-1-statquest',
        kind: 'video',
        title: 'StatQuest: Logistic Regression Details, Maximum Likelihood',
        author: 'Josh Starmer',
        duration: '12 min',
        url: 'https://www.youtube.com/watch?v=yIYKR4sgzI8',
        why: 'Fast, visual explanation connecting log-odds, sigmoid curves, and Bernoulli maximum likelihood before writing code.',
        exactLocation: 'Full overview (sigmoid and log-odds intuition)',
      },
      {
        id: 'r-0-1-udl',
        kind: 'book',
        title: 'Understanding Deep Learning: Ch. 5 Loss Functions',
        author: 'Simon J.D. Prince',
        duration: '20 min',
        url: 'https://udlbook.github.io/udlbook/',
        why: 'Direct visual derivation showing how every standard supervised loss comes from choosing a conditional output distribution.',
        exactLocation: 'Sections 5.1 – 5.4 (Maximum Likelihood, Regression, Binary Classification)',
      },
    ],
    masteryCriteria: {
      explain: 'Derive why Gaussian noise leads to MSE and Bernoulli labels lead to exact $-\\log p_{\\text{true}}$, and state why the intercept $b$ stays unregularized when jittering a singular normal equation.',
      implement: 'Code pure NumPy OLS normal equations with feature-only fallback jitter plus numerically stable full-batch logistic regression gradient descent.',
      verify: 'Pass `lab-0-1` assertions confirming recovered OLS slopes match ground truth within tolerance, validation BCE stays low, and zero NaNs appear even at $|t| = 500$.',
    },
    transferExercise: {
      title: 'Outlier Sensitivity & Huber Loss Diagnostic',
      prompt:
        'Suppose 5% of sensor readings in the training split suffer sudden hardware spikes of $+15$ units on target $y$. Derive how the gradient of MSE behaves compared to Huber loss ($\\delta = 1.0$) on a single spike, explain what happens to the fitted OLS slope on the uncorrupted validation split, and outline how you would adapt `fit_ols_and_logistic` without changing the validation metric.',
      hints: [
        'Write down $\\partial L / \\partial \\hat{y}$ for both MSE and Huber loss when $|\\hat{y} - y| > \\delta$.',
        'Ask whether a single outlier pulls the normal equations quadratically in residual magnitude or linearly.',
        'Note that Huber loss is still convex, so gradient descent converges cleanly without a closed-form matrix inverse.',
      ],
      verificationChecklist: [
        'Explicitly state that MSE gradient grows linearly with error $e$ while Huber gradient caps at $\\pm \\delta$.',
        'Note that validation MSE must stay evaluated against uncorrupted readings (or report median absolute error alongside MSE).',
        'Identify that swapping MSE to Huber removes the closed-form normal equation and requires iterative optimization.',
      ],
      referenceOutline:
        'For residual $e = \\hat{y} - y$, MSE has loss $\\tfrac{1}{2}e^2$ and gradient $e$, so a $+15$ spike exerts $15\\times$ more leverage than a normal unit residual, tilting $w$ and inflating validation MSE. Huber loss uses $\\tfrac{1}{2}e^2$ for $|e|\\le\\delta$ and $\\delta(|e| - \\tfrac{1}{2}\\delta)$ for $|e|>\\delta$, clamping its gradient magnitude to $\\delta=1.0$. Because it is piecewise smooth and convex, replace the normal-equation solve with full-batch gradient descent (or IRLS) using the clamped residual gradient, keeping the validation split untouched for honest comparison.',
    },
    codeExercise: {
      id: 'lab-0-1',
      title: 'OLS Normal Equations & Stable Logistic Regression in NumPy',
      goal: 'Fit continuous target $y$ via closed-form OLS normal equations and binary target $z$ via numerically stable gradient descent on the unified 2D sensor dataset.',
      estimatedMinutes: 20,
      difficulty: 'Foundational',
      problemStatement: [
        'Given a 70/30 split of 120 synthetic 2D sensor readings `(x1, x2)` with continuous output $y = 1.4x_1 - 0.8x_2 + 0.3 + \\varepsilon$ and binary label $z = \\mathbb{1}[1.2x_1 - 0.9x_2 + 0.1 + \\varepsilon > 0]$, implement both linear and logistic fitting in pure NumPy.',
        'Avoid `log(0)` and `exp(overflow)` by evaluating binary cross-entropy strictly from raw logits using $\\max(t, 0) - tz + \\log(1 + e^{-|t|})$.',
      ],
      mathSpec: [
        '\\theta_{\\text{OLS}} = (A^\\top A)^{-1} A^\\top y, \\quad A = [X_{\\text{tr}}, \\mathbf{1}]',
        '\\sigma(t) = \\begin{cases} (1 + e^{-t})^{-1} & t \\ge 0 \\\\ e^{t} (1 + e^{t})^{-1} & t < 0 \\end{cases}',
        '\\nabla_w \\mathcal{L} = \\frac{1}{N} X^\\top (\\sigma(Xw + b) - z), \\quad \\nabla_b \\mathcal{L} = \\frac{1}{N}\\sum_{i=1}^N (\\sigma(t_i) - z_i)',
      ],
      functionSpec: {
        signature: 'fit_ols_and_logistic(X_tr, y_tr, z_tr, X_va, y_va, z_va, lr=0.3, steps=250) -> dict',
        parameters: [
          { name: 'X_tr, X_va', type: 'np.ndarray', description: 'Train/val feature arrays of shape `(N, 2)`.' },
          { name: 'y_tr, y_va', type: 'np.ndarray', description: 'Continuous targets of shape `(N,)`.' },
          { name: 'z_tr, z_va', type: 'np.ndarray', description: 'Binary targets in `{0.0, 1.0}` of shape `(N,)`.' },
          { name: 'lr, steps', type: 'float, int', description: 'Gradient descent step size and iteration count for logistic regression.' },
        ],
        returns: 'Dict containing `w_ols`, `b_ols`, `mse_tr`, `mse_va`, `w_log`, `b_log`, `bce_tr`, `bce_va`, and `acc_va`.',
      },
      requirements: [
        'Augment `X_tr` and `X_va` with a trailing ones column for the unregularized intercept.',
        'Use `np.linalg.solve` on the Gram matrix; if `np.linalg.LinAlgError` occurs, add `1e-8` only to the feature diagonal entries (leaving `reg[-1, -1] = 0.0`).',
        'Implement both piecewise `sigmoid(t)` and `stable_bce(logits, targets)` without clipping probabilities.',
        'Evaluate validation accuracy using the raw logit sign `va_logits >= 0.0`.',
      ],
      edgeCases: [
        'If a feature column is collinear (e.g. `x2 = 2 * x1`), `LinAlgError` fallback jitter must keep the intercept untouched.',
        'Large negative/positive logits such as `±500` must produce finite BCE and sigmoid outputs.',
      ],
      starterCode: `import numpy as np

def fit_ols_and_logistic(X_tr, y_tr, z_tr, X_va, y_va, z_va, lr=0.3, steps=250):
    A_tr = np.column_stack([X_tr, np.ones(len(X_tr))])
    A_va = np.column_stack([X_va, np.ones(len(X_va))])

    # TODO 1: solve normal equations (A_tr.T @ A_tr) theta = A_tr.T @ y_tr
    #         with 1e-8 fallback jitter ONLY on feature diagonal entries.
    raise NotImplementedError

    # TODO 2: define numerically stable sigmoid(t) and stable_bce(logits, targets)
    #         using max(t, 0) - t * y + log1p(exp(-|t|)).

    # TODO 3: run steps full-batch gradient descent updates on w_log, b_log
    #         and return dict with w_ols, b_ols, mse_tr, mse_va, w_log, b_log,
    #         bce_tr, bce_va, acc_va.`,
      sampleIO: {
        input: 'seed=42, n=120, noise=0.35, 70/30 split (84 train / 36 val)',
        expectedOutput: `OLS w=(1.436, -0.838), b=0.330, train_mse=0.1263, val_mse=0.1323
Log w=(4.100, -2.682), b=0.477, train_bce=0.1694, val_bce=0.2385, val_acc=0.917
PASS: Lab 0.1 verified`,
      },
      assertions: `rng = np.random.default_rng(42)
n = 120
X = rng.normal(0.0, 0.95, size=(n, 2))
y = 1.4 * X[:, 0] - 0.8 * X[:, 1] + 0.3 + rng.normal(0.0, 0.35, size=n)
z = ((1.2 * X[:, 0] - 0.9 * X[:, 1] + 0.1 + rng.normal(0.0, 0.35, size=n)) > 0).astype(float)
out = fit_ols_and_logistic(X[:84], y[:84], z[:84], X[84:], y[84:], z[84:])
print(f"OLS w=({out['w_ols'][0]:.3f}, {out['w_ols'][1]:.3f}), b={out['b_ols']:.3f}, train_mse={out['mse_tr']:.4f}, val_mse={out['mse_va']:.4f}")
print(f"Log w=({out['w_log'][0]:.3f}, {out['w_log'][1]:.3f}), b={out['b_log']:.3f}, train_bce={out['bce_tr']:.4f}, val_bce={out['bce_va']:.4f}, val_acc={out['acc_va']:.3f}")
assert abs(out["w_ols"][0] - 1.4) < 0.2 and abs(out["w_ols"][1] + 0.8) < 0.2
assert out["mse_va"] < 0.35 and out["bce_va"] < 0.35 and out["acc_va"] >= 0.85
print("PASS: Lab 0.1 verified")`,
      referenceSolution: `import numpy as np

def fit_ols_and_logistic(X_tr, y_tr, z_tr, X_va, y_va, z_va, lr=0.3, steps=250):
    A_tr = np.column_stack([X_tr, np.ones(len(X_tr))])
    A_va = np.column_stack([X_va, np.ones(len(X_va))])
    gram = A_tr.T @ A_tr
    rhs = A_tr.T @ y_tr
    try:
        theta = np.linalg.solve(gram, rhs)
    except np.linalg.LinAlgError:
        reg = np.eye(gram.shape[0]) * 1e-8
        reg[-1, -1] = 0.0
        theta = np.linalg.solve(gram + reg, rhs)
    w_ols, b_ols = theta[:-1], float(theta[-1])
    mse_tr = float(np.mean((A_tr @ theta - y_tr) ** 2))
    mse_va = float(np.mean((A_va @ theta - y_va) ** 2))

    def stable_bce(logits, targets):
        return float(np.mean(np.maximum(logits, 0.0) - logits * targets + np.log1p(np.exp(-np.abs(logits)))))

    def sigmoid(t):
        return np.where(t >= 0, 1.0 / (1.0 + np.exp(-t)), np.exp(t) / (1.0 + np.exp(t)))

    w_log = np.zeros(X_tr.shape[1], dtype=float)
    b_log = 0.0
    for _ in range(steps):
        logits = X_tr @ w_log + b_log
        err = sigmoid(logits) - z_tr
        w_log -= lr * (X_tr.T @ err) / len(X_tr)
        b_log -= lr * float(np.mean(err))

    va_logits = X_va @ w_log + b_log
    bce_tr = stable_bce(X_tr @ w_log + b_log, z_tr)
    bce_va = stable_bce(va_logits, z_va)
    acc_va = float(np.mean((va_logits >= 0.0) == (z_va == 1)))
    return {
        "w_ols": w_ols,
        "b_ols": b_ols,
        "mse_tr": mse_tr,
        "mse_va": mse_va,
        "w_log": w_log,
        "b_log": b_log,
        "bce_tr": bce_tr,
        "bce_va": bce_va,
        "acc_va": acc_va,
    }`,
      researchExtension:
        'Add L2 regularization $\\frac{\\lambda}{2}\\|w\\|^2$ to both objectives (keeping bias $b$ unpenalized) and plot validation MSE/BCE across $\\lambda \\in \\{0, 10^{-3}, 10^{-2}, 10^{-1}, 1\\}$ when $N_{\\text{train}}$ drops from 84 to 12.',
    },
  },

  // =========================================================================
  // MODULE 0.2: CLASSICAL MODEL FAMILIES & UNSUPERVISED STRUCTURE
  // =========================================================================
  {
    id: 'm0-2',
    stageId: 'stage-0',
    order: '0.2',
    slug: 'classical-models-unsupervised',
    title: 'Classical Model Families & Unsupervised Structure',
    subtitle: 'Compare KNN, Linear SVM, and Decision Trees on the same 2D plane, then discover structure with K-means and PCA.',
    estimatedTime: '55 min',
    status: 'live',
    prerequisites: ['m0-1'],
    keyQuestions: [
      'How do geometric assumptions separate KNN, Linear SVM, and axis-aligned Decision Trees on concentric rings?',
      'Why does Lloyd K-means never increase within-cluster sum of squares (WCSS), yet still depend on initialization?',
      'Why does PCA rank-1 reconstruction MSE match the discarded covariance eigenvalue $\\lambda_2$ exactly?',
    ],
    justInTimeMath: [
      'Hinge objective: $\\mathcal{L} = \\frac{1}{N}\\sum \\max(0, 1 - y_i(w^\\top x_i + b)) + \\frac{\\lambda}{2}\\|w\\|^2$ with $y_i \\in \\{-1, +1\\}$',
      'Gini impurity: $G(p) = 2p(1 - p)$ minimizing weighted child impurity',
      'SVD PCA: $X_c = U\\Sigma V^\\top \\implies \\lambda_j = \\sigma_j^2 / N$, rank-1 MSE $= \\lambda_2$',
    ],
    keyConcepts: [
      {
        id: 'c-s0-knn',
        term: 'k-Nearest Neighbors (KNN)',
        zhTerm: 'k 近邻算法',
        zhNote: '非参数局部投票器；k 小时方差大，k 大时边界平滑。',
        oneLiner: 'Predicts by majority vote of the $k$ closest stored training samples in feature space.',
        explanation:
          'KNN stores the training set instead of fitting global weights. That lets it bend effortlessly around concentric rings or multi-cluster islands, but its query cost grows with $N$ and Euclidean distance degrades sharply in high dimensions where pairwise distances concentrate.',
        whyItMatters:
          'Nearest-neighbor retrieval survives today inside RAG vector stores, kNN-LM, and embedding similarity search.',
      },
      {
        id: 'c-s0-svm',
        term: 'Linear SVM (Hinge Margin)',
        zhTerm: '线性支持向量机与合页损失',
        zhNote: '最大化分类间隔，只对间隔不足 1 的样本产生梯度。',
        oneLiner: 'Separates classes with a hyperplane maximizing geometric margin $1/\\|w\\|$ by minimizing hinge loss plus L2 weight decay.',
        explanation:
          'Unlike logistic regression, which keeps pushing correctly classified points gently forever, hinge loss $\\max(0, 1 - y_i(w^\\top x_i + b))$ hits zero identically once a point lies past the margin boundary. Only margin-violating points contribute subgradients.',
        whyItMatters:
          'Max-margin geometry explains why L2 regularization controls capacity and motivates modern margin analyses of neural nets.',
      },
      {
        id: 'c-s0-kmeans',
        term: 'K-means Clustering (WCSS)',
        zhTerm: 'K 均值聚类与簇内平方和',
        zhNote: '交替执行最近质心指派与均值更新，WCSS 单调不增但可能陷入局部最优。',
        oneLiner: 'Alternates nearest-centroid assignment and cluster-mean updates to monotonically lower within-cluster sum of squares.',
        explanation:
          'Both steps reduce the exact same squared-distance energy: assignment picks the closer centroid for every point, and the sample mean uniquely minimizes squared distance inside each cluster. Because the objective is non-convex, different seeds can settle in different local minima.',
        whyItMatters:
          'Vector quantization, token codebooks (VQ-VAE), and dataset deduplication all build directly on K-means.',
      },
      {
        id: 'c-s0-pca',
        term: 'PCA via Covariance SVD',
        zhTerm: '基于 SVD 的主成分分析',
        zhNote: '中心化后做奇异值分解，丢弃次主成分的重建均方误差恰好等于 λ₂。',
        oneLiner: 'Finds orthogonal unit axes maximizing projected variance and minimizing squared reconstruction error.',
        explanation:
          'Centering $X_c = X - \\bar{x}$ and taking the SVD $X_c = U\\Sigma V^\\top$ gives the exact covariance eigenvectors in rows of $V^\\top$ and population eigenvalues $\\lambda_j = \\sigma_j^2 / N$. Dropping the second axis yields rank-1 reconstruction MSE equal to $\\lambda_2$.',
        whyItMatters:
          'SVD low-rank structure underpins LoRA adapters, KV-cache compression, and diagnosing anisotropy in embedding spaces.',
      },
    ],
    resources: [
      {
        id: 'r-0-2-cs229-un',
        kind: 'book',
        title: 'Stanford CS229 Notes: Support Vector Machines, K-means & PCA',
        author: 'Andrew Ng & Tengyu Ma',
        duration: '30 min',
        url: 'https://cs229.stanford.edu/main_notes.pdf',
        why: 'Tight derivations of hinge margin duality, monotonic K-means distortion, and PCA variance maximization.',
        exactLocation: 'SVMs, Unsupervised Learning (K-means), and Principal Components Analysis',
        excerpt: {
          quote:
            'Each K-means assignment and centroid recomputation step never increases the distortion objective, guaranteeing termination at a local minimum.',
          sourceLabel: 'Paraphrased summary of CS229 Notes (K-means convergence)',
          figureId: 'stage0-families-pca',
          figureCaption:
            'Three geometric lenses on the same 2D sensor plane: max-margin SVM boundary, monotonic K-means clustering, and orthogonal PCA projection.',
          provenance: 'schematic',
          provenanceNote: 'Schematic visual; exact WCSS and eigenvalue ratios are computed live in the lab.',
        },
      },
      {
        id: 'r-0-2-statquest-pca',
        kind: 'video',
        title: 'StatQuest: Principal Component Analysis (PCA), Step-by-Step',
        author: 'Josh Starmer',
        duration: '21 min',
        url: 'https://www.youtube.com/watch?v=FgakZw6K1QQ',
        why: 'Crystal-clear geometric intuition connecting centered scatter, best-fit lines, and explained variance ratios.',
        exactLocation: '02:00 – 16:00 (orthogonal projection and eigenvalues)',
      },
      {
        id: 'r-0-2-numpy-svd',
        kind: 'interactive',
        title: 'NumPy Reference: numpy.linalg.svd',
        author: 'NumPy Developers',
        duration: '10 min',
        url: 'https://numpy.org/doc/stable/reference/generated/numpy.linalg.svd.html',
        why: 'Authoritative shape and sign conventions for computing PCA cleanly without forming $X_c^\\top X_c$ explicitly.',
        exactLocation: 'full_matrices=False and singular value ordering',
      },
    ],
    masteryCriteria: {
      explain: 'Contrast how KNN, Linear SVM, and Decision Trees carve decision boundaries on concentric rings, and prove in two lines why PCA drops the smallest eigenvalue to minimize reconstruction MSE.',
      implement: 'Implement vectorized NumPy Lloyd K-means (preserving empty centroids safely) and PCA via `np.linalg.svd(Xc, full_matrices=False)` without explicitly inverting matrices.',
      verify: 'Pass `lab-0-2` assertions verifying WCSS is strictly non-increasing, explained variance ratios sum to `1.0`, and `recon_mse == eigvals[1]` to `< 1e-9`.',
    },
    transferExercise: {
      title: 'Feature Scaling Impact on Distance & PCA',
      prompt:
        'Suppose sensor reading $x_1$ is converted from meters to millimeters (multiplied by $1000$) while $x_2$ stays in meters. Predict quantitatively what happens to (a) KNN neighbor rankings, (b) PCA explained variance ratio `evr[0]`, and (c) an unregularized axis-aligned Decision Tree. Then specify the exact preprocessing step to prevent this bug without leaking validation statistics.',
      hints: [
        'Compare squared distance $(1000\\Delta x_1)^2 + (\\Delta x_2)^2$ against the original scale.',
        'Check how scaling column 0 multiplies its covariance diagonal entry by $10^6$.',
        'Ask whether a threshold split $x_1 \\le t$ changes ordering when $x_1$ is multiplied by a positive constant.',
      ],
      verificationChecklist: [
        'Note KNN effectively ignores $x_2$ because $x_1$ dominates Euclidean distance.',
        'Note PCA aligns PC1 nearly 100% along $x_1$ (`evr[0] ≈ 1.0`), turning PCA into a unit-scale artifact.',
        'Note axis-aligned Decision Trees are invariant to strictly monotone per-feature rescaling.',
        'Fit standardization mean/std strictly on the training split, then transform validation using those saved constants.',
      ],
      referenceOutline:
        'Multiplying $x_1$ by $1000$ scales its variance by $10^6$. Both Euclidean KNN distances and PCA covariance become completely dominated by $x_1$, collapsing PCA onto the $x_1$ axis and effectively dropping $x_2$ from neighbor searches. Axis-aligned Decision Trees remain unchanged because threshold comparisons are invariant to positive scaling. Fix the bug by computing $\\mu_{\\text{tr}}, \\sigma_{\\text{tr}}$ strictly on `X_tr` and applying $(X - \\mu_{\\text{tr}})/\\sigma_{\\text{tr}}$ to both train and validation splits.',
    },
    codeExercise: {
      id: 'lab-0-2',
      title: 'Vectorized K-means & SVD PCA Verification in NumPy',
      goal: 'Implement Lloyd K-means using NumPy broadcasting and exact PCA via SVD, confirming monotonic WCSS and exact reconstruction error identity.',
      estimatedMinutes: 20,
      difficulty: 'Foundational',
      problemStatement: [
        'Given 90 unlabeled 2D sensor points drawn from three operating clusters, implement `kmeans_and_pca(X, k=3, iters=10, seed=7)` without inner Python loops over samples.',
        'Confirm two exact mathematical invariants: within-cluster sum of squares (WCSS) never increases across Lloyd iterations, and rank-1 centered PCA reconstruction MSE equals the discarded eigenvalue $\\lambda_2$.',
      ],
      mathSpec: [
        '\\text{WCSS}^{(t)} = \\sum_{i=1}^N \\min_{c \\in \\{1,\\dots,K\\}} \\|x_i - \\mu_c^{(t)}\\|_2^2',
        'X_c = U\\Sigma V^\\top, \\quad \\lambda_j = \\frac{\\sigma_j^2}{N}, \\quad \\text{EVR}_j = \\frac{\\lambda_j}{\\sum_m \\lambda_m}',
        '\\frac{1}{N}\\|X_c - (X_c v_1) v_1^\\top\\|_F^2 = \\lambda_2',
      ],
      functionSpec: {
        signature: 'kmeans_and_pca(X, k=3, iters=10, seed=7) -> tuple',
        parameters: [
          { name: 'X', type: 'np.ndarray', description: 'Unlabeled 2D array of shape `(N, 2)`.' },
          { name: 'k', type: 'int', description: 'Number of cluster centroids.' },
          { name: 'iters', type: 'int', description: 'Number of Lloyd assignment + update iterations.' },
          { name: 'seed', type: 'int', description: 'Seed for `np.random.default_rng(seed)` centroid initialization.' },
        ],
        returns: 'Tuple `(centroids, labels, wcss_hist, evr, recon_mse, eigvals)`.',
      },
      requirements: [
        'Initialize centroids by sampling `k` distinct rows with `rng.choice(len(X), size=k, replace=False)`.',
        'Compute pairwise squared distances via broadcasting: `X[:, None, :] - centroids[None, :, :]`.',
        'Guard centroid updates with `if np.any(mask):` so empty clusters do not produce NaNs or break monotonicity.',
        'Compute PCA on centered `Xc` using `np.linalg.svd(Xc, full_matrices=False)` with population divisor `len(X)`.',
      ],
      edgeCases: [
        'If a cluster receives zero points on an iteration, keep its previous centroid coordinate unchanged.',
        'Ensure `recon_mse` divides total squared residual norm by `len(X)` (mean per sample, matching `s**2 / len(X)`).',
      ],
      starterCode: `import numpy as np

def kmeans_and_pca(X, k=3, iters=10, seed=7):
    rng = np.random.default_rng(seed)
    idx = rng.choice(len(X), size=k, replace=False)
    centroids = X[idx].copy()
    wcss_hist = []

    for _ in range(iters):
        # TODO 1: broadcast pairwise squared distances (N, k)
        # TODO 2: assign nearest labels, append WCSS to wcss_hist,
        #         and update non-empty centroids to their cluster mean.
        raise NotImplementedError

    # TODO 3: center X -> Xc, run np.linalg.svd(Xc, full_matrices=False),
    #         compute eigvals = s**2 / len(X), evr, and rank-1 recon_mse.
    return centroids, labels, wcss_hist, evr, recon_mse, eigvals`,
      sampleIO: {
        input: '3 synthetic Gaussian clusters (30 points each), seed=12, k=3, iters=10, init_seed=7',
        expectedOutput: `WCSS start=111.41, end=12.52, non_increasing=True
PCA evr=(0.7377, 0.2623), sum=1.0000, recon_mse=0.4852, lam2=0.4852
PASS: Lab 0.2 verified`,
      },
      assertions: `rng2 = np.random.default_rng(12)
c0 = rng2.normal([-1.2, -0.8], 0.28, size=(30, 2))
c1 = rng2.normal([1.1, 0.9], 0.28, size=(30, 2))
c2 = rng2.normal([0.9, -1.0], 0.28, size=(30, 2))
X2 = np.vstack([c0, c1, c2])
_, _, wcss_hist, evr, recon_mse, eigvals = kmeans_and_pca(X2, k=3, iters=10, seed=7)
print(f"WCSS start={wcss_hist[0]:.2f}, end={wcss_hist[-1]:.2f}, non_increasing={all(wcss_hist[i+1] <= wcss_hist[i] + 1e-9 for i in range(len(wcss_hist)-1))}")
print(f"PCA evr=({evr[0]:.4f}, {evr[1]:.4f}), sum={evr.sum():.4f}, recon_mse={recon_mse:.4f}, lam2={eigvals[1]:.4f}")
assert all(wcss_hist[i+1] <= wcss_hist[i] + 1e-9 for i in range(len(wcss_hist)-1))
assert wcss_hist[-1] < wcss_hist[0]
assert abs(evr.sum() - 1.0) < 1e-9 and abs(recon_mse - eigvals[1]) < 1e-9
print("PASS: Lab 0.2 verified")`,
      referenceSolution: `import numpy as np

def kmeans_and_pca(X, k=3, iters=10, seed=7):
    rng = np.random.default_rng(seed)
    idx = rng.choice(len(X), size=k, replace=False)
    centroids = X[idx].copy()
    wcss_hist = []
    for _ in range(iters):
        dists = np.sum((X[:, None, :] - centroids[None, :, :]) ** 2, axis=2)
        labels = np.argmin(dists, axis=1)
        wcss_hist.append(float(np.sum(dists[np.arange(len(X)), labels])))
        for c in range(k):
            mask = labels == c
            if np.any(mask):
                centroids[c] = X[mask].mean(axis=0)
    Xc = X - X.mean(axis=0, keepdims=True)
    _, s, vt = np.linalg.svd(Xc, full_matrices=False)
    eigvals = (s ** 2) / len(X)
    evr = eigvals / np.sum(eigvals)
    recon = (Xc @ vt[0:1].T) @ vt[0:1]
    recon_mse = float(np.mean(np.sum((Xc - recon) ** 2, axis=1)))
    return centroids, labels, wcss_hist, evr, recon_mse, eigvals`,
      researchExtension:
        'Implement K-means++ initialization (sampling each next centroid with probability proportional to $D(x)^2$) and compare final WCSS distributions across 20 random seeds.',
    },
  },

  // =========================================================================
  // MODULE 0.3: NUMPY VECTORIZATION & MINIMAL PYTORCH LOOP
  // =========================================================================
  {
    id: 'm0-3',
    stageId: 'stage-0',
    order: '0.3',
    slug: 'numpy-vectorization-pytorch-loop',
    title: 'NumPy Vectorization & Minimal PyTorch Training Loop',
    subtitle: 'Map C++ row-major memory and cache locality onto NumPy strides, broadcasting, and the 5-step PyTorch loop.',
    estimatedTime: '55 min',
    status: 'live',
    prerequisites: ['m0-1'],
    keyQuestions: [
      'How do NumPy shape/stride views mirror C++ pointer arithmetic over contiguous row-major buffers?',
      'Why does omitting `zero_grad()` silently corrupt gradients across mini-batches?',
      'When do you switch to `model.eval()` and `torch.no_grad()` during validation?',
    ],
    justInTimeMath: [
      'Row-major offset for shape $(R, C)$: $\\text{ptr} + (r \\cdot s_0 + c \\cdot s_1)$ bytes',
      'Stable log-sum-exp: $\\log\\sum e^{z_i} = m + \\log\\sum e^{z_i - m}, \\quad m = \\max_i z_i$',
      '2-layer MLP backward pass: $g_{W_2} = H^\\top \\delta_z$, $\\delta_h = (\\delta_z W_2^\\top) \\odot (1 - H^2)$, $g_{W_1} = X^\\top \\delta_h$',
    ],
    keyConcepts: [
      {
        id: 'c-s0-strides',
        term: 'Strides, Views & Copies',
        zhTerm: '步长、视图与拷贝',
        zhNote: '转置与切片通常只修改 stride 元数据，O(1) 零拷贝；不连续视图再送入 BLAS 可能触发隐式复制。',
        oneLiner: 'An ndarray wraps a flat contiguous memory buffer plus `(shape, strides)` metadata, just like a C++ 2D span.',
        explanation:
          'If you come from competitive C++, picture `std::vector<double>` paired with a tiny header recording byte jumps per axis. Operations like `A.T` or `A[:, ::2]` return zero-copy views by swapping or scaling strides. Understanding when you hold a view versus an allocating copy prevents subtle mutation bugs and cache misses.',
        whyItMatters:
          'PyTorch tensors share this exact stride abstraction, explaining `.contiguous()`, `.view()`, and why fused attention kernels care about memory layout.',
      },
      {
        id: 'c-s0-broadcast',
        term: 'Broadcasting & BLAS Vectorization',
        zhTerm: '广播机制与向量化',
        zhNote: '用矩阵乘法 @ 和 broadcasting 替代 Python 双层 for 循环，把内层算子下沉到 C/BLAS。',
        oneLiner: 'Replaces slow interpreted Python loops with right-aligned virtual dimension expansion executed in C/BLAS kernels.',
        explanation:
          'Adding a bias vector `b (H,)` to batch activations `xb @ W1 (B, H)` stretches `b` conceptually across `B` rows without allocating extra memory. Pushing loops out of CPython into `@`, `sum(axis=...)`, and reductions cuts runtime by 50x to 500x while keeping code mathematically readable.',
        whyItMatters:
          'Every Transformer layer, batch norm, and pairwise distance kernel relies on exact shape alignment and broadcasted ops.',
      },
      {
        id: 'c-s0-lse',
        term: 'Log-Sum-Exp Stability',
        zhTerm: 'Log-Sum-Exp 数值稳定技巧',
        zhNote: '先减去最大值 m 再做 exp，防止 float32/float64 上溢成 inf 或下溢成 0。',
        oneLiner: 'Shifting logits by $m = \\max_i z_i$ before exponentiation prevents floating-point overflow without changing the math.',
        explanation:
          'Computing `np.log(np.sum(np.exp(z)))` overflows `float64` at $z_i > 709$ (and `float32` at $z_i > 88$). Subtracting $m = \\max_i z_i$ guarantees every exponent satisfies $e^{z_i - m} \\in (0, 1]$ with at least one term equal to $1$, eliminating both overflow and underflow to zero.',
        whyItMatters:
          'Softmax, BCEWithLogitsLoss, and FlashAttention online rescaling all rest on this exact identity.',
      },
      {
        id: 'c-s0-loop5',
        term: '5-Step PyTorch Training Loop',
        zhTerm: 'PyTorch 五步训练循环',
        zhNote: 'forward → loss → zero_grad → backward → step；评估时切换到 eval() 与 no_grad()。',
        oneLiner: 'Every gradient step executes: forward, loss, zero_grad, backward, step, while evaluation disables tracking via `model.eval()` and `torch.no_grad()`.',
        explanation:
          'PyTorch accumulates gradients by default (`p.grad += new_grad`), which helps gradient accumulation across micro-batches but silently corrupts updates if you forget `zero_grad()`. Wrapping validation inside `with torch.no_grad():` skips storing intermediate activations and drops memory and latency immediately.',
        whyItMatters:
          'Before scaling up to DDP, mixed precision, or RL rollouts, this five-line rhythm is the invariant backbone of every deep learning codebase.',
      },
    ],
    resources: [
      {
        id: 'r-0-3-pytorch',
        kind: 'interactive',
        title: 'PyTorch Official Tutorial: Optimizing Model Parameters',
        author: 'PyTorch Documentation',
        duration: '20 min',
        url: 'https://pytorch.org/tutorials/beginner/basics/optimization_tutorial.html',
        why: 'Authoritative walkthrough of the canonical 5-step training loop, `model.train()`/`model.eval()`, and `torch.no_grad()`.',
        exactLocation: 'Full Implementation (train_loop and test_loop)',
        excerpt: {
          quote:
            'Reset gradients before each backward pass, propagate loss gradients with backward(), then adjust parameters with optimizer.step().',
          sourceLabel: 'Paraphrased summary of PyTorch Optimization Tutorial',
          figureId: 'stage0-pytorch-loop',
          figureCaption:
            'Row-major memory strides powering zero-copy views alongside the canonical 5-step training loop cycle.',
          provenance: 'schematic',
          provenanceNote: 'Schematic memory and control-flow diagram; interactive MLP loss curve uses deterministic TypeScript math.',
        },
      },
      {
        id: 'r-0-3-numpy-bc',
        kind: 'book',
        title: 'NumPy Documentation: Broadcasting Rules',
        author: 'NumPy Developers',
        duration: '12 min',
        url: 'https://numpy.org/doc/stable/user/basics.broadcasting.html',
        why: 'Concise specification of right-aligned shape compatibility and view semantics for C/C++ engineers learning NumPy.',
        exactLocation: 'General Broadcasting Rules & Practical Examples',
      },
      {
        id: 'r-0-3-3b1b-backprop',
        kind: 'video',
        title: '3Blue1Brown: Backpropagation Calculus',
        author: 'Grant Sanderson',
        duration: '10 min',
        url: 'https://www.youtube.com/watch?v=tIeHLnjs5U8',
        why: 'Connects scalar chain rule cleanly to the vectorized matrix gradients `gW2`, `dh`, and `gW1` you code in Lab 0.3.',
        exactLocation: 'Full video (chain rule through hidden layer)',
      },
    ],
    masteryCriteria: {
      explain: 'Predict output shapes and view-vs-copy behavior for broadcasting and transposes, explain why `zero_grad()` is mandatory, and justify `log-sum-exp` shift subtraction.',
      implement: 'Write a loop-free vectorized 2-layer `tanh` MLP mini-batch trainer in pure NumPy executing all 5 canonical steps explicitly.',
      verify: 'Pass `lab-0-3` assertions confirming the 2-layer MLP separates non-linear concentric rings with `end_loss < init_loss * 0.35` and `train_acc >= 0.95`.',
    },
    transferExercise: {
      title: 'Gradient Accumulation & Bug Diagnosis',
      prompt:
        'A teammate wants an effective batch size of `128`, but only `32` samples fit in memory at once. Write down how you modify the 5-step PyTorch loop (using 4 micro-batches of size 32) so the parameter update matches a true batch of `128` mathematically. Then describe the exact bug that appears if you forget to divide `loss` by `4`, or forget to zero gradients after the 4th micro-batch.',
      hints: [
        'Because `criterion` takes the mean over 32 samples, summing 4 unscaled micro-batch gradients multiplies the true gradient magnitude by what factor?',
        'Notice that PyTorch’s default `+=` gradient behavior becomes a feature when you move `zero_grad()` outside the micro-batch loop.',
      ],
      verificationChecklist: [
        'Call `optimizer.zero_grad(set_to_none=True)` once before the 4 micro-batches.',
        'Compute `scaled_loss = loss / 4` before `scaled_loss.backward()` on each micro-batch.',
        'Call `optimizer.step()` once after all 4 micro-batches finish.',
        'Identify that omitting `/ 4` scales the effective learning rate by `4x`, while omitting `zero_grad()` turns SGD into an unbounded sum of stale past gradients.',
      ],
      referenceOutline:
        'Move `optimizer.zero_grad(set_to_none=True)` before a loop of 4 micro-batches of size 32. Inside the loop run forward, compute `loss = criterion(logits, yb) / 4`, and call `loss.backward()` so the mean gradients accumulate cleanly to the exact 128-sample mean gradient. After the 4th micro-batch, run `optimizer.step()` once. Skipping `/ 4` inflates gradients by `4x` (destabilizing step size); skipping `zero_grad()` accumulates gradients indefinitely across steps, adding momentum noise from old weights and quickly diverging.',
    },
    codeExercise: {
      id: 'lab-0-3',
      title: 'Vectorized 2-Layer MLP 5-Step Training Loop in NumPy',
      goal: 'Train a vectorized `2 -> 8 -> 1` tanh MLP on concentric rings in pure NumPy mirroring the exact 5-step PyTorch loop.',
      estimatedMinutes: 20,
      difficulty: 'Foundational',
      problemStatement: [
        'On the concentric 2D sensor rings (where every linear classifier fails), build a 2-layer `tanh` neural network (`W1: (2, 8)`, `b1: (8,)`, `W2: (8, 1)`, `b2: (1,)`) in pure NumPy without any PyTorch dependency.',
        'Structure every mini-batch iteration explicitly as the 5 canonical phases (`forward`, `loss`, `zero_grad`, `backward`, `step`) and verify that vectorized chain rule drops BCE loss dramatically below random chance.',
      ],
      mathSpec: [
        'H = \\tanh(X_b W_1 + b_1), \\quad t = H W_2 + b_2',
        '\\delta_t = \\frac{\\sigma(t) - y_b}{B}, \\quad g_{W_2} = H^\\top \\delta_t, \\quad g_{b_2} = \\sum_i \\delta_{t,i}',
        '\\delta_H = (\\delta_t W_2^\\top) \\odot (1 - H^2), \\quad g_{W_1} = X_b^\\top \\delta_H, \\quad g_{b_1} = \\sum_i \\delta_{H,i}',
      ],
      functionSpec: {
        signature: 'mlp_train_numpy(X, z, hidden=8, lr=0.35, steps=160, batch_size=32, seed=7) -> tuple[float, float, float]',
        parameters: [
          { name: 'X', type: 'np.ndarray', description: '2D ring coordinates of shape `(N, 2)`.' },
          { name: 'z', type: 'np.ndarray', description: 'Binary ring labels `{0.0, 1.0}` of shape `(N,)`.' },
          { name: 'hidden', type: 'int', description: 'Hidden layer width (default `8`).' },
          { name: 'lr, steps, batch_size, seed', type: 'float, int, int, int', description: 'SGD learning rate, iterations, mini-batch size, and PRNG seed.' },
        ],
        returns: 'Tuple `(init_loss, final_loss, acc)` computed over the full dataset before and after training.',
      },
      requirements: [
        'Initialize `W1 ~ N(0, 1.1)` of shape `(2, hidden)`, `W2 ~ N(0, 0.7)` of shape `(hidden, 1)`, biases to zero.',
        'Sample mini-batch indices via `rng.integers(0, len(X), size=batch_size)` each step.',
        'Use zero Python loops over samples inside the training step: express forward and backward passes purely with `@` and broadcasting.',
        'Use numerically stable sigmoid and `log1p(exp(-|logits|))` BCE loss.',
      ],
      edgeCases: [
        'Keep `y = z.reshape(-1, 1)` so `(probs - yb)` keeps shape `(batch_size, 1)` and never silently broadcasts into `(batch_size, batch_size)`!',
        'Verify `dh` multiplies elementwise by `(1.0 - h ** 2)` (the exact derivative of `tanh`).',
      ],
      starterCode: `import numpy as np

def mlp_train_numpy(X, z, hidden=8, lr=0.35, steps=160, batch_size=32, seed=7):
    rng = np.random.default_rng(seed)
    W1 = rng.normal(0.0, 1.1, size=(X.shape[1], hidden))
    b1 = np.zeros(hidden)
    W2 = rng.normal(0.0, 0.7, size=(hidden, 1))
    b2 = np.zeros(1)
    y = z.reshape(-1, 1)

    def sigmoid(t):
        return np.where(t >= 0, 1.0 / (1.0 + np.exp(-t)), np.exp(t) / (1.0 + np.exp(t)))

    def loss_fn(logits, targets):
        return float(np.mean(np.maximum(logits, 0.0) - logits * targets + np.log1p(np.exp(-np.abs(logits)))))

    init_loss = loss_fn(np.tanh(X @ W1 + b1) @ W2 + b2, y)

    for _ in range(steps):
        idx = rng.integers(0, len(X), size=batch_size)
        xb, yb = X[idx], y[idx]
        # TODO 1 (forward): compute h = tanh(xb @ W1 + b1) and logits = h @ W2 + b2
        # TODO 2 (loss + zero_grad): dlogits = (sigmoid(logits) - yb) / batch_size
        # TODO 3 (backward): compute gW2, gb2, dh, gW1, gb1 via matrix products
        # TODO 4 (step): update W2, b2, W1, b1 with -= lr * grad
        raise NotImplementedError

    final_logits = np.tanh(X @ W1 + b1) @ W2 + b2
    final_loss = loss_fn(final_logits, y)
    acc = float(np.mean((final_logits >= 0.0) == (y == 1)))
    return init_loss, final_loss, acc`,
      sampleIO: {
        input: '120 concentric ring points (seed=7), hidden=8, lr=0.35, steps=160, batch_size=32',
        expectedOutput: `MLP init_loss=0.9212, end_loss=0.1954, train_acc=0.967
PASS: Lab 0.3 verified`,
      },
      assertions: `rng3 = np.random.default_rng(7)
theta = rng3.uniform(0.0, 2.0 * np.pi, size=120)
inner = (np.arange(120) % 2 == 0).astype(float)
r = np.where(inner == 1, 0.58, 1.48) + rng3.normal(0.0, 0.12, size=120)
X3 = np.column_stack([r * np.cos(theta), r * np.sin(theta)])
init_l, end_l, acc3 = mlp_train_numpy(X3, inner)
print(f"MLP init_loss={init_l:.4f}, end_loss={end_l:.4f}, train_acc={acc3:.3f}")
assert end_l < init_l * 0.35 and acc3 >= 0.95
print("PASS: Lab 0.3 verified")`,
      referenceSolution: `import numpy as np

def mlp_train_numpy(X, z, hidden=8, lr=0.35, steps=160, batch_size=32, seed=7):
    rng = np.random.default_rng(seed)
    W1 = rng.normal(0.0, 1.1, size=(X.shape[1], hidden))
    b1 = np.zeros(hidden)
    W2 = rng.normal(0.0, 0.7, size=(hidden, 1))
    b2 = np.zeros(1)
    y = z.reshape(-1, 1)

    def sigmoid(t):
        return np.where(t >= 0, 1.0 / (1.0 + np.exp(-t)), np.exp(t) / (1.0 + np.exp(t)))

    def loss_fn(logits, targets):
        return float(np.mean(np.maximum(logits, 0.0) - logits * targets + np.log1p(np.exp(-np.abs(logits)))))

    init_loss = loss_fn(np.tanh(X @ W1 + b1) @ W2 + b2, y)
    for _ in range(steps):
        idx = rng.integers(0, len(X), size=batch_size)
        xb, yb = X[idx], y[idx]
        # 1. forward
        h = np.tanh(xb @ W1 + b1)
        logits = h @ W2 + b2
        # 2. loss (computed implicitly via numerically stable BCE)
        # 3. zero_grad (fresh gradient arrays replace old grads)
        probs = sigmoid(logits)
        dlogits = (probs - yb) / batch_size
        # 4. backward
        gW2 = h.T @ dlogits
        gb2 = dlogits.sum(axis=0)
        dh = (dlogits @ W2.T) * (1.0 - h ** 2)
        gW1 = xb.T @ dh
        gb1 = dh.sum(axis=0)
        # 5. step
        W2 -= lr * gW2
        b2 -= lr * gb2
        W1 -= lr * gW1
        b1 -= lr * gb1

    final_logits = np.tanh(X @ W1 + b1) @ W2 + b2
    final_loss = loss_fn(final_logits, y)
    acc = float(np.mean((final_logits >= 0.0) == (y == 1)))
    return init_loss, final_loss, acc`,
      researchExtension:
        'Check your analytical gradients `gW1, gW2` against central finite differences `(L(theta + eps) - L(theta - eps)) / (2 * eps)` at `eps = 1e-5` and verify max relative error stays below `1e-7`.',
    },
  },
];
