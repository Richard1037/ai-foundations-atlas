import type { ModuleMeta } from '../types/curriculum';

export const STAGE2_MODULES: ModuleMeta[] = [
  // =========================================================================
  // MODULE 2.1 — AUTOMATIC DIFFERENTIATION & COMPUTATIONAL GRAPHS
  // =========================================================================
  {
    id: 'm2-1',
    stageId: 'stage-2',
    order: '2.1',
    slug: 'autodiff-computational-graphs',
    title: 'Automatic Differentiation & Computational Graphs',
    subtitle: 'Reverse-mode autodiff from scalar `micrograd` engines up to tensor VJPs.',
    estimatedTime: '4–5 hrs',
    status: 'live',
    prerequisites: ['m0-3', 'm1-1'],
    masteryCriteria: {
      explain: 'Explain why reverse-mode AD beats finite differences and forward mode for scalar losses, and why fan-out nodes require `+=` accumulation.',
      implement: 'Build a scalar `Value` DAG engine with topological sort and local backward closures for `+`, `*`, `**`, and `tanh`.',
      verify: 'Pass centered finite-difference gradient check within `1e-8` and reproduce `dz/da = 24.0` on reused node `z = (a + a) * a^2` at `a = 2`.',
    },
    transferExercise: {
      title: 'Derive the Softmax + Cross-Entropy Fused VJP',
      prompt: 'For logits $z \\in \\mathbb{R}^C$ and target class index $y$, derive the analytic gradient $\\partial \\mathcal{L} / \\partial z_i$ of $\\mathcal{L} = -\\log \\operatorname{softmax}(z)_y$ directly without forming the $C \\times C$ softmax Jacobian. Explain why frameworks fuse softmax and log-likelihood into one kernel.',
      hints: [
        'Write $\\mathcal{L} = -z_y + \\log \\sum_j e^{z_j}$ and differentiate with respect to $z_i$ directly.',
        'Compare memory and numerical stability vs. separately materializing `softmax(z)` and `log(p)`.',
      ],
      verificationChecklist: [
        'Derived $\\partial \\mathcal{L} / \\partial z_i = p_i - \\mathbb{1}[i = y]$ cleanly.',
        'Verified against centered finite differences in `float64` (or reasoned about extreme logit shifting).',
        'Explained how fusion avoids $O(C)$ near-zero log overflow and cancels intermediate Jacobian work.',
      ],
      referenceOutline: 'Using the log-sum-exp identity $\\mathcal{L} = -z_y + \\log \\sum_j e^{z_j}$, differentiating gives $\\partial \\mathcal{L} / \\partial z_i = \\frac{e^{z_i}}{\\sum_j e^{z_j}} - \\mathbb{1}[i = y] = p_i - y_i$. Fusing cancels the division by small probabilities $p_y$ (preventing gradient blow-up) and eliminates storing an extra intermediate vector.',
    },
    keyQuestions: [
      'Why is reverse-mode backpropagation asymptotically cheaper than finite differences or forward-mode AD for scalar losses?',
      'Which intermediate primal values must be cached during the forward pass to evaluate backward rules?',
      'What GPU memory bottleneck does caching activations create in deep Transformer training?',
    ],
    justInTimeMath: [
      'Multivariate chain rule over directed acyclic graphs: $\\bar{u} = \\sum_{c} \\frac{\\partial c}{\\partial u}\\,\\bar{c}$',
      'Jacobian–Vector Product (JVP: $J v$) vs. Vector–Jacobian Product (VJP: $v^\\top J$)',
      'Centered finite difference check: $\\frac{\\mathcal{L}(\\theta + \\varepsilon) - \\mathcal{L}(\\theta - \\varepsilon)}{2\\varepsilon}$',
    ],
    keyConcepts: [
      {
        id: 'c-reverse-ad',
        term: 'Reverse-Mode AD (Backpropagation)',
        oneLiner: 'Propagates adjoints backward from one scalar loss $\\mathcal{L}$ to every parameter in a single sweep.',
        explanation:
          'When a neural network maps $P$ parameters to a single scalar loss $\\mathcal{L} \\in \\mathbb{R}$, reverse-mode AD records elementary operations in a DAG and walks backward in reverse topological order—computing all $P$ partial derivatives at $O(1)$ small constant multiple of forward cost.',
        whyItMatters:
          'Every modern deep-learning framework (PyTorch autograd, JAX `grad`) is built around reverse-mode AD.',
        zhTerm: '反向模式自动微分（反向传播）',
        zhNote: '从标量损失出发按拓扑逆序一次回传，以常数倍前向开销同时求出全部参数梯度。',
      },
      {
        id: 'c-vjp',
        term: 'Vector–Jacobian Product (VJP)',
        oneLiner: 'Computes the backward gradient contraction $v^\\top J$ without ever materializing the full Jacobian $J$.',
        explanation:
          'For a layer mapping $\\mathbb{R}^n \\to \\mathbb{R}^m$, the full Jacobian $J$ contains $m \\times n$ entries. During backpropagation we only need $v^\\top J$ against the upstream adjoint row vector $v$, turning huge matrix formations into fast linear contractions.',
        whyItMatters:
          'Understanding VJPs unlocks writing custom Triton/CUDA backward kernels and memory-optimal activation checkpointing.',
        zhTerm: '向量–雅可比积（VJP）',
        zhNote: '直接计算上游伴随向量与局部雅可比矩阵的乘积 $v^\\top J$，无需显式构造完整雅可比矩阵。',
      },
      {
        id: 'c-topo-accum',
        term: 'Fan-Out Adjoint Accumulation',
        oneLiner: 'Reused graph nodes must sum incoming backward gradients via `+=`, not overwrite via `=`.',
        explanation:
          'Whenever a scalar variable or weight tensor feeds multiple downstream branches (e.g., residual paths, tied weights, or $a + a$), the multivariate chain rule demands summing sensitivities along every path reaching that node.',
        whyItMatters:
          'Forgetting `+=` in custom backward implementations creates silent gradient corruption that still lets loss drop slightly.',
        zhTerm: '扇出节点梯度累加',
        zhNote: '多元链式法则要求同一节点被多分支复用时使用 `+=` 求和全部路径回传的伴随量。',
      },
      {
        id: 'c-grad-check',
        term: 'Numerical Gradient Checking',
        oneLiner: 'Auditing analytic backward code against centered finite differences in `float64` precision.',
        explanation:
          'Perturbing each coordinate by $\\pm \\varepsilon$ ($\\varepsilon = 10^{-6}$) yields $O(\\varepsilon^2)$ truncation error. Comparing analytic VJP outputs against centered finite differences catches sign flips, missing factors, or broken broadcasting immediately.',
        whyItMatters:
          'First defensive sanity check before spending GPU hours training any new loss term or custom layer.',
        zhTerm: '数值梯度校验',
        zhNote: '用 `float64` 中心差分（$O(\\varepsilon^2)$ 精度）交叉核对自定义反向代码，排查符号或广播错误。',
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
        why: 'The single best code-first walkthrough building a scalar reverse-mode autograd engine line by line.',
        exactLocation: 'Full lecture + live coding (Value class & backward)',
        videoEmbed: {
          youtubeId: 'VMj-3S1tku0',
          startSeconds: 0,
        },
      },
      {
        id: 'r-2-1-3b1b',
        kind: 'video',
        title: '3Blue1Brown: Backpropagation Calculus',
        author: 'Grant Sanderson',
        duration: '10 min',
        url: 'https://www.youtube.com/watch?v=Ilg3gGewQ5U',
        why: 'Concise geometric intuition connecting local slopes along a network chain to reverse-mode updates.',
        exactLocation: 'Deep Learning Chapter 4 (full video)',
        videoEmbed: {
          youtubeId: 'Ilg3gGewQ5U',
          startSeconds: 0,
        },
      },
      {
        id: 'r-2-1-baydin',
        kind: 'paper',
        title: 'Automatic Differentiation in Machine Learning: a Survey',
        author: 'Baydin, Pearlmutter, Radul & Siskind (JMLR, 2018)',
        duration: '25 min',
        url: 'https://arxiv.org/abs/1502.05767',
        why: 'Definitive survey clarifying how AD differs from numerical finite differences and symbolic expression swell.',
        exactLocation: 'Sections 2–3 (Forward vs. Reverse Mode AD)',
        excerpt: {
          quote:
            'Automatic differentiation evaluates derivatives of computer programs exact to machine precision by decomposing execution into elementary ops and accumulating chain-rule adjoints.',
          sourceLabel: 'Paraphrased summary of Baydin et al. (2018)',
          figureId: 'autodiff-vjp-graph',
          figureCaption:
            'Redrawn schematic: forward evaluation caches primal intermediates ($z, a$) so a single reverse VJP sweep produces exact gradients for every parameter simultaneously.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual schematic after Baydin et al. (2018); illustrative DAG.',
        },
      },
    ],
    codeExercise: {
      id: 'lab-2-1',
      title: 'Build a Scalar Reverse-Mode `Value` Autograd Engine',
      goal: 'Implement a minimal `Value` class supporting `+`, `*`, `**`, `tanh`, and topological `backward()`, verified against centered finite differences ($\\varepsilon = 10^{-6}$).',
      estimatedMinutes: 20,
      difficulty: 'Foundational',
      problemStatement: [
        'Build a pure-Python scalar automatic differentiation engine mirroring PyTorch dynamic computation graphs. Every arithmetic operation returns a new `Value` node storing its parents `_prev` and a local backward closure `_backward`.',
        'Verify your engine on $\\mathcal{L} = (\\tanh(w_1 x_1 + w_2 x_2 + b) - y)^2$ against centered finite differences to $< 10^{-8}$ error, and verify correct `+=` accumulation on a reused fan-out node $z = (a + a) a^2$.',
      ],
      mathSpec: [
        '\\mathcal{L} = \\left(\\tanh(w_1 x_1 + w_2 x_2 + b) - y\\right)^2',
        '\\frac{\\partial (u \\cdot v)}{\\partial u} = v, \\qquad \\frac{\\partial \\tanh(z)}{\\partial z} = 1 - \\tanh^2(z), \\qquad \\frac{\\partial u^p}{\\partial u} = p\\, u^{p - 1}',
        'g_{\\text{num}, i} = \\frac{\\mathcal{L}(\\theta_i + \\varepsilon) - \\mathcal{L}(\\theta_i - \\varepsilon)}{2\\varepsilon}, \\qquad \\varepsilon = 10^{-6}',
      ],
      functionSpec: {
        signature: 'class Value(data, _children=(), _op="", label="") | scalar_loss_grads(x1, x2, w1, w2, b, y)',
        parameters: [
          { name: 'data', type: 'float', description: 'Scalar primal value stored inside the graph node.' },
          { name: 'other', type: 'Value | float | int', description: 'Right-hand operand wrapped into a `Value` if scalar (numeric exponent for `__pow__`).' },
          { name: 'x1, x2, w1, w2, b, y', type: 'float', description: 'Inputs, weights, bias, and scalar target evaluated by `scalar_loss_grads`.' },
        ],
        returns: '`scalar_loss_grads` returns `(loss_data, [dx1, dx2, dw1, dw2, db, dy])` as Python floats.',
      },
      requirements: [
        'Accumulate gradients exclusively with `+=` inside every `_backward()` closure so fan-out nodes sum all paths.',
        'Support reverse operators (`__radd__`, `__rmul__`, `__rsub__`) and negation (`__neg__`, `__sub__`).',
        'In `backward()`, construct a post-order topological sort of reachable nodes, set `self.grad = 1.0`, and invoke `_backward()` in `reversed(topo)` order.',
        'Cache `t = math.tanh(self.data)` inside `tanh()` and reuse `1.0 - t * t` in its backward rule.',
      ],
      edgeCases: [
        'If a node is reused twice (e.g., `z = (a + a) * (a ** 2)` at `a = 2.0`), using `=` instead of `+=` drops one branch and produces the wrong gradient instead of $24.0$.',
        'Guard `__pow__` so non-numeric exponents raise `TypeError`.',
      ],
      starterCode: `import math

class Value:
    def __init__(self, data, _children=(), _op="", label=""):
        self.data = float(data)
        self.grad = 0.0
        self._backward = lambda: None
        self._prev = set(_children)
        self._op = _op
        self.label = label

    def __add__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data + other.data, (self, other), "+")
        def _backward():
            # TODO: accumulate out.grad into self.grad and other.grad
            pass
        out._backward = _backward
        return out

    def __radd__(self, other):
        return self + other

    def __neg__(self):
        return self * -1.0

    def __sub__(self, other):
        return self + (-other)

    def __rsub__(self, other):
        return other + (-self)

    def __mul__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data * other.data, (self, other), "*")
        def _backward():
            # TODO: accumulate product-rule adjoints
            pass
        out._backward = _backward
        return out

    def __rmul__(self, other):
        return self * other

    def __pow__(self, other):
        if not isinstance(other, (int, float)):
            raise TypeError("Exponent must be int or float")
        out = Value(self.data ** other, (self,), f"**{other}")
        def _backward():
            # TODO: accumulate power-rule adjoint
            pass
        out._backward = _backward
        return out

    def tanh(self):
        t = math.tanh(self.data)
        out = Value(t, (self,), "tanh")
        def _backward():
            # TODO: accumulate (1 - t^2) * out.grad
            pass
        out._backward = _backward
        return out

    def backward(self):
        # TODO: topological sort from self, set self.grad = 1.0, walk reversed(topo)
        raise NotImplementedError

def scalar_loss_grads(x1, x2, w1, w2, b, y):
    vx1, vx2 = Value(x1, label="x1"), Value(x2, label="x2")
    vw1, vw2 = Value(w1, label="w1"), Value(w2, label="w2")
    vb, vy = Value(b, label="b"), Value(y, label="y")
    z = vw1 * vx1 + vw2 * vx2 + vb
    a = z.tanh()
    loss = (a - vy) ** 2
    loss.backward()
    return loss.data, [vx1.grad, vx2.grad, vw1.grad, vw2.grad, vb.grad, vy.grad]`,
      sampleIO: {
        input: 'scalar_loss_grads(1.5, -1.0, 0.4, -0.3, -0.2, -0.5) vs. centered FD (eps=1e-6)',
        expectedOutput: 'loss=1.219628, dL/dw1=2.102958, dL/dw2=-1.401972, dL/db=1.401972, max_err=3.27e-10',
      },
      assertions: `def _fd_grads(fn, args, eps=1e-6):
    out = []
    for i in range(len(args)):
        p, m = list(args), list(args)
        p[i] += eps
        m[i] -= eps
        out.append((fn(*p) - fn(*m)) / (2.0 * eps))
    return out

args = (1.5, -1.0, 0.4, -0.3, -0.2, -0.5)
loss_val, ag = scalar_loss_grads(*args)
ng = _fd_grads(lambda x1, x2, w1, w2, b, y: (math.tanh(w1 * x1 + w2 * x2 + b) - y) ** 2, args)
max_err = max(abs(a - n) for a, n in zip(ag, ng))
print(f"loss={loss_val:.6f}, dL/dw1={ag[2]:.6f}, dL/dw2={ag[3]:.6f}, dL/db={ag[4]:.6f}, max_err={max_err:.2e}")
assert max_err < 1e-8, f"Gradient check failed: max_err={max_err}"

# Fan-out accumulation check: z = (a + a) * a^2 = 2 * a^3 => dz/da = 6 * a^2 = 24 at a=2
a = Value(2.0)
z = (a + a) * (a ** 2)
z.backward()
assert abs(z.data - 16.0) < 1e-12, f"Unexpected forward value {z.data}"
assert abs(a.grad - 24.0) < 1e-12, f"Fan-out accumulation broken: got {a.grad}, expected 24.0"
print("PASS: Lab 2.1 verified")`,
      referenceSolution: `import math

class Value:
    def __init__(self, data, _children=(), _op="", label=""):
        self.data = float(data)
        self.grad = 0.0
        self._backward = lambda: None
        self._prev = set(_children)
        self._op = _op
        self.label = label

    def __add__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data + other.data, (self, other), "+")

        def _backward():
            self.grad += out.grad
            other.grad += out.grad

        out._backward = _backward
        return out

    def __radd__(self, other):
        return self + other

    def __neg__(self):
        return self * -1.0

    def __sub__(self, other):
        return self + (-other)

    def __rsub__(self, other):
        return other + (-self)

    def __mul__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data * other.data, (self, other), "*")

        def _backward():
            self.grad += other.data * out.grad
            other.grad += self.data * out.grad

        out._backward = _backward
        return out

    def __rmul__(self, other):
        return self * other

    def __pow__(self, other):
        if not isinstance(other, (int, float)):
            raise TypeError("Exponent must be int or float")
        out = Value(self.data ** other, (self,), f"**{other}")

        def _backward():
            self.grad += (other * (self.data ** (other - 1))) * out.grad

        out._backward = _backward
        return out

    def tanh(self):
        t = math.tanh(self.data)
        out = Value(t, (self,), "tanh")

        def _backward():
            self.grad += (1.0 - t * t) * out.grad

        out._backward = _backward
        return out

    def backward(self):
        topo = []
        visited = set()

        def build(v):
            if v not in visited:
                visited.add(v)
                for child in v._prev:
                    build(child)
                topo.append(v)

        build(self)
        self.grad = 1.0
        for node in reversed(topo):
            node._backward()

def scalar_loss_grads(x1, x2, w1, w2, b, y):
    vx1, vx2 = Value(x1, label="x1"), Value(x2, label="x2")
    vw1, vw2 = Value(w1, label="w1"), Value(w2, label="w2")
    vb, vy = Value(b, label="b"), Value(y, label="y")
    z = vw1 * vx1 + vw2 * vx2 + vb
    a = z.tanh()
    loss = (a - vy) ** 2
    loss.backward()
    return loss.data, [vx1.grad, vx2.grad, vw1.grad, vw2.grad, vb.grad, vy.grad]`,
      researchExtension:
        'Add `exp()` and `log()` methods to `Value` and verify reverse-mode gradients on a $3$-class cross-entropy loss with `logsumexp` stability shifting.',
    },
  },

  // =========================================================================
  // MODULE 2.2 — SIGNAL PROPAGATION, INITIALIZATION & NORMALIZATION
  // =========================================================================
  {
    id: 'm2-2',
    stageId: 'stage-2',
    order: '2.2',
    slug: 'signal-propagation-normalization',
    title: 'Signal Propagation, Initialization & Normalization',
    subtitle: 'Keeping activations and gradients $O(1)$ across dozens of stacked layers.',
    estimatedTime: '4 hrs',
    status: 'live',
    prerequisites: ['m2-1'],
    masteryCriteria: {
      explain: 'State the zero-mean symmetry assumption behind Kaiming $\\sqrt{2/d_{\\text{in}}}$ and explain why Transformers prefer RMSNorm over BatchNorm.',
      implement: 'Implement axis-last `rmsnorm` and a 20-layer ReLU variance simulation comparing `naive`, `too_small`, `kaiming`, and `kaiming + rmsnorm`.',
      verify: 'Confirm layer-20 pre-activation std explodes under `naive`, vanishes under `too_small`, and stays $O(1)$ under Kaiming/RMSNorm with scale-invariant `rmsnorm(7.5*x) == rmsnorm(x)`.',
    },
    transferExercise: {
      title: 'Residual Variance Growth Without Branch Scaling',
      prompt: 'Consider an $L$-layer Pre-RMSNorm residual stack $x_{\\ell+1} = x_\\ell + F_\\ell(\\operatorname{RMSNorm}(x_\\ell))$ where each residual branch $F_\\ell$ outputs uncorrelated unit-variance vectors. Compute $\\operatorname{Var}(x_L)$ as a function of $L$, and derive the standard GPT-2 output-projection init factor $1/\\sqrt{2L}$ (counting attention + MLP sublayers).',
      hints: [
        'Independent variances add across the residual sum: $\\operatorname{Var}(x_{\\ell+1}) = \\operatorname{Var}(x_\\ell) + \\operatorname{Var}(F_\\ell)$.',
        'If each Transformer block has 2 residual additions (Attention and FFN), there are $2L$ sublayers in total.',
      ],
      verificationChecklist: [
        'Showed $\\operatorname{Var}(x_L)$ grows linearly as $O(L)$ without scaling.',
        'Derived branch variance $1/(2L)$ so std scales as $1/\\sqrt{2L}$.',
        'Connected this to why Pre-Norm models tolerate large depth early in training.',
      ],
      referenceOutline: 'With uncorrelated unit-variance increments, $\\operatorname{Var}(x_L) = \\operatorname{Var}(x_0) + 2L \\cdot \\sigma_F^2$. Setting $\\sigma_F = 1/\\sqrt{2L}$ on the residual output projections (`W_o`, `W_down`) keeps total residual-stream variance bounded at $\\operatorname{Var}(x_0) + 1 = O(1)$ independent of depth $L$.',
    },
    keyQuestions: [
      'Why can activations and gradients grow or vanish geometrically with depth in plain unnormalized networks?',
      'Why do Transformers favor LayerNorm or RMSNorm over BatchNorm?',
      'What exact compute and memory operations does RMSNorm eliminate compared to LayerNorm?',
    ],
    justInTimeMath: [
      'Variance recursion: $\\operatorname{Var}\\!\\left(\\sum_{j=1}^{d} w_{ij} x_j\\right) = d\\,\\operatorname{Var}(w)\\,\\mathbb{E}[x^2]$',
      'Kaiming (He) gain for ReLU: $\\sigma_w = \\sqrt{2 / d_{\\text{in}}}$ vs. Xavier: $\\sigma_w = 1 / \\sqrt{d_{\\text{in}}}$',
      'RMSNorm scaling: $\\hat{x} = x / \\sqrt{\\frac{1}{d}\\sum_j x_j^2 + \\varepsilon}$',
    ],
    keyConcepts: [
      {
        id: 'c-kaiming',
        term: 'Kaiming (He) Initialization',
        oneLiner: 'Scales initial weights by $\\sqrt{2 / d_{\\text{in}}}$ so ReLU networks preserve second-moment scale across depth.',
        explanation:
          'Under a zero-mean symmetric pre-activation distribution, ReLU zeroes out half the energy at every layer ($\\mathbb{E}[\\operatorname{ReLU}(z)^2] = \\tfrac{1}{2}\\operatorname{Var}(z)$). Multiplying weight variance by $2 / d_{\\text{in}}$ offsets that halving so forward activations stay $O(1)$ even at $20+$ layers.',
        whyItMatters:
          'Direct foundation of modern width-invariant scaling theories such as Maximal Update Parametrization ($\\mu\\text{P}$).',
        zhTerm: 'Kaiming（He）初始化',
        zhNote: '假设零均值对称预激活分布时，ReLU 截掉一半能量；用 $\\sqrt{2/d_{\\text{in}}}$ 缩放权重维持前向二阶矩量级。',
      },
      {
        id: 'c-rmsnorm',
        term: 'LayerNorm vs. RMSNorm',
        oneLiner: 'Normalizes each token independently across feature channels; RMSNorm drops mean-centering.',
        explanation:
          'BatchNorm couples examples across a batch and breaks during single-token autoregressive decoding. LayerNorm normalizes each vector independently across features; RMSNorm removes the mean-subtraction pass, keeping scale invariance at lower kernel latency.',
        whyItMatters:
          'Pre-RMSNorm residual blocks are the standard stability backbone across Llama, Mistral, Qwen, and Gemma families.',
        zhTerm: 'LayerNorm 与 RMSNorm',
        zhNote: '按单 token 特征维独立归一化，解耦批大小依赖；RMSNorm 省去均值平移，减少访存开销。',
      },
      {
        id: 'c-vanishing',
        term: 'Vanishing & Exploding Gradients',
        oneLiner: 'In plain stacks without skip paths, repeated Jacobian products can drive norms geometrically toward $0$ or $\\infty$.',
        explanation:
          'If each layer scales norms by factor $c \\neq 1$, $L$ stacked layers scale them by $c^L$. Even mild miscalibration ($c = 0.7$ or $c = 1.4$) makes layer $1$ either nearly frozen or overflowing to `NaN` within two dozen layers.',
        whyItMatters:
          'Plotting per-layer activation and gradient std catches broken initializations in minutes instead of wasted GPU days.',
        zhTerm: '梯度消失与梯度爆炸',
        zhNote: '无残差跳连的深层网络中，连乘雅可比矩阵若缩放因子 $c \\neq 1$，梯度范数会按 $c^L$ 几何衰减或发散。',
      },
      {
        id: 'c-mup',
        term: 'Maximal Update Parametrization ($\\mu$P)',
        oneLiner: 'Co-scales initialization and learning rates with width $d$ so optimal hyperparameters transfer across model sizes.',
        explanation:
          'Even if activations start $O(1)$ at initialization, gradient step magnitudes can shift with width during training. $\\mu$P derives exact width-dependent scaling rules so tuning a small proxy network predicts the optimal learning rate at $10\\times$ width.',
        whyItMatters:
          'Reduces costly hyperparameter sweeps when scaling foundation models.',
        zhTerm: '极大更新参数化（$\\mu$P）',
        zhNote: '随宽度联合缩放初始化与学习率，使小模型的最优超参数可迁移至大模型。',
      },
    ],
    resources: [
      {
        id: 'r-2-2-karpathy',
        kind: 'video',
        title: 'Andrej Karpathy: Activations & Gradients, BatchNorm',
        author: 'Andrej Karpathy',
        duration: '1.9 hrs',
        url: 'https://www.youtube.com/watch?v=P6sfmUTpUmc',
        why: 'Unmatched hands-on diagnostic tour of saturated activations, dead neurons, Kaiming scaling, and normalization layers.',
        exactLocation: 'makemore Part 3 (full lecture)',
        videoEmbed: {
          youtubeId: 'P6sfmUTpUmc',
          startSeconds: 0,
        },
      },
      {
        id: 'r-2-2-he',
        kind: 'paper',
        title: 'Delving Deep into Rectifiers (Kaiming Initialization)',
        author: 'He, Zhang, Ren & Sun (ICCV, 2015)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/1502.01852',
        why: 'Exact derivation proving why Xavier stalls on ReLU and how $\\sqrt{2 / d_{\\text{in}}}$ unlocks very deep networks.',
        exactLocation: 'Section 2.2 (Initialization of Filter Weights)',
        excerpt: {
          quote:
            'Under zero-mean symmetric pre-activations, accounting for the rectifier zeroing half its input distribution yields a variance factor of $2 / n_l$ that prevents geometric decay or blow-up across depth.',
          sourceLabel: 'Paraphrased summary of He et al. (2015)',
          figureId: 'signal-variance-depth',
          figureCaption:
            'Redrawn schematic: log-scale activation variance over 24 layers comparing exploding, vanishing, and Kaiming + RMSNorm stable propagation.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after He et al. (2015); not empirical data.',
        },
      },
      {
        id: 'r-2-2-rmsnorm',
        kind: 'paper',
        title: 'Root Mean Square Layer Normalization (RMSNorm)',
        author: 'Zhang & Sennrich (NeurIPS, 2019)',
        duration: '15 min',
        url: 'https://arxiv.org/abs/1910.07467',
        why: 'Shows that re-scaling invariance—not mean re-centering—explains LayerNorm stability while accelerating kernels.',
        exactLocation: 'Sections 2–3 (RMSNorm formulation)',
      },
    ],
    codeExercise: {
      id: 'lab-2-2',
      title: '20-Layer ReLU Variance Propagation & `rmsnorm`',
      goal: 'Implement `rmsnorm(x, eps=1e-6)` and simulate a $20$-layer ReLU MLP in NumPy comparing naive, too-small, Kaiming, and Kaiming + Pre-RMSNorm activation standard deviations.',
      estimatedMinutes: 15,
      difficulty: 'Foundational',
      problemStatement: [
        'Propagate a Gaussian batch $X_0 \\sim \\mathcal{N}(0, 1)^{256 \\times 128}$ through $20$ consecutive linear + ReLU layers under four regimes: `naive` ($\\sigma_w = 1.0$), `too_small` ($\\sigma_w = 0.05$), `kaiming` ($\\sigma_w = \\sqrt{2/d}$), and `kaiming` with Pre-RMSNorm.',
        'Verify quantitatively that naive explodes past $10^{12}$, too-small collapses below $10^{-6}$, while Kaiming and Kaiming + RMSNorm stay cleanly $O(1)$ at layer $20$.',
      ],
      mathSpec: [
        '\\operatorname{RMSNorm}(x) = \\frac{x}{\\sqrt{\\frac{1}{d}\\sum_{j=1}^{d} x_j^2 + \\varepsilon}}',
        'z^{(\\ell)} = h^{(\\ell-1)} W^{(\\ell)}, \\qquad h^{(\\ell)} = \\operatorname{ReLU}\\!\\left(z^{(\\ell)}\\right), \\qquad W^{(\\ell)}_{ij} \\sim \\mathcal{N}(0, \\sigma_w^2)',
        '\\sigma_w^{\\text{Kaiming}} = \\sqrt{\\frac{2}{d}}',
      ],
      functionSpec: {
        signature: 'rmsnorm(x, eps=1e-6) -> np.ndarray | propagate_relu_mlp(depth=20, width=128, n_samples=256, init="kaiming", use_rmsnorm=False, seed=0) -> list[float]',
        parameters: [
          { name: 'x', type: 'np.ndarray (..., d)', description: 'Input tensor normalized along its trailing feature axis.' },
          { name: 'eps', type: 'float', description: 'Small positive constant preventing division by zero (default `1e-6`).' },
          { name: 'init', type: '"naive" | "too_small" | "kaiming"', description: 'Weight standard deviation regime.' },
          { name: 'use_rmsnorm', type: 'bool', description: 'If `True`, apply `rmsnorm(h)` before every linear projection.' },
        ],
        returns: '`rmsnorm` returns array matching `x.shape`; `propagate_relu_mlp` returns a list of length `depth` with pre-activation `std(z)` at each layer.',
      },
      requirements: [
        'Compute RMS across `axis=-1, keepdims=True` so broadcasting works cleanly for both 1D vectors and batched 2D arrays.',
        'Use `rng = np.random.default_rng(seed)` and draw `h = rng.standard_normal((n_samples, width))` once before the loop.',
        'Inside each layer: optionally apply `h = rmsnorm(h)`, draw `W = rng.normal(0.0, scale, size=(width, width))`, compute `z = h @ W`, append `float(np.std(z))`, then apply `h = np.maximum(0.0, z)`.',
      ],
      edgeCases: [
        '`rmsnorm(c * x)` must equal `rmsnorm(x)` for any positive scalar `c > 0` (up to `eps`).',
        'At `width = 128` and `depth = 20`, `naive` reaches $\\approx 1.78 \\times 10^{18}$—large enough to trigger overflow in `float32`/`float16`, though still finite in NumPy `float64`.',
      ],
      starterCode: `import math
import numpy as np

def rmsnorm(x, eps=1e-6):
    # TODO: compute root mean square along axis=-1 (keepdims=True) and divide x by it
    raise NotImplementedError

def propagate_relu_mlp(depth=20, width=128, n_samples=256, init="kaiming", use_rmsnorm=False, seed=0):
    rng = np.random.default_rng(seed)
    h = rng.standard_normal((n_samples, width))
    pre_stds = []
    for _ in range(depth):
        if use_rmsnorm:
            h = rmsnorm(h)
        if init == "naive":
            scale = 1.0
        elif init == "too_small":
            scale = 0.05
        elif init == "kaiming":
            scale = math.sqrt(2.0 / width)
        else:
            raise ValueError(f"Unknown init: {init}")
        # TODO: sample W, compute pre-activation z = h @ W, record np.std(z), apply ReLU
        raise NotImplementedError
    return pre_stds`,
      sampleIO: {
        input: 'depth=20, width=128, n_samples=256, seed=0 across naive / too_small / kaiming / kaiming+rmsnorm',
        expectedOutput: 'layer20_std: naive=1.78e+18, too_small=1.69e-08, kaiming=1.5401, kaiming+rmsnorm=1.3170',
      },
      assertions: `s_naive = propagate_relu_mlp(depth=20, init="naive", use_rmsnorm=False, seed=0)
s_small = propagate_relu_mlp(depth=20, init="too_small", use_rmsnorm=False, seed=0)
s_kaim = propagate_relu_mlp(depth=20, init="kaiming", use_rmsnorm=False, seed=0)
s_norm = propagate_relu_mlp(depth=20, init="kaiming", use_rmsnorm=True, seed=0)

print(f"layer20_std: naive={s_naive[-1]:.2e}, too_small={s_small[-1]:.2e}, kaiming={s_kaim[-1]:.4f}, kaiming+rmsnorm={s_norm[-1]:.4f}")
assert s_naive[-1] > 1e12, f"Naive should explode, got {s_naive[-1]}"
assert s_small[-1] < 1e-6, f"Too-small should vanish, got {s_small[-1]}"
assert 0.5 < s_kaim[-1] < 2.0, f"Kaiming should remain O(1), got {s_kaim[-1]}"
assert 0.8 < s_norm[-1] < 2.0, f"Kaiming + RMSNorm should remain O(1), got {s_norm[-1]}"

# Verify unit RMS and positive-scale invariance
v = np.array([[3.0, -4.0, 0.0, 5.0], [1.0, 1.0, 1.0, 1.0]])
r1 = rmsnorm(v)
r2 = rmsnorm(7.5 * v)
assert np.allclose(np.sqrt(np.mean(r1 * r1, axis=-1)), 1.0, atol=1e-5)
assert np.allclose(r1, r2, atol=1e-5)
print("PASS: Lab 2.2 verified")`,
      referenceSolution: `import math
import numpy as np

def rmsnorm(x, eps=1e-6):
    rms = np.sqrt(np.mean(x * x, axis=-1, keepdims=True) + eps)
    return x / rms

def propagate_relu_mlp(depth=20, width=128, n_samples=256, init="kaiming", use_rmsnorm=False, seed=0):
    rng = np.random.default_rng(seed)
    h = rng.standard_normal((n_samples, width))
    pre_stds = []
    for _ in range(depth):
        if use_rmsnorm:
            h = rmsnorm(h)
        if init == "naive":
            scale = 1.0
        elif init == "too_small":
            scale = 0.05
        elif init == "kaiming":
            scale = math.sqrt(2.0 / width)
        else:
            raise ValueError(f"Unknown init: {init}")
        W = rng.normal(0.0, scale, size=(width, width))
        z = h @ W
        pre_stds.append(float(np.std(z)))
        h = np.maximum(0.0, z)
    return pre_stds`,
      researchExtension:
        'Replace ReLU with SiLU / SwiGLU and measure the empirical gain constant needed so pre-activation variance stays strictly equal to $1.0$ across $50$ layers.',
    },
  },

  // =========================================================================
  // MODULE 2.3 — OPTIMIZATION DYNAMICS & LOSS LANDSCAPES
  // =========================================================================
  {
    id: 'm2-3',
    stageId: 'stage-2',
    order: '2.3',
    slug: 'optimization-dynamics',
    title: 'Optimization Dynamics & Loss Landscapes',
    subtitle: 'Skip connections, AdamW decoupled decay, warmup + cosine schedules, and grokking.',
    estimatedTime: '4–5 hrs',
    status: 'live',
    prerequisites: ['m1-1', 'm2-1'],
    masteryCriteria: {
      explain: 'Contrast coupled Adam+$L_2$ vs. decoupled AdamW mathematically and explain why skip connections widen loss basins.',
      implement: 'Implement both `adam_l2_step` and `adamw_step` in pure NumPy with bias-corrected moment estimates and zero input mutation.',
      verify: 'Confirm uniform fractional shrinkage $\\eta\\lambda = 0.001000$ in AdamW across $100\\times$ gradient ratios vs. strongly asymmetric shrinkage in Adam+$L_2$.',
    },
    transferExercise: {
      title: 'Why Weight Decay Should Skip 1D Norms & Biases',
      prompt: 'Explain why standard LLM training recipes put `RMSNorm` scales $\\gamma$ and biases $b$ into a `weight_decay=0.0` parameter group while applying decoupled weight decay to 2D linear matrices $W$. What happens geometrically to a Pre-RMSNorm block if you aggressively decay $\\gamma$ while keeping $W$ fixed?',
      hints: [
        'Recall that RMSNorm divides by $\\sqrt{\\text{mean}(x^2) + \\varepsilon}$ before multiplying by $\\gamma$.',
        'Think about effective step size when weights shrink toward zero vs. scale parameters controlling residual gain.',
      ],
      verificationChecklist: [
        'Recognized that decaying $W$ changes directional balance / effective learning rate on scale-invariant layers.',
        'Explained why decaying biases shifts baseline offsets unnecessarily and decaying $\\gamma$ fights residual output magnitude.',
        'Named standard PyTorch/nanoGPT rule: apply decay to `p.dim() >= 2` tensors (excluding embeddings if tied).',
      ],
      referenceOutline: 'Biases and 1D normalization gains shift or rescale activations directly without increasing matrix spectral capacity. Decaying $\\gamma$ shrinks the residual branch relative to the identity skip path (and interacts with $\\varepsilon$ when activations are small), hurting expressivity. Modern recipes separate parameter groups so decoupled weight decay applies only to 2D projection matrices.',
    },
    keyQuestions: [
      'Why does adding $L_2$ regularization inside Adam produce dramatically different shrinkage than decoupled AdamW?',
      'How do residual skip connections smooth chaotic deep loss landscapes?',
      'What does grokking reveal about the interplay between memorization, weight decay, and generalization?',
    ],
    justInTimeMath: [
      'Decoupled AdamW step: $w_{t+1} = (1 - \\eta_t \\lambda) w_t - \\eta_t \\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t} + \\varepsilon}$',
      'Bias-corrected moments: $\\hat{m}_t = m_t / (1 - \\beta_1^t)$, $\\hat{v}_t = v_t / (1 - \\beta_2^t)$',
      'Cosine decay: $\\eta_t = \\eta_{\\min} + \\frac{1}{2}(\\eta_{\\max} - \\eta_{\\min})(1 + \\cos(\\pi \\tau))$',
    ],
    keyConcepts: [
      {
        id: 'c-adamw',
        term: 'AdamW (Decoupled Weight Decay)',
        oneLiner: 'Applies multiplicative shrinkage $(1 - \\eta \\lambda)$ directly to weights outside Adam’s adaptive denominator.',
        explanation:
          'In coupled Adam + $L_2$, the penalty $\\lambda w$ is divided by $\\sqrt{\\hat{v}_t}$. Parameters with large historical gradients barely decay at all, while rare-gradient weights shrink aggressively. Decoupling restores uniform proportional decay independent of gradient scale.',
        whyItMatters:
          'Default baseline optimizer for essentially every frontier LLM, ViT, and diffusion training pipeline.',
        zhTerm: 'AdamW（解耦权重衰减）',
        zhNote: '将 $(1 - \\eta\\lambda)$ 移出自适应分母 $\\sqrt{\\hat{v}_t}$，使衰减比例与梯度历史大小无关。',
      },
      {
        id: 'c-resnet',
        term: 'Residual Connection (Skip Pathway)',
        oneLiner: 'Computes $x + F(x)$ so gradients travel backward through an unattenuated identity term $+1$.',
        explanation:
          'Instead of learning an entire map $H(x)$ from scratch, each block learns a small residual refinement $F(x)$. Filter-normalized loss visualizations show skip pathways erase chaotic ravines and create wide, smooth basins.',
        whyItMatters:
          'Enabled $100+$-layer vision models and forms the “residual stream” central to Transformer interpretability.',
        zhTerm: '残差连接（跳跃路径）',
        zhNote: '通过 $x + F(x)$ 为反向传播提供恒等项 $+1$ 通道，显著平滑深层损失地形。',
      },
      {
        id: 'c-warmup-cosine',
        term: 'Warmup + Cosine LR Schedule',
        oneLiner: 'Ramps $\\eta_t$ linearly at the start to avoid early divergence, then decays smoothly along a half-cosine.',
        explanation:
          'Early in training, second-moment estimates $v_t$ are noisy and local curvature changes sharply. Warmup protects early steps before cosine annealing slows motion so parameters settle deep inside flatter regions.',
        whyItMatters:
          'Almost every stable large-scale pre-training run pairs AdamW with linear warmup and cosine (or WSD) decay.',
        zhTerm: '预热 + 余弦退火学习率调度',
        zhNote: '初期线性升温避开二阶矩噪声与高曲率区，后期沿余弦曲线平滑降温收敛。',
      },
      {
        id: 'c-grokking',
        term: 'Grokking',
        oneLiner: 'Abrupt delayed generalization long after the model has memorized $100\\%$ of its training set.',
        explanation:
          'On modular arithmetic tasks, validation accuracy can remain at chance for thousands of steps past zero training loss, then suddenly leap to $100\\%$. Steady weight decay penalizes high-norm memorizing circuits until a compact general circuit wins.',
        whyItMatters:
          'Demonstrates vividly that optimization trajectory and regularization shape which algorithm a network implements.',
        zhTerm: '顿悟现象（Grokking）',
        zhNote: '训练集已完全记忆很久后，权重衰减驱动高范数记忆回路让位于低范数泛化回路，验证准确率突然跃升。',
      },
    ],
    resources: [
      {
        id: 'r-2-3-landscape',
        kind: 'paper',
        title: 'Visualizing the Loss Landscape of Neural Nets',
        author: 'Li, Xu, Taylor, Studer & Goldstein (NeurIPS, 2018)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/1712.09913',
        why: 'Introduces filter-wise normalization and reveals how ResNet skip connections flatten chaotic loss surfaces.',
        exactLocation: 'Sections 3–4 (Filter Normalization & Skip Connections)',
        excerpt: {
          quote:
            'Without skip connections, deep neural loss landscapes fracture into chaotic ravines; adding residual shortcuts smoothly restores a nearly convex global basin.',
          sourceLabel: 'Paraphrased summary of Li et al. (2018)',
          figureId: 'resnet-landscape-skip',
          figureCaption:
            'Redrawn schematic after Li et al. (2018): filter-normalized 1D loss slices comparing a plain deep network against a residual architecture.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual redraw after Li et al. (2018); not a real loss-surface scan.',
        },
      },
      {
        id: 'r-2-3-adamw',
        kind: 'paper',
        title: 'Decoupled Weight Decay Regularization (AdamW)',
        author: 'Loshchilov & Hutter (ICLR, 2019)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/1711.05101',
        why: 'Shows why $L_2$ regularization and weight decay are not equivalent inside adaptive optimizers and fixes the mismatch with AdamW.',
        exactLocation: 'Sections 2–3 (Algorithm 2: AdamW vs. Adam+L2)',
      },
      {
        id: 'r-2-3-grokking',
        kind: 'paper',
        title: 'Grokking: Generalization Beyond Overfitting on Small Algorithmic Datasets',
        author: 'Power, Burda, Edwards, Babuschkin & Misra (2022)',
        duration: '15 min',
        url: 'https://arxiv.org/abs/2201.02177',
        why: 'Clean empirical window into delayed phase transitions driven by weight decay and long optimization.',
        exactLocation: 'Sections 1–3 & Fig. 1',
      },
    ],
    codeExercise: {
      id: 'lab-2-3',
      title: 'Coupled Adam+$L_2$ vs. Decoupled AdamW Shrinkage Proof',
      goal: 'Implement `adam_l2_step` and `adamw_step` in NumPy and prove that AdamW produces exact fractional weight shrinkage $\\eta \\lambda$ independent of gradient magnitude.',
      estimatedMinutes: 15,
      difficulty: 'Foundational',
      problemStatement: [
        'Compare a single optimizer step on two identical weights $w = [2.0, 2.0]$ whose gradient histories differ by $100\\times$ ($g = [0.05, 5.0]$).',
        'Measure the isolated weight-decay shrinkage fraction $(w_{\\text{base}} - w_{\\text{reg}}) / w_0$, where $w_{\\text{base}}$ uses $\\lambda = 0$. Prove that AdamW achieves exact uniform shrinkage $\\eta \\lambda = 0.001000$ on both coordinates, whereas coupled Adam+$L_2$ shrinks the large-gradient coordinate over $100\\times$ less.',
      ],
      mathSpec: [
        '\\hat{m}_t = \\frac{m_t}{1 - \\beta_1^t}, \\qquad \\hat{v}_t = \\frac{v_t}{1 - \\beta_2^t}',
        '\\text{Adam+}L_2:\\; g_{\\text{eff}} = g_t + \\lambda w_t, \\qquad w_{t+1} = w_t - \\eta \\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t} + \\varepsilon}',
        '\\text{AdamW}:\\; w_{t+1} = (1 - \\eta \\lambda) w_t - \\eta \\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t} + \\varepsilon}',
      ],
      functionSpec: {
        signature: 'adam_l2_step(w, g, m, v, t, lr=1e-2, beta1=0.9, beta2=0.999, eps=1e-8, wd=0.1) & adamw_step(...)',
        parameters: [
          { name: 'w, g, m, v', type: 'np.ndarray', description: 'Parameter vector, current gradient, first moment, and second moment arrays.' },
          { name: 't', type: 'int', description: '1-indexed step count used for bias correction $(1 - \\beta^t)$.' },
          { name: 'lr, wd', type: 'float', description: 'Learning rate $\\eta$ and weight decay coefficient $\\lambda$.' },
          { name: 'beta1, beta2, eps', type: 'float', description: 'Adam moment decay rates and numerical stability epsilon.' },
        ],
        returns: 'Tuple `(w_new, m_new, v_new)` of updated NumPy arrays.',
      },
      requirements: [
        'In `adam_l2_step`, form `g_eff = g + wd * w` before updating both `m_new` and `v_new`.',
        'In `adamw_step`, update `m_new` and `v_new` using the raw gradient `g` only, then multiply `w * (1.0 - lr * wd)` before subtracting the adaptive step.',
        'Do not mutate input arrays in place.',
      ],
      edgeCases: [
        'When `wd = 0.0`, `adam_l2_step` and `adamw_step` must produce identical outputs.',
        'When `g = 0`, `m = 0`, `v = 0` on step `t = 1`, `adamw_step` must return exactly `w * (1.0 - lr * wd)`.',
        'Remember why a warm-started `m0, v0` at `t = 10` is tested: on `t = 1` with zero state, `m_hat / sqrt(v_hat)` simplifies to `sign(g_eff)`, hiding the magnitude mismatch.',
      ],
      starterCode: `import numpy as np

def adam_l2_step(w, g, m, v, t, lr=1e-2, beta1=0.9, beta2=0.999, eps=1e-8, wd=0.1):
    # TODO: add coupled L2 penalty to g before updating moments m, v and stepping w
    raise NotImplementedError

def adamw_step(w, g, m, v, t, lr=1e-2, beta1=0.9, beta2=0.999, eps=1e-8, wd=0.1):
    # TODO: update moments m, v with raw g only, then apply decoupled shrinkage (1 - lr * wd)
    raise NotImplementedError`,
      sampleIO: {
        input: 'w=[2, 2], g=[0.05, 5.0], warm moments at t=10, lr=0.01, wd=0.1',
        expectedOutput: 'expected=0.001000 | adam_l2=[0.000407, 0.000004] | adamw=[0.001000, 0.001000]',
      },
      assertions: `w0 = np.array([2.0, 2.0], dtype=float)
g = np.array([0.05, 5.0], dtype=float)
m0 = np.array([0.05, 5.0], dtype=float) * 0.6
v0 = np.array([0.05 ** 2, 5.0 ** 2], dtype=float) * 0.5
lr, wd = 0.01, 0.1

w_base, _, _ = adamw_step(w0, g, m0, v0, t=10, lr=lr, wd=0.0)
w_l2, _, _ = adam_l2_step(w0, g, m0, v0, t=10, lr=lr, wd=wd)
w_aw, _, _ = adamw_step(w0, g, m0, v0, t=10, lr=lr, wd=wd)

shrink_l2 = (w_base - w_l2) / w0
shrink_aw = (w_base - w_aw) / w0
print(f"expected={lr * wd:.6f} | adam_l2=[{shrink_l2[0]:.6f}, {shrink_l2[1]:.6f}] | adamw=[{shrink_aw[0]:.6f}, {shrink_aw[1]:.6f}]")

# Exact shrinkage under zero gradient + fresh moments
w_zero_aw, _, _ = adamw_step(w0, np.zeros(2), np.zeros(2), np.zeros(2), t=1, lr=lr, wd=wd)
assert np.allclose(w_zero_aw, w0 * (1.0 - lr * wd), atol=1e-12)
assert np.allclose(shrink_aw, lr * wd, atol=1e-12), f"AdamW shrinkage mismatch: {shrink_aw}"
assert shrink_l2[0] > 10.0 * shrink_l2[1], f"Expected huge asymmetry in Adam+L2 shrinkage, got {shrink_l2}"
assert abs(shrink_l2[0] - shrink_l2[1]) > 1e-4
print("PASS: Lab 2.3 verified")`,
      referenceSolution: `import numpy as np

def adam_l2_step(w, g, m, v, t, lr=1e-2, beta1=0.9, beta2=0.999, eps=1e-8, wd=0.1):
    g_eff = g + wd * w
    m_new = beta1 * m + (1.0 - beta1) * g_eff
    v_new = beta2 * v + (1.0 - beta2) * (g_eff * g_eff)
    m_hat = m_new / (1.0 - beta1 ** t)
    v_hat = v_new / (1.0 - beta2 ** t)
    w_new = w - lr * m_hat / (np.sqrt(v_hat) + eps)
    return w_new, m_new, v_new

def adamw_step(w, g, m, v, t, lr=1e-2, beta1=0.9, beta2=0.999, eps=1e-8, wd=0.1):
    m_new = beta1 * m + (1.0 - beta1) * g
    v_new = beta2 * v + (1.0 - beta2) * (g * g)
    m_hat = m_new / (1.0 - beta1 ** t)
    v_hat = v_new / (1.0 - beta2 ** t)
    w_new = w * (1.0 - lr * wd) - lr * m_hat / (np.sqrt(v_hat) + eps)
    return w_new, m_new, v_new`,
      researchExtension:
        'Implement a linear-warmup + cosine-decay schedule over $T = 1{,}000$ steps and compare final parameter norms on a noisy quadratic when scaling peak $\\eta_{\\max}$ by $2\\times$ under coupled Adam+$L_2$ vs. AdamW.',
    },
  },

  // =========================================================================
  // MODULE 2.4 — ARCHITECTURAL INDUCTIVE BIASES
  // =========================================================================
  {
    id: 'm2-4',
    stageId: 'stage-2',
    order: '2.4',
    slug: 'architectural-inductive-biases',
    title: 'Architectural Inductive Biases',
    subtitle: 'Dense MLPs, Toeplitz convolutions, causal RNNs/SSMs, and content-based Attention.',
    estimatedTime: '4 hrs',
    status: 'live',
    prerequisites: ['m1-3', 'm2-2'],
    masteryCriteria: {
      explain: 'Compare Dense MLP, 1D Conv, Causal RNN/SSM, and Attention through connectivity masks, equivariance, and associative-recall capacity.',
      implement: 'Code `conv1d_circular` and its explicit circulant Toeplitz matrix `toeplitz_circulant` in pure NumPy.',
      verify: 'Confirm Toeplitz equivalence and cyclic shift equivariance to `< 1e-12` (including negative and zero shifts) vs. broken equivariance for a dense matrix.',
    },
    transferExercise: {
      title: 'Why Fixed-State SSMs Struggle on Needle-in-a-Haystack',
      prompt: 'Suppose a model receives $L$ random key-value pairs followed by a query key from early in the prompt. Using the pigeonhole / information-capacity bound on a fixed-size hidden state $h_t \\in \\mathbb{R}^{d_s}$, explain why a pure SSM/RNN cannot guarantee exact recall as $L \\to \\infty$, whereas causal Attention can retrieve any key directly.',
      hints: [
        'Compare the number of bits needed to store $L$ arbitrary values vs. fixed bits in $h_t \\in \\mathbb{R}^{d_s}$.',
        'Notice KV-cache size grows as $O(L d)$ while SSM state stays $O(d_s)$.',
      ],
      verificationChecklist: [
        'Contrasted $O(1)$ SSM state memory vs. $O(L)$ Attention KV-cache memory.',
        'Applied the information-capacity bound for arbitrary random pairs.',
        'Connected this tradeoff to hybrid Attention + SSM architectures.',
      ],
      referenceOutline: 'Storing $L$ independent $b$-bit values requires $\\Omega(Lb)$ bits. A pure recurrent/SSM layer compresses the entire prefix into a fixed $d_s$-float vector ($O(d_s)$ bits), so lossless retrieval must fail once $L \\gg d_s$. Attention retains all $L$ keys/values in its KV cache ($O(Ld)$ memory), trading linear memory growth for exact content-based random access.',
    },
    keyQuestions: [
      'What exact symmetry prior separates MLPs, CNNs, RNNs/SSMs, and Transformers?',
      'Why does circular convolution commute with shift operators while dense linear layers do not?',
      'What compute and recall tradeoff separates $O(N)$ state-space models from $O(N^2)$ self-attention?',
    ],
    justInTimeMath: [
      'Equivariance condition: $f(S_s x) = S_s f(x)$ for cyclic shift operator $S_s$',
      'Circular 1D convolution as circulant Toeplitz product: $y_i = \\sum_{j=0}^{K-1} k_j x_{(i - j) \\bmod N} = (T x)_i$',
      'Sequential depth vs. context cost: $O(1)$ parallel depth vs. $O(N)$ recurrent steps',
    ],
    keyConcepts: [
      {
        id: 'c-translation-eq',
        term: 'Translation Equivariance (CNN)',
        oneLiner: 'Shifting an input signal by $s$ shifts the convolutional output by the exact same offset $s$.',
        explanation:
          'Weight sharing along diagonals turns a dense $N \\times N$ matrix into a sparse Toeplitz band using only $K$ unique weights. A detector learned at one location automatically generalizes to every other location in the signal.',
        whyItMatters:
          'Explains why convolutional priors win on small visual/audio datasets while flexible attention wins at web scale.',
        zhTerm: '平移等变性（CNN）',
        zhNote: '输入平移 $s$，输出同步平移 $s$；通过沿对角线共享卷积核权重将参数从 $N^2$ 降至 $K$。',
      },
      {
        id: 'c-toeplitz',
        term: 'Toeplitz / Circulant Matrix',
        oneLiner: 'A matrix whose entries depend strictly on offset $(i - c)$, encoding exact convolutional weight sharing.',
        explanation:
          'Writing convolution explicitly as matrix multiplication $T x$ reveals it is a strictly constrained subset of linear layers. Constraining $T$ reduces parameters from $N^2$ to $K$ and guarantees shift equivariance algebraically.',
        whyItMatters:
          'Connects spatial signal processing directly to deep neural architectures and FFT-based long convolutions.',
        zhTerm: 'Toeplitz / 循环矩阵',
        zhNote: '矩阵元素仅依赖于相对偏移 $(i-c)$，代数上刻画卷积权重共享并可借 FFT 实现 $O(N\\log N)$ 计算。',
      },
      {
        id: 'c-ssm',
        term: 'Recurrent / State Space Models (SSM)',
        oneLiner: 'Compress sequence history into a fixed-size state vector for $O(1)$ per-token inference memory.',
        explanation:
          'Modern selective SSMs (such as Mamba) use input-dependent gating and hardware-aware parallel scans to train in $O(N)$ time—trading away Attention’s exact lossless recall of arbitrary distant tokens.',
        whyItMatters:
          'Drives active research into hybrid Attention + SSM architectures for million-token contexts.',
        zhTerm: '循环 / 状态空间模型（SSM）',
        zhNote: '将历史压缩至定长状态向量，推理单步内存 $O(1)$，但与注意力相比存在精确召回容量权衡。',
      },
      {
        id: 'c-content-routing',
        term: 'Content-Based Routing (Attention)',
        oneLiner: 'Computes dynamic interaction weights from query–key similarity instead of fixed spatial offsets.',
        explanation:
          'Rather than wiring fixed neighbor bands, every token inspects candidate keys across the entire sequence to retrieve relevant values. This data-dependent connectivity handles syntax, coreference, and cross-modal reasoning natively.',
        whyItMatters:
          'Core reason the Transformer unified language, vision, audio, code, and robotics under one backbone.',
        zhTerm: '基于内容的动态路由（注意力）',
        zhNote: '由查询–键相似度动态决定连接权重，取代固定位置邻域约束。',
      },
    ],
    resources: [
      {
        id: 'r-2-4-gdl',
        kind: 'paper',
        title: 'Geometric Deep Learning: Grids, Groups, Graphs, Geodesics, and Gauges',
        author: 'Bronstein, Bruna, Cohen & Veličković (2021)',
        duration: '30 min',
        url: 'https://arxiv.org/abs/2104.13478',
        why: 'Unifies CNNs, GNNs, RNNs, and Transformers through one crisp lens: symmetry groups and equivariance.',
        exactLocation: 'Sections 3–4 (Geometric Priors & Blueprint)',
        excerpt: {
          quote:
            'Inductive bias is formalized by requiring neural layers to be equivariant or invariant to the symmetry transformations inherent in the data domain.',
          sourceLabel: 'Paraphrased summary of Bronstein et al. (2021)',
          figureId: 'arch-inductive-masks',
          figureCaption:
            'Redrawn schematic comparing connectivity masks across the inductive-bias spectrum: unshared dense MLP, shared-diagonal 1D Conv, causal triangular RNN, and dynamic Attention.',
          provenance: 'schematic',
          provenanceNote: 'Conceptual schematic after Bronstein et al. (2021); illustrative 4x4 masks.',
        },
      },
      {
        id: 'r-2-4-mamba',
        kind: 'paper',
        title: 'Mamba: Linear-Time Sequence Modeling with Selective State Spaces',
        author: 'Gu & Dao (2023 / COLM 2024)',
        duration: '20 min',
        url: 'https://arxiv.org/abs/2312.00752',
        why: 'Shows how adding input-dependent selection unlocks content-aware reasoning inside linear-time recurrent SSMs.',
        exactLocation: 'Sections 2–3 (Selective SSMs)',
      },
      {
        id: 'r-2-4-uva',
        kind: 'interactive',
        title: 'UvA Deep Learning Course Notebooks',
        author: 'Phillip Lippe (University of Amsterdam)',
        duration: '2 hrs',
        url: 'https://uvadlc-notebooks.readthedocs.io/en/latest/',
        why: 'Clean side-by-side PyTorch implementations of CNN, GNN, and Transformer blocks.',
        exactLocation: 'Tutorials 5 (ConvNets) & 6 (Transformers)',
      },
    ],
    codeExercise: {
      id: 'lab-2-4',
      title: 'Circular 1D Convolution, Toeplitz Equivalence & Equivariance',
      goal: 'Implement `conv1d_circular(x, k)` and `toeplitz_circulant(k, n)` in NumPy, verify exact matrix equivalence, and prove cyclic shift equivariance where a dense matrix fails.',
      estimatedMinutes: 15,
      difficulty: 'Foundational',
      problemStatement: [
        'Given a 1D signal $x \\in \\mathbb{R}^N$ and kernel $k \\in \\mathbb{R}^K$ ($K \\le N$), implement circular convolution directly via index wrapping and also explicitly construct its $N \\times N$ circulant Toeplitz matrix $T$.',
        'Verify both exact numerical equivalence ($T x = \\text{conv}(x, k)$ to $< 10^{-12}$) and translation equivariance ($\\text{conv}(\\text{roll}(x, s), k) = \\text{roll}(\\text{conv}(x, k), s)$), contrasting against a random dense matrix $W$.',
      ],
      mathSpec: [
        'y_i = \\sum_{j=0}^{K-1} k_j\\, x_{(i - j) \\bmod N}, \\qquad i \\in \\{0, \\dots, N - 1\\}',
        'T_{i,\\, (i - j) \\bmod N} = k_j \\quad (0 \\le j < K), \\qquad y = T x',
        '\\operatorname{conv}(\\operatorname{roll}(x, s), k) = \\operatorname{roll}(\\operatorname{conv}(x, k), s)',
      ],
      functionSpec: {
        signature: 'conv1d_circular(x, k) -> np.ndarray | toeplitz_circulant(k, n) -> np.ndarray',
        parameters: [
          { name: 'x', type: 'np.ndarray (N,)', description: '1D input signal array of length $N$.' },
          { name: 'k', type: 'np.ndarray (K,)', description: '1D convolution kernel of length $K \\le N$.' },
          { name: 'n', type: 'int', description: 'Output matrix dimension $N$ matching signal length.' },
        ],
        returns: '`conv1d_circular` returns shape `(N,)` float array; `toeplitz_circulant` returns shape `(N, N)` float circulant matrix.',
      },
      requirements: [
        'Raise `ValueError` whenever `len(k) > len(x)` (or `len(k) > n`).',
        'Use exact modular indexing `(i - j) % n` matching standard discrete circular convolution (not correlation).',
        'Populate `T[i, (i - j) % n] = k[j]` cleanly with `dtype=float`.',
      ],
      edgeCases: [
        'Negative shifts (e.g., `s = -4`) and zero shift (`s = 0`) must both satisfy equivariance exactly to `< 1e-12`.',
        'A dense random matrix $W \\in \\mathbb{R}^{N \\times N}$ breaks equivariance badly (`max_err > 1.0`).',
      ],
      starterCode: `import numpy as np

def conv1d_circular(x, k):
    n, m = len(x), len(k)
    if m > n:
        raise ValueError("Kernel length must not exceed signal length")
    # TODO: compute y[i] = sum_{j=0}^{m-1} k[j] * x[(i - j) % n]
    raise NotImplementedError

def toeplitz_circulant(k, n):
    m = len(k)
    if m > n:
        raise ValueError("Kernel length must not exceed signal length")
    # TODO: construct N x N circulant matrix T with T[i, (i - j) % n] = k[j]
    raise NotImplementedError`,
      sampleIO: {
        input: 'rng=default_rng(12), N=10, k=[0.25, -0.5, 1.0, 0.25], shift=3',
        expectedOutput: 'toeplitz_err=2.22e-16, shift_err=0.00e+00, dense_shift_err=5.477',
      },
      assertions: `rng = np.random.default_rng(12)
x = rng.standard_normal(10)
k = np.array([0.25, -0.5, 1.0, 0.25], dtype=float)
y_conv = conv1d_circular(x, k)
T = toeplitz_circulant(k, len(x))
y_mat = T @ x
eq_err = float(np.max(np.abs(y_conv - y_mat)))

shift = 3
shift_err = float(np.max(np.abs(conv1d_circular(np.roll(x, shift), k) - np.roll(y_conv, shift))))
W_dense = rng.standard_normal((len(x), len(x)))
dense_err = float(np.max(np.abs(W_dense @ np.roll(x, shift) - np.roll(W_dense @ x, shift))))
print(f"toeplitz_err={eq_err:.2e}, shift_err={shift_err:.2e}, dense_shift_err={dense_err:.3f}")

assert eq_err < 1e-12, f"Toeplitz equivalence failed: {eq_err}"
assert shift_err < 1e-12, f"Shift equivariance failed: {shift_err}"
assert float(np.max(np.abs(conv1d_circular(np.roll(x, -4), k) - np.roll(y_conv, -4)))) < 1e-12
assert float(np.max(np.abs(conv1d_circular(np.roll(x, 0), k) - y_conv))) < 1e-12
assert dense_err > 1.0, "Dense matrix should violate shift equivariance"
try:
    toeplitz_circulant(np.ones(5), 3)
    raise AssertionError("Expected ValueError when len(k) > n")
except ValueError:
    pass
print("PASS: Lab 2.4 verified")`,
      referenceSolution: `import numpy as np

def conv1d_circular(x, k):
    n = len(x)
    m = len(k)
    if m > n:
        raise ValueError("Kernel length must not exceed signal length")
    y = np.zeros(n, dtype=float)
    for i in range(n):
        acc = 0.0
        for j in range(m):
            acc += k[j] * x[(i - j) % n]
        y[i] = acc
    return y

def toeplitz_circulant(k, n):
    m = len(k)
    if m > n:
        raise ValueError("Kernel length must not exceed signal length")
    T = np.zeros((n, n), dtype=float)
    for i in range(n):
        for j in range(m):
            T[i, (i - j) % n] = k[j]
    return T`,
      researchExtension:
        'Verify the convolution theorem by comparing `conv1d_circular(x, k)` against `np.fft.ifft(np.fft.fft(x) * np.fft.fft(np.pad(k, (0, len(x) - len(k))))).real`—and measure why FFT long convolutions scale as $O(N \\log N)$.',
    },
  },
];
