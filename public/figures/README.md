# Optional Local Paper Figures

Drop personal screenshots of textbook or paper figures into this directory (for example `double-descent.png` or `udl-ch8-fig.png`).

To wire a screenshot into any resource card inside `src/data/curriculum.ts`, set:

```ts
excerpt: {
  quote: "...",
  sourceLabel: "Author (Year), Fig. 1",
  screenshotPath: "./figures/your-file.png",
  figureCaption: "..."
}
```

When `screenshotPath` is omitted, the workbench renders the built-in theme-aware SVG redraw from `src/components/resources/AnnotatedFigures.tsx`.
