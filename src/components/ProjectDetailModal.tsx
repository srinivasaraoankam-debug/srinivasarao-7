import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImageOff,
  Maximize2,
  X,
} from 'lucide-react';
import type { PortfolioImage, ProjectItem } from '../types/portfolio';
import { stepSlideIndex } from '../utils/projectSlides';

interface ProjectDetailModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onExpandImage: (image: PortfolioImage) => void;
  onOpenStudio: () => void;
}

export function ProjectDetailModal({
  project,
  onClose,
  onExpandImage,
  onOpenStudio,
}: ProjectDetailModalProps) {
  const [imgError, setImgError] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  const projectSlides = useMemo(() => {
    if (!project) return [];
    if (project.slides && project.slides.length > 0) return project.slides;
    return project.image ? [project.image] : [];
  }, [project]);

  const activeImage = projectSlides[slideIdx] ?? project?.image ?? null;

  useEffect(() => {
    setImgError(false);
    setSlideIdx(0);
  }, [project?.id]);

  useEffect(() => {
    setImgError(false);
  }, [activeImage?.src]);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight' && projectSlides.length > 1) {
        setSlideIdx((prev) => stepSlideIndex(prev, 1, projectSlides.length));
      } else if (event.key === 'ArrowLeft' && projectSlides.length > 1) {
        setSlideIdx((prev) => stepSlideIndex(prev, -1, projectSlides.length));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, projectSlides.length, onClose]);

  if (!project) return null;

  const isStudioLink = project.liveUrl === '#studio';
  const isInternalHash = Boolean(
    project.liveUrl && project.liveUrl.startsWith('#') && !isStudioLink,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} case study`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-white/15 bg-zinc-950/95 text-zinc-100 shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/10 bg-zinc-950/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-2 text-xs text-zinc-400">
            <span className="truncate font-medium text-amber-300">{project.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums shrink-0">{project.period}</span>
            {project.role && (
              <>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden truncate sm:inline">{project.role}</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {activeImage && (
          <div className="relative border-b border-white/10 bg-zinc-900">
            {imgError ? (
              <div className="flex h-56 flex-col items-center justify-center gap-2 p-6 text-center text-zinc-400">
                <ImageOff className="h-5 w-5 text-zinc-500" aria-hidden="true" />
                <span className="text-xs font-medium text-zinc-300">{activeImage.caption}</span>
              </div>
            ) : (
              <div className="relative">
                <img
                  src={activeImage.src}
                  alt={activeImage.alt}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="max-h-[380px] w-full object-cover"
                />

                {projectSlides.length > 1 && (
                  <div className="absolute left-4 bottom-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIdx((prev) => stepSlideIndex(prev, -1, projectSlides.length))
                      }
                      aria-label="Previous slide in project"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/25 bg-zinc-950/90 text-white hover:border-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="rounded-md border border-white/20 bg-zinc-950/90 px-2.5 py-1 font-mono text-xs text-white tabular-nums">
                      {slideIdx + 1} / {projectSlides.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIdx((prev) => stepSlideIndex(prev, 1, projectSlides.length))
                      }
                      aria-label="Next slide in project"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/25 bg-zinc-950/90 text-white hover:border-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onExpandImage(activeImage)}
                  aria-label={`Inspect full-size image for ${project.title}`}
                  className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-zinc-950/90 px-3 py-1.5 text-xs font-medium text-white shadow-xs backdrop-blur-sm transition-colors hover:border-amber-300 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Full View</span>
                </button>
              </div>
            )}
          </div>
        )}

        <div className="p-6 sm:p-8">
          <h3 className="font-editorial text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
            {project.title}
          </h3>

          <p className="mt-4 text-[15.5px] leading-[1.7] text-zinc-300">
            {project.description}
          </p>

          {project.achievements.length > 0 && (
            <div className="mt-6 border-t border-white/10 pt-6">
              <h4 className="text-xs font-semibold text-zinc-400">
                Key Achievements
              </h4>
              <ul className="mt-3 list-disc space-y-2.5 pl-4 text-[15px] leading-relaxed text-zinc-200 marker:text-amber-300">
                {project.achievements.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {project.stack.length > 0 && (
            <div className="mt-6 border-t border-white/10 pt-5">
              <div className="text-xs font-medium text-zinc-400">Disciplines &amp; Stack</div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-300">
                {project.stack.map((tech, idx) => (
                  <span key={tech} className="inline-flex items-center gap-2">
                    {idx > 0 && <span aria-hidden="true" className="text-zinc-600">·</span>}
                    <span>{tech}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
            <div className="flex flex-wrap items-center gap-3">
              {project.liveUrl && (
                isStudioLink ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStudio();
                    }}
                    className="inline-flex items-center gap-2 rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Live Studio</span>
                  </button>
                ) : (
                  <a
                    href={project.liveUrl}
                    target={isInternalHash ? undefined : '_blank'}
                    rel={isInternalHash ? undefined : 'noreferrer'}
                    onClick={isInternalHash ? onClose : undefined}
                    className="inline-flex items-center gap-2 rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                  >
                    <span>Live Demo</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )
              )}

              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-100 whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-amber-300 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-300"
                >
                  <span>Repository</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            <a
              href="#contact"
              onClick={onClose}
              className="text-xs font-medium text-zinc-300 underline-offset-4 hover:text-amber-300 hover:underline"
            >
              Inquire about this work
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
