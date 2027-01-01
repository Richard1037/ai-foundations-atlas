import type { LabPromptOverlayMap } from './overlayTypes';

export const LAB_PROMPTS_ZH: LabPromptOverlayMap = {
  'lab-0-1': {
    labTitle: '统一传感器数据集、OLS 与逻辑回归',
    provenanceNote:
      '基于固定随机种子合成数据（70/30 划分）的精确 OLS 正规方程解与全批量逻辑回归梯度下降。',
    predictQuestion:
      '在逻辑回归（BCE）模式下，固定学习率 $\\eta = 0.30$，当标签噪声 $\\sigma$ 从 $0.15$ 升至 $0.85$ 时，验证集 BCE 损失与学到的权重范数 $\\|w\\|_2$ 会如何变化？',
    predictOptions: [
      '验证集 BCE 上升，权重收缩，形成更柔和的概率边界。',
      '验证集 BCE 下降，因为噪声点起到了随机平滑作用。',
      '验证集 BCE 上升，同时 $\\|w\\|_2$ 单调增长至无穷大。',
    ],
    canonicalCheck:
      '更高的标签噪声会降低类别可分性，形成不可约减的交叉熵损失下界。由于超平面附近存在类别重叠，过于自信的大权重会受到 $-\\log p_{\\text{true}}$ 的严厉惩罚，因此最优 MLE 权重保持有限并输出更柔和的概率。',
  },
  'lab-0-2': {
    labTitle: '经典模型家族、K-means 与 PCA',
    provenanceNote:
      '浏览器端精确实现的 KNN、次梯度线性 SVM、基尼决策树、Lloyd K-means 与二维协方差特征分解。',
    predictQuestion:
      '在 `rings`（同心圆环）几何数据上，若从线性 SVM 切换到 KNN（$k = 1$），再将 $k$ 增至 $15$，训练集和验证集准确率如何变化？',
    predictOptions: [
      'SVM 接近随机猜测；KNN（$k=1$）训练准确率达 100% 但方差更高；$k=15$ 会平滑决策边界。',
      'SVM 能干净地分离同心圆环，因为合页损失是非线性的。',
      '将 $k$ 从 $1$ 增至 $15$ 总会使验证集准确率单调下降。',
    ],
    canonicalCheck:
      '线性超平面无法分离同心圆环，因此线性 SVM 严重欠拟合。$k=1$ 的 KNN 会死记每个训练样本（训练准确率 100%，边界锯齿化、方差高）；适中的 $k$ 对局部邻域取平均以降低方差；过大的 $k$ 则会跨越内外环边界造成过度平滑。',
  },
  'lab-0-3': {
    labTitle: '向量化双层 MLP 与五步训练循环',
    provenanceNote:
      '同心圆环上 2-8-1 MLP 的精确小批量前向传播、BCEWithLogits、zero_grad、反向传播与 SGD 更新轨迹。',
    predictQuestion:
      '固定随机种子 $7$、批大小 $B = 16$ 和学习率 $\\eta = 0.30$，将隐藏层激活函数从 `tanh` 切换为 `sigmoid` 时，80 步内的损失下降有何变化？',
    predictOptions: [
      '`tanh` 收敛更快，因为零中心化输出提供比 `sigmoid` 更强的梯度。',
      '`sigmoid` 收敛更快，因为输出位于 $(0, 1)$ 区间，与 BCE 概率匹配。',
      '两者损失曲线完全相同，因为输出层直接处理 logits。',
    ],
    canonicalCheck:
      '`tanh` 的峰值导数为 $1.0$ 且输出零中心化，可避免下游权重出现系统性正偏置。`sigmoid` 易于饱和且峰值导数仅 $0.25$，会削弱传入 $W_1$ 的梯度，在相同步数预算下减缓早期收敛速度。',
  },
  'lab-1-1': {
    labTitle: '各向异性等高线与动量法',
    provenanceNote:
      '在 $f(x, y) = \\tfrac{1}{2}(x^2 + \\kappa y^2)$ 上精确计算普通 GD 与 Heavy Ball 动量更新轨迹，并跟踪未截断损失。',
    predictQuestion:
      '对于从 $(2.0, 1.0)$ 出发的普通梯度下降（目标函数 $f(x, y) = \\tfrac{1}{2}(x^2 + \\kappa y^2)$），当学习率恰为 $\\eta = 2/\\kappa$ 与 $\\eta > 2/\\kappa$ 时，$y_t$ 分别会出现什么现象？',
    predictOptions: [
      '$\\eta = 2/\\kappa$ 时，$y_t$ 以恒定振幅正负往复震荡；$\\eta > 2/\\kappa$ 时，$|y_t|$ 呈等比发散增长。',
      '$\\eta = 2/\\kappa$ 时，$y_t$ 一步收敛至 $0$；$\\eta > 2/\\kappa$ 时，它保持有界震荡。',
      '两个取值都会缓慢收敛，因为 $x_t$ 方向仍满足 $\\eta < 2$。',
    ],
    canonicalCheck:
      '沿陡峭方向的闭式更新为 $y_{t+1} = (1 - \\eta \\kappa) y_t$。当 $\\eta = 2/\\kappa$ 时，乘子恰为 $-1$，导致 $y_t$ 以恒定振幅 $|y_t| = 1.0$ 永久正负翻转震荡；当 $\\eta > 2/\\kappa$ 时，$|1 - \\eta \\kappa| > 1$，$|y_t|$ 与未截断损失均会呈指数级发散。',
  },
  'lab-1-2': {
    labTitle: '模型容量与权重衰减（L2 正则）',
    provenanceNote:
      '在固定种子样本上精确求解岭多项式正规方程，并扫描 1 至 11 阶多项式的验证集 MSE。',
    predictQuestion:
      '从多项式阶数 $d = 9$、正则系数 $\\lambda = 0$ 出发，将 $\\lambda$ 逐步增大至 $10^{-2}$ 时，$\\|w\\|_2$、训练集 MSE 和验证集 MSE 会如何变化？',
    predictOptions: [
      '$\\|w\\|_2$ 急剧下降，训练 MSE 略微上升，验证 MSE 先下降、若 $\\lambda$ 过大则重新上升。',
      '随着 $\\lambda$ 增大，训练 MSE 和验证 MSE 均单调下降。',
      '$\\|w\\|_2$ 保持不变，只有截距项发生偏移。',
    ],
    canonicalCheck:
      '无正则化时，高阶单项式会以巨大的正负交替权重相互抵消，从而强行插值样本噪声。适度的 $\\lambda > 0$ 能大幅压缩 $\\|w\\|_2$，以微小的训练偏差代价换取验证方差的显著下降。若 $\\lambda$ 过大，权重会被过度压向零并重新引入欠拟合。',
  },
  'lab-1-3': {
    labTitle: '归纳偏置与决策几何',
    provenanceNote:
      '在固定种子二维基准数据集上精确训练逻辑回归、贪心基尼决策树与自助装袋集成（Bagging）。',
    predictQuestion:
      '在 `xor` 数据上对比 `Logistic`、`Decision tree`（$d_{\\max}=6$）与 `Bagged ensemble`（$d_{\\max}=6, M=17$），训练与验证准确率预计呈现何种模式？',
    predictOptions: [
      'Logistic 停留在约 50%；深层单棵树拉大训练-验证差距；Bagging 降低方差并提升验证集表现。',
      'Logistic 优于决策树，因为 L2 正则化会自动解决 XOR 问题。',
      '深层单棵树的验证准确率高于 Bagging，因为平均操作会模糊坐标轴切分。',
    ],
    canonicalCheck:
      'XOR 不是线性可分的，因此逻辑回归只能维持在随机猜测水平。轴对齐决策树契合 XOR 的象限结构，但在 $d_{\\max}=6$ 时单棵树会过拟合边界处的噪声局部。自助采样平均（Bagging）可在保留轴对齐归纳偏置的同时有效降低树之间的方差。',
  },
  'lab-1-4': {
    labTitle: '排序可分性、类别先验与决策代价',
    provenanceNote:
      '精确解析高斯分数密度 $S_- \\sim \\mathcal{N}(0, 1)$、$S_+ \\sim \\mathcal{N}(d\', 1)$，基于 CDF 计算 ROC/PR 曲线与非对称期望代价。',
    predictQuestion:
      '固定可分性 $d\' = 1.6$ 和阈值 $\\tau = 1.2$，当正负样本比从 $1:1$ 变为 $1:20$ 时，ROC-AUC、PR-AUC 与精确率（Precision）如何变化？',
    predictOptions: [
      'ROC-AUC 保持不变，而 Precision 与 PR-AUC 随正类占比 $\\pi$ 大幅下降。',
      'ROC-AUC 与 PR-AUC 同幅度下降，因为两者都依赖假阳性。',
      'Precision 保持恒定，因为 TPR 与 FPR 已被 $\\tau$ 固定。',
    ],
    canonicalCheck:
      'ROC 坐标轴（TPR 与 FPR）以真实类别为条件，因此对类别先验 $\\pi$ 具有不变性。在 $1:20$ 偏态下，同样的 FPR 会相对正例产生 $20\\times$ 的假阳性，即便排序可分性 $d\'$ 从未改变，Precision 与随机 PR 基线 $\\pi$ 也会急剧下滑。',
  },
  'lab-2-1': {
    labTitle: '反向模式自动微分 DAG',
    provenanceNote:
      '精确标量前向求值、反向模式 VJP 伴随量传播与中心有限差分校验（$\\epsilon = 10^{-6}$）。',
    predictQuestion:
      '若将 $w_1$ 从 $0.4$ 推高至 $1.5$，使 $\\tanh(z)$ 的预激活 $|z|$ 变大，梯度幅值 $\\partial \\mathcal{L}/\\partial w_1$ 与 $\\partial \\mathcal{L}/\\partial b$ 会如何变化？',
    predictOptions: [
      '两者均趋近于 $0$，因为局部导数 $1 - \\tanh^2(z)$ 饱和接近 $0$。',
      '两者均随 $|w_1|$ 成比例增大，因为上游误差 $2e$ 在增大。',
      '只有 $\\partial \\mathcal{L}/\\partial w_1$ 消失，而 $\\partial \\mathcal{L}/\\partial b$ 保持为 $1$。',
    ],
    canonicalCheck:
      '在反向模式自动微分中，$\\tanh$ 门会将上游伴随量 $\\bar{a}$ 乘以局部导数 $1 - a^2 = 1 - \\tanh^2(z)$。当 $|z|$ 很大时，$a^2 \\to 1$，从而阻断流向所有祖先节点（$z, s, b, p_1, p_2, w_1, w_2, x_1, x_2$）的梯度。',
  },
  'lab-2-2': {
    labTitle: '24 层信号与梯度传播',
    provenanceNote:
      '宽度 64 的 24 层 MLP 精确仿真，逐层测量预激活标准差与解析 VJP 梯度标准差。',
    predictQuestion:
      '使用 `ReLU` 和 `Xavier`（$1/\\sqrt{d}$）初始化（关闭 Pre-RMSNorm）时，与 `Kaiming`（$\\sqrt{2/d}$）相比，第 24 层的前向激活标准差会怎样？',
    predictOptions: [
      'Xavier 约衰减为 $(1/\\sqrt{2})^{24} \\approx 2^{-12}$，因为 ReLU 将一半方差归零。',
      'Xavier 全程维持在 $1.0$ 左右，因为它已按扇入维度归一化。',
      'Xavier 会指数级爆炸，因为 ReLU 在正半轴无界。',
    ],
    canonicalCheck:
      'ReLU 会置零负向预激活，使每层方差大约减半。Xavier 假设线性/tanh 的单位增益而缺少因子 $2$，导致信号呈指数级衰减（约 $2^{-L/2}$）。Kaiming 使用 $\\sqrt{2/d}$ 恢复单位方差增益，使信号维持在 $O(1)$ 量级。',
  },
  'lab-2-3': {
    labTitle: 'AdamW 与耦合 L2 及学习率调度',
    provenanceNote:
      '在预热 + 余弦退火学习率调度下，确定性计算 $f(w_1, w_2) = \\tfrac{1}{2}(w_1^2 + 20 w_2^2)$ 上 120 步的优化轨迹。',
    predictQuestion:
      '在非零权重衰减（$\\lambda = 0.60$）下，为何 `AdamW` 在平坦与陡峭两个方向上都比耦合 `Adam+L2` 更紧贴纯衰减曲线 $\\prod(1 - \\eta_t \\lambda)$？',
    predictOptions: [
      'AdamW 在 Adam 的梯度方差归一化之外，直接用 $(1 - \\eta_t \\lambda)$ 收缩权重。',
      'AdamW 移除了平坦方向的动量，而仅保留陡峭方向的动量。',
      '耦合 Adam+L2 在余弦退火阶段会忽略权重衰减。',
    ],
    canonicalCheck:
      '耦合 L2 在除以 $\\sqrt{\\hat{v}_t}$ 之前将 $\\lambda w$ 并入梯度。在高曲率方向上，历史梯度幅值较大，导致对 $w$ 的实际收缩被相对削弱。解耦后的 AdamW 直接施加与梯度尺度无关的乘法衰减，因此收缩比例严格一致。',
  },
  'lab-2-4': {
    labTitle: '感受野与连接矩阵',
    provenanceNote:
      '确定性计算 MLP、Toeplitz 一维卷积、因果 RNN/SSM 与基于内容键查询注意力的 $12 \\times 12$ 连接矩阵。',
    predictQuestion:
      '在 token $i = 8$（"it"）上从 `1D Conv`（$k = 5$）切换到 `Causal Attention` 时，感受野和权重共享结构有何变化？',
    predictOptions: [
      '感受野扩展至所有历史 token $j \\le 8$，且采用依赖内容的动态权重，而非固定局部带状窗口。',
      '感受野同时对称扩展至未来的 token $j > 8$。',
      '每一对 $(i, j)$ 仍需要各自独立的静态矩阵参数。',
    ],
    canonicalCheck:
      '一维卷积将每个输出限制在宽度为 $k$ 的固定局部窗口内，并使用按偏移量共享的静态权重（平移等变性）。因果注意力则通过共享的 $Q, K, V$ 投影在整个因果前缀 $j \\le i$ 上计算动态路由权重，使 token 8（"it"）能够直接关注 token 1（"cat"）。',
  },
  'lab-3-1': {
    labTitle: '注意力缩放、RoPE 与 KV Cache',
    provenanceNote:
      '精确 $6 \\times 6$ 缩放点积注意力、二维 RoPE 内积及 BF16 KV-cache 显存字节数计算（32 层，$d_{\\text{head}}=128$）。',
    predictQuestion:
      '关闭 `Scale 1/sqrt(d_k)` 后，随着 $d_k$ 从 $4$ 增至 $128$，注意力 logit 标准差 $\\sigma_{\\text{logit}}$ 和第 6 行熵会如何变化？',
    predictOptions: [
      'Logit 标准差按 $\\sqrt{d_k}$ 增长，推动 softmax 饱和并使行熵坍缩向 $0$。',
      '行熵趋向均匀分布 $\\ln(6)$，因为更大的 $d_k$ 会平均掉点积波动。',
      'Logit 标准差独立于 $d_k$，始终维持在 $1.0$ 附近。',
    ],
    canonicalCheck:
      '对于独立同分布的单位方差查询与键分量，有 $\\operatorname{Var}(q^\\top k) = d_k$，因此 $\\sigma_{\\text{logit}} \\propto \\sqrt{d_k}$。若不除以 $\\sqrt{d_k}$，过大的 logit 会使 softmax 饱和到单个 token（低熵、梯度极小）。同时，RoPE 点积在全局位置平移 $s$ 下保持不变。',
  },
  'lab-3-2': {
    labTitle: 'Chinchilla 等算力（IsoFLOP）分配',
    provenanceNote:
      'Hoffmann et al. (2022) Approach 3 参数拟合：$L(N, D) = 1.69 + 406.4 N^{-0.34} + 410.7 D^{-0.28}$，且 $C = 6ND$。',
    predictQuestion:
      '固定训练预算 $C = 10^{22}$ FLOPs，选择 `4x Over-train`（$N = 0.25 N^*$，$D = 4 D^*$）而非最优点 $(N^*, D^*)$ 时，超额损失 $\\Delta L$ 会如何变化？',
    predictOptions: [
      '损失仅小幅上升（$\\Delta L$ 很小），同时将模型规模和推理成本降至原来的 $1/4$。',
      '损失低于 $L(N^*, D^*)$，因为多看 $4\\times$ token 总是占绝对优势。',
      '损失急剧发散，因为 $N$ 跌破了不可约减的熵下界。',
    ],
    canonicalCheck:
      'IsoFLOP U 型曲线在最优点 $(N^*, D^*)$ 附近相当平坦。偏移到 $0.25 N^*$ 与 $4 D^*$ 只会带来很小的额外预训练损失 $\\Delta L$，却能得到参数量缩小 $4\\times$、推理部署便宜得多的模型——这正是现代过度训练（over-training）实践的核心原因。',
  },
  'lab-3-3': {
    labTitle: 'DPO 边际与 GRPO 组归一化器',
    provenanceNote:
      '精确计算 DPO softplus 目标、梯度权重 $\\sigma(-\\beta(\\Delta_w - \\Delta_l))$ 以及 GRPO 组内 z-score 优势（$G = 8$）。',
    predictQuestion:
      '在包含 $G = 8$ 个二元奖励的 GRPO 中，将全部奖励设为 `All 0` 或 `All 1` 时，相比 `1/8` 每个补全的优势（advantage）有何变化？',
    predictOptions: [
      '`All 0` 与 `All 1` 产生的优势全为零（无梯度）；`1/8` 会给唯一通过的样本分配很大的正尖峰。',
      '`All 0` 会产生强负优势，将所有补全同等压低。',
      '`1/8` 与 `All 1` 会给出完全相同的归一化优势。',
    ],
    canonicalCheck:
      '由于 GRPO 会减去组均值并除以组标准差 $\\sigma$，全同批次（`All 0` 或 `All 1`）的 $\\sigma = 0$，不会产生任何策略梯度。稀疏成功（`1/8`）则把显著的正优势集中在唯一胜出的补全上，同时温和惩罚其余七个失败样本。',
  },
  'lab-3-4': {
    labTitle: 'Flow Matching ODE 与 DDPM SDE',
    provenanceNote:
      '线性 Flow Matching 的闭式边缘速度场与精确 VP 分数场，分别通过 Euler / Euler-Maruyama 积分。',
    predictQuestion:
      '当 Euler 积分步数 $K$ 从 $16$ 降至 $4$ 时，哪个采样器在 $t = 1$ 处到 4 个目标模态的平均距离更小？',
    predictOptions: [
      '确定性 Flow Matching ODE 距离更近，因为更直的传输路径带来更小的离散化误差。',
      '反向 DDPM SDE 距离更近，因为额外注入的噪声抵消了粗步长误差。',
      '在 $K = 4$ 时两者都会同样坍缩到原点。',
    ],
    canonicalCheck:
      'Flow Matching 学习更笔直的边缘传输路径 $x_t = (1-t)x_0 + t x_1$，因此粗粒度 Euler 步长仍能紧贴目标模态。反向 DDPM SDE 沿着弯曲的方差保持漂移并叠加布朗噪声，在极少步数下会放大离散化误差。',
  },
  'lab-4-1': {
    labTitle: '5x5 网格世界值迭代',
    provenanceNote:
      '在可编辑的 $5 \\times 5$ 随机网格世界（打滑概率 $p_{\\text{slip}}$）上执行精确同步 Bellman 最优性扫描。',
    predictQuestion:
      '固定 $\\gamma = 0.90$，当打滑概率 $p_{\\text{slip}}$ 从 $0.00$ 升至 $0.45$ 时，起点价值 $V(s_0)$ 与危险格旁的贪心策略箭头会如何变化？',
    predictOptions: [
      '$V(s_0)$ 下降，最优策略会绕行远离危险格以对冲垂直方向的随机打滑。',
      '$V(s_0)$ 上升，因为随机打滑偶尔能抄近道绕过墙壁。',
      '箭头方向完全不变，仅数值按线性比例缩放。',
    ],
    canonicalCheck:
      '更高的 $p_{\\text{slip}}$ 会提高意外滑入 $-1$ 危险格或撞墙反弹的概率，从而压低 $V^*(s_0)$。一旦危险代价超过捷径收益，Bellman 最优性就会把贪心动作切换到更安全的绕行走廊。',
  },
  'lab-4-2': {
    labTitle: 'PPO 裁剪代理目标与基线方差',
    provenanceNote:
      '精确 PPO 裁剪代理曲线，叠加固定种子 60 次抽样的蒙特卡洛 REINFORCE 梯度估计（有/无价值基线）。',
    predictQuestion:
      '保持真实动作回报差不变，将奖励偏置 $R_0$ 从 $0$ 提高到 $20$ 时，原始 REINFORCE 与减去基线后的梯度均值及方差如何变化？',
    predictOptions: [
      '两者均值均保持无偏于 $E[g]=+0.5$；原始方差随 $R_0$ 平方级爆炸，基线方差保持平坦。',
      '提高 $R_0$ 会把减去基线后的梯度压偏至零。',
      '原始梯度与基线梯度的方差随 $R_0$ 按相同比例放大。',
    ],
    canonicalCheck:
      '给奖励加上常数偏置 $R_0$ 不会改变期望梯度 $E[g] = +0.5$，因为 $E[\\nabla \\log \\pi] = 0$。但原始分数函数梯度会把 $R_0$ 乘以 $\\pm 0.5$，使方差按平方级膨胀。减去基线 $V(s) = R_0$ 可在不引入任何偏差的情况下完全抵消该偏置。',
  },
  'lab-4-3': {
    labTitle: 'GPU Roofline 与显存预算',
    provenanceNote:
      '基于第一性原理的算术强度与 24 层 Transformer 显存模型（$1\\text{ GB} = 10^9\\text{ B}$），覆盖 A100、H100 与 RTX 4090 规格。',
    predictQuestion:
      '在 A100 80GB（脊点 $I^* \\approx 153$ FLOP/B）上，当序列长度 $L$ 从 $2048$ 倍增至 $4096$ 时，`FlashAttn` 与 `Naive Attn` 的算术强度表现有何差异？',
    predictOptions: [
      '`FlashAttn` 因避免 $O(L^2)$ 的 HBM 读写而远超脊点；`Naive Attn` 仍受限于显存带宽。',
      '两者同样下降，因为 $L^2$ 的 FLOPs 总意味着 $L^2$ 的 HBM 字节传输。',
      '`Decode FFN` 会反超 `Prefill FFN`，因为批大小保持固定。',
    ],
    canonicalCheck:
      '朴素注意力会在 HBM 中显式物化尺寸为 $O(B H L^2)$ 的 $S$ 与 $P$ 矩阵，使算术强度被钉在与 $L$ 无关的常数附近。分块 FlashAttention 将中间分数留在 SRAM 中，仅从 HBM 读写 $O(B L d)$ 字节，因此算术强度随 $L$ 线性增长并进入计算受限平台区。',
  },
  'lab-4-4': {
    labTitle: '多种子消融实验与统计功效',
    provenanceNote:
      '固定种子配对 Student-$t$ 95% 置信区间、零假设假阳性率蒙特卡洛仿真（400 次试验）以及 $n = 3..20$ 种子的功效曲线。',
    predictQuestion:
      '设定真实效应 $\\Delta = 0.0$ 与 $n = 5$ 个随机种子，开启 `Cherry-pick: ON (best of 5)` 后，零假设假阳性率相对标称 $5\\%$ 会发生什么？',
    predictOptions: [
      '假阳性率远超 $5\\%$（常达 $15\\%$ 至 $25\\%+$），因为挑出最高均值利用了正向随机噪声。',
      '保持在 $5\\%$ 不变，因为每个候选都采用了有效的双侧 Student-$t$ 区间。',
      '降至 $5\\%$ 以下，因为挑选最优值降低了方差。',
    ],
    canonicalCheck:
      '运行 5 个零效应候选方案并仅报告赢家，会把单次 5% 检验变成多重比较的最大值检验。正向随机抽样同时抬高了点估计和表观 $t$ 统计量，使实际假阳性率大幅高于标称的 5% 显著性水平。',
  },
};
