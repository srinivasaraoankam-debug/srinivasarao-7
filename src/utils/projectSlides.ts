import type { PortfolioImage, ProjectItem } from '../types/portfolio';

export interface ProjectSlide {
  id: string;
  projectId: string;
  projectTitle: string;
  category: string;
  period: string;
  role?: string;
  description: string;
  image: PortfolioImage;
  slideIndexInProject: number;
  projectSlideCount: number;
}

export function ensureProjectImages(
  projects: ProjectItem[],
  fallbackImages: PortfolioImage[],
): ProjectItem[] {
  if (projects.length === 0) return [];
  const pool = fallbackImages.filter((img) => Boolean(img?.src));

  return projects.map((project, idx) => {
    const existingSlides = (project.slides ?? []).filter((slide) => Boolean(slide?.src));
    const fallback = pool.length > 0 ? pool[idx % pool.length] : undefined;
    const primaryImage = project.image?.src
      ? project.image
      : existingSlides[0] ??
        (fallback
          ? {
              ...fallback,
              id: `proj-auto-${project.id}-${idx}`,
              caption: fallback.caption || project.title,
              alt: `${project.title} — ${fallback.alt}`,
            }
          : undefined);

    const mergedSlides: PortfolioImage[] = [];
    const seen = new Set<string>();

    const pushUnique = (img?: PortfolioImage) => {
      if (!img || !img.src) return;
      const key = img.driveId || img.src;
      if (seen.has(key)) return;
      seen.add(key);
      mergedSlides.push(img);
    };

    pushUnique(primaryImage);
    existingSlides.forEach(pushUnique);

    return {
      ...project,
      image: primaryImage,
      slides: mergedSlides,
    };
  });
}

export function buildProjectSlides(
  projects: ProjectItem[],
  fallbackImages: PortfolioImage[] = [],
): ProjectSlide[] {
  const hydrated = ensureProjectImages(projects, fallbackImages);
  const slides: ProjectSlide[] = [];
  const seenGlobal = new Set<string>();

  hydrated.forEach((project) => {
    const projectSlides =
      project.slides && project.slides.length > 0
        ? project.slides
        : project.image
          ? [project.image]
          : [];

    projectSlides.forEach((image, sIdx) => {
      const key = image.driveId || image.src;
      if (seenGlobal.has(key)) return;
      seenGlobal.add(key);

      slides.push({
        id: `${project.id}::${image.id}::${sIdx}`,
        projectId: project.id,
        projectTitle: project.title,
        category: project.category,
        period: project.period,
        role: project.role,
        description: project.description,
        image,
        slideIndexInProject: sIdx,
        projectSlideCount: projectSlides.length,
      });
    });
  });

  return slides;
}

export function stepSlideIndex(current: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  return (((current + delta) % total) + total) % total;
}
