import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@mdx-js/rollup';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import type { Root } from 'hast';

// The English lessons end with a Markdown heading followed by one or two paragraphs.
function lessonSummary() {
  return (tree: Root) => {
    const start = tree.children.findIndex(node =>
      node.type === 'element' && node.tagName === 'h2' &&
      node.children[0]?.type === 'text' && node.children[0].value === 'What to take away'
    );
    if (start < 0) return;
    const children = tree.children.slice(start);
    if (!children.every(node => node.type === 'element' || node.type === 'text')) return;
    tree.children.splice(start, children.length, {
      type: 'element', tagName: 'section', properties: { className: ['lesson-summary'] }, children,
    });
  };
}

export default defineConfig({
  base: './',
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [remarkMath],
        rehypePlugins: [rehypeKatex, lessonSummary],
      }) as Plugin, // MDX returns code and map only. Rollup and Vite differ on the optional AST type.
    },
    react({ include: /\.(jsx|js|mdx|md|tsx|ts)$/ }),
    tailwindcss(),
  ],
});
