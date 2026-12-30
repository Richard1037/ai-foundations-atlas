# Foundations Atlas

Interactive, dark-first, English visual AI research learning workbench built around a code-first, intuition-first, just-in-time-math curriculum.

- **Live site:** https://richard1037.github.io/ai-foundations-atlas/
- **Curriculum:** 4 live stages, 16 live interactive modules, and 62 collapsible English key concepts.
- **Interactive Modules (All 4 Stages Live):**
  - **Stage 1 — ML Core Intuition:** Gradient Descent & Momentum, Overfitting & Weight Decay, Inductive Bias, Evaluation Rigor.
  - **Stage 2 — Deep Learning Dynamics & From-Scratch:** Autodiff & Computational Graphs, Signal Propagation & Normalization, Optimization Dynamics, Architectural Inductive Biases.
  - **Stage 3 — Modern General Foundations:** Transformer Internals (Attention, RoPE, KV Cache/GQA), Pre-training & Chinchilla Scaling Laws, Post-training & Reasoning (DPO, GRPO), Generative Models & SSL (Flow Matching, DDPM, CLIP).
  - **Stage 4 — Decision Making (RL) & Research Craft:** MDPs & Bellman Value Iteration, Policy Gradients & PPO, Systems-Aware Research (Roofline, VRAM, FlashAttention), Research Methodology & Paper Reproduction.
- **Hands-On Verification:** 16 interactive `<canvas>` labs, 17 theme-adaptive annotated SVG figures, collapsible KaTeX just-in-time math, guided primary sources with lazy timestamped video embeds, and 16 verified Python/NumPy Code Labs with deterministic checks.
- **Workbench tools:** Dark/Light theme toggle, English Research Log (with 5-question paper note template and Markdown export), and client-side GitHub Private Gist sync.

## Local Development

```bash
npm install
npm run dev
```

Build the production bundle (`tsc --noEmit && vite build`):

```bash
npm run build
```

All 16 MDX interactive modules are code-split via `React.lazy` and `React.Suspense` so each lesson and lab loads on demand.

## Deployment

Pushes to `main` automatically build and deploy `./dist` to GitHub Pages via `.github/workflows/deploy.yml`. The Vite build uses `base: './'` and `HashRouter` so all routes and assets resolve cleanly under the repository subpath.
