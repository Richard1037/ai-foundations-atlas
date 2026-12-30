import React, { useMemo } from 'react';
import katex from 'katex';

interface MathProps {
  tex: string;
  className?: string;
}

export const InlineMath: React.FC<MathProps> = ({ tex, className }) => {
  const html = useMemo(
    () =>
      katex.renderToString(tex, {
        displayMode: false,
        throwOnError: false,
        strict: 'ignore',
      }),
    [tex]
  );

  return (
    <span
      className={className ? `katex-inline ${className}` : 'katex-inline'}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

export const BlockMath: React.FC<MathProps> = ({ tex, className }) => {
  const html = useMemo(
    () =>
      katex.renderToString(tex, {
        displayMode: true,
        throwOnError: false,
        strict: 'ignore',
      }),
    [tex]
  );

  return (
    <span
      className={
        className
          ? `block katex-display-inline overflow-x-auto ${className}`
          : 'block katex-display-inline overflow-x-auto'
      }
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

type Segment =
  | { kind: 'text'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'inline'; value: string }
  | { kind: 'display'; value: string };

function tokenizeMathText(input: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  let buf = '';

  const flushText = () => {
    if (buf) {
      segments.push({ kind: 'text', value: buf });
      buf = '';
    }
  };

  while (i < input.length) {
    // Escaped dollar sign
    if (input[i] === '\\' && input[i + 1] === '$') {
      buf += '$';
      i += 2;
      continue;
    }

    // Inline code: `...`
    if (input[i] === '`') {
      const end = input.indexOf('`', i + 1);
      if (end !== -1 && end > i + 1 && !input.slice(i + 1, end).includes('\n')) {
        flushText();
        segments.push({ kind: 'code', value: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    // Display math: $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        const expr = input.slice(i + 2, end).trim();
        if (expr) {
          flushText();
          segments.push({ kind: 'display', value: expr });
          i = end + 2;
          continue;
        }
      }
    }

    // Inline math: $...$ (single line, non-empty, not immediately spaced inside delimiters)
    if (input[i] === '$') {
      let j = i + 1;
      while (j < input.length) {
        if (input[j] === '\\' && input[j + 1] === '$') {
          j += 2;
          continue;
        }
        if (input[j] === '\n') {
          j = -1;
          break;
        }
        if (input[j] === '$') {
          break;
        }
        j++;
      }

      if (j > i + 1 && j < input.length && input[j] === '$') {
        const expr = input.slice(i + 1, j);
        if (expr.trim().length > 0 && expr[0] !== ' ' && expr[expr.length - 1] !== ' ') {
          flushText();
          segments.push({ kind: 'inline', value: expr });
          i = j + 1;
          continue;
        }
      }
    }

    buf += input[i];
    i++;
  }

  flushText();
  return segments;
}

interface MathTextProps {
  text: string;
  className?: string;
}

export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  const segments = useMemo(() => tokenizeMathText(text), [text]);
  const nodes = segments.map((seg, idx) => {
    if (seg.kind === 'display') return <BlockMath key={idx} tex={seg.value} />;
    if (seg.kind === 'inline') return <InlineMath key={idx} tex={seg.value} />;
    if (seg.kind === 'code') {
      return (
        <code
          key={idx}
          className="font-mono text-[0.86em] px-1 py-0.5 rounded bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--fg)]"
        >
          {seg.value}
        </code>
      );
    }
    return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
  });

  if (className) {
    return <span className={className}>{nodes}</span>;
  }
  return <>{nodes}</>;
};
