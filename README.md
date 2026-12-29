# Foundations Atlas

Interactive, dark-first, English visual AI research learning workbench built around a code-first, intuition-first, just-in-time-math curriculum.

- **Live site:** https://richard1037.github.io/ai-foundations-atlas/
- **Curriculum:** 4 stages, 16 modules, and 50 collapsible English key concepts.
- **Stage 1 (Live):** 4 interactive `<canvas>` labs (Gradient Descent & Momentum, Overfitting & Weight Decay, Inductive Bias, Evaluation Rigor), collapsible KaTeX just-in-time math, guided resources with lazy timestamped video embeds and annotated SVG figures, and verified Python/NumPy code labs.
- **Workbench tools:** Dark/Light theme toggle, English Research Log (with 5-question paper note template and Markdown export), and client-side GitHub Private Gist sync.

## Local Development

```bash
npm install
npm run dev
```

Build the production bundle:

```bash
npm run build
```

## Deployment

Pushes to `main` automatically build and deploy `./dist` to GitHub Pages via `.github/workflows/deploy.yml`. The Vite build uses `base: './'` and `HashRouter` so all routes and assets resolve cleanly under the repository subpath.
