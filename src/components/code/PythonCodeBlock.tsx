import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type TokenType = 'plain' | 'kw' | 'fn' | 'str' | 'num' | 'comment' | 'todo';

interface Token {
  type: TokenType;
  text: string;
}

const PYTHON_KEYWORDS = new Set([
  'def',
  'return',
  'import',
  'from',
  'as',
  'for',
  'in',
  'if',
  'elif',
  'else',
  'while',
  'assert',
  'raise',
  'True',
  'False',
  'None',
  'and',
  'or',
  'not',
  'class',
  'with',
  'try',
  'except',
  'finally',
  'pass',
  'lambda',
  'yield',
  'break',
  'continue',
  'is',
  'del',
  'global',
  'nonlocal',
  'match',
  'case',
]);

const STRING_PREFIX_CHARS = new Set(['r', 'R', 'u', 'U', 'b', 'B', 'f', 'F']);
const TWO_CHAR_PREFIXES = new Set([
  'fr', 'fR', 'Fr', 'FR',
  'rf', 'rF', 'Rf', 'RF',
  'br', 'bR', 'Br', 'BR',
  'rb', 'rB', 'Rb', 'RB',
]);

function isIdentStart(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122) ||
    code === 95
  );
}

function isIdentPart(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return isIdentStart(ch) || (code >= 48 && code <= 57);
}

function isDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 48 && code <= 57;
}

function isHexDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    isDigit(ch) ||
    (code >= 65 && code <= 70) ||
    (code >= 97 && code <= 102)
  );
}

function isBinDigit(ch: string): boolean {
  return ch === '0' || ch === '1';
}

function isOctDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 48 && code <= 55;
}

function pushToken(tokens: Token[], type: TokenType, text: string): void {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (last && last.type === type && type === 'plain') {
    last.text += text;
  } else {
    tokens.push({ type, text });
  }
}

function readString(code: string, quoteStart: number): number {
  const quoteChar = code[quoteStart];
  const isTriple =
    code[quoteStart + 1] === quoteChar && code[quoteStart + 2] === quoteChar;
  const delimLen = isTriple ? 3 : 1;
  let i = quoteStart + delimLen;
  const len = code.length;

  while (i < len) {
    const ch = code[i];
    if (ch === '\\') {
      i += i + 1 < len ? 2 : 1;
      continue;
    }
    if (isTriple) {
      if (
        ch === quoteChar &&
        code[i + 1] === quoteChar &&
        code[i + 2] === quoteChar
      ) {
        return i + 3;
      }
      i += 1;
    } else {
      if (ch === quoteChar) {
        return i + 1;
      }
      if (ch === '\n') {
        return i;
      }
      i += 1;
    }
  }

  return len;
}

function readNumber(code: string, start: number): number {
  const len = code.length;
  let i = start;

  if (code[i] === '0' && i + 1 < len) {
    const next = code[i + 1];
    if (next === 'x' || next === 'X') {
      i += 2;
      while (i < len && (isHexDigit(code[i]) || code[i] === '_')) i += 1;
      return i;
    }
    if (next === 'b' || next === 'B') {
      i += 2;
      while (i < len && (isBinDigit(code[i]) || code[i] === '_')) i += 1;
      return i;
    }
    if (next === 'o' || next === 'O') {
      i += 2;
      while (i < len && (isOctDigit(code[i]) || code[i] === '_')) i += 1;
      return i;
    }
  }

  if (code[i] === '.') {
    i += 1;
    while (i < len && (isDigit(code[i]) || code[i] === '_')) i += 1;
  } else {
    while (i < len && (isDigit(code[i]) || code[i] === '_')) i += 1;
    if (i < len && code[i] === '.' && code[i + 1] !== '.') {
      i += 1;
      while (i < len && (isDigit(code[i]) || code[i] === '_')) i += 1;
    }
  }

  if (i < len && (code[i] === 'e' || code[i] === 'E')) {
    let exp = i + 1;
    if (exp < len && (code[exp] === '+' || code[exp] === '-')) exp += 1;
    if (exp < len && isDigit(code[exp])) {
      i = exp;
      while (i < len && (isDigit(code[i]) || code[i] === '_')) i += 1;
    }
  }

  if (i < len && (code[i] === 'j' || code[i] === 'J')) {
    i += 1;
  }

  return i;
}

export function tokenizePython(code: string): Token[] {
  const tokens: Token[] = [];
  const len = code.length;
  let i = 0;
  let expectFnName = false;

  while (i < len) {
    const ch = code[i];

    // Comments and # TODO directives
    if (ch === '#') {
      let end = i + 1;
      while (end < len && code[end] !== '\n') end += 1;
      const text = code.slice(i, end);
      const isTodo = /\bTODO\b/.test(text);
      pushToken(tokens, isTodo ? 'todo' : 'comment', text);
      i = end;
      continue;
    }

    // String literals with optional 1- or 2-char Python prefixes
    const prevIsIdent = i > 0 && isIdentPart(code[i - 1]);
    if (!prevIsIdent) {
      if (ch === '"' || ch === "'") {
        const end = readString(code, i);
        pushToken(tokens, 'str', code.slice(i, end));
        expectFnName = false;
        i = end;
        continue;
      }
      if (STRING_PREFIX_CHARS.has(ch)) {
        const next1 = code[i + 1];
        const next2 = code[i + 2];
        if (next1 === '"' || next1 === "'") {
          const end = readString(code, i + 1);
          pushToken(tokens, 'str', code.slice(i, end));
          expectFnName = false;
          i = end;
          continue;
        }
        if (
          next1 &&
          TWO_CHAR_PREFIXES.has(ch + next1) &&
          (next2 === '"' || next2 === "'")
        ) {
          const end = readString(code, i + 2);
          pushToken(tokens, 'str', code.slice(i, end));
          expectFnName = false;
          i = end;
          continue;
        }
      }
    }

    // Numeric literals (int, float, scientific, hex/bin/oct)
    if (
      !prevIsIdent &&
      (isDigit(ch) || (ch === '.' && i + 1 < len && isDigit(code[i + 1])))
    ) {
      const end = readNumber(code, i);
      pushToken(tokens, 'num', code.slice(i, end));
      expectFnName = false;
      i = end;
      continue;
    }

    // Identifiers, keywords, and def/class names
    if (isIdentStart(ch)) {
      let end = i + 1;
      while (end < len && isIdentPart(code[end])) end += 1;
      const word = code.slice(i, end);

      if (expectFnName) {
        pushToken(tokens, 'fn', word);
        expectFnName = false;
      } else if (PYTHON_KEYWORDS.has(word)) {
        pushToken(tokens, 'kw', word);
        expectFnName = word === 'def' || word === 'class';
      } else {
        pushToken(tokens, 'plain', word);
      }

      i = end;
      continue;
    }

    // Whitespace preserves expectFnName only across horizontal spaces/tabs
    if (ch === ' ' || ch === '\t') {
      let end = i + 1;
      while (end < len && (code[end] === ' ' || code[end] === '\t')) end += 1;
      pushToken(tokens, 'plain', code.slice(i, end));
      i = end;
      continue;
    }

    if (ch === '\n' || ch === '\r') {
      pushToken(tokens, 'plain', ch);
      expectFnName = false;
      i += 1;
      continue;
    }

    pushToken(tokens, 'plain', ch);
    expectFnName = false;
    i += 1;
  }

  return tokens;
}

function renderToken(token: Token, key: number): React.ReactNode {
  switch (token.type) {
    case 'kw':
      return (
        <span key={key} style={{ color: 'var(--code-kw)' }}>
          {token.text}
        </span>
      );
    case 'fn':
      return (
        <span key={key} style={{ color: 'var(--code-fn)' }}>
          {token.text}
        </span>
      );
    case 'str':
      return (
        <span key={key} style={{ color: 'var(--code-str)' }}>
          {token.text}
        </span>
      );
    case 'num':
      return (
        <span key={key} style={{ color: 'var(--code-num)' }}>
          {token.text}
        </span>
      );
    case 'comment':
      return (
        <span key={key} className="italic" style={{ color: 'var(--code-comment)' }}>
          {token.text}
        </span>
      );
    case 'todo':
      return (
        <span
          key={key}
          className="italic rounded-[3px] px-[3px] -mx-[3px]"
          style={{
            color: 'var(--code-todo)',
            backgroundColor: 'color-mix(in srgb, var(--code-todo) 13%, transparent)',
          }}
        >
          {token.text}
        </span>
      );
    default:
      return token.text;
  }
}

export interface PythonCodeBlockProps {
  code: string;
  compact?: boolean;
  className?: string;
}

export const PythonCodeBlock: React.FC<PythonCodeBlockProps> = ({
  code,
  compact = false,
  className = '',
}) => {
  const scrollRef = useRef<HTMLElement | null>(null);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const tokens = useMemo(() => tokenizePython(code), [code]);
  const lineCount = useMemo(() => {
    if (code.length === 0) return 1;
    const normalized = code.endsWith('\n') ? code.slice(0, -1) : code;
    return normalized.split('\n').length;
  }, [code]);

  const updateScrollFade = useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      setCanScrollRight(false);
      return;
    }
    const hasOverflow = el.scrollWidth > el.clientWidth + 1;
    const atRightEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setCanScrollRight(hasOverflow && !atRightEnd);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollFade();

    const onScroll = () => updateScrollFade();
    el.addEventListener('scroll', onScroll, { passive: true });

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateScrollFade())
        : null;
    observer?.observe(el);

    return () => {
      el.removeEventListener('scroll', onScroll);
      observer?.disconnect();
    };
  }, [code, compact, updateScrollFade]);

  const setContainerRef = useCallback((node: HTMLElement | null) => {
    scrollRef.current = node;
  }, []);

  const fadeOverlay = (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 right-0 w-10 z-[2] ui-transition ${
        compact ? 'rounded-r-lg' : ''
      }`}
      style={{
        opacity: canScrollRight ? 1 : 0,
        background: 'linear-gradient(to left, var(--code-bg) 18%, transparent)',
      }}
    />
  );

  if (compact) {
    return (
      <div className={`relative max-w-full min-w-0 rounded-lg overflow-hidden ${className}`}>
        <pre
          ref={setContainerRef}
          className="atlas-thin-scroll m-0 max-w-full overflow-x-auto bg-[var(--code-bg)] text-[var(--fg)] font-mono text-[13px] leading-[1.6] px-3.5 py-2.5 rounded-lg"
        >
          <code className="whitespace-pre">{tokens.map(renderToken)}</code>
        </pre>
        {fadeOverlay}
      </div>
    );
  }

  return (
    <div className={`relative max-w-full min-w-0 bg-[var(--code-bg)] ${className}`}>
      <div
        ref={setContainerRef}
        className="atlas-thin-scroll relative flex max-w-full overflow-x-auto bg-[var(--code-bg)] font-mono text-[13px] leading-[1.62]"
      >
        <div
          aria-hidden="true"
          className="select-none shrink-0 sticky left-0 z-[1] text-right tabular-nums py-3.5 sm:py-4 px-2.5 bg-[var(--code-bg)] border-r border-[var(--border)]/70 text-[var(--muted)]/55"
          style={{ minWidth: lineCount >= 100 ? '3.75ch' : '2.75ch' }}
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>
        <pre className="m-0 grow shrink-0 py-3.5 sm:py-4 px-3.5 sm:px-4 bg-[var(--code-bg)] text-[var(--fg)] font-mono">
          <code className="block whitespace-pre">{tokens.map(renderToken)}</code>
        </pre>
      </div>
      {fadeOverlay}
    </div>
  );
};
