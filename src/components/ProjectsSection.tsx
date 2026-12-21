import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FolderGit2,
  FolderHeart,
  ImageOff,
  Maximize2,
} from 'lucide-react';
import { PHOTO_CATALOG } from '../data/defaultPortfolio';
import type { PortfolioImage, ProjectItem } from '../types/portfolio';
import {
  buildProjectSlides,
  ensureProjectImages,
  stepSlideIndex,
} from '../utils/projectSlides';
import { ProjectDetailModal } from './ProjectDetailModal';
import { SectionBackdrop } from './SectionBackdrop';

interface ProjectsSectionProps {
  projects: ProjectItem[];
  backgroundSrc: string;
  onExpandImage: (image: PortfolioImage) => void;
  onOpenStudio: () => void;
  onOpenDriveStudio: () => void;
}

export function ProjectsSection({
  projects,
  backgroundSrc,
  onExpandImage,
  onOpenStudio,
  onOpenDriveStudio,
}: ProjectsSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const hydratedProjects = useMemo(
    () => ensureProjectImages(projects, PHOTO_CATALOG),
    [projects],
  );

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(hydratedProjects.map((p) => p.category).filter(Boolean)),
    );
    return ['All', ...unique];
  }, [hydratedProjects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return hydratedProjects;
    return hydratedProjects.filter((project) => project.category === selectedCategory);
  }, [hydratedProjects, selectedCategory]);

  const slides = useMemo(
    () => buildProjectSlides(filteredProjects, PHOTO_CATALOG),
    [filteredProjects],
  );

  useEffect(() => {
    setActiveSlideIndex(0);
  }, [selectedCategory, slides.length]);

  const currentSlide = slides[activeSlideIndex] ?? slides[0] ?? null;
  const currentSlideProject = useMemo(
    () =>
      currentSlide
        ? hydratedProjects.find((p) => p.id === currentSlide.projectId) ?? null
        : null,
    [currentSlide, hydratedProjects],
  );

  function formatCounter(num: number): string {
    return String(num).padStart(2, '0');
  }

  return (
    <>
      <section
        id="projects"
        className="relative overflow-hidden border-b border-white/10 py-20"
      >
        <SectionBackdrop imageSrc={backgroundSrc} opacityClass="opacity-38" />

        <div className="relative mx-auto max-w-[1180px] px-6">
          <div className="space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <FolderGit2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>03. Projects &amp; Visual Slide</span>
              </div>
              <h2 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
                Selected Projects, Travel &amp; Case Studies
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              {categories.length > 2 && (
                <div
                  role="tablist"
                  aria-label="Filter projects by category"
                  className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/12 bg-zinc-950/75 p-1 backdrop-blur-md"
                >
                  {categories.map((category) => {
                    const isActive = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setSelectedCategory(category)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer ${
                          isActive
                            ? 'bg-amber-400 text-zinc-950'
                            : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={onOpenDriveStudio}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-zinc-950/80 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 backdrop-blur-md transition-colors hover:border-amber-300 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
              >
                <FolderHeart className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>Add Shared Photos</span>
              </button>
            </div>
          </div>

          {currentSlide && (
            <div
              data-testid="project-slide-viewer"
              aria-roledescription="carousel"
              aria-label="Featured project slide showcase"
              className="mt-10 overflow-hidden rounded-xl border border-white/15 bg-zinc-950/80 backdrop-blur-md"
            >
              <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
                <div className="relative aspect-[16/10] bg-zinc-900 lg:col-span-7 lg:aspect-auto lg:min-h-[380px]">
                  {brokenImages[currentSlide.image.id] ? (
                    <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-2 bg-zinc-900 p-6 text-center text-zinc-400">
                      <ImageOff className="h-6 w-6 text-zinc-500" aria-hidden="true" />
                      <span className="text-xs font-medium text-zinc-300">
                        {currentSlide.image.caption}
                      </span>
                    </div>
                  ) : (
                    <>
                      <img
                        src={currentSlide.image.src}
                        alt={currentSlide.image.alt}
                        referrerPolicy="no-referrer"
                        decoding="async"
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [currentSlide.image.id]: true,
                          }))
                        }
                        className="h-full w-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20"
                      />
                    </>
                  )}

                  <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-amber-300">
                        {currentSlide.image.category || currentSlide.category}
                      </div>
                      <div className="truncate text-sm font-medium text-white">
                        {currentSlide.image.caption}
                      </div>
                    </div>

                    {!brokenImages[currentSlide.image.id] && (
                      <button
                        type="button"
                        onClick={() => onExpandImage(currentSlide.image)}
                        aria-label={`Inspect slide image: ${currentSlide.image.caption}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/25 bg-zinc-950/85 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap backdrop-blur-sm transition-colors hover:border-amber-300 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                      >
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inspect Slide</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between border-t border-white/10 p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l">
                  <div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
                        <span className="font-medium text-amber-300">
                          {currentSlide.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{currentSlide.period}</span>
                      </div>
                      <span
                        data-testid="project-slide-counter"
                        className="font-mono text-xs font-medium text-zinc-300 tabular-nums shrink-0"
                      >
                        {formatCounter(activeSlideIndex + 1)} / {formatCounter(slides.length)}
                      </span>
                    </div>

                    <h3 className="mt-4 font-editorial text-2xl font-semibold leading-snug tracking-tight text-white sm:text-3xl [text-wrap:balance]">
                      {currentSlide.projectTitle}
                    </h3>

                    {currentSlide.role && (
                      <p className="mt-1.5 text-xs font-medium text-zinc-400">
                        {currentSlide.role}
                      </p>
                    )}

                    <p className="mt-4 text-[15px] leading-relaxed text-zinc-300">
                      {currentSlide.description}
                    </p>
                  </div>

                  <div className="mt-8 space-y-5 border-t border-white/10 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSlideIndex((prev) =>
                              stepSlideIndex(prev, -1, slides.length),
                            )
                          }
                          aria-label="Previous project slide"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-zinc-900 text-zinc-100 transition-colors hover:border-amber-300 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSlideIndex((prev) =>
                              stepSlideIndex(prev, 1, slides.length),
                            )
                          }
                          aria-label="Next project slide"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-zinc-900 text-zinc-100 transition-colors hover:border-amber-300 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      {currentSlideProject && (
                        <button
                          type="button"
                          onClick={() => setActiveProject(currentSlideProject)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 whitespace-nowrap shrink-0 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                        >
                          <span>View Case Study</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {slides.length > 1 && (
                      <div
                        aria-label="Select a project slide"
                        className="flex gap-2 overflow-x-auto pb-1"
                      >
                        {slides.map((slide, sIdx) => {
                          const isCurrent = sIdx === activeSlideIndex;
                          return (
                            <button
                              key={slide.id}
                              type="button"
                              onClick={() => setActiveSlideIndex(sIdx)}
                              aria-label={`Slide ${sIdx + 1}: ${slide.image.caption}`}
                              aria-current={isCurrent ? 'true' : undefined}
                              className={`relative h-12 w-16 shrink-0 overflow-hidden rounded border transition-all cursor-pointer ${
                                isCurrent
                                  ? 'border-amber-400 ring-2 ring-amber-400/40'
                                  : 'border-white/15 opacity-65 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={slide.image.src}
                                alt=""
                                aria-hidden="true"
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover bg-zinc-900"
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {filteredProjects.length === 0 ? (
            <div className="mt-10 rounded-lg border border-white/12 bg-zinc-950/75 p-10 text-center">
              <p className="text-sm text-zinc-300">
                No projects match this filter yet. Connect Google Drive or import your LinkedIn PDF to populate this view.
              </p>
              <button
                type="button"
                onClick={onOpenDriveStudio}
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 cursor-pointer"
              >
                <FolderHeart className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Connect Google Drive</span>
              </button>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
              {filteredProjects.map((project) => {
                const hasImage = Boolean(project.image);
                const isBroken = project.image ? Boolean(brokenImages[project.image.id]) : false;
                const isStudioLink = project.liveUrl === '#studio';
                const isInternalHash = Boolean(
                  project.liveUrl && project.liveUrl.startsWith('#') && !isStudioLink,
                );

                return (
                  <article
                    key={project.id}
                    data-testid="project-card"
                    className="group flex flex-col overflow-hidden rounded-lg border border-white/12 bg-zinc-950/75 backdrop-blur-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-white/25"
                  >
                    {hasImage && project.image && (
                      <div className="relative aspect-[16/10] overflow-hidden border-b border-white/10 bg-zinc-900">
                        {isBroken ? (
                          <div className="flex h-full flex-col items-center justify-center gap-2 bg-zinc-900 p-6 text-center text-zinc-400">
                            <ImageOff className="h-5 w-5 text-zinc-500" aria-hidden="true" />
                            <span className="text-xs font-medium text-zinc-300">
                              {project.title}
                            </span>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setActiveProject(project)}
                              aria-label={`Open case study for ${project.title}`}
                              className="block h-full w-full text-left focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                            >
                              <img
                                src={project.image.src}
                                alt={project.image.alt}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                decoding="async"
                                onError={() =>
                                  setBrokenImages((prev) => ({
                                    ...prev,
                                    [project.image!.id]: true,
                                  }))
                                }
                                className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => onExpandImage(project.image!)}
                              aria-label={`Inspect image: ${project.image.caption}`}
                              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-zinc-950/80 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 hover:bg-zinc-900 hover:text-amber-200 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-amber-300 group-hover:opacity-100 cursor-pointer"
                            >
                              <Maximize2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
                        <span className="font-medium text-amber-300">{project.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{project.period}</span>
                        {project.role && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{project.role}</span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-2.5 font-editorial text-2xl font-semibold leading-snug tracking-tight text-white">
                        <button
                          type="button"
                          onClick={() => setActiveProject(project)}
                          className="text-left transition-colors duration-150 group-hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                        >
                          {project.title}
                        </button>
                      </h3>

                      <p className="mt-2.5 text-[15px] leading-relaxed text-zinc-300">
                        {project.description}
                      </p>

                      {project.achievements.length > 0 && (
                        <div className="mt-5 border-t border-white/10 pt-4">
                          <div className="text-xs font-medium text-zinc-400">Key Achievements</div>
                          <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-zinc-300 marker:text-amber-300/70">
                            {project.achievements.map((achievement, aIdx) => (
                              <li key={aIdx}>{achievement}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {project.stack.length > 0 && (
                        <div className="mt-auto pt-5 text-xs text-zinc-400">
                          <div className="border-t border-white/10 pt-3.5">
                            {project.stack.join(' · ')}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-zinc-950/85 px-6 py-3.5">
                      <button
                        type="button"
                        onClick={() => setActiveProject(project)}
                        className="text-xs font-semibold text-white whitespace-nowrap shrink-0 underline-offset-4 transition-colors duration-150 hover:text-amber-300 hover:underline focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                      >
                        View Case Study
                      </button>

                      <div className="flex items-center gap-4">
                        {project.liveUrl &&
                          (isStudioLink ? (
                            <button
                              type="button"
                              onClick={onOpenStudio}
                              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 whitespace-nowrap shrink-0 underline-offset-4 transition-colors duration-150 hover:text-amber-300 hover:underline focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                            >
                              <span>Live Demo</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : (
                            <a
                              href={project.liveUrl}
                              target={isInternalHash ? undefined : '_blank'}
                              rel={isInternalHash ? undefined : 'noreferrer'}
                              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 whitespace-nowrap shrink-0 underline-offset-4 transition-colors duration-150 hover:text-amber-300 hover:underline focus-visible:outline-2 focus-visible:outline-amber-300"
                            >
                              <span>Live Demo</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          ))}

                        {project.repoUrl && (
                          <a
                            href={project.repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 whitespace-nowrap shrink-0 underline-offset-4 transition-colors duration-150 hover:text-amber-300 hover:underline focus-visible:outline-2 focus-visible:outline-amber-300"
                          >
                            <span>Repository</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <ProjectDetailModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
        onExpandImage={onExpandImage}
        onOpenStudio={onOpenStudio}
      />
    </>
  );
}
