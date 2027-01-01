import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Play, Image as ImageIcon, Check, ChevronDown } from 'lucide-react';
import type { ExternalResource } from '../../types/curriculum';
import { localizeProvenanceKind, localizeResourceKind, tr } from '../../lib/i18n';
import { useLocale } from '../../hooks/useLocalizedCurriculum';
import { useStudyStore } from '../../store/useStudyStore';
import { AnnotatedFigure, FIGURE_PROVENANCE } from './AnnotatedFigures';
import { MathText } from '../math/MathText';

interface ResourceCompanionProps {
  resources: ExternalResource[];
}

interface VideoDrawerProps {
  open: boolean;
  embedUrl: string;
  title: string;
  id: string;
}

const VideoDrawer: React.FC<VideoDrawerProps> = ({ open, embedUrl, title, id }) => {
  const [mounted, setMounted] = useState(open);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (open) {
      setMounted(true);
    } else if (mounted) {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      timerRef.current = window.setTimeout(() => {
        setMounted(false);
        timerRef.current = null;
      }, prefersReduced ? 0 : 260);
    }

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [open, mounted]);

  return (
    <div
      id={id}
      aria-hidden={!open}
      className="atlas-accordion-panel"
      data-open={open ? 'true' : 'false'}
    >
      <div className="overflow-hidden min-h-0">
        <div className="pt-2.5">
          <div className="aspect-video w-full rounded-lg overflow-hidden bg-[var(--surface)]/85">
            {mounted && (
              <iframe
                src={embedUrl}
                title={title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ResourceCompanion: React.FC<ResourceCompanionProps> = ({ resources }) => {
  const { state, toggleResource } = useStudyStore();
  const { locale } = useLocale();
  const [openVideos, setOpenVideos] = useState<Record<string, boolean>>({});
  const [openExcerpts, setOpenExcerpts] = useState<Record<string, boolean>>({});
  const excerptRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    for (const res of resources) {
      const el = excerptRefs.current[res.id];
      el?.toggleAttribute('inert', !openExcerpts[res.id]);
    }
  }, [resources, openExcerpts]);

  const completedCount = resources.filter((r) => state.completedResources.includes(r.id)).length;

  const toggleVideo = (id: string) => setOpenVideos((p) => ({ ...p, [id]: !p[id] }));
  const toggleExcerpt = (id: string) => setOpenExcerpts((p) => ({ ...p, [id]: !p[id] }));

  return (
    <section aria-label={tr(locale, 'Guided external resources', '精选延伸资料')} className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--muted)]">
        <span className="truncate">
          {tr(locale, 'Inline video timestamps & excerpts', '内联视频与图解摘录')}
        </span>
        <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
          {completedCount} / {resources.length} {tr(locale, 'done', '已完成')}
        </span>
      </div>

      <div className="divide-y divide-[var(--border)]/70">
        {resources.map((res, idx) => {
          const checked = state.completedResources.includes(res.id);
          const videoOpen = Boolean(openVideos[res.id]);
          const excerptOpen = Boolean(openExcerpts[res.id]);
          const videoPanelId = `resource-video-${res.id}`;
          const excerptPanelId = `resource-excerpt-${res.id}`;

          const embedUrl = res.videoEmbed
            ? `https://www.youtube-nocookie.com/embed/${res.videoEmbed.youtubeId}?start=${res.videoEmbed.startSeconds}${
                res.videoEmbed.endSeconds ? `&end=${res.videoEmbed.endSeconds}` : ''
              }&rel=0`
            : '';

          const figProvenance = res.excerpt?.figureId
            ? FIGURE_PROVENANCE[res.excerpt.figureId]
            : undefined;
          const provenanceKind = res.excerpt?.provenance ?? figProvenance?.kind;
          const provenanceText = res.excerpt?.provenanceNote || figProvenance?.label;

          return (
            <div
              key={res.id}
              className={`${idx === 0 ? 'pt-1.5' : 'pt-4'} ${idx === resources.length - 1 ? 'pb-0' : 'pb-4'} space-y-2`}
            >
              <div className="flex items-start justify-between gap-3.5">
                <label className="group flex flex-1 items-start gap-2.5 cursor-pointer min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleResource(res.id)}
                    className="sr-only peer"
                  />
                  <span
                    aria-hidden="true"
                    className={`mt-[3px] w-4 h-4 rounded-[3px] flex items-center justify-center shrink-0 border ui-transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent)] ${
                      checked
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] atlas-check-pop'
                        : 'border-[var(--border-strong)] bg-transparent group-hover:border-[var(--fg)]/60'
                    }`}
                  >
                    {checked && <Check className="w-2.5 h-2.5 stroke-[2.75]" />}
                  </span>
                  <span
                    className={`ui-transition text-[13.5px] font-medium leading-snug ${
                      checked
                        ? 'line-through text-[var(--muted)]'
                        : 'text-[var(--fg)] group-hover:text-[var(--accent)]'
                    }`}
                  >
                    {res.title}
                  </span>
                </label>
                <span className="mt-0.5 text-[13px] text-[var(--muted)] whitespace-nowrap shrink-0 tabular-nums">
                  {localizeResourceKind(locale, res.kind)} · {res.duration}
                </span>
              </div>

              <div className="pl-[26px] space-y-2.5 text-[13px] leading-relaxed text-[var(--muted)]">
                <p className="m-0">
                  <span className="text-[var(--fg)]/85 font-medium">
                    {tr(locale, 'Jump to: ', '定位：')}
                  </span>
                  {res.exactLocation}
                </p>
                <p className="m-0">
                  <MathText text={res.why} />
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1">
                  {res.videoEmbed && (
                    <button
                      type="button"
                      onClick={() => toggleVideo(res.id)}
                      aria-expanded={videoOpen}
                      aria-controls={videoPanelId}
                      className={`ui-transition inline-flex items-center gap-1.5 text-[13px] font-medium hover:text-[var(--accent)] bg-transparent border-0 p-0 cursor-pointer ${
                        videoOpen ? 'text-[var(--fg)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      {videoOpen
                        ? tr(locale, 'Hide player', '收起播放')
                        : tr(locale, 'Watch inline', '内联播放')}
                    </button>
                  )}

                  {res.excerpt && (
                    <button
                      type="button"
                      onClick={() => toggleExcerpt(res.id)}
                      aria-expanded={excerptOpen}
                      aria-controls={excerptPanelId}
                      className={`ui-transition inline-flex items-center gap-1 text-[13px] font-medium hover:text-[var(--accent)] bg-transparent border-0 p-0 cursor-pointer ${
                        excerptOpen ? 'text-[var(--fg)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      <ImageIcon className="w-3 h-3" />
                      {excerptOpen
                        ? tr(locale, 'Hide excerpt', '收起摘录')
                        : tr(locale, 'Figure & excerpt', '图解与摘录')}
                      <ChevronDown
                        className={`w-3 h-3 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                          excerptOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  )}

                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="ui-transition inline-flex items-center gap-1 text-[13px] text-[var(--muted)] hover:text-[var(--accent)] no-underline"
                  >
                    {tr(locale, 'Source', '来源')}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {res.videoEmbed && (
                  <VideoDrawer
                    id={videoPanelId}
                    open={videoOpen}
                    embedUrl={embedUrl}
                    title={res.title}
                  />
                )}

                {res.excerpt && (
                  <div
                    ref={(el) => {
                      excerptRefs.current[res.id] = el;
                    }}
                    id={excerptPanelId}
                    aria-hidden={!excerptOpen}
                    className="atlas-accordion-panel"
                    data-open={excerptOpen ? 'true' : 'false'}
                  >
                    <div className="overflow-hidden min-h-0">
                      <div className="pt-2.5">
                        <div className="rounded-lg bg-[var(--surface)]/85 p-3.5 space-y-2.5">
                          {res.excerpt.screenshotPath ? (
                            <img
                              src={res.excerpt.screenshotPath}
                              alt={res.excerpt.figureCaption || res.excerpt.sourceLabel}
                              className="w-full h-auto rounded block"
                            />
                          ) : res.excerpt.figureId ? (
                            <>
                              {(provenanceKind || provenanceText) && (
                                <p className="text-[13px] leading-snug text-[var(--muted)] m-0">
                                  {provenanceKind && (
                                    <span className="font-medium text-[var(--fg)]/85">
                                      {localizeProvenanceKind(locale, provenanceKind)}
                                    </span>
                                  )}
                                  {provenanceKind && provenanceText ? ' · ' : null}
                                  {provenanceText && <MathText text={provenanceText} />}
                                </p>
                              )}
                              <AnnotatedFigure figureId={res.excerpt.figureId} />
                            </>
                          ) : null}
                          {res.excerpt.figureCaption && (
                            <p className="text-[13px] text-[var(--muted)] m-0 leading-snug">
                              <MathText text={res.excerpt.figureCaption} />
                            </p>
                          )}
                          <blockquote className="m-0 pl-3 border-l-2 border-[var(--accent)]/70 text-[13px] text-[var(--fg)] leading-relaxed">
                            &ldquo;<MathText text={res.excerpt.quote} />&rdquo;
                          </blockquote>
                          <div className="text-[13px] text-[var(--muted)]">
                            {tr(locale, 'Attributed to ', '引用自 ')}
                            {res.excerpt.sourceLabel}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
