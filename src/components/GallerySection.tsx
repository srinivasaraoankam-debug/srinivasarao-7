import { useMemo, useState } from 'react';
import { Camera, FolderHeart, ImageOff, Maximize2 } from 'lucide-react';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import type { PortfolioImage } from '../types/portfolio';
import { SectionBackdrop } from './SectionBackdrop';

interface GallerySectionProps {
  images: PortfolioImage[];
  backgroundSrc: string;
  onExpandImage: (image: PortfolioImage) => void;
  onOpenDriveStudio: () => void;
}

const MARQUEE_ITEMS = [
  'selected photographs',
  'small animals & urban wildlife',
  'inclusive community stories',
  'google drive photo collections',
  'natural-light portraiture',
];

export function GallerySection({
  images,
  backgroundSrc,
  onExpandImage,
  onOpenDriveStudio,
}: GallerySectionProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>();
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const discovered = Array.from(
      new Set(images.map((img) => img.category || 'Community & Documentary')),
    );
    return ['All', ...discovered];
  }, [images]);

  const curatedFrames = useMemo(() => {
    const tagged = images.map((img) => ({
      ...img,
      category: img.category ?? 'Community & Documentary',
    }));

    if (activeCategory === 'All') {
      const animals = tagged.filter((item) => item.category === 'Small Animals');
      const others = tagged.filter((item) => item.category !== 'Small Animals');
      const ordered: typeof tagged = [];
      const maxLen = Math.max(animals.length, others.length);
      for (let i = 0; i < maxLen; i += 1) {
        if (others[i]) ordered.push(others[i]);
        if (animals[i]) ordered.push(animals[i]);
      }
      return ordered;
    }

    return tagged.filter((item) => item.category === activeCategory);
  }, [images, activeCategory]);

  return (
    <>
      <div
        aria-hidden="true"
        className="overflow-hidden border-b border-white/10 bg-[#0B0E14] py-3.5 text-xs font-medium tracking-wide text-zinc-400 select-none"
      >
        <div className="animate-editorial-marquee gap-8 whitespace-nowrap">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(
            (phrase, idx) => (
              <span key={`${phrase}-${idx}`} className="inline-flex items-center gap-8">
                <span className="font-editorial text-base italic text-zinc-200">{phrase}</span>
                <span className="text-amber-300/60">·</span>
              </span>
            ),
          )}
        </div>
      </div>

      <section
        id="gallery"
        ref={ref}
        className={`relative overflow-hidden border-b border-white/10 py-20 text-zinc-100 reveal-section ${
          isVisible ? 'is-visible' : ''
        }`}
      >
        <SectionBackdrop imageSrc={backgroundSrc} opacityClass="opacity-35" />

        <div className="relative mx-auto max-w-[1180px] px-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="lg:max-w-[520px]">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <Camera className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>05. Visual Exhibition</span>
              </div>
              <h2 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
                Community Stories &amp; Small Animals
              </h2>
              <p className="mt-3 max-w-[54ch] text-[15px] leading-relaxed text-zinc-300">
                A curated bento exhibition pairing documentary frames from inclusive classrooms and
                gatherings with quiet, natural-light portraits of small wildlife—plus your linked
                Google Drive photo sets.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start lg:flex-nowrap lg:self-auto shrink-0">
              <div
                role="tablist"
                aria-label="Filter visual exhibition"
                className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/12 bg-zinc-950/80 p-1 backdrop-blur-md"
              >
                {categories.map((tab) => {
                  const isSelected = activeCategory === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveCategory(tab)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer ${
                        isSelected
                          ? 'bg-amber-400 text-zinc-950 shadow-xs'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {tab === 'All' ? 'All Frames' : tab}
                    </button>
                  );
                })}
              </div>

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

          <div
            data-testid="gallery-grid"
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[230px]"
          >
            {curatedFrames.map((image, index) => {
              let spanClasses = 'col-span-1 row-span-1';
              if (index === 0 || (curatedFrames.length >= 10 && index === 5)) {
                spanClasses = 'sm:col-span-2 lg:col-span-2 lg:row-span-2';
              } else if (index === 3 || (curatedFrames.length >= 12 && index === 9)) {
                spanClasses = 'sm:col-span-2 lg:col-span-2 lg:row-span-1';
              }

              const isBroken = Boolean(brokenIds[image.id]);

              return (
                <figure
                  key={image.id}
                  data-testid="gallery-card"
                  className={`group relative overflow-hidden rounded-xl border border-white/15 bg-zinc-950/80 min-h-[230px] ${spanClasses}`}
                >
                  {isBroken ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-900/90 p-6 text-center text-zinc-400">
                      <ImageOff className="h-5 w-5 text-zinc-500" aria-hidden="true" />
                      <span className="text-xs font-medium text-zinc-300">{image.caption}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onExpandImage(image)}
                      aria-label={`Inspect full size: ${image.caption}`}
                      className="relative block h-full w-full text-left focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                    >
                      <img
                        src={image.src}
                        alt={image.alt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        onError={() => setBrokenIds((prev) => ({ ...prev, [image.id]: true }))}
                        className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.035]"
                      />

                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent opacity-80 transition-opacity duration-200 group-hover:opacity-95"
                      />

                      <span
                        aria-hidden="true"
                        className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/20 bg-zinc-950/75 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                      </span>

                      <figcaption className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                        <div className="text-[11px] font-medium text-amber-300">
                          {image.category}
                        </div>
                        <div className="mt-1 text-sm font-medium leading-snug text-white">
                          {image.caption}
                        </div>
                      </figcaption>
                    </button>
                  )}
                </figure>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
