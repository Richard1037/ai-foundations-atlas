import type { ModuleOverlayMap, StageZhOverlay } from './overlayTypes';

export const STAGE2_ZH: StageZhOverlay = {
  title: '深度学习动力学与从零实现',
  duration: '4–6 周',
  summary:
    '通过直接用代码实现 Autodiff 与深层网络，彻底拆解反向传播、信号传播、残差网络与优化器动力学。',
};

export const STAGE2_MODULES_ZH: ModuleOverlayMap = {
  // =========================================================================
  // 模块 2.1 — 自动微分与计算图
  // =========================================================================
  'm2-1': {
    title: '自动微分与计算图',
    subtitle: '从标量 `micrograd` 引擎出发，理解反向模式 Autodiff 与张量 VJP。',
    estimatedTime: '4–5 小时',
    keyQuestions: [
      '对于标量损失函数，为什么反向模式反向传播在渐近复杂度上远优于有限差分和前向模式 AD？',
      '前向传播期间必须缓存哪些中间原值（primal values），才能在反向规则中求值？',
      '在深层 Transformer 训练中，缓存激活值会带来什么 GPU 显存瓶颈？',
    ],
    justInTimeMath: [
      '有向无环图上的多元链式法则：$\\bar{u} = \\sum_{c} \\frac{\\partial c}{\\partial u}\\,\\bar{c}$',
      '雅可比–向量积（JVP: $J v$）与向量–雅可比积（VJP: $v^\\top J$）',
      '中心有限差分校验：$\\frac{\\mathcal{L}(\\theta + \\varepsilon) - \\mathcal{L}(\\theta - \\varepsilon)}{2\\varepsilon}$',
    ],
    concepts: {
      'c-reverse-ad': {
        term: '反向模式自动微分（反向传播）',
        oneLiner: '从单个标量损失 $\\mathcal{L}$ 出发，只需一次逆序遍历即可将伴随量传播至全部参数。',
        explanation:
          '当神经网络将 $P$ 个参数映射为单个标量损失 $\\mathcal{L} \\in \\mathbb{R}$ 时，反向模式 AD 会把基本算子记录为 DAG，并按拓扑逆序回溯——仅以常数倍的前向计算开销即可同时算出全部 $P$ 个偏导数。',
        whyItMatters:
          'PyTorch autograd、JAX `grad` 等所有现代深度学习框架都构建在反向模式 AD 之上。',
      },
      'c-vjp': {
        term: '向量–雅可比积（VJP）',
        oneLiner: '直接计算反向梯度缩并 $v^\\top J$，无需显式构造完整的 Jacobian 矩阵 $J$。',
        explanation:
          '对于 $\\mathbb{R}^n \\to \\mathbb{R}^m$ 的网络层，完整的 Jacobian 矩阵 $J$ 包含 $m \\times n$ 个元素。反向传播中我们只需要它与上游伴随行向量 $v$ 的乘积 $v^\\top J$，从而将昂贵的矩阵构造转化为高效的线性缩并。',
        whyItMatters:
          '掌握 VJP 是编写自定义 Triton/CUDA 反向核函数以及实现显存最优激活重计算（checkpointing）的前提。',
      },
      'c-topo-accum': {
        term: '扇出节点梯度累加',
        oneLiner: '被复用的计算图节点必须使用 `+=` 累加来自下游各分支的梯度，而不能用 `=` 覆盖。',
        explanation:
          '只要某个标量变量或权重张量输入到多个下游分支（如残差路径、共享权重或 $a + a$），多元链式法则就要求把到达该节点的每一条路径的敏感度全部相加。',
        whyItMatters:
          '在自定义反向实现中漏写 `+=` 会造成隐蔽的梯度错误，且损失有时仍会略微下降，极难察觉。',
      },
      'c-grad-check': {
        term: '数值梯度校验',
        oneLiner: '在 `float64` 精度下，用中心有限差分交叉核对解析反向代码。',
        explanation:
          '对每个坐标施加 $\\pm \\varepsilon$（$\\varepsilon = 10^{-6}$）扰动可获得 $O(\\varepsilon^2)$ 截断误差。将解析 VJP 输出与中心有限差分对比，能立刻捕获符号翻转、系数遗漏或广播错误。',
        whyItMatters:
          '在投入大量 GPU 时长训练任何新损失项或自定义层之前，这是首要的防御性健全检查。',
      },
    },
    resources: {
      'r-2-1-karpathy': {
        title: 'Andrej Karpathy：从零构建 micrograd',
        duration: '2.5 小时',
        why: '最经典的代码优先讲解，逐行带你实现标量反向模式 Autodiff 引擎。',
        exactLocation: '完整课程与现场编码（Value 类及 backward 实现）',
      },
      'r-2-1-3b1b': {
        title: '3Blue1Brown：反向传播微积分',
        duration: '10 分钟',
        why: '用精炼的几何直觉将网络链路上各层的局部斜率与反向模式更新联系起来。',
        exactLocation: 'Deep Learning 第 4 章（完整视频）',
      },
      'r-2-1-baydin': {
        title: '机器学习中的自动微分综述',
        duration: '25 分钟',
        why: '权威综述，清晰区分 AD 与数值有限差分、符号微分表达式膨胀的本质差异。',
        exactLocation: '第 2–3 节（前向模式与反向模式 AD）',
        quote:
          '自动微分通过将程序执行分解为基本算子并沿链式法则累加伴随量，以机器精度精确求解计算机程序的导数。',
        sourceLabel: 'Baydin 等人（2018）要点改述',
        figureCaption:
          '重绘示意图：前向求值缓存中间原值（$z, a$），从而只需一次反向 VJP 扫描即可同时得到所有参数的精确梯度。',
        provenanceNote: '基于 Baydin 等人（2018）绘制的概念示意图；仅作 DAG 示例。',
      },
    },
    codeExercise: {
      title: '构建标量反向模式 `Value` 自动微分引擎',
      goal: '实现支持 `+`、`*`、`**`、`tanh` 与拓扑排序 `backward()` 的极简 `Value` 类，并用中心有限差分（$\\varepsilon = 10^{-6}$）完成验证。',
      problemStatement: [
        '构建一个纯 Python 的标量 Autodiff 引擎，复现 PyTorch 动态计算图的核心机制。每次算术运算都返回一个新 `Value` 节点，记录父节点 `_prev` 与局部反向闭包 `_backward`。',
        '在 $\\mathcal{L} = (\\tanh(w_1 x_1 + w_2 x_2 + b) - y)^2$ 上验证引擎与中心有限差分的误差小于 $10^{-8}$，并在扇出复用节点 $z = (a + a) a^2$ 上验证 `+=` 梯度累加是否正确。',
      ],
      paramDescriptions: {
        data: '图节点中存储的标量原值。',
        other: '右操作数；若为标量则自动封装为 `Value`（在 `__pow__` 中须为数值指数）。',
        'x1, x2, w1, w2, b, y': '供 `scalar_loss_grads` 求值的输入、权重、偏置与标量目标。',
      },
      returns: '`scalar_loss_grads` 返回 `(loss_data, [dx1, dx2, dw1, dw2, db, dy])`，元素均为 Python 浮点数。',
      requirements: [
        '在每个 `_backward()` 闭包中仅使用 `+=` 累加梯度，确保扇出节点汇总所有路径贡献。',
        '支持反向运算符（`__radd__`、`__rmul__`、`__rsub__`）与取负/减法（`__neg__`、`__sub__`）。',
        '在 `backward()` 中从 `self` 出发做后序拓扑排序，置 `self.grad = 1.0`，再按 `reversed(topo)` 顺序调用 `_backward()`。',
        '在 `tanh()` 中缓存 `t = math.tanh(self.data)`，并在其反向规则中复用 `1.0 - t * t`。',
      ],
      edgeCases: [
        '若同一节点被复用两次（例如在 `a = 2.0` 时计算 `z = (a + a) * (a ** 2)`），误用 `=` 而非 `+=` 会丢掉一条分支，无法得到正确梯度 $24.0$。',
        '在 `__pow__` 中加入类型检查，遇到非数值指数时抛出 `TypeError`。',
      ],
      researchExtension:
        '为 `Value` 补充 `exp()` 与 `log()` 方法，并在带 `logsumexp` 数值稳定平移的 $3$ 分类交叉熵损失上校验反向模式梯度。',
    },
    masteryCriteria: {
      explain: '解释标量损失场景下反向模式 AD 为何优于有限差分和前向模式，以及扇出节点为何必须使用 `+=` 累加。',
      implement: '实现带拓扑排序与 `+`、`*`、`**`、`tanh` 局部反向闭包的标量 `Value` DAG 引擎。',
      verify: '通过误差小于 `1e-8` 的中心有限差分梯度校验，并在 `a = 2` 时对复用节点 `z = (a + a) * a^2` 复现 `dz/da = 24.0`。',
    },
    transferExercise: {
      title: '推导 Softmax + 交叉熵融合 VJP',
      prompt: '给定 logits $z \\in \\mathbb{R}^C$ 与目标类别索引 $y$，在不显式构造 $C \\times C$ Softmax Jacobian 的前提下，直接推导 $\\mathcal{L} = -\\log \\operatorname{softmax}(z)_y$ 对 $z_i$ 的解析梯度 $\\partial \\mathcal{L} / \\partial z_i$。解释为什么框架会将 softmax 与对数似然融合成单个算子。',
      hints: [
        '先将损失写为 $\\mathcal{L} = -z_y + \\log \\sum_j e^{z_j}$，再直接对 $z_i$ 求偏导。',
        '对比直接融合与先物化 `softmax(z)` 再取 `log(p)` 两种做法的显存开销与数值稳定性。',
      ],
      verificationChecklist: [
        '清晰推导出 $\\partial \\mathcal{L} / \\partial z_i = p_i - \\mathbb{1}[i = y]$。',
        '在 `float64` 下用中心有限差分验证（或分析极端 logit 平移下的稳定性）。',
        '说明算子融合如何避免接近零的概率取对数造成 $O(C)$ 溢出，并消去多余的中间 Jacobian 计算。',
      ],
      referenceOutline: '利用 log-sum-exp 恒等式 $\\mathcal{L} = -z_y + \\log \\sum_j e^{z_j}$ 直接求导，得 $\\partial \\mathcal{L} / \\partial z_i = \\frac{e^{z_i}}{\\sum_j e^{z_j}} - \\mathbb{1}[i = y] = p_i - y_i$。融合消除了除以极小概率 $p_y$ 的步骤（避免梯度爆炸），也省去了存储额外中间向量的开销。',
    },
  },

  // =========================================================================
  // 模块 2.2 — 信号传播、初始化与归一化
  // =========================================================================
  'm2-2': {
    title: '信号传播、初始化与归一化',
    subtitle: '在数十层堆叠的网络中，让激活值与梯度保持 $O(1)$ 量级。',
    estimatedTime: '4 小时',
    keyQuestions: [
      '在没有归一化的朴素深层网络中，为什么激活值和梯度会随深度呈几何级增长或消失？',
      '为什么 Transformer 更偏好 LayerNorm 或 RMSNorm，而非 BatchNorm？',
      '相比 LayerNorm，RMSNorm 究竟省去了哪些计算与访存操作？',
    ],
    justInTimeMath: [
      '方差递推：$\\operatorname{Var}\\!\\left(\\sum_{j=1}^{d} w_{ij} x_j\\right) = d\\,\\operatorname{Var}(w)\\,\\mathbb{E}[x^2]$',
      'ReLU 的 Kaiming（He）缩放：$\\sigma_w = \\sqrt{2 / d_{\\text{in}}}$，对比 Xavier：$\\sigma_w = 1 / \\sqrt{d_{\\text{in}}}$',
      'RMSNorm 缩放：$\\hat{x} = x / \\sqrt{\\frac{1}{d}\\sum_j x_j^2 + \\varepsilon}$',
    ],
    concepts: {
      'c-kaiming': {
        term: 'Kaiming（He）初始化',
        oneLiner: '按 $\\sqrt{2 / d_{\\text{in}}}$ 缩放初始权重，使 ReLU 网络在各层间维持二阶矩量级。',
        explanation:
          '在零均值对称预激活分布假设下，ReLU 会在每一层截去一半能量（$\\mathbb{E}[\\operatorname{ReLU}(z)^2] = \\tfrac{1}{2}\\operatorname{Var}(z)$）。将权重方差设为 $2 / d_{\\text{in}}$ 正好抵消这一减半效应，使前向激活即便在 $20+$ 层深度下依然保持 $O(1)$。',
        whyItMatters:
          '它是极大更新参数化（$\\mu\\text{P}$）等现代宽度不变缩放理论的直接基石。',
      },
      'c-rmsnorm': {
        term: 'LayerNorm 与 RMSNorm',
        oneLiner: '对每个 token 沿特征通道独立归一化；RMSNorm 进一步省去减均值步骤。',
        explanation:
          'BatchNorm 会在批内不同样本之间产生耦合，并在单 token 自回归解码时失效。LayerNorm 对每个向量沿自身特征维度独立归一化；RMSNorm 去掉了均值平移，在保持尺度不变性的同时降低了核函数延迟。',
        whyItMatters:
          'Pre-RMSNorm 残差块已成为 Llama、Mistral、Qwen 与 Gemma 等模型家族的标准稳定骨架。',
      },
      'c-vanishing': {
        term: '梯度消失与梯度爆炸',
        oneLiner: '在缺少跳跃连接的朴素深层堆叠中，连续的 Jacobian 乘积会使范数按几何级数趋近 $0$ 或 $\\infty$。',
        explanation:
          '若每层将范数缩放 $c \\neq 1$ 倍，堆叠 $L$ 层就会缩放 $c^L$ 倍。即使只是轻度失准（$c = 0.7$ 或 $c = 1.4$），在二十余层内就会让第 $1$ 层几乎冻结或直接溢出为 `NaN`。',
        whyItMatters:
          '绘制逐层激活与梯度标准差能在几分钟内定位初始化故障，避免浪费数天 GPU 训练时间。',
      },
      'c-mup': {
        term: '极大更新参数化（$\\mu$P）',
        oneLiner: '随宽度 $d$ 联合缩放初始化与学习率，使最优超参数能跨模型规模迁移。',
        explanation:
          '即便初始化时刻的激活值为 $O(1)$，训练过程中的梯度更新步长仍可能随宽度漂移。$\\mu$P 推导出随宽度变化的精确缩放律，从而可在小代理模型上调参，直接预测 $10\\times$ 宽度模型的最优学习率。',
        whyItMatters:
          '显著降低扩展基础模型时昂贵的超参数搜索成本。',
      },
    },
    resources: {
      'r-2-2-karpathy': {
        title: 'Andrej Karpathy：激活值、梯度与 BatchNorm',
        duration: '1.9 小时',
        why: '极具实操价值的诊断课，带你亲眼排查激活饱和、死神经元、Kaiming 缩放与归一化层。',
        exactLocation: 'makemore Part 3（完整课程）',
      },
      'r-2-2-he': {
        title: '深入研究整流线性单元（Kaiming 初始化）',
        duration: '20 分钟',
        why: '严密推导为何 Xavier 在 ReLU 上停滞不前，以及 $\\sqrt{2 / d_{\\text{in}}}$ 如何打通极深网络训练。',
        exactLocation: '第 2.2 节（滤波器权重初始化）',
        quote:
          '在零均值对称预激活分布假设下，计入整流函数将一半输入置零的效应后，方差因子 $2 / n_l$ 可防止信号随深度几何衰减或爆炸。',
        sourceLabel: 'He 等人（2015）要点改述',
        figureCaption:
          '重绘示意图：24 层网络上的对数尺度激活方差，对比爆炸、消失以及 Kaiming + RMSNorm 稳定传播曲线。',
        provenanceNote: '基于 He 等人（2015）绘制的概念示意图；非实测实验数据。',
      },
      'r-2-2-rmsnorm': {
        title: '均方根层归一化（RMSNorm）',
        duration: '15 分钟',
        why: '证明 LayerNorm 的稳定作用源自重缩放不变性而非均值中心化，并借此加速核函数。',
        exactLocation: '第 2–3 节（RMSNorm 数学形式）',
      },
    },
    codeExercise: {
      title: '20 层 ReLU 方差传播与 `rmsnorm` 实现',
      goal: '实现 `rmsnorm(x, eps=1e-6)`，并在 NumPy 中仿真 $20$ 层 ReLU MLP，对比 naive、too_small、kaiming 与 kaiming + Pre-RMSNorm 四种设定下的激活标准差。',
      problemStatement: [
        '将高斯批数据 $X_0 \\sim \\mathcal{N}(0, 1)^{256 \\times 128}$ 依次传入 $20$ 层线性 + ReLU 结构，对比四种模式：`naive`（$\\sigma_w = 1.0$）、`too_small`（$\\sigma_w = 0.05$）、`kaiming`（$\\sigma_w = \\sqrt{2/d}$）与带 Pre-RMSNorm 的 `kaiming`。',
        '定量验证第 $20$ 层时：naive 会爆炸超过 $10^{12}$，too_small 会塌缩低于 $10^{-6}$，而 Kaiming 与 Kaiming + RMSNorm 均稳稳保持在 $O(1)$。',
      ],
      paramDescriptions: {
        x: '沿最后一个特征轴执行归一化的输入张量。',
        eps: '防止除零的小正数常量（默认 `1e-6`）。',
        init: '权重标准差初始化模式。',
        use_rmsnorm: '若为 `True`，在每次线性投影前先应用 `rmsnorm(h)`。',
      },
      returns: '`rmsnorm` 返回与 `x.shape` 相同的数组；`propagate_relu_mlp` 返回长度为 `depth` 的列表，记录每层预激活标准差 `std(z)`。',
      requirements: [
        '沿 `axis=-1, keepdims=True` 计算 RMS，以便同时兼容一维向量与二维批数组广播。',
        '在循环前使用 `rng = np.random.default_rng(seed)` 初始化一次 `h = rng.standard_normal((n_samples, width))`。',
        '每层内按顺序执行：按需 `h = rmsnorm(h)`，采样 `W = rng.normal(0.0, scale, size=(width, width))`，计算 `z = h @ W`，追加 `float(np.std(z))`，再执行 `h = np.maximum(0.0, z)`。',
      ],
      edgeCases: [
        '对任意正标量 `c > 0`（在 `eps` 误差范围内），`rmsnorm(c * x)` 必须等于 `rmsnorm(x)`。',
        '在 `width = 128`、`depth = 20` 时，`naive` 会达到约 $1.78 \\times 10^{18}$——足以在 `float32`/`float16` 中溢出，但在 NumPy `float64` 中仍为有限值。',
      ],
      researchExtension:
        '将 ReLU 替换为 SiLU / SwiGLU，实测要使 $50$ 层网络的预激活方差严格维持在 $1.0$ 所需的经验增益常数。',
    },
    masteryCriteria: {
      explain: '准确陈述 Kaiming $\\sqrt{2/d_{\\text{in}}}$ 背后的零均值对称分布假设，并解释 Transformer 为何偏好 RMSNorm 而非 BatchNorm。',
      implement: '实现末轴 `rmsnorm` 以及对比 `naive`、`too_small`、`kaiming`、`kaiming + rmsnorm` 的 20 层 ReLU 方差仿真。',
      verify: '确认第 20 层预激活标准差在 `naive` 下爆炸、在 `too_small` 下消失、在 Kaiming/RMSNorm 下保持 $O(1)$，且满足正尺度不变性 `rmsnorm(7.5*x) == rmsnorm(x)`。',
    },
    transferExercise: {
      title: '无分支缩放下的残差方差增长',
      prompt: '考虑一个 $L$ 层 Pre-RMSNorm 残差堆叠 $x_{\\ell+1} = x_\\ell + F_\\ell(\\operatorname{RMSNorm}(x_\\ell))$，假设每个残差分支 $F_\\ell$ 输出互不相关的单位方差向量。求 $\\operatorname{Var}(x_L)$ 关于 $L$ 的表达式，并推导经典的 GPT-2 输出投影初始化因子 $1/\\sqrt{2L}$（计入注意力与 MLP 两个子层）。',
      hints: [
        '独立随机变量相加时方差直接累加：$\\operatorname{Var}(x_{\\ell+1}) = \\operatorname{Var}(x_\\ell) + \\operatorname{Var}(F_\\ell)$。',
        '若每个 Transformer 块包含 2 次残差相加（Attention 与 FFN），则共有 $2L$ 个子层。',
      ],
      verificationChecklist: [
        '证明无缩放时 $\\operatorname{Var}(x_L)$ 按 $O(L)$ 线性增长。',
        '推导出分支方差需取 $1/(2L)$，即标准差缩放因子为 $1/\\sqrt{2L}$。',
        '将该结论联系到 Pre-Norm 模型在训练早期能承受更大深度的原因。',
      ],
      referenceOutline: '在不相关单位方差增量下，$\\operatorname{Var}(x_L) = \\operatorname{Var}(x_0) + 2L \\cdot \\sigma_F^2$。将残差输出投影（`W_o`、`W_down`）的标准差设为 $\\sigma_F = 1/\\sqrt{2L}$，即可让残差流总方差有界于 $\\operatorname{Var}(x_0) + 1 = O(1)$，与深度 $L$ 无关。',
    },
  },

  // =========================================================================
  // 模块 2.3 — 优化动力学与损失地形
  // =========================================================================
  'm2-3': {
    title: '优化动力学与损失地形',
    subtitle: '跳跃连接、AdamW 解耦权重衰减、Warmup + Cosine 学习率调度与顿悟现象（Grokking）。',
    estimatedTime: '4–5 小时',
    keyQuestions: [
      '为什么在 Adam 内部直接加入 $L_2$ 正则项会与解耦的 AdamW 产生截然不同的收缩行为？',
      'ResNet 残差跳跃连接如何平滑原本混沌的深层损失地形？',
      '顿悟现象（Grokking）揭示了记忆、权重衰减与泛化之间怎样的相互作用？',
    ],
    justInTimeMath: [
      '解耦 AdamW 更新步：$w_{t+1} = (1 - \\eta_t \\lambda) w_t - \\eta_t \\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t} + \\varepsilon}$',
      '偏差修正矩估计：$\\hat{m}_t = m_t / (1 - \\beta_1^t)$，$\\hat{v}_t = v_t / (1 - \\beta_2^t)$',
      '余弦退火：$\\eta_t = \\eta_{\\min} + \\frac{1}{2}(\\eta_{\\max} - \\eta_{\\min})(1 + \\cos(\\pi \\tau))$',
    ],
    concepts: {
      'c-adamw': {
        term: 'AdamW（解耦权重衰减）',
        oneLiner: '在 Adam 自适应分母之外直接对权重施加乘法收缩 $(1 - \\eta \\lambda)$。',
        explanation:
          '在耦合式 Adam + $L_2$ 中，惩罚项 $\\lambda w$ 会被 $\\sqrt{\\hat{v}_t}$ 相除：历史梯度大的参数几乎不衰减，而梯度稀疏的权重则收缩剧烈。解耦后，权重按与梯度尺度无关的统一比例衰减。',
        whyItMatters:
          '几乎所有前沿 LLM、ViT 与扩散模型训练管线的默认基准优化器。',
      },
      'c-resnet': {
        term: '残差连接（跳跃路径）',
        oneLiner: '计算 $x + F(x)$，让反向传播梯度能沿无衰减的恒等项 $+1$ 畅通无阻。',
        explanation:
          '各层不再从头拟合完整映射 $H(x)$，而是学习较小的残差修正 $F(x)$。基于滤波器归一化的损失地形可视化显示，跳跃路径能消除混沌沟壑，形成宽阔平滑的盆地。',
        whyItMatters:
          '它不仅催生了 $100+$ 层视觉模型，其形成的“残差流”也是 Transformer 可解释性研究的核心概念。',
      },
      'c-warmup-cosine': {
        term: 'Warmup + Cosine 学习率调度',
        oneLiner: '初期线性升温 $\\eta_t$ 以规避早期发散，随后沿半余弦曲线平滑降温。',
        explanation:
          '训练初期二阶矩估计 $v_t$ 噪声较大且局部曲率变化剧烈。Warmup 保护早期更新步不致失稳，随后的余弦退火逐步放慢步长，让参数沉入更平坦的极小值区域。',
        whyItMatters:
          '几乎所有稳定的大规模预训练任务都会将 AdamW 与线性预热及余弦（或 WSD）衰减搭配使用。',
      },
      'c-grokking': {
        term: '顿悟现象（Grokking）',
        oneLiner: '模型在训练集达到 $100\\%$ 记忆准确率很久之后，验证准确率突然跃升实现泛化。',
        explanation:
          '在模运算等算法任务中，训练损失归零后的数千步内验证准确率可能一直停留在随机水平，随后骤然跳至 $100\\%$。持续的权重衰减不断惩罚高范数记忆回路，最终迫使结构紧凑的通用算法回路胜出。',
        whyItMatters:
          '生动证明了优化轨迹与正则化会深刻塑形神经网络最终学到的内部算法。',
      },
    },
    resources: {
      'r-2-3-landscape': {
        title: '可视化神经网络的损失地形',
        duration: '20 分钟',
        why: '提出滤波器级归一化方法，直观揭示 ResNet 跳跃连接如何展平混沌的损失曲面。',
        exactLocation: '第 3–4 节（滤波器归一化与跳跃连接）',
        quote:
          '没有跳跃连接时，深层网络损失地形会碎裂为混沌的沟壑；加入残差快捷路径后，损失面会平滑地恢复出近乎凸的全局盆地。',
        sourceLabel: 'Li 等人（2018）要点改述',
        figureCaption:
          '基于 Li 等人（2018）重绘的示意图：滤波器归一化后的一维损失切片，对比朴素深层网络与残差架构。',
        provenanceNote: '基于 Li 等人（2018）的概念重绘；非真实损失曲面扫描数据。',
      },
      'r-2-3-adamw': {
        title: '解耦权重衰减正则化（AdamW）',
        duration: '20 分钟',
        why: '阐明 $L_2$ 正则化与权重衰减在自适应优化器中并不等价，并用 AdamW 修复这一失配。',
        exactLocation: '第 2–3 节（算法 2：AdamW 对比 Adam+L2）',
      },
      'r-2-3-grokking': {
        title: '顿悟：小型算法数据集上超越过拟合的泛化',
        duration: '15 分钟',
        why: '提供清晰的实验窗口，观察权重衰减与长程优化驱动的延迟相变现象。',
        exactLocation: '第 1–3 节及图 1',
      },
    },
    codeExercise: {
      title: '耦合 Adam+$L_2$ 与解耦 AdamW 收缩比例验证',
      goal: '在 NumPy 中实现 `adam_l2_step` 与 `adamw_step`，证明 AdamW 能产生与梯度幅值无关的精确比例权重收缩 $\\eta \\lambda$。',
      problemStatement: [
        '在两个初始相同的权重 $w = [2.0, 2.0]$ 上对比单步更新，其梯度历史相差 $100\\times$（$g = [0.05, 5.0]$）。',
        '测量单独由权重衰减引起的相对收缩量 $(w_{\\text{base}} - w_{\\text{reg}}) / w_0$（其中 $w_{\\text{base}}$ 对应 $\\lambda = 0$）。证明 AdamW 在两个坐标上都实现精确且均匀的收缩 $\\eta \\lambda = 0.001000$，而耦合 Adam+$L_2$ 对大梯度坐标的收缩幅度要小 $100\\times$ 以上。',
      ],
      paramDescriptions: {
        'w, g, m, v': '参数向量、当前梯度、一阶矩与二阶矩数组。',
        t: '从 1 开始计数的步数，用于偏差修正 $(1 - \\beta^t)$。',
        'lr, wd': '学习率 $\\eta$ 与权重衰减系数 $\\lambda$。',
        'beta1, beta2, eps': 'Adam 矩衰减率与数值稳定项。',
      },
      returns: '返回更新后的 NumPy 数组元组 `(w_new, m_new, v_new)`。',
      requirements: [
        '在 `adam_l2_step` 中，先构造 `g_eff = g + wd * w`，再用 `g_eff` 更新 `m_new` 与 `v_new`。',
        '在 `adamw_step` 中，仅用原始梯度 `g` 更新 `m_new` 与 `v_new`，再在减去自适应步长前执行 `w * (1.0 - lr * wd)`。',
        '不得原地修改输入数组。',
      ],
      edgeCases: [
        '当 `wd = 0.0` 时，`adam_l2_step` 与 `adamw_step` 必须给出完全一致的输出。',
        '当 `t = 1` 且 `g = 0`、`m = 0`、`v = 0` 时，`adamw_step` 必须精确返回 `w * (1.0 - lr * wd)`。',
        '测试中使用了 `t = 10` 的预热状态 `m0, v0`：因为在 `t = 1` 且零初始状态下，`m_hat / sqrt(v_hat)` 会退化为 `sign(g_eff)`，掩盖幅值差异。',
      ],
      researchExtension:
        '实现 $T = 1{,}000$ 步的线性预热 + 余弦衰减调度，在带噪二次函数上将峰值 $\\eta_{\\max}$ 放大 $2\\times$，对比耦合 Adam+$L_2$ 与 AdamW 的最终参数范数。',
    },
    masteryCriteria: {
      explain: '从数学上对比耦合 Adam+$L_2$ 与解耦 AdamW 的差异，并解释残差跳跃连接为何能展宽损失盆地。',
      implement: '在纯 NumPy 中实现带偏差修正矩估计且不修改输入数组的 `adam_l2_step` 与 `adamw_step`。',
      verify: '确认在 $100\\times$ 梯度差距下 AdamW 仍保持均匀的相对收缩 $\\eta\\lambda = 0.001000$，而 Adam+$L_2$ 出现强烈不对称收缩。',
    },
    transferExercise: {
      title: '为何权重衰减应跳过 1D 归一化参数与偏置',
      prompt: '解释为什么主流 LLM 训练配方会将 `RMSNorm` 缩放参数 $\\gamma$ 和偏置 $b$ 放入 `weight_decay=0.0` 参数组，只对 2D 线性矩阵 $W$ 施加解耦权重衰减。若在固定 $W$ 时大幅衰减 $\\gamma$，Pre-RMSNorm 块在几何上会发生什么？',
      hints: [
        '回顾 RMSNorm 会先除以 $\\sqrt{\\text{mean}(x^2) + \\varepsilon}$，再乘以 $\\gamma$。',
        '从有效步长与残差增益控制角度对比权重矩阵收缩和缩放参数收缩的差异。',
      ],
      verificationChecklist: [
        '认识到衰减 $W$ 会改变尺度不变层中的方向平衡与有效学习率。',
        '解释了衰减偏置会无谓拉偏基线，衰减 $\\gamma$ 会压低残差分支相对强度。',
        '点明 PyTorch/nanoGPT 通用规则：仅对 `p.dim() >= 2` 的张量施加衰减（权重绑定时需留意嵌入层）。',
      ],
      referenceOutline: '偏置与一维归一化缩放因子直接平移或缩放激活值，而不会增加矩阵的谱容量。衰减 $\\gamma$ 会相对恒等跳跃路径压小残差分支（且在激活值较小时与 $\\varepsilon$ 产生耦合），损害表达能力。现代配方通常按参数维度分组，仅对二维投影矩阵应用解耦权重衰减。',
    },
  },

  // =========================================================================
  // 模块 2.4 — 架构归纳偏置
  // =========================================================================
  'm2-4': {
    title: '架构归纳偏置',
    subtitle: '稠密 MLP、Toeplitz 卷积、因果 RNN/SSM 与基于内容的 Attention。',
    estimatedTime: '4 小时',
    keyQuestions: [
      '究竟是什么对称先验区分了 MLP、CNN、RNN/SSM 与 Transformer？',
      '为什么循环卷积算子能与平移算子交换，而稠密线性层不能？',
      '$O(N)$ 状态空间模型与 $O(N^2)$ 自注意力在计算量与精确召回能力之间存在怎样的权衡？',
    ],
    justInTimeMath: [
      '等变条件：对循环平移算子 $S_s$ 满足 $f(S_s x) = S_s f(x)$',
      '循环一维卷积的循环 Toeplitz 矩阵形式：$y_i = \\sum_{j=0}^{K-1} k_j x_{(i - j) \\bmod N} = (T x)_i$',
      '串行深度与上下文代价：$O(1)$ 并行深度对比 $O(N)$ 循环步数',
    ],
    concepts: {
      'c-translation-eq': {
        term: '平移等变性（CNN）',
        oneLiner: '输入信号平移 $s$ 个位置，卷积输出也同步平移完全相同的偏移 $s$。',
        explanation:
          '沿对角线共享权重会将稠密 $N \\times N$ 矩阵压缩为仅含 $K$ 个独立参数的稀疏 Toeplitz 带状矩阵。在某个位置学到的特征检测器，会自动泛化到信号中的所有其他位置。',
        whyItMatters:
          '解释了为什么在小规模视觉/音频数据集上卷积先验占优，而在互联网规模数据上更灵活的 Attention 胜出。',
      },
      'c-toeplitz': {
        term: 'Toeplitz / 循环矩阵',
        oneLiner: '矩阵元素严格只依赖相对偏移 $(i - c)$，在代数上精确刻画卷积权重共享。',
        explanation:
          '将卷积显式写成矩阵乘法 $T x$ 会揭示它其实是受强约束的线性层子集。这种约束将参数量从 $N^2$ 降至 $K$，并在代数上保证平移等变性。',
        whyItMatters:
          '将经典空间信号处理与深度神经网络架构及基于 FFT 的长卷积直接打通。',
      },
      'c-ssm': {
        term: '循环 / 状态空间模型（SSM）',
        oneLiner: '将序列历史压缩到定长状态向量中，实现 $O(1)$ 的单 token 推理显存。',
        explanation:
          '现代选择性 SSM（如 Mamba）利用输入相关门控与硬件感知的并行扫描实现 $O(N)$ 时间训练——其代价是放弃了 Attention 对任意远端 token 的无损精确召回能力。',
        whyItMatters:
          '推动了面向百万 token 上下文的 Attention + SSM 混合架构前沿研究。',
      },
      'c-content-routing': {
        term: '基于内容的动态路由（Attention）',
        oneLiner: '由 query–key 相似度动态计算交互权重，而非绑定固定空间偏移。',
        explanation:
          '每个 token 不再局限于固定邻域连线，而是扫描整段序列中的候选键来检索相关信息。这种数据依赖的连接模式能原生处理句法、指代消解与跨模态推理。',
        whyItMatters:
          '这正是 Transformer 能用同一骨架统一语言、视觉、音频、代码与机器人任务的核心原因。',
      },
    },
    resources: {
      'r-2-4-gdl': {
        title: '几何深度学习：网格、群、图、测地线与规范场',
        duration: '30 分钟',
        why: '用一套统一的数学视角——对称群与等变性——串起 CNN、GNN、RNN 与 Transformer。',
        exactLocation: '第 3–4 节（几何先验与蓝图）',
        quote:
          '归纳偏置在形式上体现为要求神经网络层对数据域固有的对称变换保持等变性或不变性。',
        sourceLabel: 'Bronstein 等人（2021）要点改述',
        figureCaption:
          '重绘示意图，对比归纳偏置谱系上的连接掩码：不共享权重的稠密 MLP、对角共享的一维卷积、因果三角 RNN 与动态 Attention。',
        provenanceNote: '基于 Bronstein 等人（2021）的概念示意图；仅作 4×4 掩码示例。',
      },
      'r-2-4-mamba': {
        title: 'Mamba：基于选择性状态空间的线性时间序列建模',
        duration: '20 分钟',
        why: '展示如何通过引入输入相关选择机制，让线性时间循环 SSM 获得内容感知推理能力。',
        exactLocation: '第 2–3 节（选择性 SSM）',
      },
      'r-2-4-uva': {
        title: 'UvA 深度学习课程 Notebooks',
        duration: '2 小时',
        why: '清晰并列的 CNN、GNN 与 Transformer 模块 PyTorch 实现。',
        exactLocation: 'Tutorials 5（ConvNets）与 6（Transformers）',
      },
    },
    codeExercise: {
      title: '循环一维卷积、Toeplitz 等价性与等变性校验',
      goal: '在 NumPy 中实现 `conv1d_circular(x, k)` 与 `toeplitz_circulant(k, n)`，验证两者数值完全等价，并证明循环平移等变性（对比稠密矩阵失效）。',
      problemStatement: [
        '给定一维信号 $x \\in \\mathbb{R}^N$ 与卷积核 $k \\in \\mathbb{R}^K$（$K \\le N$），一方面用索引取模直接实现循环卷积，另一方面显式构造对应的 $N \\times N$ 循环 Toeplitz 矩阵 $T$。',
        '同时验证数值等价性（$T x = \\text{conv}(x, k)$，误差 $< 10^{-12}$）与平移等变性（$\\text{conv}(\\text{roll}(x, s), k) = \\text{roll}(\\text{conv}(x, k), s)$），并与随机稠密矩阵 $W$ 形成对比。',
      ],
      paramDescriptions: {
        x: '长度为 $N$ 的一维输入信号数组。',
        k: '长度为 $K \\le N$ 的一维卷积核。',
        n: '与信号长度匹配的方阵维度 $N$。',
      },
      returns: '`conv1d_circular` 返回形状 `(N,)` 的浮点数组；`toeplitz_circulant` 返回形状 `(N, N)` 的循环浮点矩阵。',
      requirements: [
        '每当 `len(k) > len(x)`（或 `len(k) > n`）时抛出 `ValueError`。',
        '使用精确的取模索引 `(i - j) % n`，与标准离散循环卷积定义一致（而非互相关）。',
        '以 `dtype=float` 干净地填充 `T[i, (i - j) % n] = k[j]`。',
      ],
      edgeCases: [
        '负偏移（如 `s = -4`）与零偏移（`s = 0`）都必须以 `< 1e-12` 精度严格满足等变性。',
        '随机稠密矩阵 $W \\in \\mathbb{R}^{N \\times N}$ 会严重破坏等变性（`max_err > 1.0`）。',
      ],
      researchExtension:
        '通过对比 `conv1d_circular(x, k)` 与 `np.fft.ifft(np.fft.fft(x) * np.fft.fft(np.pad(k, (0, len(x) - len(k))))).real` 验证卷积定理，并理解 FFT 长卷积为何具有 $O(N \\log N)$ 复杂度。',
    },
    masteryCriteria: {
      explain: '从连接掩码、等变性与联想召回容量三个维度对比稠密 MLP、1D Conv、因果 RNN/SSM 与 Attention。',
      implement: '在纯 NumPy 中编写 `conv1d_circular` 及其显式循环 Toeplitz 矩阵 `toeplitz_circulant`。',
      verify: '确认 Toeplitz 等价性与循环平移等变性（含负偏移与零偏移）误差 $< 10^{-12}$，并对比稠密矩阵破坏等变性的结果。',
    },
    transferExercise: {
      title: '为何定长状态 SSM 难以应对“大海捞针”任务',
      prompt: '假设模型先接收 $L$ 个随机键值对，随后收到一个来自提示词早期的查询键。请利用定长隐藏状态 $h_t \\in \\mathbb{R}^{d_s}$ 上的鸽巢原理 / 信息容量界，解释为何纯 SSM/RNN 在 $L \\to \\infty$ 时无法保证精确召回，而因果 Attention 可以直接检索任意键。',
      hints: [
        '对比存储 $L$ 个任意取值所需的比特数与 $h_t \\in \\mathbb{R}^{d_s}$ 的固定容量。',
        '注意 KV cache 大小按 $O(L d)$ 增长，而 SSM 状态始终为 $O(d_s)$。',
      ],
      verificationChecklist: [
        '对比了 SSM 的 $O(1)$ 状态显存与 Attention 的 $O(L)$ KV cache 显存。',
        '对任意随机键值对应用了信息容量下界论证。',
        '将该权衡联系到 Attention + SSM 混合架构设计。',
      ],
      referenceOutline: '存储 $L$ 个独立的 $b$ 比特值需要 $\\Omega(Lb)$ 比特信息。纯循环/SSM 层将整个前缀压缩进固定长度的 $d_s$ 维浮点向量（$O(d_s)$ 比特），因此一旦 $L \\gg d_s$，无损检索在信息论上必然失效。Attention 在 KV cache 中保留全部 $L$ 组键值（$O(Ld)$ 显存），用线性显存增长换取基于内容的精确随机访问。',
    },
  },
};
