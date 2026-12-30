import React, { useState } from 'react';
import { ExternalLink, Play, Image as ImageIcon, Check, ChevronDown, ChevronUp } from 'lucide-react';
import type { ExternalResource } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';
import { AnnotatedFigure } from './AnnotatedFigures';
import { MathText } from '../math/MathText';

interface ResourceCompanionProps {
  resources: ExternalResource[];
}

const KIND_LABEL: Record<ExternalResource['kind'], string> = {
  video: 'Video',
  book: 'Book',
  paper: 'Paper',
  interactive: 'Interactive',
};

export const ResourceCompanion: React.FC<ResourceCompanionProps> = ({ resources }) => {
  const { state, toggleResource } = useStudyStore();
  const [openVideos, setOpenVideos] = useState<Record<string, boolean>>({});
  const [openExcerpts, setOpenExcerpts] = useState<Record<string, boolean>>({});

  const completedCount = resources.filter((r) => state.completedResources.includes(r.id)).length;

  const toggleVideo = (id: string) => setOpenVideos((p) => ({ ...p, [id]: !p[id] }));
  const toggleExcerpt = (id: string) => setOpenExcerpts((p) => ({ ...p, [id]: !p[id] }));

  return (
    <section
      aria-label="Guided external resources"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-[var(--fg)] m-0">
          Zero-Hunting Resources
        </h2>
        <span className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
          {completedCount} / {resources.length} done
        </span>
      </div>

      <p className="text-[13px] leading-relaxed text-[var(--muted)] m-0">
        Open videos inline at the exact timestamp, or inspect key figure redraws and excerpts directly without digging through PDFs.
      </p>

      <div className="divide-y divide-[var(--border)]">
        {resources.map((res, idx) => {
          const checked = state.completedResources.includes(res.id);
          const videoOpen = Boolean(openVideos[res.id]);
          const excerptOpen = Boolean(openExcerpts[res.id]);

          const embedUrl = res.videoEmbed
            ? `https://www.youtube-nocookie.com/embed/${res.videoEmbed.youtubeId}?start=${res.videoEmbed.startSeconds}${
                res.videoEmbed.endSeconds ? `&end=${res.videoEmbed.endSeconds}` : ''
              }&rel=0`
            : '';

          return (
            <div key={res.id} className={`${idx === 0 ? 'pt-1' : 'pt-4'} ${idx === resources.length - 1 ? 'pb-0' : 'pb-4'} space-y-2`}>
              <div className="flex items-start justify-between gap-2">
                <label className="flex items-start gap-2.5 cursor-pointer min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleResource(res.id)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ui-transition ${
                      checked
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg)]'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                  </span>
                  <span className={`text-[14px] font-semibold leading-snug ${checked ? 'line-through text-[var(--muted)]' : 'text-[var(--fg)]'}`}>
                    {res.title}
                  </span>
                </label>
                <span className="text-[12px] text-[var(--muted)] whitespace-nowrap shrink-0 tabular-nums">
                  {KIND_LABEL[res.kind]} · {res.duration}
                </span>
              </div>

              <div className="pl-6 space-y-1.5 text-[13px] leading-relaxed text-[var(--muted)]">
                <p className="m-0">
                  <strong className="text-[var(--fg)] font-medium">Jump to: </strong>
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
                      className="ui-transition inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent)] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {videoOpen ? 'Hide player' : 'Watch inline'}
                    </button>
                  )}

                  {res.excerpt && (
                    <button
                      type="button"
                      onClick={() => toggleExcerpt(res.id)}
                      className="ui-transition inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent)] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      {excerptOpen ? 'Hide figure & excerpt' : 'Key figure & excerpt'}
                      {excerptOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  )}

                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="ui-transition inline-flex items-center gap-1 text-[13px] text-[var(--muted)] hover:text-[var(--fg)]"
                  >
                    Source
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {res.videoEmbed && videoOpen && (
                  <div className="pt-2">
                    <div className="aspect-video w-full rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--bg)]">
                      <iframe
                        src={embedUrl}
                        title={res.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        loading="lazy"
                      />
                    </div>
                  </div>
                )}

                {res.excerpt && excerptOpen && (
                  <div className="pt-2 space-y-2.5">
                    <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] space-y-2.5">
                      {res.excerpt.screenshotPath ? (
                        <img
                          src={res.excerpt.screenshotPath}
                          alt={res.excerpt.figureCaption || res.excerpt.sourceLabel}
                          className="w-full h-auto rounded border border-[var(--border)] block"
                        />
                      ) : res.excerpt.figureId ? (
                        <AnnotatedFigure figureId={res.excerpt.figureId} />
                      ) : null}
                      {res.excerpt.figureCaption && (
                        <p className="text-[12px] text-[var(--muted)] m-0 leading-snug">
                          <MathText text={res.excerpt.figureCaption} />
                        </p>
                      )}
                      <blockquote className="m-0 pl-3 border-l-2 border-[var(--accent)] text-[13px] text-[var(--fg)] leading-relaxed">
                        &ldquo;<MathText text={res.excerpt.quote} />&rdquo;
                      </blockquote>
                      <div className="text-[12px] text-[var(--muted)]">
                        Attributed to {res.excerpt.sourceLabel}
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
