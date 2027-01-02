// Read the content, not the root viewport. The latter cannot shrink after a panel closes.
export function observeGuide(frame: HTMLIFrameElement, doc: Document) {
  const main = doc.querySelector('main');
  const view = frame.ownerDocument.defaultView;
  if (!main || !view) return;
  const fit = () => {
    if (frame.contentDocument !== doc) return;
    const bottom = main.getBoundingClientRect().bottom + (doc.defaultView?.scrollY ?? 0);
    const height = Math.ceil(Math.max(bottom, doc.body.scrollHeight)) + 2;
    if (frame.offsetHeight !== height) frame.style.height = height + 'px';
  };
  fit();
  doc.documentElement.style.overflow = 'hidden';
  const observer = new view.ResizeObserver(fit);
  observer.observe(main);
  void doc.fonts.ready.then(fit);
  return observer;
}

export function findSummary(article: HTMLElement, frame: HTMLIFrameElement | null) {
  return frame
    ? frame.contentDocument?.querySelector<HTMLElement>('article:not([hidden]) .lesson-summary') ?? null
    : article.querySelector<HTMLElement>('.lesson-summary');
}

export function jumpToSummary(summary: HTMLElement, frame: HTMLIFrameElement | null) {
  jumpToSection(summary, frame, summary.querySelector('h2'));
}

function originY(frame: HTMLIFrameElement | null) {
  return frame ? frame.getBoundingClientRect().top + frame.clientTop : 0;
}

function readingLine(page: Document) {
  return (page.querySelector('.atlas-topbar')?.getBoundingClientRect().height ?? 0) + 16;
}

export function jumpToSection(target: HTMLElement, frame: HTMLIFrameElement | null, heading: HTMLElement | null) {
  const page = (frame ?? target).ownerDocument;
  const view = page.defaultView;
  if (!view) return;
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  // A child rect starts at the frame viewport. Scroll only the outer page and keep the hash route.
  const top = view.scrollY + originY(frame) + target.getBoundingClientRect().top - readingLine(page);
  view.scrollTo({ top, behavior: 'instant' });
}

export interface OutlineItem {
  target: HTMLElement;
  heading: HTMLElement;
  label: string;
  lab: boolean;
}

function outlineLabel(heading: HTMLElement) {
  const clone = heading.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.katex-mathml, [aria-hidden="true"]:not(.katex-html)').forEach(node => node.remove());
  return (heading.dataset.outlineLabel || clone.textContent || '').trim().replace(/\s+/g, ' ')
    .replace(/^(Interactive Lab:\s*|交互实验[：:]\s*|\d+\s*\/\s*)/i, '');
}

export function collectOutline(article: HTMLElement, frame: HTMLIFrameElement | null) {
  const root = frame ? frame.contentDocument?.querySelector('article:not([hidden])')
    : article.querySelector('.atlas-lesson, .atlas-prose');
  const items: OutlineItem[] = [];
  if (!root) return items;
  const add = (target: HTMLElement, heading: HTMLElement | null, lab = false) => {
    if (!heading || !heading.getClientRects().length || heading.closest('[hidden],[aria-hidden="true"]')) return;
    const label = outlineLabel(heading);
    if (label) items.push({ target, heading, label, lab });
  };
  const title = !frame && article.querySelector<HTMLElement>(':scope > div > header h1');
  if (title) add(title, title);
  // One entry per top-level unit. Ignore experiment controls and headings within review cards.
  for (const el of root.querySelectorAll<HTMLElement>(':scope > h1, :scope > h2, :scope > section, :scope > .lab')) {
    if (el.matches('h1, h2')) add(el, el);
    else if (el.matches('.lesson-summary')) add(el, el.querySelector('h2'));
    else add(el, el.querySelector('.labtop > span, h3'), true);
  }
  return items;
}

export function currentSection(items: OutlineItem[], frame: HTMLIFrameElement | null) {
  if (!items.length) return -1;
  const line = readingLine((frame ?? items[0].target).ownerDocument) - originY(frame) + 2;
  let current = 0;
  for (let i = 1; i < items.length && items[i].target.getBoundingClientRect().top <= line; i++) current = i;
  return current;
}
