import type { ModuleOverlayMap, StageZhOverlay } from './overlayTypes';

export const STAGE0_ZH: StageZhOverlay = {
  title: '从数据到学习',
  duration: '1–2 周',
  summary:
    '在同一份统一的二维传感器数据集上，将特征表示、目标函数、参数拟合、验证集划分、经典模型族与向量化 NumPy/PyTorch 训练循环完整串联。',
};

export const STAGE0_MODULES_ZH: ModuleOverlayMap = {
  // =========================================================================
  // MODULE 0.1: DATA, OBJECTIVES, LINEAR & LOGISTIC MODELS
  // =========================================================================
  'm0-1': {
    title: '数据、特征、线性与逻辑回归模型',
    subtitle: '以同一份二维传感器数据集串联特征、MLE 目标函数、参数拟合、预测与验证。',
    estimatedTime: '50 分钟',
    keyQuestions: [
      '高斯噪声与伯努利噪声假设如何分别推导出 MSE 与精确交叉熵？',
      '为什么最小二乘（OLS）存在闭式解，而逻辑回归必须使用梯度下降？',
      '为什么泛化能力必须在留出的验证集上评估，而不是看训练残差？',
    ],
    justInTimeMath: [
      '含截距列的设计矩阵：$A = [X, \\mathbf{1}] \\in \\mathbb{R}^{N \\times (d+1)}$',
      '正规方程：$(A^\\top A)\\,\\theta = A^\\top y$（矩阵奇异时仅在特征对角线上加入岭抖动）',
      '精确二元交叉熵：$\\mathcal{L} = -\\frac{1}{N}\\sum \\log p_{\\text{true}}$，数值稳定写法为 $\\max(t, 0) - tz + \\log(1 + e^{-|t|})$',
    ],
    concepts: {
      'c-s0-pipeline': {
        term: '监督学习流程',
        oneLiner: '数据 $(x_i, y_i)$ 输入模型族，目标函数衡量误差，优化器拟合参数，留出划分检验泛化。',
        explanation:
          '可以把训练模型类比为标定数值求解器：先固定输入表示（两个传感器读数 $x_1, x_2$），选定标量误差打分（损失函数），在 70% 训练集上拟合权重 $(w, b)$ 以最小化该得分，最后在未见过的 30% 验证集上度量样本外误差。',
        whyItMatters:
          '本图谱后续几乎所有架构——从 MLP 到 Transformer——都沿用完全相同的五段式契约，只是替换了表示方式与目标函数。',
      },
      'c-s0-mse-mle': {
        term: '高斯最大似然与均方误差（MSE）',
        oneLiner: '假设加性高斯噪声 $y_i = w^\\top x_i + b + \\varepsilon_i$ 时，最大似然估计（MLE）直接等价于最小化均方误差。',
        explanation:
          '高斯概率密度包含因子 $\\exp\\bigl(-\\frac{(y - \\hat{y})^2}{2\\sigma^2}\\bigr)$，取负对数后，独立样本的连乘转化为平方残差之和。对该凸二次函数关于 $\\theta = [w; b]$ 求导置零，即得线性正规方程 $(A^\\top A)\\theta = A^\\top y$。',
        whyItMatters:
          '理解 MLE 能直接解释为什么平方误差对重尾离群点敏感，并明确切换到 L1 或 Huber 损失时究竟改变了哪条分布假设。',
      },
      'c-s0-bce-mle': {
        term: '伯努利最大似然与交叉熵（BCE）',
        oneLiner: '对于二元标签 $z_i \\in \\{0, 1\\}$ 与预测概率 $p_i = \\sigma(t_i)$，负对数似然即为 $-\\log p_{\\text{true}}$。',
        explanation:
          '逻辑回归将线性 logit $t_i = w^\\top x_i + b$ 经 sigmoid 函数 $\\sigma(t) = 1/(1 + e^{-t})$ 映射为 $P(z_i = 1 \\mid x_i)$。直接基于 logit 用 $\\max(t, 0) - tz + \\log(1 + e^{-|t|})$ 计算 $-\\log p_{\\text{true}}$，可避免浮点溢出与 $\\log(0)$ NaN，同时保持目标函数严格凸。',
        whyItMatters:
          '语言模型预训练使用的多类 softmax 交叉熵，正是这一伯努利对数似然公式在类别分布上的直接推广。',
      },
      'c-s0-split': {
        term: '训练集与验证集划分',
        oneLiner: '在参数拟合过程中未曾见过的数据上评估，才能区分真实规律捕获与噪声死记。',
        explanation:
          '由于每个有限样本都混有随机测量噪声 $\\varepsilon_i$，训练损失总是系统性地偏乐观。将 30% 的传感器读数严格封存到拟合结束后再评估，才能无偏地检验预测对新读数的泛化程度。',
        whyItMatters:
          '训练与评估之间的数据泄漏比任何建模 bug 都更快让基准测试结论失效。',
      },
    },
    resources: {
      'r-0-1-cs229': {
        title: 'Stanford CS229 讲义：监督学习',
        duration: '25 分钟',
        why: '严谨并排推导 OLS 正规方程、高斯 MLE 与逻辑回归梯度。',
        exactLocation: 'Part I: Linear Regression & Classification / Logistic Regression',
        quote: '在独立高斯误差假设下，最大化条件似然与最小化最小二乘目标完全等价。',
        sourceLabel: 'CS229 讲义 Part I 内容改写总结',
        figureCaption: 'Stage 0 统一流程示意图：将原始二维传感器读数连接至高斯 MLE（MSE）与伯努利 MLE（精确 BCE）。',
        provenanceNote: '为 Stage 0 重绘的概念示意图；具体数值位于下方交互实验中。',
      },
      'r-0-1-statquest': {
        title: 'StatQuest：逻辑回归细节与最大似然',
        duration: '12 分钟',
        why: '在动手写代码前，用直观可视化串联对数几率、sigmoid 曲线与伯努利最大似然。',
        exactLocation: '完整概览（sigmoid 与对数几率直觉）',
      },
      'r-0-1-udl': {
        title: 'Understanding Deep Learning：第 5 章 损失函数',
        duration: '20 分钟',
        why: '通过直观图形推导，展示每种标准监督损失如何源于对条件输出分布的选择。',
        exactLocation: 'Sections 5.1 – 5.4（最大似然、回归、二分类）',
      },
    },
    codeExercise: {
      title: '用 NumPy 实现 OLS 正规方程与数值稳定逻辑回归',
      goal: '在统一的二维传感器数据集上，分别用闭式 OLS 正规方程拟合连续目标 $y$、用数值稳定梯度下降拟合二元标签 $z$。',
      problemStatement: [
        '给定 120 条合成二维传感器读数 `(x1, x2)` 的 70/30 划分，其中连续目标 $y = 1.4x_1 - 0.8x_2 + 0.3 + \\varepsilon$，二元标签 $z = \\mathbb{1}[1.2x_1 - 0.9x_2 + 0.1 + \\varepsilon > 0]$，请用纯 NumPy 同时实现线性回归与逻辑回归拟合。',
        '请直接基于原始 logit 按 $\\max(t, 0) - tz + \\log(1 + e^{-|t|})$ 计算二元交叉熵，避免 `log(0)` 与 `exp` 上溢。',
      ],
      paramDescriptions: {
        'X_tr, X_va': '训练集与验证集特征数组，形状为 `(N, 2)`。',
        'y_tr, y_va': '连续回归目标数组，形状为 `(N,)`。',
        'z_tr, z_va': '取值位于 `{0.0, 1.0}` 的二元标签数组，形状为 `(N,)`。',
        'lr, steps': '逻辑回归梯度下降的学习率与迭代步数。',
      },
      returns: '返回包含 `w_ols`、`b_ols`、`mse_tr`、`mse_va`、`w_log`、`b_log`、`bce_tr`、`bce_va` 与 `acc_va` 的字典。',
      requirements: [
        '在 `X_tr` 和 `X_va` 末尾拼接全 1 列以表示不做正则化的截距项。',
        '对 Gram 矩阵调用 `np.linalg.solve`；若抛出 `np.linalg.LinAlgError`，仅在特征对角线元素上加 `1e-8`（保持 `reg[-1, -1] = 0.0`）。',
        '实现分段 `sigmoid(t)` 与 `stable_bce(logits, targets)`，不要通过截断概率来凑稳定性。',
        '基于原始 logit 符号 `va_logits >= 0.0` 计算验证集准确率。',
      ],
      edgeCases: [
        '当特征列存在共线性（例如 `x2 = 2 * x1`）时，`LinAlgError` 回退抖动必须保持截距项不受惩罚。',
        '极大正负 logit（如 `±500`）必须产生有限的 BCE 与 sigmoid 输出。',
      ],
      researchExtension:
        '为两个目标函数同时加入 L2 正则化 $\\frac{\\lambda}{2}\\|w\\|^2$（截距 $b$ 不加惩罚），并在 $N_{\\text{train}}$ 从 84 降至 12 时，绘制 $\\lambda \\in \\{0, 10^{-3}, 10^{-2}, 10^{-1}, 1\\}$ 对应的验证集 MSE/BCE 曲线。',
    },
    masteryCriteria: {
      explain: '推导为什么高斯噪声导出 MSE、伯努利标签导出精确 $-\\log p_{\\text{true}}$，并说明奇异正规方程加抖动时为何截距 $b$ 不应被正则化。',
      implement: '用纯 NumPy 实现带“仅特征对角线回退抖动”的 OLS 正规方程，以及数值稳定的全批量逻辑回归梯度下降。',
      verify: '通过 `lab-0-1` 断言：还原的 OLS 斜率在容差内匹配真值、验证集 BCE 足够低，且在 $|t| = 500$ 时仍无 NaN。',
    },
    transferExercise: {
      title: '离群点敏感性与 Huber 损失诊断',
      prompt:
        '假设训练集中有 5% 的传感器读数在目标 $y$ 上出现 $+15$ 的硬件尖峰噪声。推导单个尖峰下 MSE 与 Huber 损失（$\\delta = 1.0$）的梯度行为差异，解释拟合出的 OLS 斜率在未污染验证集上会发生什么变化，并说明如何在不改动验证指标的前提下改造 `fit_ols_and_logistic`。',
      hints: [
        '写出 $|\\hat{y} - y| > \\delta$ 时 MSE 与 Huber 损失关于 $\\hat{y}$ 的偏导 $\\partial L / \\partial \\hat{y}$。',
        '思考单个离群点对正规方程的拉扯力度是随残差幅度二次增长还是线性增长。',
        '注意 Huber 损失依然是凸函数，因此梯度下降可以稳定收敛，但不再拥有闭式矩阵求逆解。',
      ],
      verificationChecklist: [
        '明确指出 MSE 梯度随误差 $e$ 线性无界增长，而 Huber 梯度被截断在 $\\pm \\delta$。',
        '指出验证集 MSE 必须在未污染读数上评估（或同时报告中位绝对误差 MedAE）。',
        '指出将 MSE 替换为 Huber 后闭式正规方程不再适用，需要改用迭代优化。',
      ],
      referenceOutline:
        '设残差 $e = \\hat{y} - y$。MSE 损失为 $\\tfrac{1}{2}e^2$，梯度为 $e$，因此 $+15$ 的尖峰会产生普通单位残差 $15\\times$ 的杠杆拉力，使 $w$ 偏斜并抬高验证 MSE。Huber 损失在 $|e|\\le\\delta$ 时取 $\\tfrac{1}{2}e^2$，在 $|e|>\\delta$ 时取 $\\delta(|e| - \\tfrac{1}{2}\\delta)$，将其梯度幅度钳制在 $\\delta=1.0$。由于它分段光滑且凸，可将正规方程求解替换为使用截断残差梯度的全批量梯度下降（或 IRLS），同时保持验证集原封不动以便公平对比。',
    },
  },

  // =========================================================================
  // MODULE 0.2: CLASSICAL MODEL FAMILIES & UNSUPERVISED STRUCTURE
  // =========================================================================
  'm0-2': {
    title: '经典模型族与无监督结构',
    subtitle: '在同一二维平面上对比 KNN、线性 SVM 与决策树，再用 K-means 与 PCA 发掘潜在结构。',
    estimatedTime: '55 分钟',
    keyQuestions: [
      '在同心圆环数据上，几何假设如何区分 KNN、线性 SVM 与轴对齐决策树？',
      '为什么 Lloyd K-means 永不增大簇内平方和（WCSS），却仍依赖初始质心选择？',
      '为什么 PCA 的秩 1 重建均方误差恰好等于被丢弃的协方差特征值 $\\lambda_2$？',
    ],
    justInTimeMath: [
      '合页损失目标：$\\mathcal{L} = \\frac{1}{N}\\sum \\max(0, 1 - y_i(w^\\top x_i + b)) + \\frac{\\lambda}{2}\\|w\\|^2$，其中 $y_i \\in \\{-1, +1\\}$',
      '基尼不纯度：$G(p) = 2p(1 - p)$，切分时最小化加权子节点不纯度',
      'SVD 实现 PCA：$X_c = U\\Sigma V^\\top \\implies \\lambda_j = \\sigma_j^2 / N$，秩 1 重建 MSE $= \\lambda_2$',
    ],
    concepts: {
      'c-s0-knn': {
        term: 'k 近邻算法（KNN）',
        oneLiner: '根据特征空间中距离最近的 $k$ 个已存储训练样本进行多数投票预测。',
        explanation:
          'KNN 直接存储训练集而不拟合全局权重。这使它能轻松绕着同心圆环或多簇孤岛弯曲出决策边界，但查询开销随 $N$ 线性增长，且在高维空间中两两距离集中化会导致欧氏距离急剧退化。',
        whyItMatters:
          '近邻检索至今仍广泛存在于 RAG 向量数据库、kNN-LM 与嵌入相似度搜索之中。',
      },
      'c-s0-svm': {
        term: '线性支持向量机（合页间隔）',
        oneLiner: '通过最小化合页损失加 L2 权重衰减，寻找使几何间隔 $1/\\|w\\|$ 最大化的分离超平面。',
        explanation:
          '与逻辑回归持续轻推已正确分类样本不同，合页损失 $\\max(0, 1 - y_i(w^\\top x_i + b))$ 在样本越过间隔边界后恒等于零。只有违反间隔的样本才会贡献次梯度。',
        whyItMatters:
          '最大间隔几何解释了为何 L2 正则化能够控制模型容量，也启发了现代神经网络的间隔理论分析。',
      },
      'c-s0-kmeans': {
        term: 'K-means 聚类（WCSS）',
        oneLiner: '交替执行最近质心指派与簇均值更新，单调降低簇内平方和。',
        explanation:
          '两步更新都在降低同一个平方距离能量：指派步骤为每个样本挑选更近的质心，而样本均值唯一最小化各簇内部的平方距离。由于目标函数非凸，不同随机种子可能收敛到不同的局部极小值。',
        whyItMatters:
          '向量量化、离散词表码本（VQ-VAE）以及数据集去重都直接建立在 K-means 之上。',
      },
      'c-s0-pca': {
        term: '基于协方差 SVD 的主成分分析（PCA）',
        oneLiner: '寻找相互正交的单位轴，使投影方差最大化并使平方重建误差最小化。',
        explanation:
          '对数据中心化得到 $X_c = X - \\bar{x}$ 后执行 SVD $X_c = U\\Sigma V^\\top$，$V^\\top$ 的各行即为精确的协方差特征向量，总体特征值为 $\\lambda_j = \\sigma_j^2 / N$。丢弃第二主轴后，秩 1 重建 MSE 恰好等于 $\\lambda_2$。',
        whyItMatters:
          'SVD 低秩结构是 LoRA 适配器、KV-cache 压缩以及诊断嵌入空间各向异性的核心数学基础。',
      },
    },
    resources: {
      'r-0-2-cs229-un': {
        title: 'Stanford CS229 讲义：支持向量机、K-means 与 PCA',
        duration: '30 分钟',
        why: '紧凑推导合页间隔对偶、单调 K-means 畸变以及 PCA 方差最大化。',
        exactLocation: 'SVMs, Unsupervised Learning (K-means), and Principal Components Analysis',
        quote: 'K-means 的每一次指派与质心重算步骤都不会增大畸变目标，从而保证在局部极小处终止。',
        sourceLabel: 'CS229 讲义（K-means 收敛性）改写总结',
        figureCaption: '同一二维传感器平面上的三种几何视角：最大间隔 SVM 边界、单调 K-means 聚类与正交 PCA 投影。',
        provenanceNote: '概念示意图；精确的 WCSS 与特征值占比在下方实验中实时计算。',
      },
      'r-0-2-statquest-pca': {
        title: 'StatQuest：逐步拆解主成分分析（PCA）',
        duration: '21 分钟',
        why: '用极清晰的几何直觉把中心化散点、最佳拟合直线与解释方差比例串联起来。',
        exactLocation: '02:00 – 16:00（正交投影与特征值）',
      },
      'r-0-2-numpy-svd': {
        title: 'NumPy 参考文档：numpy.linalg.svd',
        duration: '10 分钟',
        why: '无需显式构造 $X_c^\\top X_c$ 即可干净计算 PCA 的权威形状与符号约定。',
        exactLocation: 'full_matrices=False 与奇异值排序规则',
      },
    },
    codeExercise: {
      title: '用 NumPy 实现向量化 K-means 与 SVD PCA 验证',
      goal: '利用 NumPy 广播实现 Lloyd K-means，并通过 SVD 计算精确 PCA，验证单调 WCSS 与重建误差恒等式。',
      problemStatement: [
        '给定采自三个工况簇的 90 个无标签二维传感器点，实现 `kmeans_and_pca(X, k=3, iters=10, seed=7)`，且不得对样本编写内层 Python 循环。',
        '验证两条精确数学不变量：簇内平方和（WCSS）在 Lloyd 迭代过程中单调不增；秩 1 中心化 PCA 重建 MSE 恰好等于被丢弃的特征值 $\\lambda_2$。',
      ],
      paramDescriptions: {
        X: '无标签二维坐标数组，形状为 `(N, 2)`。',
        k: '聚类质心数量。',
        iters: 'Lloyd 指派与更新的迭代次数。',
        seed: '传给 `np.random.default_rng(seed)` 的质心初始化随机种子。',
      },
      returns: '返回元组 `(centroids, labels, wcss_hist, evr, recon_mse, eigvals)`。',
      requirements: [
        '通过 `rng.choice(len(X), size=k, replace=False)` 无放回抽取 `k` 行初始化质心。',
        '使用广播计算两两平方距离：`X[:, None, :] - centroids[None, :, :]`。',
        '更新质心前用 `if np.any(mask):` 防护空簇，防止出现 NaN 或破坏单调性。',
        '对中心化矩阵 `Xc` 调用 `np.linalg.svd(Xc, full_matrices=False)`，总体分母取 `len(X)`。',
      ],
      edgeCases: [
        '若某轮迭代中某个簇没有分配到任何样本，保持其上一轮的质心坐标不变。',
        '确保 `recon_mse` 用总平方残差范数除以 `len(X)`（单样本均值，与 `s**2 / len(X)` 匹配）。',
      ],
      researchExtension:
        '实现 K-means++ 初始化（按与 $D(x)^2$ 成正比的概率依次采样下一质心），并在 20 个随机种子上对比最终 WCSS 分布。',
    },
    masteryCriteria: {
      explain: '对比 KNN、线性 SVM 与决策树在同心圆环上划分边界的方式，并用两行推导证明为何 PCA 丢弃最小特征值能最小化重建 MSE。',
      implement: '用向量化 NumPy 实现 Lloyd K-means（安全保留空簇质心）以及基于 `np.linalg.svd(Xc, full_matrices=False)` 的 PCA，不显式求逆矩阵。',
      verify: '通过 `lab-0-2` 断言：WCSS 严格单调不增、解释方差比之和为 `1.0`，且 `recon_mse == eigvals[1]` 误差 `< 1e-9`。',
    },
    transferExercise: {
      title: '特征缩放对距离度量与 PCA 的影响',
      prompt:
        '假设传感器读数 $x_1$ 从米换算为毫米（乘以 $1000$），而 $x_2$ 仍保持米为单位。定量预测以下三者会发生什么变化：(a) KNN 近邻排序，(b) PCA 解释方差比 `evr[0]`，以及 (c) 无正则化的轴对齐决策树。然后给出在不泄漏验证集统计量的前提下解决该问题的精确预处理步骤。',
      hints: [
        '对比平方距离 $(1000\\Delta x_1)^2 + (\\Delta x_2)^2$ 与原始尺度下的距离。',
        '检查第 0 列缩放后，协方差矩阵对角线对应项放大了多少倍（$10^6$）。',
        '思考当 $x_1$ 乘以正常数时，阈值切分 $x_1 \\le t$ 的样本排序是否发生变化。',
      ],
      verificationChecklist: [
        '指出 KNN 基本忽略 $x_2$，因为 $x_1$ 主导了欧氏距离。',
        '指出 PCA 的 PC1 几乎 100% 对齐 $x_1$（`evr[0] ≈ 1.0`），退化为单位缩放伪影。',
        '指出轴对齐决策树对逐特征严格单调缩放保持不变。',
        '严格仅在训练集上拟合均值/标准差，再用这组保存的常数变换验证集。',
      ],
      referenceOutline:
        '将 $x_1$ 乘以 $1000$ 会使其方差放大 $10^6$ 倍。欧氏 KNN 距离与 PCA 协方差都会被 $x_1$ 完全主导，PCA 坍缩到 $x_1$ 轴上，KNN 近邻检索实际上丢弃了 $x_2$。轴对齐决策树则保持不变，因为阈值比较对正数缩放不变。修正方法是严格在 `X_tr` 上计算 $\\mu_{\\text{tr}}, \\sigma_{\\text{tr}}$，再将 $(X - \\mu_{\\text{tr}})/\\sigma_{\\text{tr}}$ 同时应用于训练集与验证集。',
    },
  },

  // =========================================================================
  // MODULE 0.3: NUMPY VECTORIZATION & MINIMAL PYTORCH LOOP
  // =========================================================================
  'm0-3': {
    title: 'NumPy 向量化与最小 PyTorch 训练循环',
    subtitle: '将 C++ 行主序内存与缓存局部性映射至 NumPy stride、广播以及 PyTorch 五步循环。',
    estimatedTime: '55 分钟',
    keyQuestions: [
      'NumPy 的 shape/stride 视图如何对应连续行主序缓冲区上的 C++ 指针算术？',
      '为什么漏写 `zero_grad()` 会在 mini-batch 之间静默污染梯度？',
      '验证阶段何时需要切换至 `model.eval()` 与 `torch.no_grad()`？',
    ],
    justInTimeMath: [
      '形状 $(R, C)$ 的行主序字节偏移：$\\text{ptr} + (r \\cdot s_0 + c \\cdot s_1)$',
      '数值稳定 log-sum-exp：$\\log\\sum e^{z_i} = m + \\log\\sum e^{z_i - m}, \\quad m = \\max_i z_i$',
      '双层 MLP 反向传播：$g_{W_2} = H^\\top \\delta_z$，$\\delta_h = (\\delta_z W_2^\\top) \\odot (1 - H^2)$，$g_{W_1} = X^\\top \\delta_h$',
    ],
    concepts: {
      'c-s0-strides': {
        term: '步长（Strides）、视图与拷贝',
        oneLiner: 'ndarray 封装了一段平坦连续的内存缓冲区以及 `(shape, strides)` 元数据，类似于 C++ 二维 span。',
        explanation:
          '如果你来自 C++ 算法竞赛背景，可以把它想象成 `std::vector<double>` 配上一个记录各维度字节跨度的小表头。`A.T` 或 `A[:, ::2]` 等操作仅交换或缩放 stride 即可返回零拷贝视图。分清何时持有视图、何时触发拷贝，能避免隐蔽的就地修改 bug 和缓存未命中。',
        whyItMatters:
          'PyTorch tensor 共享完全相同的 stride 抽象，这也解释了 `.contiguous()`、`.view()` 的语义以及融合注意力核为何如此关注内存布局。',
      },
      'c-s0-broadcast': {
        term: '广播机制与 BLAS 向量化',
        oneLiner: '通过右对齐虚拟扩展维度，将缓慢的解释型 Python 循环替换为底层 C/BLAS 核执行。',
        explanation:
          '将偏置向量 `b (H,)` 加到批激活 `xb @ W1 (B, H)` 上时，逻辑上会将 `b` 沿 `B` 行展开而不实际分配额外内存。把循环移出 CPython、交给 `@`、`sum(axis=...)` 等归约算子，可提速 50 到 500 倍且代码更贴近数学公式。',
        whyItMatters:
          '每一层 Transformer、批归一化与两两距离计算核都依赖精确的形状对齐与广播算子。',
      },
      'c-s0-lse': {
        term: 'Log-Sum-Exp 数值稳定技巧',
        oneLiner: '在求指数前将所有 logit 减去最大值 $m = \\max_i z_i$，在不改变数学结果的前提下防止浮点溢出。',
        explanation:
          '直接计算 `np.log(np.sum(np.exp(z)))` 在 `float64` 下超过 $z_i > 709$ 就会上溢（`float32` 下为 $z_i > 88$）。先减去 $m = \\max_i z_i$ 可保证每一项满足 $e^{z_i - m} \\in (0, 1]$ 且至少有一项为 $1$，同时杜绝上溢和下溢为零。',
        whyItMatters:
          'Softmax、BCEWithLogitsLoss 以及 FlashAttention 在线重缩放都建立在这一精确恒等式之上。',
      },
      'c-s0-loop5': {
        term: 'PyTorch 五步训练循环',
        oneLiner: '每次梯度步依次执行 forward、loss、zero_grad、backward、step；评估时通过 `model.eval()` 与 `torch.no_grad()` 关闭跟踪。',
        explanation:
          'PyTorch 默认累加梯度（`p.grad += new_grad`），这方便跨 micro-batch 做梯度累积，但如果忘记 `zero_grad()` 就会静默污染参数更新。用 `with torch.no_grad():` 包裹验证逻辑可跳过中间激活存储，立刻降低显存占用与延迟。',
        whyItMatters:
          '在扩展到 DDP、混合精度或强化学习采样之前，这五行节奏是所有深度学习代码库的不变骨架。',
      },
    },
    resources: {
      'r-0-3-pytorch': {
        title: 'PyTorch 官方教程：优化模型参数',
        duration: '20 分钟',
        why: '权威讲解标准五步训练循环、`model.train()`/`model.eval()` 与 `torch.no_grad()`。',
        exactLocation: 'Full Implementation (train_loop and test_loop)',
        quote: '每次反向传播前清零梯度，调用 backward() 传播损失梯度，再用 optimizer.step() 更新参数。',
        sourceLabel: 'PyTorch 优化教程改写总结',
        figureCaption: '驱动零拷贝视图的行主序内存步长与经典五步训练循环周期。',
        provenanceNote: '内存与控制流示意图；交互式 MLP 损失曲线由确定性 TypeScript 数学实时计算。',
      },
      'r-0-3-numpy-bc': {
        title: 'NumPy 官方文档：广播规则',
        duration: '12 分钟',
        why: '面向 C/C++ 工程师的精炼规范，说明右对齐形状兼容条件与视图语义。',
        exactLocation: 'General Broadcasting Rules & Practical Examples',
      },
      'r-0-3-3b1b-backprop': {
        title: '3Blue1Brown：反向传播的微积分',
        duration: '10 分钟',
        why: '将标量链式法则清晰映射到你在 Lab 0.3 中手写的向量化矩阵梯度 `gW2`、`dh` 与 `gW1`。',
        exactLocation: '完整视频（穿过隐藏层的链式法则）',
      },
    },
    codeExercise: {
      title: '用 NumPy 实现向量化双层 MLP 五步训练循环',
      goal: '在纯 NumPy 中训练一个 `2 -> 8 -> 1` 的向量化 tanh MLP 解决同心圆环分类，严格镜像 PyTorch 五步循环。',
      problemStatement: [
        '在任何线性分类器都会失败的二维同心传感器圆环上，用纯 NumPy（不依赖 PyTorch）搭建双层 `tanh` 神经网络（`W1: (2, 8)`、`b1: (8,)`、`W2: (8, 1)`、`b2: (1,)`）。',
        '将每次 mini-batch 迭代显式组织为五个标准阶段（`forward`、`loss`、`zero_grad`、`backward`、`step`），验证向量化链式法则能将 BCE 损失显著压到随机猜测以下。',
      ],
      paramDescriptions: {
        X: '二维圆环坐标数组，形状为 `(N, 2)`。',
        z: '二元圆环标签 `{0.0, 1.0}`，形状为 `(N,)`。',
        hidden: '隐藏层宽度（默认 `8`）。',
        'lr, steps, batch_size, seed': 'SGD 学习率、迭代步数、mini-batch 大小与随机种子。',
      },
      returns: '返回元组 `(init_loss, final_loss, acc)`，为训练前后在全量数据集上计算的结果。',
      requirements: [
        '将 `W1 ~ N(0, 1.1)` 初始化为 `(2, hidden)`，`W2 ~ N(0, 0.7)` 初始化为 `(hidden, 1)`，偏置初始化为全零。',
        '每步通过 `rng.integers(0, len(X), size=batch_size)` 采样 mini-batch 索引。',
        '训练步内禁止对样本写 Python 循环：完全用 `@` 与广播表达前向与反向传播。',
        '使用数值稳定的 sigmoid 与基于 `log1p(exp(-|logits|))` 的 BCE 损失。',
      ],
      edgeCases: [
        '保持 `y = z.reshape(-1, 1)`，确保 `(probs - yb)` 形状为 `(batch_size, 1)`，防止静默广播成 `(batch_size, batch_size)`！',
        '确认 `dh` 逐元素乘以 `(1.0 - h ** 2)`（`tanh` 的精确导数）。',
      ],
      researchExtension:
        '使用中心有限差分 `(L(theta + eps) - L(theta - eps)) / (2 * eps)`（取 `eps = 1e-5`）校验解析梯度 `gW1, gW2`，确认最大相对误差低于 `1e-7`。',
    },
    masteryCriteria: {
      explain: '准确预测广播与转置的输出形状及视图/拷贝行为，解释为何 `zero_grad()` 不可或缺，并给出 `log-sum-exp` 平移减法防溢出的依据。',
      implement: '用纯 NumPy 编写无循环向量化的双层 `tanh` MLP mini-batch 训练器，显式执行全部 5 个标准步骤。',
      verify: '通过 `lab-0-3` 断言：双层 MLP 成功分离非线性同心圆环，且满足 `end_loss < init_loss * 0.35` 与 `train_acc >= 0.95`。',
    },
    transferExercise: {
      title: '梯度累积与 bug 诊断',
      prompt:
        '队友希望达到有效 batch size 为 `128`，但显存一次只能装下 `32` 个样本。请写出如何修改 PyTorch 五步循环（拆成 4 个大小为 32 的 micro-batch），使参数更新在数学上等价于真实的 `128` 批量。然后指出如果忘记将 `loss` 除以 `4`，或在第 4 个 micro-batch 后忘记清零梯度，会分别引发什么精确 bug。',
      hints: [
        '由于 `criterion` 对 32 个样本取了平均，直接把 4 个未缩放的 micro-batch 梯度相加，会把真实梯度幅度放大多少倍？',
        '注意：把 `zero_grad()` 移到 micro-batch 循环外侧后，PyTorch 默认的 `+=` 梯度累加就从陷阱变成了特性。',
      ],
      verificationChecklist: [
        '在 4 个 micro-batch 开始前调用一次 `optimizer.zero_grad(set_to_none=True)`。',
        '在每个 micro-batch 上先计算 `scaled_loss = loss / 4`，再调用 `scaled_loss.backward()`。',
        '在全部 4 个 micro-batch 结束后调用一次 `optimizer.step()`。',
        '指出漏掉 `/ 4` 等价于将有效学习率放大 `4x`，而漏掉 `zero_grad()` 会让 SGD 退化为历史陈旧梯度的无界累加。',
      ],
      referenceOutline:
        '将 `optimizer.zero_grad(set_to_none=True)` 移到 4 次 size=32 的 micro-batch 循环之前。循环内依次执行前向、`loss = criterion(logits, yb) / 4` 与 `loss.backward()`，使平均梯度精准累加为等价于 128 样本的均值梯度。第 4 次结束后只调用一次 `optimizer.step()`。漏掉 `/ 4` 会将梯度放大 `4x`（步长失稳）；漏掉 `zero_grad()` 会跨步无限累加梯度，混入旧权重的动量噪声并迅速发散。',
    },
  },
};
