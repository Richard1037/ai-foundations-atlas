import type { ModuleOverlayMap, StageZhOverlay } from './overlayTypes';

export const STAGE1_ZH: StageZhOverlay = {
  title: '机器学习核心直觉',
  duration: '1–2 周',
  summary:
    '在接触复杂神经网络架构和形式化证明之前，先建立关于优化、泛化、归纳偏置与评估严谨性的实验直觉。',
};

export const STAGE1_MODULES_ZH: ModuleOverlayMap = {
  'm1-1': {
    title: '损失地形、梯度下降与动量',
    subtitle: '为什么朴素梯度步会在狭长山谷中往复震荡，以及速度项如何改善收敛。',
    estimatedTime: '45 分钟',
    masteryCriteria: {
      explain:
        '在对称正定（SPD）二次型山谷上，准确区分收敛（$\\eta < 2/\\kappa$）、临界等幅振荡（$\\eta = 2/\\kappa$）与几何发散（$\\eta > 2/\\kappa$）。',
      implement:
        '在 NumPy 中并排实现普通 GD 与重球法（Heavy Ball）动量，严格遵循更新顺序 $v_{t+1} = \\beta v_t + g_t$、$\\theta_{t+1} = \\theta_t - \\eta v_{t+1}$。',
      verify:
        '确认在 $(2.0, 1.0), \\kappa=25, \\eta=0.06, \\beta=0.65, T=40$ 下满足 `gd_loss=0.014166` 与 `mom_loss=1e-06`，且 $\\beta=0$ 时两者严格等价。',
    },
    transferExercise: {
      title: '分析 Nesterov 前瞻与过阻尼振铃',
      prompt:
        '对于同一各向异性二次函数 $f(x, y) = \\tfrac{1}{2}(x^2 + \\kappa y^2)$（$\\kappa = 25$），在 $(y_t, v_t)$ 状态空间中推导出重球法动量沿 $y$ 坐标的 2×2 状态转移矩阵，并预测在前 40 步内 $\\beta = 0.90, \\eta = 0.06$ 的收敛速度会比 $\\beta = 0.65, \\eta = 0.06$ 更快还是更慢。',
      hints: [
        '将递推写成 $[y_{t+1}, v_{t+1}]^\\top = M [y_t, v_t]^\\top$，其中 $M = [[1 - \\eta\\kappa, -\\eta\\beta], [\\kappa, \\beta]]$。',
        '检查谱半径 $\\rho(M)$ 以及特征值是实数还是共轭复数（复数特征值会引发振铃振荡）。',
      ],
      verificationChecklist: [
        '矩阵 $M$ 正确复现了 $y_{t+1} = (1 - \\eta\\kappa) y_t - \\eta\\beta v_t$ 与 $v_{t+1} = \\kappa y_t + \\beta v_t$。',
        '指出判别式为负时出现共轭复特征值，并将其与过冲振荡联系起来。',
        '在 Python 或交互实验台对比了第 40 步的实测损失与 $\\beta = 0.65$ 的结果。',
      ],
      referenceOutline:
        '代入 $v_{t+1} = \\beta v_t + \\kappa y_t$ 可得 $y_{t+1} = (1 - \\eta\\kappa)y_t - \\eta\\beta v_t$。其特征值是特征方程 $\\lambda^2 - (1 + \\beta - \\eta\\kappa)\\lambda + \\beta = 0$ 的根。当 $\\beta = 0.90, \\eta = 0.06, \\kappa = 25$ 时，判别式 $(1 + 0.9 - 1.5)^2 - 3.6 < 0$，产生模长为 $\\sqrt{\\beta} \\approx 0.949$ 的共轭复根——渐近衰减慢于 $\\beta = 0.65$（$\\sqrt{0.65} \\approx 0.806$），这也解释了可见的振铃现象。',
    },
    keyQuestions: [
      '什么瓶颈让朴素梯度下降在真实优化曲面上既慢又不稳定？',
      '经典动量法对更新规则只引入了哪一个改动？',
      '动量又引入了什么新的失效模式（过冲 / 超参数敏感性）？',
    ],
    justInTimeMath: [
      '偏导梯度 $\\nabla f(\\theta)$ 指向最陡上升方向',
      '对对称正定 Hessian $H \\succ 0$，条件数 $\\kappa = \\lambda_{\\max} / \\lambda_{\\min}$（一般矩阵用奇异值比 $\\sigma_{\\max}/\\sigma_{\\min}$）',
      '指数滑动平均 $v_t = \\beta v_{t-1} + g_t$ 作为速度记忆',
    ],
    concepts: {
      'c-loss-function': {
        term: '损失函数（目标函数）',
        oneLiner: '将模型预测与目标之间的偏差映射为标量得分 $\\mathcal{L}(\\theta)$。',
        explanation:
          '训练把学习转化为优化：将任意参数向量 $\\theta$ 映射为一个非负的标量误差。回归通常使用均方误差（MSE），对大离群点施加二次惩罚；分类通常使用单样本交叉熵 $\\ell = -\\log p_{\\text{true}}$，当 $p_{\\text{true}} \\to 0^+$ 时对数增长趋向 $+\\infty$（在错误 logit 间隔方向上渐近线性增长）。',
        whyItMatters:
          'AI 研究中的许多突破都始于重构目标函数，从对比损失（CLIP）到带 KL 约束的偏好优化损失（DPO / GRPO）。',
      },
      'c-condition-number': {
        term: '条件数（$\\kappa$）',
        oneLiner: '对对称正定 Hessian $H \\succ 0$，定义为最陡与最平缓曲率特征值之比 $\\kappa = \\lambda_{\\max} / \\lambda_{\\min}$。',
        explanation:
          '想象一条狭长峡谷：两侧崖壁急剧下降，谷底却缓缓通向出口。高 $\\kappa$ 迫使普通梯度下降选用极小的学习率，以免在崖壁间发散，从而导致沿平缓谷底前进异常缓慢。对于一般的非对称或不定矩阵，需用奇异值之比 $\\sigma_{\\max} / \\sigma_{\\min}$ 替代特征值之比。',
        whyItMatters:
          '特征归一化、LayerNorm/RMSNorm、残差连接和 Adam 预条件化，本质上都是在缓解深层网络中的有效病态条件问题。',
      },
      'c-momentum': {
        term: '动量（重球法）',
        oneLiner: '历史梯度的指数滑动平均，用于抑制陡峭方向振荡并加速平坦方向前进。',
        explanation:
          '当梯度在陡峭峡谷两侧反复反转符号时，它们的滑动平均 $v_t = \\beta v_{t-1} + g_t$ 会相互抵消；而在平缓谷底方向上符号一致的分量则不断叠加、积累速度。可以把它想象成一个滚下槽道的重球，而不是每一步都在横向瞬移的蚂蚁。',
        whyItMatters:
          '动量是连接普通 SGD 与现代基础模型训练中自适应优化器（Adam/AdamW、Lion、Muon）的概念桥梁。',
      },
      'c-lr-stability': {
        term: '学习率稳定边界',
        oneLiner: '在 SPD 二次型坐标轴上，$\\eta = 2 / \\lambda_{\\max}$ 产生等幅振荡；$\\eta > 2 / \\lambda_{\\max}$ 才会几何发散。',
        explanation:
          '由于 $y_{t+1} = (1 - \\eta\\lambda_{\\max}) y_t$，取 $\\eta = 2 / \\lambda_{\\max}$ 时每步恰好反号（$y_{t+1} = -y_t$），该轴向上的振幅与损失保持恒定。只有超过 $2 / \\lambda_{\\max}$ 时才有 $|1 - \\eta\\lambda_{\\max}| > 1$，使每次更新落到对侧更高的位置并按几何级数增长。在神经网络中，局部曲率随训练不断变化，这也是 warmup 能缓解早期发散的原因。',
        whyItMatters:
          '排查训练损失尖峰时，通常首先要将优化不稳定（学习率过高或曲率突增）与数据问题区分开来。',
      },
    },
    resources: {
      'r-1-1-3b1b': {
        duration: '21 分钟',
        why: '建立“梯度是最陡上升向量、负梯度步沿损失山谷向下走”的最佳几何直觉。',
        exactLocation: '06:45 – 12:30（可视化负梯度下降步）',
      },
      'r-1-1-distill': {
        title: 'Why Momentum Really Works（动量为何真正有效）',
        duration: '15 分钟',
        why: '讲解病态二次型与实验台中精确阻尼行为的标杆级交互式文章。',
        exactLocation: '开篇部分及 “The Dynamics of Momentum”',
        quote: '动量沿低曲率方向加速推进，同时抵消沿高曲率崖壁的往复振荡。',
        sourceLabel: 'Distill.pub 核心要点（Goh, 2017）',
        figureCaption: '重绘示意图：各向异性等高椭圆展示普通 GD 如何垂直谷底呈锯齿形往复，而 Momentum 平滑趋向 $w^*$。',
        provenanceNote: '据 Distill.pub（Goh, 2017）重绘的概念示意图，非实测数据图。',
      },
      'r-1-1-udl': {
        title: 'Understanding Deep Learning — 第 6 章：模型拟合',
        duration: '20 分钟',
        why: '以图示为主线，清晰地从一维/二维梯度下降过渡到小批量随机梯度与动量。',
        exactLocation: '第 6.1 – 6.3 节（梯度下降与动量）',
      },
    },
    codeExercise: {
      title: '在病态条件山谷上对比普通 GD 与动量法',
      goal: '在 $f(x, y) = \\frac{1}{2}(x^2 + \\kappa y^2)$ 上实现 40 步优化，验证经典动量法能比普通 GD 取得低数个数量级的损失。',
      problemStatement: [
        '在同一个各向异性二次碗面上，从完全相同的初始坐标 $(x_0, y_0)$ 并排模拟两个优化器，其中垂直轴的曲率是水平轴的 $\\kappa$ 倍。',
        '从陡峭谷壁出发时，普通梯度下降沿 $y$ 往复振荡、沿 $x$ 进展缓慢；经典重球法动量累积速度 $v_t$，使正负交替的 $y$ 方向梯度相互抵消，同时同向的 $x$ 方向梯度不断增强。',
      ],
      paramDescriptions: {
        'x0, y0': '$\\mathbb{R}^2$ 中的初始坐标 $(x_0, y_0)$。',
        kappa: '控制 $y$ 方向曲率的条件数 $\\kappa > 0$（默认 `25.0`）。',
        lr: '两个优化器共用的学习率步长 $\\eta$（默认 `0.06`）。',
        beta: '动量衰减系数 $\\beta \\in [0, 1)$（默认 `0.65`）。',
        steps: '离散更新迭代步数 $T$（默认 `40`）。',
      },
      returns: '返回元组 `(gd_loss, mom_loss)`，包含四舍五入至小数点后 $6$ 位的最终目标函数值 $f(\\theta_T)$。',
      requirements: [
        '将 `p_gd` 和 `p_mom` 初始化为值为 `[x0, y0]` 的浮点 NumPy 数组，速度 `v = [0.0, 0.0]`。',
        '严格按经典重球法约定运行 `steps` 次迭代（先更新 `v`，再用新的 `v` 更新 `p_mom`）。',
        '不要在两个优化器之间共享或原地修改同一个参数数组。',
        '对两个返回的标量损失都使用 `round(float(...), 6)`。',
      ],
      edgeCases: [
        '当 $\\beta = 0$ 时，动量轨迹必须与普通 GD 完全一致。',
        '恰好取 $\\eta = 2/\\kappa$（$\\kappa = 25$ 时为 $\\eta = 0.080$）时，普通 GD 进入临界等幅振荡（$y_{t+1} = -y_t$，振幅和 $y$ 轴损失保持恒定）；超过 $2/\\kappa$（如 $\\eta = 0.085$）后，$|1 - \\eta\\kappa| > 1$ 才驱动几何发散。',
        '保持 `dtype=float`，避免 `(2, 1)` 等整数输入在除法或减法中发生截断。',
      ],
      researchExtension:
        '在同一山谷上测试 $\\beta = 0.90$、$\\eta = 0.06$。绘制 $\\log_{10} f$ 随步数 $t$ 的变化曲线，观察过大的动量为何会在收敛前发生振铃和过冲——正是这种权衡催生了 Nesterov 动量与自适应缩放方法。',
    },
  },

  'm1-2': {
    title: '泛化、过拟合与权重衰减',
    subtitle: '理解为什么仅看训练误差容易误判、$L_2$ 惩罚如何平滑权重，以及经典 U 型曲线何时失效。',
    estimatedTime: '50 分钟',
    masteryCriteria: {
      explain:
        '解释偏差–方差权衡、为何 $L_2$ 正则化仅在普通 SGD 下严格等价于权重衰减（而在 Adam 中不等价），以及双下降为何在 $P \\approx N$ 附近达到峰值。',
      implement: '使用 `np.linalg.solve` 实现闭式岭回归（Ridge），并显式保持截距项不受惩罚。',
      verify: '确认截距平移不变性（$y + 10 \\implies w_0 + 10$，$w_{1:}$ 不变），且相比无正则 10 次多项式拟合验证 MSE 更低。',
    },
    transferExercise: {
      title: '特征标准化与统一惩罚系数',
      prompt:
        '假设传感器特征 $x_1$ 的单位是千米（$x_1 \\in [-1, 1]$），而 $x_2$ 的单位是毫米（$x_2 \\in [-10^6, 10^6]$）。请从数学上说明为什么不对输入做标准化就直接施加单一标量 Ridge 惩罚 $\\lambda \\|w\\|_2^2$ 会对 $x_1$ 施加远强于 $x_2$ 的惩罚，并给出交叉验证中的正确预处理修复方案。',
      hints: [
        '比较产生相同输出贡献 $\\Delta \\hat{y} = 1$ 所需的权重幅值 $|w_1|$ 与 $|w_2|$。',
        '确保缩放统计量（$\\mu, \\sigma$）严格仅在训练折上计算。',
      ],
      verificationChecklist: [
        '推导出特征缩放 $x_j \\mapsto c x_j$ 会使该特征的有效惩罚按 $1/c^2$ 缩放。',
        '解释了为什么不惩罚截距项可以保持平移等变性。',
        '明确指出应在每个训练折内部单独拟合 `StandardScaler` 以防止数据泄漏。',
      ],
      referenceOutline:
        '为保持在 $x_2\' = 10^6 x_2$ 下预测值不变，对应权重会缩小为 $w_2\' = 10^{-6} w_2$，使惩罚贡献 $\\lambda (w_2\')^2$ 相对于 $x_1$ 下降 $10^{12}$ 倍。因此各向同性 $L_2$ 惩罚几乎不约束大单位特征，却会严厉收缩小单位特征。仅利用训练折统计量将各特征标准化为零均值、单位方差，即可恢复尺度不变的正则化。',
    },
    keyQuestions: [
      '为什么仅最小化训练损失无法在未见数据上得到可靠预测？',
      '惩罚 $\\|w\\|_2^2$ 如何抑制高容量模型的剧烈振荡？',
      '在什么现代条件下，继续增加参数反而会让测试误差再次下降？',
    ],
    justInTimeMath: [
      '偏差–方差分解直觉（无需冗长证明）',
      'Ridge（$L_2$）闭式正规方程：$(X^\\top X + N\\lambda \\tilde{I})^{-1} X^\\top y$',
      '普通 SGD 每步的权重收缩因子 $(1 - 2\\eta\\lambda)$',
    ],
    concepts: {
      'c-generalization': {
        term: '泛化差距',
        oneLiner: '留出集与训练集误差之差 $\\mathcal{L}_{\\text{val}} - \\mathcal{L}_{\\text{train}}$。',
        explanation:
          '训练误差为零的模型可能只是死记硬背了训练噪声。泛化衡量的是学到的规则能否预测来自同一分布的新样本。必须将验证集和测试集完全隔离，不参与模型拟合或特征缩放统计。',
        whyItMatters:
          '从大语言模型的数据污染到视觉领域的伪相关，绝大多数基准评测争议的根源都是对泛化的误测。',
      },
      'c-bias-variance': {
        term: '偏差–方差权衡',
        oneLiner: '欠拟合源于模型假设过于僵硬（高偏差）；过拟合源于对噪声过度敏感（高方差）。',
        explanation:
          '设想把训练集重新采集十次。高偏差模型在所有数据集上都会系统性地错过真实的弯曲趋势；高方差模型则每次都以不同方式迎合随机噪声波动，在训练点之间产生极不稳定的预测。',
        whyItMatters:
          '偏差–方差提供了快捷的实验诊断视角：高偏差时提高容量或延长训练；高方差时增加数据、正则化或集成。',
      },
      'c-weight-decay': {
        term: '权重衰减（$L_2$ 正则化）',
        oneLiner: '二次惩罚项 $\\lambda \\|w\\|_2^2$ 将权重拉向零，除非拟合数据的收益足以抵消更大权重带来的代价。',
        explanation:
          '高次曲线在样本点之间剧烈振荡，靠的是成对的巨大正负权重几乎相互抵消。惩罚 $\\lambda \\|w\\|_2^2$ 压制了这些相互抵消的巨幅权重，使优化偏好更平滑、范数更小的解。注意：通常不对偏置项 $w_0$ 施加正则；并且 $L_2$ 惩罚与解耦权重衰减**仅在普通 SGD 下严格等价**（在 Adam 等自适应优化器中并不等价，详见模块 2.3）。',
        whyItMatters:
          'AdamW 中的解耦权重衰减已成为几乎所有前沿 Transformer 训练配方的默认组件。',
      },
      'c-double-descent': {
        term: '双下降现象',
        oneLiner: '测试误差在插值阈值（$P \\approx N$）处达到峰值，随后在过参数化区间可能再次下降。',
        explanation:
          '经典 U 型曲线在训练误差归零处戛然而止，但现代深度网络的参数量远超训练样本数。在无穷多个能完美插值训练数据的解中，SGD 与初始化会隐式偏好更平滑、最小范数的解，从而让测试误差迎来第二次下降。',
        whyItMatters:
          '这有助于解释为什么缩放律（scaling laws）持续奖励更大的神经网络，而非崩溃成教科书式的过拟合。',
      },
    },
    resources: {
      'r-1-2-statquest': {
        title: 'StatQuest：机器学习基础 —— 偏差与方差',
        duration: '6 分钟',
        why: '在翻开任何数学教材之前，最快建立欠拟合与过拟合的视觉直觉。',
        exactLocation: '01:45 – 06:00（对比锯齿拟合与直线拟合）',
      },
      'r-1-2-udl': {
        title: 'Understanding Deep Learning — 第 8、9 章（偏差–方差与正则化）',
        duration: '20 分钟',
        why: '清晰可视化误差分解与显式 $L_2$ 权重惩罚。',
        exactLocation: '第 8.3 节（偏差–方差）与第 9.1 节（显式正则化）',
        quote: '期望平方总误差可分解为 $\\text{Bias}^2$（模型表达真实函数的能力不足）、方差（对有限含噪样本的敏感度）以及不可约噪声。',
        sourceLabel: 'UDL 第 8.3 节内容提要（Prince, 2023）',
        figureCaption: '重绘示意图：期望测试误差分解为 $\\text{Bias}^2$、方差与不可约噪声下界的经典结构。',
        provenanceNote: '据 UDL 第 8.3 节（Prince, 2023）重绘的概念示意图，非实测数据。',
      },
      'r-1-2-belkin': {
        title: 'Reconciling Modern ML Practice and the Classical Bias–Variance Trade-Off',
        duration: '15 分钟',
        why: '把阶段 1 的直觉直接连接到“为什么过参数化深度网络也能泛化良好”。',
        exactLocation: '摘要、第 1 节与图 1（双下降风险曲线）',
        quote: '将函数类容量提高到足以插值训练数据之后，往往会进一步改善测试集性能。',
        sourceLabel: 'Belkin 等（2019）图 1 内容提要',
        figureCaption: '图 1 重绘示意图：经典 U 型曲线在插值阈值（$P \\approx N$）处急剧飙升，随后在过参数化区间再次下降。',
        provenanceNote: '据 Belkin 等（2019）图 1 重绘的概念示意图，非实测数据。',
      },
    },
    codeExercise: {
      title: '岭多项式回归与权重范数检查',
      goal: '实现闭式岭回归（不惩罚截距项 $w_0$），验证 $L_2$ 正则化能显著收缩 $\\|w_{1:}\\|_2$ 并降低含噪 $10$ 次多项式的验证 MSE。',
      problemStatement: [
        '给定从 $y = 0.85\\sin(1.4\\pi x) + \\varepsilon$ 采样的 $N = 14$ 个含噪观测点，分别在无正则（$\\lambda = 0$）和岭惩罚（$\\lambda = 10^{-3}$）下拟合 $10$ 次多项式。',
        '定量验证仅惩罚非截距系数即可大幅压低系数范数 $\\|w_{1:}\\|_2$ 并降低留出验证集 MSE。',
      ],
      paramDescriptions: {
        x: '一维训练输入数组 $x_i \\in [-1, 1]$。',
        y: '一维标量训练目标数组 $y_i$。',
        degree: '多项式次数 $d \\ge 1$；设计矩阵共有 $d + 1$ 列。',
        lam: '非负惩罚强度 $\\lambda$（默认 `0.0`）。',
      },
      returns: '形状为 `(degree + 1,)` 的一维浮点数组 `w`，按升幂顺序排列 $[w_0, w_1, \\dots, w_d]$。',
      requirements: [
        '使用 `np.vander(x, N=degree + 1, increasing=True)` 构造范德蒙设计矩阵。',
        '构建对角惩罚矩阵 `reg = lam * len(x) * np.eye(degree + 1)`，并显式设置 `reg[0, 0] = 0.0` 以确保不对截距项 $w_0$ 施加收缩。',
        '使用 `np.linalg.solve(X.T @ X + reg, X.T @ y)` 求解正规方程组，而不是显式求逆。',
        '保持 `eval_mse(w, x, y)` 计算 $\\frac{1}{N}\\|Xw - y\\|_2^2$。',
      ],
      edgeCases: [
        '将目标整体平移常数（$y \\mapsto y + 10$）必须使 $w_0$ 恰好增加 $+10$，而其余高次系数 $w_{1:}$ 保持不变。',
        '不要惩罚第 $0$ 列——收缩截距项会在数据中心偏离原点时人为把预测拉向零。',
      ],
      researchExtension:
        '在 $20$ 个随机种子上扫描，绘制 $\\lambda = 0$ 与 $\\lambda = 10^{-3}$ 下验证 MSE 随 $d = 1, \\dots, 14$ 变化的 $\\text{mean} \\pm \\text{std}$ 曲线。留意单种子方差如何让某一次偶然运行看起来格外幸运。',
    },
  },

  'm1-3': {
    title: '归纳偏置：线性模型 vs. 决策树与集成',
    subtitle: '为什么每类模型都会在与自身内置假设相契合的数据几何结构上胜出。',
    estimatedTime: '45 分钟',
    masteryCriteria: {
      explain: '对比全局线性半空间、轴对齐树划分以及相关树之间的自助采样（bootstrap）方差缩减机制。',
      implement: '使用纯 NumPy 从零实现贪心基尼树桩切分器与递归决策树。',
      verify: '确认线性模型与深度 1 树桩在四象限 XOR 上准确率低于 `0.65`，而深度 4 树超过 `0.90`。',
    },
    transferExercise: {
      title: '旋转下的斜向 vs. 轴对齐 XOR',
      prompt:
        '将四象限 XOR 数据集旋转 $45^\\circ$。解释为什么轴对齐决策树所需的最小深度相比未旋转 XOR 大幅增加，而包含 2 个神经元的 ReLU/tanh MLP 或 RBF 核 SVM 只需相同容量即可应对旋转。',
      hints: [
        '旋转 $45^\\circ$ 后，四个簇中心落在坐标轴上：$(+r, 0), (-r, 0), (0, +r), (0, -r)$。',
        '草绘在不允许斜切的情况下，需要多少条水平/垂直切分才能将正类对与负类对隔离开。',
      ],
      verificationChecklist: [
        '正确指出旋转后的类别中心位于坐标轴上。',
        '解释轴对齐切分缺乏旋转不变性，需要阶梯状近似边界。',
        '将旋转对称性与内积/线性模型保持旋转不变性联系起来。',
      ],
      referenceOutline:
        '旋转 $45^\\circ$ 后，类别 1 位于 $(\\pm r, 0)$，类别 0 位于 $(0, \\pm r)$。轴对齐切分 $x_1 \\le t$ 只能通过阶梯状切割围出一个菱形区域，当边界存在噪声时需要更多节点。点积层（$w^\\top x$）与各向同性核（$\\exp(-\\gamma\\|x-x\'\\|^2)$）具有旋转不变性，在任意正交变换下保持完全相同的间隔。',
    },
    keyQuestions: [
      '为什么无论数据量有多大，全局线性分类器在 XOR 或同心圆上都会完全失效？',
      '轴对齐切分如何求解非线性交互，单棵深树又为什么容易过拟合？',
      '自助聚合（Bagging）如何在不减小单棵树深度的前提下大幅削减方差？',
    ],
    justInTimeMath: [
      '线性半空间几何：$w^\\top x + b = 0$',
      '基尼不纯度：$G(p) = 1 - p^2 - (1 - p)^2 = 2p(1-p)$',
      '平均低相关估计器的方差缩减：$\\rho\\sigma^2 + \\frac{1-\\rho}{M}\\sigma^2$',
    ],
    concepts: {
      'c-inductive-bias': {
        term: '归纳偏置',
        oneLiner: '内置于模型家族中的先验假设，引导模型如何向训练点之外泛化。',
        explanation:
          '没有任何学习算法能在所有可能函数上都同样出色（没有免费午餐定理）。线性模型假设平滑可加效应；决策树假设轴对齐的矩形特征阈值；CNN 假设局部平移对称性；Transformer 假设灵活的 token 间内容路由。',
        whyItMatters:
          '设计新神经网络架构的本质，就是选择一种既足够强以保证泛化、又足够灵活以随算力扩展的归纳偏置。',
      },
      'c-gini-split': {
        term: '轴对齐切分（基尼不纯度）',
        oneLiner: '贪心树规则：每次沿单个坐标轴最小化加权基尼不纯度 $G(p) = 2p(1-p)$。',
        explanation:
          '在每个节点上，决策树扫描单个特征上的候选阈值，选择使子节点加权不纯度最小的切分点。由于每次切分都严格水平或垂直，树天然擅长处理量纲混杂的表格特征，无需事先归一化。',
        whyItMatters:
          '解释了为什么梯度提升树（XGBoost/LightGBM）在结构化表格研究数据集上仍是极具竞争力的基线。',
      },
      'c-bagging': {
        term: '装袋集成（随机森林）',
        oneLiner: '在自助重采样数据集上训练 $M$ 棵树并平均其投票结果以压低方差。',
        explanation:
          '单棵深树会记住训练集里的局部怪癖（低偏差、高方差）。在重采样子集上训练 $M$ 棵树并平均其预测概率，可以在保留非线性表达力的同时抵消各自偶然的错误。',
        whyItMatters:
          '通过集成降低方差的思想在现代 AI 中反复出现：model soups、多采样多数投票（self-consistency）以及混合专家（MoE）。',
      },
    },
    resources: {
      'r-1-3-statquest-rf': {
        title: 'StatQuest：随机森林第 1 部分 —— 构建、使用与评估',
        duration: '10 分钟',
        why: '清晰演示如何通过自助采样与集成投票来降低单棵树的方差。',
        exactLocation: '01:00 – 06:30（自助数据集与多树投票）',
      },
      'r-1-3-grin': {
        title: 'Why Do Tree-Based Models Still Outperform Deep Learning on Tabular Data?',
        duration: '15 分钟',
        why: '经典实证论文，揭示归纳偏置如何决定真实基准测试的胜负。',
        exactLocation: '摘要与第 4 节（树与 MLP 的归纳偏置对比）',
        quote: '神经网络倾向于偏好过于平滑的函数且易受无信息特征干扰，而轴对齐树天然擅长刻画不规则的阶梯边界。',
        sourceLabel: 'Grinsztajn 等（NeurIPS 2022）内容提要',
        figureCaption: '重绘示意图：全局线性半空间 vs. 决策树生成的轴对齐矩形决策区域。',
        provenanceNote: '据 Grinsztajn 等（NeurIPS 2022）重绘的概念示意图，非实测数据。',
      },
    },
    codeExercise: {
      title: '在 XOR 上对比线性分类器与轴对齐决策树',
      goal: '在 NumPy 中实现贪心基尼树桩和递归决策树，证明深度 $4$ 的树能解决四象限 XOR，而线性回归和深度 $1$ 树桩仍接近随机猜测。',
      problemStatement: [
        '使用纯 NumPy 从零构建二分类决策树。在每个内部节点上扫描每个特征列的所有唯一阈值，选取使子节点加权基尼不纯度最小的切分 $(j, t)$。',
        '在包含 $120$ 个样本的四象限 XOR 数据集上评估三个模型：线性最小二乘边界、深度 $1$ 树桩与深度 $4$ 轴对齐决策树。',
      ],
      paramDescriptions: {
        X: '特征矩阵，包含 $N$ 行样本与 $D$ 个数值特征（XOR 中 $D = 2$）。',
        y: '取值于 $\\{0, 1\\}$ 的二元整数标签。',
        max_depth: '`build_tree` 的最大递归深度（验证检查中取 `4`）。',
      },
      returns: '`best_stump` 返回元组 `(best_gini, feat_idx, threshold, left_label, right_label)`；`predict_tree(tree, X)` 返回形状为 `(N,)` 的整数预测数组。',
      requirements: [
        '对每个特征 `feat` 和每个唯一候选阈值 `t`，用 `left = X[:, feat] <= t` 划分样本。',
        '跳过 `left` 或 `~left` 为空的退化切分。',
        '计算加权基尼不纯度 `(left.sum() * gini_l + (~left).sum() * gini_r) / n` 并保留最小值。',
        '实现 `predict_tree`，沿 `("split", feat, t, left, right)` 遍历直至到达 `("leaf", label)`。',
      ],
      edgeCases: [
        '为什么选用深度 $4$ 而不是深度 $3$？在对称 XOR 上，根节点各候选切分的不纯度几乎相同（$\\approx 0.50$），因此贪心树桩可能先切掉边缘的一小条噪声——这导致种子 `7` 上深度 $3$ 跌至 `0.733`，而深度 $4$ 在种子 `7`、`1`、`42` 上都能稳定超过 `0.96`。',
        '当 `depth >= max_depth`、`len(y) <= 4` 或节点已纯净（`y.min() == y.max()`）时停止递归。',
      ],
      researchExtension:
        '将 XOR 簇旋转 $45^\\circ$ 后重新运行同一棵深度 $4$ 决策树。观察轴对齐切分因失去与真实坐标系的对齐而出现怎样的性能退化。',
    },
  },

  'm1-4': {
    title: '评估严谨性、类别不平衡与数据泄漏',
    subtitle: '区分排序区分度（ROC-AUC）与依赖类别先验的精确率、代价不对称性以及泄漏陷阱。',
    estimatedTime: '45 分钟',
    masteryCriteria: {
      explain:
        '对比与类别先验无关的排序指标（ROC-AUC 即 $\\Pr(S_+ > S_-)$）与依赖先验的精确率、等于正例占比 $\\pi$ 的 PR-AUC 随机基线，以及非对称 FP/FN 期望决策代价。',
      implement: '在纯 NumPy 中基于排序得分计算精确 ROC-AUC（梯形积分）和阶梯加权 PR-AUC。',
      verify: '确认在 $1:1$ 与 $1:20$ 偏斜之间 ROC-AUC 变化小于 `0.03`，而 PR-AUC 朝基线 $\\pi = 0.048$ 下降超过 `0.35`。',
    },
    transferExercise: {
      title: '非对称代价下的贝叶斯最优阈值',
      prompt:
        '对于输出校准概率 $p = P(y=1 \\mid x)$、假阳性代价为 $C_{\\text{FP}}$、假阴性代价为 $C_{\\text{FN}}$ 的分类器，推导最小化期望决策代价的精确阈值 $p^*$。然后代入 $(C_{\\text{FP}}, C_{\\text{FN}}) = (1, 50)$，解释为何优化 $F_1$ 可能选出显著更差的工作点。',
      hints: [
        '比较预测为正的期望代价 $(1 - p) C_{\\text{FP}}$ 与预测为负的期望代价 $p C_{\\text{FN}}$。',
        '将 $C_{\\text{FP}}=1, C_{\\text{FN}}=50$ 代入 $p^* = C_{\\text{FP}} / (C_{\\text{FP}} + C_{\\text{FN}})$。',
      ],
      verificationChecklist: [
        '直接由期望代价相等条件推导出 $p^* = C_{\\text{FP}} / (C_{\\text{FP}} + C_{\\text{FN}})$。',
        '算出代价比为 `1:50` 时 $p^* \\approx 0.0196$。',
        '说明 $F_1$ 对精确率和召回率对称加权，未纳入真实的错误代价或类别先验。',
      ],
      referenceOutline:
        '预测为正的期望代价为 $(1 - p)C_{\\text{FP}}$，预测为负为 $p C_{\\text{FN}}$。仅当 $(1 - p)C_{\\text{FP}} \\le p C_{\\text{FN}}$ 时预测为正，解得 $p^* = C_{\\text{FP}}/(C_{\\text{FP}} + C_{\\text{FN}}) = 1/51 \\approx 0.0196$。相比之下，$F_1$ 忽略了 TN 以及真实的经济代价不对称性，会把阈值推得过高并造成严重的 FN 代价。',
    },
    keyQuestions: [
      '为什么一个准确率高达 $95\\%$ 或 ROC-AUC 为 $0.86$ 的分类器仍可能产生大量误报？',
      '什么时候必须报告 PR-AUC 而不是单独报告 ROC-AUC？',
      '隐蔽的数据泄漏会如何混入归一化、数据划分或反复调参之中？',
    ],
    justInTimeMath: [
      '混淆矩阵比值：$\\text{TPR}$、$\\text{FPR}$、$\\text{Precision}$ 与 $F_1$',
      'ROC-AUC 的梯形积分 vs. PR-AUC 的阶梯加权求和',
      '为何 $\\text{FPR}$ 的分母是 $N_-$，而 $\\text{Precision}$ 的分母是 $\\text{TP} + \\text{FP}$',
    ],
    concepts: {
      'c-pr-auc': {
        term: 'PR-AUC 与 ROC-AUC',
        oneLiner: 'ROC-AUC 衡量与类别先验无关的排序区分度（$\\Pr(S_+ > S_-)$）；PR-AUC 反映真实先验 $\\pi$ 下的警报纯度。',
        explanation:
          'ROC-AUC 问的是模型把一个随机正例排在随机负例之上的概率（$\\Pr(S_+ > S_-)$），该量对类别先验 $\\pi$ 保持不变。然而业务中的精确率 $\\frac{\\text{TP}}{\\text{TP} + \\text{FP}}$ 显式依赖于 $\\pi$，并与非对称 FP/FN 决策代价相互作用。随机排序器的 ROC-AUC 为 $0.50$，而其 PR-AUC 随机基线等于类别先验 $\\pi$。',
        whyItMatters:
          '罕见事件任务（医疗筛查、异常检测、安全过滤）需要将排序指标与感知先验的精确率、PR-AUC 以及代价加权阈值配套使用。',
      },
      'c-data-leakage': {
        term: '数据泄漏',
        oneLiner: '验证集或测试集信息通过任何路径影响了模型训练或特征制备。',
        explanation:
          '常见的隐蔽诱因包括：在划分数据集之前拟合缩放器或缺失值填充器、训练集与测试集之间混入重复或近重复实体（如同一患者或同一文档），或者对着最终测试集反复挑选超参数。',
        whyItMatters:
          '发生泄漏的基线会比任何代码 bug 更快摧毁实验的科学有效性。每当结果好得反常时，应第一时间排查泄漏。',
      },
      'c-multi-seed': {
        term: '多种子方差报告',
        oneLiner: '跨独立随机种子报告 $\\text{mean} \\pm \\text{std}$，而不是挑选单次最好结果。',
        explanation:
          '数据打乱、参数初始化与 SGD 噪声很容易让验证得分波动 $1\\text{–}3$ 个百分点。如果不提供多种子离散区间，看似 $+0.8\\%$ 的提升将无法与偶然噪声区分开。',
        whyItMatters:
          '可信的实证论文会在受控消融中每次只改变一个变量，并明确报告方差。',
      },
    },
    resources: {
      'r-1-4-statquest-roc': {
        title: 'StatQuest：清晰讲解 ROC 与 AUC',
        duration: '16 分钟',
        why: '用逐步动画将阈值扫描与 ROC 曲线上的每一个点直观对应起来。',
        exactLocation: '01:30 – 09:00（阈值扫描与 AUC 直觉）',
      },
      'r-1-4-saito': {
        title: 'The Precision–Recall Plot Is More Informative than the ROC Plot',
        duration: '15 分钟',
        why: '清晰阐明在罕见事件数据集上，先验不变的 ROC 排序与先验敏感的 PR 曲线之间的本质差异。',
        exactLocation: '引言与仿真结果（平衡 vs. 不平衡场景）',
        quote: '由于 ROC 曲线用庞大的负类总量来归一化假阳性，正类先验很低时，高排序 AUC 完全可能与低精确率并存。',
        sourceLabel: 'Saito & Rehmsmeier（2015）内容提要',
        figureCaption: '相同分类器区分度（$d\' = 1.6$）下的重绘对比：在 $1:20$ 偏斜下 ROC-AUC 保持 $\\approx 0.87$，而 PR-AUC 降至 $\\approx 0.37$（随机基线 $\\pi = 0.048$）。',
        provenanceNote: '据 Saito & Rehmsmeier（2015）绘制的概念示意图；精确高斯曲线可在上方交互实验台中实时计算。',
      },
    },
    codeExercise: {
      title: '在 $1:1$ vs. $1:20$ 偏斜下计算 ROC-AUC 与 PR-AUC',
      goal: '在 NumPy 中不导入 sklearn，从排序得分直接实现 ROC-AUC 与 PR-AUC，验证 $1:20$ 不平衡下 ROC 保持不变而 PR 显著下降。',
      problemStatement: [
        '给定二元真实标签与连续模型得分，在不导入 `sklearn` 的前提下，按得分从高到低扫描所有样本作为决策阈值。',
        '在具有完全相同得分区分度（$S_- \\sim \\mathcal{N}(0, 1)$，$S_+ \\sim \\mathcal{N}(1.6, 1)$）的两个数据集上测试你的评估函数：平衡 $1:1$（$500$ vs. $500$）与不平衡 $1:20$（$500$ vs. $10{,}000$）。',
      ],
      paramDescriptions: {
        y_true: '取值于 $\\{0, 1\\}$ 的二元整数标签数组，至少包含一个正例和一个负例。',
        scores: '连续排序得分；数值越高表示越倾向于正类。',
      },
      returns: '返回取值于 $[0, 1]$ 的 Python 浮点元组 `(roc_auc, pr_auc)`。',
      requirements: [
        '按得分降序排列标签：`order = np.argsort(-scores)`，`y_sorted = y_true[order]`。',
        '累加 `tp = np.cumsum(y_sorted)` 与 `fp = np.cumsum(1 - y_sorted)`。',
        '在 `tpr` 和 `fpr` 开头补 `0.0`，然后用 `np.trapezoid(tpr, fpr)` 对 ROC-AUC 积分。',
        '按 Average Precision 约定计算阶梯加权 PR-AUC：`np.sum((recall - prev_recall) * precision)`。',
      ],
      edgeCases: [
        '计算精确率时使用 `np.maximum(tp + fp, 1.0)` 防止除零。',
        '如果运行环境为 NumPy `< 2.0`，请将 `np.trapezoid` 替换为 `np.trapz`。',
        '在 $1:20$ 偏斜下，随机排序器的 $\\text{ROC-AUC} = 0.50$，而 $\\text{PR-AUC}$ 基线仅为 $\\pi = \\frac{1}{21} \\approx 0.048$。',
      ],
      researchExtension:
        '检查在 $1:20$ 偏斜场景下召回率达到 $80\\%$ 时的精确率，并写一段简短笔记列出你在下次机器学习实验前需要逐项审查的三个泄漏陷阱。',
    },
  },
};
