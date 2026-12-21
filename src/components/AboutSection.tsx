import { User } from 'lucide-react';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import type { PortfolioImage } from '../types/portfolio';
import { EditorialImage } from './EditorialImage';
import { SectionBackdrop } from './SectionBackdrop';

interface AboutSectionProps {
  paragraphs: string[];
  images: PortfolioImage[];
  backgroundSrc: string;
  onExpandImage: (image: PortfolioImage) => void;
}

export function AboutSection({
  paragraphs,
  images,
  backgroundSrc,
  onExpandImage,
}: AboutSectionProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>();

  return (
    <section
      id="about"
      ref={ref}
      className={`relative overflow-hidden border-b border-white/10 py-20 reveal-section ${
        isVisible ? 'is-visible' : ''
      }`}
    >
      <SectionBackdrop imageSrc={backgroundSrc} opacityClass="opacity-42" />

      <div className="relative mx-auto max-w-[1180px] px-6">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
          <User className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>01. About</span>
        </div>
        <h2 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
          Perspective &amp; Craft
        </h2>

        <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 rounded-lg border border-white/12 bg-zinc-950/70 p-6 text-[15.5px] leading-[1.7] text-zinc-200 backdrop-blur-md lg:col-span-5">
            {paragraphs.map((paragraph, index) => (
              <p key={index} className="max-w-[60ch]">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
            {images.slice(0, 2).map((image) => (
              <EditorialImage
                key={image.id}
                image={image}
                onExpand={onExpandImage}
                imgClassName="aspect-[4/3]"
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
