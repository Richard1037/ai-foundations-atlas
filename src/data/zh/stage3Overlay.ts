import type { ModuleOverlayMap, StageZhOverlay } from './overlayTypes';

export const STAGE3_ZH: StageZhOverlay = {
  title: '现代通用基础模型',
  duration: '6–8 周',
  summary:
    '掌握现代 AI 的通用研究支柱：Transformer、缩放律、后训练对齐与推理、扩散/流匹配（Flow Matching）模型，以及自监督表征学习。',
};

export const STAGE3_MODULES_ZH: ModuleOverlayMap = {
  // =========================================================================
  // 3.1 — TRANSFORMER INTERNALS & MODERN ARCHITECTURE
  // =========================================================================
  'm3-1': {
    title: 'Transformer 内部机制与现代架构',
    subtitle: '缩放点积注意力、RoPE、SwiGLU、Pre-Norm、GQA、KV Cache 与 MoE。',
    estimatedTime: '6–8 小时',
    keyQuestions: [
      '为什么在 $\\operatorname{softmax}$ 之前要将 $QK^\\top$ 除以 $\\sqrt{d_k}$？',
      'RoPE 如何在不引入可学习绝对位置查找表的情况下编码相对 token 距离 $(m - n)$？',
      '为什么 KV Cache 会让自回归解码从算力受限（compute-bound）转向显存带宽受限（memory-bandwidth-bound）？',
    ],
    justInTimeMath: [
      'Softmax 方差缩放：$\\frac{QK^\\top}{\\sqrt{d_k}}$ 使 logits 方差维持在 $1$ 附近',
      '2D 正交旋转矩阵 $R(\\theta_i m)$，满足 $R_m^\\top R_n = R_{n - m}$',
      'KV Cache 显存字节数：$2 \\cdot n_{\\text{layers}} \\cdot B \\cdot L \\cdot n_{\\text{kv}} \\cdot d_{\\text{head}} \\cdot b$',
    ],
    concepts: {
      'c-scaled-attn': {
        term: '缩放点积注意力',
        oneLiner: '在因果掩码与 $\\operatorname{softmax}$ 之前，将成对相似度得分 $QK^\\top$ 除以 $\\sqrt{d_k}$。',
        explanation:
          '当 query 与 key 的各分量满足零均值、单位方差时，对 $d_k$ 个乘积求和得到的 logits 方差为 $d_k$。若不除以 $\\sqrt{d_k}$，较大的头维度会把 $\\operatorname{softmax}$ 推入饱和的 one-hot 角落，导致梯度几乎完全消失。',
        whyItMatters:
          '合理的 logit 缩放保证了宽注意力头训练的稳定性，也是 QK-Norm 与 soft-capping 等现代变体的理论基石。',
      },
      'c-rope': {
        term: 'RoPE（旋转位置编码）',
        oneLiner: '按位置相关的角度旋转 $Q$ 和 $K$ 的坐标对，使点积仅依赖相对偏移 $(m - n)$。',
        explanation:
          'RoPE 并非将位置向量加到 token 嵌入上，而是在多频角度上旋转 query 与 key 的二维子空间。由于二维旋转矩阵满足 $R_m^\\top R_n = R_{n - m}$，注意力分数无需可学习的绝对位置表即可自然感知相对 token 距离。',
        whyItMatters:
          '已成为现代开源权重 LLM 的主流位置编码，并支撑了 PI、YaRN 等上下文长度外推研究。',
      },
      'c-kv-cache': {
        term: 'KV Cache 与 GQA',
        oneLiner: '在自回归生成期间缓存历史 Key/Value 张量；GQA 让多组查询共享 KV 头。',
        explanation:
          '若不缓存，生成第 $t$ 个 token 时必须重算前 $t - 1$ 个 token 的键与值。缓存虽然节省了 FLOPs，但在长上下文下会迅速占满 HBM 显存带宽；分组查询注意力（GQA）通过让每组 $n_q / n_{\\text{kv}}$ 个查询头共享同一组 KV 头来显著压缩 KV 显存占用。',
        whyItMatters:
          '这是影响推理延迟、长上下文服务并发度以及 KV 压缩研究的核心系统杠杆。',
      },
      'c-moe': {
        term: '混合专家模型（MoE）',
        oneLiner: '稀疏 FFN 层仅将每个 token 路由到 $\\text{top-}k$ 个专家，从而解耦总参数量与计算量。',
        explanation:
          'MoE Transformer 在数十个并行 SwiGLU MLP 专家中存储巨大的总参数容量，但每个 token 仅激活其中一小部分（例如 8 选 2 或 64 选 8）——既保持了高模型容量，又大幅削减了单步训练和推理的 FLOPs。',
        whyItMatters:
          '由此引出了负载均衡辅助损失、路由器坍缩（router collapse）与专家特化等关键前沿研究问题。',
      },
    },
    resources: {
      'r-3-1-3b1b': {
        title: '3Blue1Brown：逐步理解 Transformer 中的注意力机制',
        duration: '26 分钟',
        why: '对 query–key 点积、因果掩码和多头 value 更新最直观的几何可视化讲解。',
        exactLocation: '全片（queries、keys、掩码与 values）',
      },
      'r-3-1-rope': {
        title: 'RoFormer：采用旋转位置编码的增强型 Transformer',
        duration: '20 分钟',
        why: '简明推导绝对二维旋转如何精确导出仅依赖相对位置的内积形式。',
        exactLocation: '第 3.1–3.2 节与图 1（RoPE 形式化定义）',
        quote:
          '用依赖位置的正交矩阵 $R_m$ 和 $R_n$ 分别旋转 query 与 key 坐标对后，它们的内积仅取决于相对位移 $m - n$。',
        sourceLabel: '意译自 Su 等人（2021）',
        figureCaption:
          '重绘示意图：将两个位置同时平移 $+s$ 会使 $q_m$ 和 $k_n$ 在单位圆上同幅旋转，保持相对夹角 $\\Delta\\theta = (m - n)\\theta$ 与点积严格不变。',
        provenanceNote: '概念示意图，参考 Su 等人（2021）；展示二维旋转对示意。',
      },
      'r-3-1-cs336': {
        title: 'Stanford CS336：从零构建语言模型',
        duration: '数周',
        why: '目前最优秀的现代研究导向课程之一，从第一性原理实现 Transformer、RoPE、SwiGLU 与 GQA。',
        exactLocation: '第 1–3 讲与作业 1（Basics）',
      },
    },
    codeExercise: {
      title: '因果缩放点积注意力与二维 RoPE 平移不变性',
      goal: '在纯 NumPy 中实现数值稳定的因果注意力与二维 RoPE 旋转，验证零未来信息泄漏以及精确平移不变性 $\\langle R_m q, R_n k \\rangle = \\langle R_{m+s} q, R_{n+s} k \\rangle$。',
      problemStatement: [
        '使用纯 NumPy 编写两个核心解码器 Transformer 原语：`rope_2d(x, pos, theta=10000.0)` 与 `causal_scaled_dot_product_attention(Q, K, V)`。',
        '同时验证三项不变量：主对角线上方注意力权重严格为零、每行概率之和等于 $1$、扰动未来 value 行不影响早期输出，以及位置 $(m, n)$ 同移 $+s$ 时点积精确不变。',
      ],
      paramDescriptions: {
        x: '末维 $d$ 为偶数的输入向量或张量。',
        pos: 'token 在序列中的位置索引 $m$。',
        theta: 'RoPE 基础频率参数（默认 `10000.0`）。',
        'Q, K, V': '序列长度为 $L$ 的 Query、Key、Value 矩阵。',
      },
      returns:
        '`rope_2d` 返回与 `x` 形状相同的旋转后浮点数组；`causal_scaled_dot_product_attention` 返回 `(out, weights)`，形状分别为 `(L, d_k)` 与 `(L, L)`。',
      requirements: [
        '在 `rope_2d` 中将相邻偶/奇通道配对（`x[..., 0::2]`、`x[..., 1::2]`），频率取 `theta ** (-np.arange(0, d, 2) / d)`。',
        '在 `causal_scaled_dot_product_attention` 中将 `Q @ K.T` 除以 `np.sqrt(dk)`，并将严格上三角元素（`np.triu(..., k=1)`）掩码为 `-np.inf`。',
        '在调用 `np.exp` 前减去行最大值，确保大 logits 下 softmax 不发生数值溢出。',
        '不得原地修改输入数组 `x`、`Q`、`K` 或 `V`。',
      ],
      edgeCases: [
        '由于 RoPE 作用于二维坐标对，需在 `rope_2d` 中检查 `assert d % 2 == 0`。',
        '第 $0$ 行只能关注第 $0$ 个 key，因此 `weights[0, 0]` 必须等于 `1.0`，`weights[0, 1:]` 必须等于 `0.0`。',
        '避免出现 `-np.inf * 0`——应在 softmax 前完成掩码，此时 `exp(-np.inf) == 0.0` 干净无副作用。',
      ],
      researchExtension:
        '测试随着相对距离 $m$ 从 $0$ 增长到 $2048$，所有频率上的 `dot(rope_2d(q, 0), rope_2d(q, m))` 均值如何衰减——这种长期衰减性质解释了 RoPE 为何具备良好的上下文外推特性。',
    },
    masteryCriteria: {
      explain: '推导为何 $\\sqrt{d_k}$ 能稳定 softmax 方差、为何 RoPE 产生仅依赖相对位移的内积，以及 GQA 如何缓解 KV Cache 显存压力。',
      implement: '使用纯 NumPy 实现 `rope_2d` 与数值稳定的 `causal_scaled_dot_product_attention`。',
      verify: '确认上三角注意力权重严格为零、扰动未来 value 行时早期输出不变，以及平移 $+7$ 后 RoPE 内积精确不变。',
    },
    transferExercise: {
      title: '计算 KV Cache 显存占用与 GQA 显存临界点',
      prompt:
        '对于一个 32 层、BF16 精度、$n_q = 32, d_{\\text{head}} = 128$ 的模型，计算在批大小 $B = 16$、上下文长度 $L = 32{,}768$ 下，MHA（$n_{\\text{kv}} = 32$）、GQA（$n_{\\text{kv}} = 8$）和 MQA（$n_{\\text{kv}} = 1$）各自的总 KV Cache 显存占用。扣除 8B BF16 权重所占的 16 GB 后，判断哪些配置能放进单张 80 GB H100。',
      hints: [
        '使用公式 $2 \\cdot n_{\\text{layers}} \\cdot B \\cdot L \\cdot n_{\\text{kv}} \\cdot d_{\\text{head}} \\cdot 2$ 字节（前一个 $2$ 代表 K 和 V，后一个 $2$ 代表 BF16 每元素占 2 字节）。',
        '以十进制 GB（$10^9$）或 GiB（$2^{30}$）表示结果，并显式说明所采用的单位约定。',
      ],
      verificationChecklist: [
        '准确算出从 MHA 到 GQA 下降 4 倍、到 MQA 下降 32 倍。',
        '同时计入 K/V 两个张量以及 BF16 每元素 2 字节。',
        '扣除权重后对比 80 GB H100 显存预算并给出明确判断。',
      ],
      referenceOutline:
        '按 GiB（$2^{30}$ 字节）计算：MQA 占用 $2 \\cdot 32 \\cdot 16 \\cdot 32768 \\cdot 1 \\cdot 128 \\cdot 2 / 2^{30} = 8$ GiB，GQA 占用 $64$ GiB，MHA 占用 $256$ GiB。扣除约 15–16 GB 的 8B BF16 权重后，在 $B=16, L=32\\text{K}$ 下仅 MQA 能宽裕装下；GQA 紧贴 80 GB 上限（没有空间留给激活值与工作区）；MHA 则超出显存上限 3 倍以上。',
    },
  },

  // =========================================================================
  // 3.2 — PRE-TRAINING, TOKENIZATION & SCALING LAWS
  // =========================================================================
  'm3-2': {
    title: '预训练、分词与缩放律',
    subtitle: 'BPE、下一词预测、Chinchilla 算力最优比例与上下文学习。',
    estimatedTime: '5 小时',
    keyQuestions: [
      '为什么子词分词（BPE）会在算术与低资源语言上引发意想不到的失效模式？',
      '给定固定 FLOP 预算 $C$，应如何在模型规模 $N$ 与训练 token 数 $D$ 之间分配算力？',
      '简单的下一词预测目标如何涌现出上下文学习（in-context learning）能力？',
    ],
    justInTimeMath: [
      '交叉熵损失与困惑度：$\\operatorname{PPL} = \\exp(\\mathcal{L})$',
      '中等上下文下稠密解码器的算力近似：$C \\approx 6ND$（省略了 $O(L^2 d)$ 注意力 FLOPs）',
      'Hoffmann 等人（2022）方法 3 参数化损失律：$L(N, D) = E + A N^{-\\alpha} + B D^{-\\beta}$',
    ],
    concepts: {
      'c-bpe': {
        term: 'BPE（字节对编码）分词',
        oneLiner: '基于频率的贪心合并算法，将原始 UTF-8 字节压缩为紧凑的子词 token。',
        explanation:
          '从 $256$ 个单字节符号出发，Byte-Pair Encoding 反复将出现频率最高的相邻符号对合并为新的词表 token。常见英文单词会被压缩为单个 token，而罕见字符串则能干净地回退到 UTF-8 字节，避免未登录词（UNK）错误。',
        whyItMatters:
          '分词边界直接决定了计算效率、字符级拼写错误、算术切分方式以及多语言间的成本公平性。',
      },
      'c-perplexity': {
        term: '交叉熵与困惑度（PPL）',
        oneLiner: '单 token 负对数似然 $\\mathcal{L}$ 取指数后得到有效分支因子 $\\operatorname{PPL} = \\exp(\\mathcal{L})$。',
        explanation:
          '困惑度为 $10$ 意味着模型在平均意义上对下一个 token 的不确定性与掷一枚均匀的 $10$ 面骰子相当。比较困惑度时必须使用相同的分词器——否则切分更细的词表会在单 token 损失上显得虚低。',
        whyItMatters:
          '改用 bits-per-byte（每字节比特数）评估可以消除分词器偏差，从而公平比较不同预训练架构或词表大小。',
      },
      'c-chinchilla': {
        term: 'Chinchilla 缩放律',
        oneLiner: '在中等上下文与固定训练算力 $C \\approx 6ND$ 下，参数量 $N$ 与 token 数 $D$ 需同步扩展。',
        explanation:
          'Hoffmann 等人（2022）方法 3 拟合 $L(N, D) = E + AN^{-\\alpha} + BD^{-\\beta}$，指出早期 LLM 相对于其参数量明显训练不足。其标志性经验法则约为每参数 $\\approx 20$ 个 token（$D \\approx 20N$）；同时需注意 $C \\approx 6ND$ 省略了长上下文下呈二次增长的 $O(L^2 d)$ 注意力 FLOPs，且重推理场景下的部署模型会刻意超过该比例进行过训练（over-training）。',
        whyItMatters:
          '缩放律使研究者得以在低算力预算下快速验证假设，并提前预测高出数个数量级的模型表现。',
      },
      'c-icl': {
        term: '上下文学习（ICL）',
        oneLiner: '无需任何梯度更新，仅依赖提示中的示例即可适应新任务。',
        explanation:
          '预训练 Transformer 在前向传播中直接从少样本示例推断潜在任务结构——其机制与诱导头（induction heads）密切相关，后者能够在上下文中复制并变换重复的前缀模式。',
        whyItMatters:
          '它模糊了训练期与推理期的传统界限，推动了提示工程与长上下文检索研究。',
      },
    },
    resources: {
      'r-3-2-karpathy-bpe': {
        title: 'Andrej Karpathy：从零实现 GPT 分词器',
        duration: '2 小时 13 分钟',
        why: '对字节级 BPE、正则预分词以及 LLM 为何在拼写与算术上犯错的最佳动手教程。',
        exactLocation: '前半段（UTF-8、相邻对计数与合并循环）',
      },
      'r-3-2-chinchilla': {
        title: 'Training Compute-Optimal Large Language Models（Chinchilla）',
        duration: '25 分钟',
        why: '建立了在参数量 $N$ 与数据量 $D$ 之间分配算力的定量 IsoFLOP 与参数化损失框架。',
        exactLocation: '第 2–3 节与图 1–2（IsoFLOP 曲线）',
        quote:
          '在固定算力最优配方下，模型参数量每翻倍，训练 token 数也应大致翻倍，以免将 FLOPs 浪费在训练不足的容量上。',
        sourceLabel: '意译自 Hoffmann 等人（2022）',
        figureCaption:
          '重绘示意图：算力预算 $C_1 < C_2 < C_3$ 对应的 IsoFLOP U 型曲线。虚线轨迹连接最优点 $(N^*, D^*)$；向左偏移可得到推理效率更高的过训练模型。',
        provenanceNote: '概念重绘，参考 Hoffmann 等人（2022）图 2；非实测实验曲线。',
      },
    },
    codeExercise: {
      title: '极简 BPE 对合并训练器与 Chinchilla 最优求解器',
      goal: '实现确定性字节级 BPE 合并以及约束 $6ND = C$ 下的 Chinchilla 算力最优闭式求解器 $(N^*, D^*)$。',
      problemStatement: [
        '第一部分实现极简字节对编码（BPE）训练器：反复统计相邻 token 对频次，选出最高频对（平局时按字典序打破），并将非重叠出现替换为从 `256` 开始的新 token ID。',
        '第二部分在预算约束 $C = 6ND$ 下解析求解 Hoffmann 等人（2022）方法 3，得到 $(N^*, D^*, L^*)$，并验证预算精确满足以及相对邻近分配的严格局部最优性。',
      ],
      paramDescriptions: {
        ids: '待压缩的整数字节/token ID 序列。',
        num_merges: '要执行的贪心相邻对合并次数。',
        flops: '预训练总 FLOP 预算 $C > 0$。',
        'a, b, alpha, beta, e':
          'Chinchilla 参数化拟合常数（$A=406.4, B=410.7, \\alpha=0.34, \\beta=0.28, E=1.69$）。',
      },
      returns:
        '`train_bpe` 返回 `(compressed_ids, merges)`；`chinchilla_optimal` 返回 `(n_star, d_star, loss_star)`（均为 Python 浮点数）。',
      requirements: [
        '在 `bpe_merge_step` 中匹配成功时索引推进 `2`，确保从左到右严格非重叠合并（例如 `[1, 1, 1]` 合并 `(1, 1)` 得到 `[new_id, 1]`）。',
        '在 `train_bpe` 中使用 `min(counts.keys(), key=lambda p: (-counts[p], p))` 确定性地打破频次平局。',
        '在 `chinchilla_optimal` 中计算精确闭式解 `(n_star, d_star, loss_star)`，而非粗略网格搜索。',
      ],
      edgeCases: [
        '若剩余 token 少于 $2$ 个（`not counts`），提前终止 `train_bpe`。',
        '在 `train_bpe` 开头用 `list(ids)` 复制调用方列表，避免原地修改输入。',
        '使用浮点除数 `6.0`，确保 `1e22` 等超大预算保持完整 IEEE-754 精度。',
      ],
      researchExtension:
        '在生命周期总 FLOP 预算中加入推理成本项 `serve_flops = 2 * N * T_infer`，数值求解当总服务 token 数 $T_{\\text{infer}}$ 从 $10^{11}$ 增至 $10^{15}$ 时最优 `N` 的变化规律。',
    },
    masteryCriteria: {
      explain: '解释为何困惑度比较需匹配分词器（或改用 bits-per-byte），陈述 Hoffmann 等人（2022）方法 3，并明确指出 $C \\approx 6ND$ 省略了 $O(L^2 d)$ 注意力 FLOPs。',
      implement: '实现确定性非重叠 BPE 合并与 Chinchilla $(N^*, D^*)$ 闭式求解器。',
      verify: '确认 `[1,1,1] -> [99,1]` 的合并行为、`6ND = C` 预算精确满足，以及相对 $\\pm 5\\%$ 扰动的严格局部最优性。',
    },
    transferExercise: {
      title: '长上下文何时打破 $C \\approx 6ND$ 近似？',
      prompt:
        '对于具有 $L$ 层、隐藏维度 $d$、上下文长度 $S$ 的稠密解码器 Transformer，对比单 token 线性/FFN FLOPs（当 $N \\approx 12 L d^2$ 时约 $6N$）与自注意力得分/值 FLOPs（前向+反向约 $12 L S d$）。对于 $d = 4096$ 的 Llama 风格模型，在多大上下文长度 $S$ 时注意力计算量会追平线性层？',
      hints: [
        '将单 token 总 FLOPs 写为 $72 L d^2 + 12 L S d$（注意系数：前向 $2 \\cdot 2 L S d$，前向+反向 $\\times 3 = 12 L S d$）。',
        '令 $12 L S d = 72 L d^2$ 并用 $d$ 解出 $S$。',
      ],
      verificationChecklist: [
        '展示层数 $L$ 在注意力与稠密 MLP/投影 FLOPs 的比值中恰好消去。',
        '导出临界尺度 $S \\approx 6d$（或指出因果掩码减半因子后得到 $S \\approx 12d$）。',
        '说明为何长上下文训练会使朴素的 $6ND$ IsoFLOP 预算失效。',
      ],
      referenceOutline:
        '若计入完整因果注意力减半（单 token 前向+反向 $6 L S d$）并对比稠密权重开销（$N \\approx 12 L d^2$ 时约 $72 L d^2$），两者在 $S \\approx 12d \\approx 49{,}152$ token（$d = 4096$）附近持平（不计因果减半时为 $S \\approx 6d$）。超过该尺度后，缩放律必须显式引入序列长度 $S$。',
    },
  },

  // =========================================================================
  // 3.3 — POST-TRAINING, ALIGNMENT & REASONING
  // =========================================================================
  'm3-3': {
    title: '后训练、对齐与推理',
    subtitle: 'SFT、偏好优化（RLHF / DPO）、可验证奖励（GRPO）与测试时算力扩展。',
    estimatedTime: '5 小时',
    keyQuestions: [
      '为什么 SFT 擅长教授格式与风格，但在偏好对齐与可验证推理上却落后于 RL？',
      'DPO 如何绕过显式奖励模型的训练？',
      '扩展测试时算力（test-time compute）如何以推理 FLOPs 换取更强的问题求解能力？',
    ],
    justInTimeMath: [
      'KL 散度惩罚：$D_{\\text{KL}}(\\pi_\\theta \\,\\|\\, \\pi_{\\text{ref}})$',
      'DPO 二元偏好损失：$-\\log\\sigma(\\beta(\\Delta_w - \\Delta_l))$',
      'GRPO 组内优势：$A_i = (r_i - \\mu) / (\\sigma + \\varepsilon)$',
    ],
    concepts: {
      'c-sft-vs-rl': {
        term: 'SFT 与偏好 / RL 后训练',
        oneLiner: 'SFT 仅通过正样本似然模仿示范；偏好与 RL 方法显式压低错误回答的概率。',
        explanation:
          '交叉熵模仿只奖励标准答案 token，难以惩罚看似合理实则错误的推理路径。对比式偏好损失与在线 RL 直接比较胜出与落败输出，在错误边界附近雕琢决策面（MDP 与策略梯度前置知识见模块 4.1 与 4.2）。',
        whyItMatters:
          '现代前沿训练配方通常采用“短程 SFT 冷启动 + 大规模偏好微调或可验证 RL（RLVR）”。',
      },
      'c-dpo': {
        term: 'DPO（直接偏好优化）',
        oneLiner: '将 KL 约束 RLHF 重参数化为优选/劣选样本对上的闭式二元分类损失。',
        explanation:
          'DPO 无需单独拟合奖励模型或运行不稳定的 PPO 循环，而是直接通过相对冻结参考策略的对数概率比 $\\beta \\log \\frac{\\pi_\\theta(y \\mid x)}{\\pi_{\\text{ref}}(y \\mid x)}$ 解析导出最优策略，实现简洁的离线偏好优化。',
        whyItMatters:
          '它阐明了对齐目标的精确数学结构，并催生了 SimPO、IPO、KTO 等一系列高效的离线/在线变体。',
      },
      'c-grpo': {
        term: 'GRPO（组相对策略优化）',
        oneLiner: '用同一提示下 $G$ 条采样补全的组内归一化基线取代 PPO 的可学习价值 Critic。',
        explanation:
          '针对可验证任务（数学、代码），为每条提示采样 $G$ 条补全并用确定性验证器打分，再按组内均值与标准差对奖励归一化。由于无需维护独立的价值 Critic 网络，显存占用大幅下降。',
        whyItMatters:
          '它驱动了基于可验证奖励强化学习（RLVR）的开源推理模型训练管线。',
      },
      'c-ttc': {
        term: '测试时算力扩展',
        oneLiner: '在固定权重下投入更多推理步骤（思维链、搜索、验证），以攻克更难的任务。',
        explanation:
          '更长的思考轨迹、多数投票与验证器引导搜索将解题准确率转化为推理 FLOPs 的递增函数——与预训练参数扩展形成互补维度。',
        whyItMatters:
          '当预训练算力或高质量文本数据逼近瓶颈时，这是当前发展最快的能力提升轴线之一。',
      },
    },
    resources: {
      'r-3-3-dpo': {
        title: 'Direct Preference Optimization：你的语言模型其实就是一个奖励模型',
        duration: '20 分钟',
        why: '清晰打通 KL 约束 RLHF 目标与监督式成对排序损失的数学推导。',
        exactLocation: '第 4 节（Direct Preference Optimization）',
        quote:
          'KL 正则化奖励目标下的最优策略，会导出与参考策略对数概率比成正比的精确闭式隐式奖励。',
        sourceLabel: '意译自 Rafailov 等人（2023）',
        figureCaption:
          '重绘示意图：对比离线 DPO（相对冻结 $\\pi_{\\text{ref}}$ 的成对对数比间隔）与在线无 Critic GRPO（组内归一化可验证采样）。',
        provenanceNote: '概念流程图，参考 Rafailov 等人（2023）与 Shao 等人（2024）。',
      },
      'r-3-3-grpo': {
        title: 'DeepSeekMath：拓展数学推理边界（GRPO）',
        duration: '25 分钟',
        why: '提出了用于可验证推理基准的无 Critic 组相对策略优化（GRPO）。',
        exactLocation: '第 4.1 节（Group Relative Policy Optimization）',
      },
    },
    codeExercise: {
      title: '精确 DPO 间隔损失与 GRPO 零方差安全优势归一化',
      goal: '利用 `np.logaddexp` 实现数值稳定的 DPO 损失/隐式奖励，并实现处理全相等零方差情况的无 Critic GRPO 组内优势归一化。',
      problemStatement: [
        '实现 `dpo_loss_and_margins(pi_w, ref_w, pi_l, ref_l, beta=0.1)`：接收当前策略 $\\pi_\\theta$ 与冻结参考策略 $\\pi_{\\text{ref}}$ 下的序列对数概率，返回精确 DPO 损失、两个隐式奖励及其间隔。',
        '实现 `grpo_advantages(rewards, eps=1e-6)`：将一组采样得分转换为零均值、单位尺度的优势值，且在所有采样得分相同（$\\sigma = 0$）时返回精确全零数组。',
      ],
      paramDescriptions: {
        'pi_w, ref_w': '优选补全 $y_w$ 的对数概率之和。',
        'pi_l, ref_l': '劣选补全 $y_l$ 的对数概率之和。',
        beta: '逆 KL 正则化温度 $\\beta > 0$（默认 `0.1`）。',
        rewards: '$G$ 条采样补全的验证器得分序列。',
      },
      returns:
        '`dpo_loss_and_margins` 返回 `(loss, r_w, r_l, margin)`；`grpo_advantages` 返回长度为 $G$ 的浮点 NumPy 数组。',
      requirements: [
        '使用 `loss = float(np.logaddexp(0.0, -margin))` 计算损失，避免 `margin` 极负（如 `-500`）时指数溢出。',
        '使用总体标准差 `np.std(r)`（默认 `ddof=0`），与标准 GRPO 公式保持一致。',
        '显式添加保护 `if std < 1e-12: return np.zeros_like(r)`，确保全 0 或全 1 组输出精确零优势。',
      ],
      edgeCases: [
        '当 $\\pi_\\theta = \\pi_{\\text{ref}}$（`pi_w == ref_w` 且 `pi_l == ref_l`）时，间隔为 `0`，损失等于 $\\ln 2 \\approx 0.6931$。',
        '当 `rewards = [0, 0, ..., 0]` 或 `[1, 1, ..., 1]` 时，所有优势必须为 `0.0` 且不得产生 NaN。',
        '罕见通过的采样（`1/8`）产生的正优势必须严格大于常见胜利（`4/8`）。',
      ],
      researchExtension:
        '实现 Dr. GRPO（`r - mean(r)`，不除以 `std`），对比其在 `1/8` 难题与 `4/8` 均衡题上的梯度尺度——讨论方差归一化何时有益、何时引入难度偏差。',
    },
    masteryCriteria: {
      explain: '打通 KL 正则化 RLHF 到 DPO 闭式对数比损失的推导，并说明 GRPO 如何去掉 PPO 的可学习价值 Critic（衔接模块 4.1–4.2）。',
      implement: '使用 `np.logaddexp` 实现防溢出的 `dpo_loss_and_margins` 与零方差安全的 `grpo_advantages`。',
      verify: '确认 $\\pi_\\theta = \\pi_{\\text{ref}}$ 时 DPO 损失等于 `ln(2)`、在 margin `-1000` 下保持有限值，且全 0/全 1 GRPO 组返回精确零值。',
    },
    transferExercise: {
      title: '分析标准 GRPO 中的长度与难度偏差',
      prompt:
        '针对两条二元奖励提示——简单题（`7/8` 通过）与均衡题（`4/8` 通过），对比标准 GRPO 优势归一化 $A_i = (r_i - \\mu) / (\\sigma + \\varepsilon)$ 与 Dr. GRPO（$A_i = r_i - \\mu$）。计算胜出与落败采样的精确优势幅度，并解释为何除以 $\\sigma$ 会放大噪声或极端难度提示的权重。',
      hints: [
        '对于伯努利成功概率 $p = k/G$，均值为 $p$，总体标准差为 $\\sqrt{p(1 - p)}$。',
        '观察当 $p \\to 1/8$ 或 $7/8$ 相比 $p = 1/2$ 时，$1 / \\sqrt{p(1 - p)}$ 的变化幅度。',
      ],
      verificationChecklist: [
        '正确算出 $p = 7/8$ 与 $p = 4/8$ 的精确数值（并指出与 $1/8$ 的对称性）。',
        '展示除以 $\\sigma$ 会使 `7/8` 提示中单个离群失败获得约 `2.65` 的权重幅度，而 `4/8` 处仅为 `1.0`。',
        '讨论按序列长度平均与常数归一化如何影响啰嗦作弊（verbosity hacking）。',
      ],
      referenceOutline:
        '在 `4/8` 处 $\\sigma = 0.5$，得到 $A_{\\text{win}} = +1.0, A_{\\text{lose}} = -1.0$。在 `7/8` 处 $\\sigma = \\sqrt{7}/8 \\approx 0.331$，因此唯一的失败样本得到 $A_{\\text{lose}} = -0.875 / 0.331 \\approx -2.65$——权重几乎是均衡提示的 $2.65$ 倍！Dr. GRPO 移除 $1/\\sigma$ 因子后消除了这种依赖题目难度的梯度重加权。',
    },
  },

  // =========================================================================
  // 3.4 — GENERATIVE MODELS & SELF-SUPERVISED REPRESENTATIONS
  // =========================================================================
  'm3-4': {
    title: '生成模型与自监督表征',
    subtitle: 'VAE（ELBO）、基于分数的扩散模型、Flow Matching、MAE、CLIP 与 JEPA。',
    estimatedTime: '6–7 小时',
    keyQuestions: [
      '为什么 VAE 生成的图像偏模糊，而扩散模型 / Flow Matching 能合成锐利的多峰分布？',
      '哪项单一简化让 Flow Matching 比经典 DDPM 更容易训练与采样？',
      '对比学习（CLIP）与预测式自监督（MAE/JEPA）如何在无人工标注的情况下学到表征？',
    ],
    justInTimeMath: [
      'ELBO 分解：$\\mathbb{E}_q[\\log p(x \\mid z)] - D_{\\text{KL}}(q(z \\mid x) \\,\\|\\, p(z))$',
      '线性 Flow Matching 速度目标：$u_t = x_1 - x_0$',
      '对称 InfoNCE 损失：$\\frac{1}{2}[\\operatorname{CE}(S, y) + \\operatorname{CE}(S^\\top, y)]$',
    ],
    concepts: {
      'c-elbo': {
        term: 'ELBO（证据下界）',
        oneLiner: '对数似然的可计算下界，在重建保真度与潜空间 KL 正则性之间取得权衡。',
        explanation:
          '对连续潜变量 $z$ 积分通常难以求解。变分推断引入编码器 $q(z \\mid x)$，最大化期望重建对数似然减去后验对先验的散度 $D_{\\text{KL}}(q(z \\mid x) \\,\\|\\, p(z))$。',
        whyItMatters:
          '这是 VAE、经典 DDPM 变分下界以及潜空间扩散自编码器共同的数学基石。',
      },
      'c-flow-matching': {
        term: 'Flow Matching 与扩散模型',
        oneLiner: '学习连续向量场 $v_\\theta(x_t, t)$，将高斯噪声平滑输运至复杂数据分布。',
        explanation:
          'Flow Matching 在噪声 $x_0$ 与数据 $x_1$ 之间做线性插值，并直接回归网络到速度向量 $u_t = x_1 - x_0$——产生无需 ODE 仿真的直白训练目标，且比弯曲的 DDPM SDE 链具有快得多的 ODE 采样速度。',
        whyItMatters:
          '统一了前沿图像、视频、音频及机器人动作策略生成的核心骨干架构。',
      },
      'c-clip': {
        term: '对比对齐（CLIP）',
        oneLiner: '在单位超球面上拉近配对图文嵌入，同时推远批内未配对的负样本对。',
        explanation:
          '在大规模图文对上优化对称 InfoNCE 目标，可构建共享语义空间，使模型仅凭自然语言提示即可完成零样本图像分类或跨模态检索。',
        whyItMatters:
          '它是将视觉感知与现代视觉语言模型（VLM）连接起来的核心视觉编码器桥梁。',
      },
      'c-jepa': {
        term: '预测式自监督（MAE 与 JEPA）',
        oneLiner: '掩码部分输入并预测缺失内容——在像素空间（MAE）或抽象潜空间（JEPA）。',
        explanation:
          '掩码自编码器（MAE）直接重建被遮盖的图像块；联合嵌入预测架构（JEPA）则转而预测目标编码器的抽象表征，丢弃难以预测的低层纹理噪声，专注于高层语义结构。',
        whyItMatters:
          '在视频理解与自监督世界模型领域，这是替代像素级生成预测的重要技术路线。',
      },
    },
    resources: {
      'r-3-4-fm': {
        title: 'Flow Matching for Generative Modeling',
        duration: '25 分钟',
        why: '提出免仿真的速度场回归以及更平直的最优传输（Optimal Transport）概率路径。',
        exactLocation: '第 3–4 节（Conditional Flow Matching 与 OT 路径）',
        quote:
          '直接回归条件最优传输速度向量可得到更笔直的轨迹，无需 ODE 仿真即可稳定训练，并能以大幅减少的步数完成精确采样。',
        sourceLabel: '意译自 Lipman 等人（2023）',
        figureCaption:
          '重绘示意图：对比笔直确定性的 Flow Matching ODE 轨迹与抖动随机的反向 DDPM SDE 路径。',
        provenanceNote: '概念示意图，参考 Lipman 等人（2023）；二维路径示意。',
      },
      'r-3-4-clip': {
        title: '从自然语言监督中学习可迁移视觉模型（CLIP）',
        duration: '20 分钟',
        why: '经典的对称 InfoNCE 对比对齐论文，开启了零样本视觉迁移范式。',
        exactLocation: '第 2.2–2.3 节与图 1（对比预训练）',
      },
      'r-3-4-mit': {
        title: 'MIT 6.S184：Flow Matching 与扩散模型',
        duration: '数周',
        why: '将 SDE 分数匹配与 ODE 流匹配统一起来的最清晰现代讲义之一。',
        exactLocation: '第 1–4 讲讲义与实验',
      },
    },
    codeExercise: {
      title: '二维条件 Flow Matching 欧拉采样器与对称 InfoNCE（CLIP）',
      goal: '使用纯 NumPy 实现线性条件 Flow Matching 速度目标、欧拉 ODE 采样器以及数值稳定的对称 InfoNCE 损失。',
      problemStatement: [
        '第一部分实现 `cfm_target_velocity(x0, x1)` 与 `cfm_sample_euler(v_fn, x0, steps=20)`，验证常值直线场下的精确终点恢复以及衰减场下的一阶收敛性。',
        '第二部分实现带行 $\\ell_2$ 归一化与最大值平移 log-softmax 的 `symmetric_infonce_loss(image_embeds, text_embeds, temperature=0.07)`，验证对称性与均匀随机基线 $\\ln N$。',
      ],
      paramDescriptions: {
        'x0, x1': '形状匹配的源噪声样本与目标数据样本。',
        v_fn: '用于评估 $v(x_t, t)$ 的速度场函数。',
        steps: '$t \\in [0, 1]$ 上的欧拉积分步数 $K$（默认 `20`）。',
        'image_embeds, text_embeds': '行数均为 $N$ 的配对嵌入批矩阵。',
        temperature: 'Softmax 温度参数 $\\tau > 0$（默认 `0.07`）。',
      },
      returns: '目标速度数组、积分终点数组 $x_1$ 以及标量对称 InfoNCE 损失浮点数。',
      requirements: [
        '在 `cfm_sample_euler` 中使用步长 `dt = 1.0 / steps`，并对 `k in range(steps)` 取时间 `t = k * dt`。',
        '将 `x0` 复制为浮点数组，避免原地修改调用方的初始噪声数组。',
        '在计算 `I @ T.T / temperature` 之前，沿 `axis=-1` 对两个嵌入矩阵做行 $\\ell_2$ 归一化。',
        '在 `row_ce` 内执行 `np.exp` 前减去行最大值，确保 log-softmax 防溢出。',
      ],
      edgeCases: [
        '当所有图像与文本嵌入完全相同时（`np.ones((N, D))`），所有 logits 相等，损失必须精确等于 $\\ln N$。',
        '交换 `image_embeds` 与 `text_embeds` 后，`symmetric_infonce_loss` 的输出必须保持不变。',
        '对于常值速度 `u = x1 - x0`，即使 `steps=1` 或 `steps=4`，欧拉采样也能精确恢复 `x1`。',
      ],
      researchExtension:
        '在二维中将独立的 $(x_0, x_1)$ 配对替换为小批量最优传输（minibatch OT）耦合，衡量轨迹笔直度提升幅度，以及达到同等样本质量可节省多少欧拉步数。',
    },
    masteryCriteria: {
      explain: '对比 ELBO 变分下界、笔直 Flow Matching ODE 输运与弯曲 DDPM SDE 链，以及对比式（CLIP）与预测式（JEPA）自监督学习。',
      implement: '在纯 NumPy 中编写 `cfm_target_velocity`、`cfm_sample_euler` 与数值稳定的 `symmetric_infonce_loss`。',
      verify: '确认常值场下精确恢复终点、$dx/dt=-x$ 上 40 步误差小于 4 步误差、损失满足对称性以及均匀 CLIP 基线等于 $\\ln 4$。',
    },
    transferExercise: {
      title: '为何独立的噪声-数据配对会使边缘速度场变弯？',
      prompt:
        '尽管每条条件线性路径 $x_t = (1 - t)x_0 + tx_1$ 都完全笔直，但解释为何只要独立配对 $(x_0, x_1)$ 在空间中相交，最优学习到的边缘速度场 $v^*(x, t) = \\mathbb{E}[x_1 - x_0 \\mid x_t = x]$ 仍然会发生弯曲。小批量最优传输（minibatch OT）耦合如何缓解路径交叉？',
      hints: [
        '考虑在 $t = 0.5$ 处相交的两对路径 $(x_0^{(1)}, x_1^{(1)})$ 与 $(x_0^{(2)}, x_1^{(2)})$。',
        'ODE 轨迹本身不能交叉，因此条件期望会在交点处对两条速度取平均。',
      ],
      verificationChecklist: [
        '区分条件速度 $u_t(x_t \\mid x_0, x_1)$ 与边缘速度 $v^*(x, t)$。',
        '解释为何对交叉的条件速度取平均会使轨迹偏离目标模态并发生弯曲。',
        '将 OT 耦合（或 Reflow）与更短、无交叉且所需欧拉步数更少的路径联系起来。',
      ],
      referenceOutline:
        '在任意两条独立 $(x_0, x_1)$ 线段共享的交点 $x_t = x$ 处，$L_2$ 最优的边缘向量场会输出所有穿过该点线段的速度均值，迫使确定性 ODE 轨迹在交点处转弯而非直接穿过。小批量 OT 将相近的噪声样本配对给相近的数据模态，消除绝大多数交叉，从而显著拉直 $v^*(x, t)$。',
    },
  },
};
