# Foundations Atlas

A bilingual, Chinese-first learning atlas. Start with a prediction, compare calculated examples, and return to the math when the example needs it.

- **Live site:** https://richard1037.github.io/ai-foundations-atlas/
- **Curriculum:** 5 stages and 19 interactive chapters.
- **Interactive chapters**
  - **Stage 0 — From data to learning:** Data and prediction, classification and grouping, batching and training.
  - **Stage 1 — ML Core Intuition:** Gradient Descent & Momentum, Overfitting & Weight Decay, Inductive Bias, Evaluation Rigor.
  - **Stage 2 — Deep Learning Dynamics:** Autodiff & Computational Graphs, Signal Propagation & Normalization, Optimization Dynamics, Architectural Inductive Biases.
  - **Stage 3 — Modern General Foundations:** Transformer Internals (Attention, RoPE, KV Cache/GQA), Pre-training & Chinchilla Scaling Laws, Post-training & Reasoning (DPO, GRPO), Generative Models & SSL (Flow Matching, DDPM, CLIP).
  - **Stage 4 — Decision Making (RL) & Research Craft:** MDPs & Bellman Value Iteration, Policy Gradients & PPO, Systems-Aware Research (Roofline, VRAM, FlashAttention), Research Methodology & Paper Reproduction.
- **Practice:** Visual experiments, hand calculations and optional reading. Reading progress tracks reading, explanation and transfer. Previous code exercise URLs redirect to their chapter. Earlier study exports still round-trip.
- **Workbench tools:** Dark/Light theme toggle, Research Log (with 5-question paper note template and Markdown export), and client-side GitHub Private Gist sync.

## Local Development

```bash
npm install
npm run dev
```

Build the production bundle (`tsc --noEmit && vite build`):

```bash
npm run build
```

The router lazy-loads the chapter for the chosen locale. Chinese interactive chapters use shared controls in `src/lessons/Kit.tsx`. Chapters 1.1 and 1.2 share the independent `public/stage1.html` guide with KaTeX and theme integration.

## Deployment

Pushes to `main` automatically build and deploy `./dist` to GitHub Pages via `.github/workflows/deploy.yml`. The Vite build uses `base: './'` and `HashRouter` so all routes and assets resolve cleanly under the repository subpath.
