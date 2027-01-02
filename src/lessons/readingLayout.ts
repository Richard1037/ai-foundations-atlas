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
  const page = (frame ?? summary).ownerDocument;
  const view = page.defaultView;
  if (!view) return;
  const heading = summary.querySelector('h2');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  // A child rect starts at the frame viewport. Scroll only the outer page and keep the hash route.
  const origin = frame ? frame.getBoundingClientRect().top + frame.clientTop : 0;
  const bar = page.querySelector('.atlas-topbar')?.getBoundingClientRect().height ?? 0;
  const top = view.scrollY + origin + summary.getBoundingClientRect().top - bar - 16;
  view.scrollTo({ top, behavior: 'instant' });
}
