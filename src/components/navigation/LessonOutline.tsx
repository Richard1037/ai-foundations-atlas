import { useLayoutEffect, useRef, useState } from 'react';
import { List, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import type { Locale } from '../../types/curriculum';
import { tr } from '../../lib/i18n';
import { collectOutline, currentSection, jumpToSection, type OutlineItem } from '../../lessons/readingLayout';

const desktopQuery = '(min-width: 64rem)';
const preferenceKey = 'atlas.lesson-outline.desktop';

function savedExpansion() {
  try {
    return window.localStorage.getItem(preferenceKey) !== 'collapsed';
  } catch {
    return true;
  }
}

export function LessonOutline({ locale }: { locale: Locale }) {
  const [desktop, setDesktop] = useState(() => typeof window !== 'undefined' && window.matchMedia(desktopQuery).matches);
  const [expanded, setExpanded] = useState(savedExpansion);
  const [drawer, setDrawer] = useState(false);
  const open = desktop ? expanded : drawer;
  const [items, setItems] = useState<OutlineItem[]>([]);
  const [active, setActive] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const title = tr(locale, 'Contents', '目录');
  const Icon = desktop ? (expanded ? PanelLeftClose : PanelLeftOpen) : List;
  const action = open ? tr(locale, 'Collapse contents', '收起目录') : tr(locale, 'Expand contents', '展开目录');

  useLayoutEffect(() => {
    const media = window.matchMedia(desktopQuery);
    const change = () => {
      setDrawer(false);
      setDesktop(media.matches);
    };
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  function toggle() {
    if (!desktop) {
      setDrawer(!drawer);
      return;
    }
    setExpanded(!expanded);
    try {
      window.localStorage.setItem(preferenceKey, expanded ? 'collapsed' : 'expanded');
    } catch {
      // Storage may be blocked. The current lesson still works.
    }
  }

  function dismiss() {
    setDrawer(false);
    trigger.current?.focus({ preventScroll: true });
  }

  // Follow the active article, including late MDX and same-origin guide loads.
  useLayoutEffect(() => {
    if (!open) {
      setItems(old => old.length ? [] : old);
      return;
    }
    const article = document.querySelector<HTMLElement>('.lesson-page article');
    if (!article) return;
    const guide = article.querySelector<HTMLIFrameElement>('[data-atlas-guide]');
    frame.current = guide;
    let entries: OutlineItem[] = [];
    let raf = 0;
    const track = () => setActive(currentSection(entries, guide));
    const refresh = () => {
      entries = collectOutline(article, guide);
      setItems(previous => previous.length === entries.length && previous.every((item, i) =>
        item.target === entries[i].target && item.heading === entries[i].heading && item.label === entries[i].label
      ) ? previous : entries);
      track();
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; track(); });
    };
    const outside = (event: Event) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !trigger.current?.contains(target)) setDrawer(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
    };
    const changes = new MutationObserver(refresh);
    const sizes = new ResizeObserver(schedule);
    const listeners = new AbortController();
    const { signal } = listeners;
    const connect = () => {
      changes.disconnect();
      const content = guide?.contentDocument?.body ?? article;
      changes.observe(content, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
      if (!desktop && guide && content !== article) {
        content.ownerDocument.addEventListener('pointerdown', outside, { signal });
        content.ownerDocument.addEventListener('focusin', outside, { signal });
      }
      refresh();
    };
    guide?.addEventListener('load', connect, { signal });
    sizes.observe(article);
    window.addEventListener('scroll', schedule, { passive: true, signal });
    window.addEventListener('resize', schedule, { signal });
    if (!desktop) {
      document.addEventListener('pointerdown', outside, { signal });
      document.addEventListener('focusin', outside, { signal });
      document.addEventListener('keydown', escape, { signal });
    }
    connect();
    return () => {
      listeners.abort();
      changes.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [open, desktop]);

  useLayoutEffect(() => {
    if (!open || desktop) return;
    // Opening a drawer moves focus once. Loading content and scrolling never steal it.
    panel.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }, [open, desktop]);

  useLayoutEffect(() => {
    const selected = panel.current?.querySelector<HTMLButtonElement>('[aria-current]');
    const list = selected?.parentElement;
    if (!open || !selected || !list) return;
    const reveal = () => {
      const top = selected.offsetTop;
      const bottom = top + selected.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    return () => observer.disconnect();
  }, [active, items, open, desktop]);

  return (
    <div className="lesson-outline" data-expanded={open}>
      <button ref={trigger} type="button" className="outline-trigger" aria-expanded={open}
        aria-controls="lesson-contents" aria-label={action} title={action} onClick={toggle}>
        <Icon size={desktop ? 20 : 17} aria-hidden="true" />
        {(!desktop || open) && title}
      </button>
      <nav ref={panel} hidden={!open} id="lesson-contents" aria-label={tr(locale, 'On this page', '本页目录')}>
        {!desktop && <div className="outline-title">
          {tr(locale, 'On this page', '本页目录')}
          <button type="button" onClick={dismiss} aria-label={tr(locale, 'Close contents', '关闭目录')}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>}
        <div className="outline-list">
          {!items.length && <p role="status">{tr(locale, 'Loading…', '正在加载…')}</p>}
          {items.map((item, i) => (
            <button key={i} type="button" aria-current={active === i ? 'location' : undefined}
              onClick={() => {
                if (!desktop) setDrawer(false);
                jumpToSection(item.target, frame.current, item.heading);
              }}>
              {item.lab && <span>{tr(locale, 'Lab', '实验')}</span>}{item.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
