import { Briefcase } from 'lucide-react';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import type { ExperienceItem } from '../types/portfolio';
import { SectionBackdrop } from './SectionBackdrop';

interface ExperienceSectionProps {
  items: ExperienceItem[];
  backgroundSrc: string;
}

export function ExperienceSection({ items, backgroundSrc }: ExperienceSectionProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>();

  return (
    <section
      id="experience"
      ref={ref}
      className={`relative overflow-hidden border-b border-white/10 py-20 reveal-section ${
        isVisible ? 'is-visible' : ''
      }`}
    >
      <SectionBackdrop imageSrc={backgroundSrc} opacityClass="opacity-38" />

      <div className="relative mx-auto max-w-[1180px] px-6">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
          <Briefcase className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>02. Experience</span>
        </div>
        <h2 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
          Career &amp; Work History
        </h2>

        <div className="mt-10 divide-y divide-white/10 rounded-lg border border-white/12 bg-zinc-950/70 px-6 backdrop-blur-md sm:px-8">
          {items.map((item, idx) => (
            <article
              key={`${item.company}-${item.role}-${idx}`}
              className="grid grid-cols-1 gap-4 py-8 md:grid-cols-12 md:gap-10"
            >
              <div className="md:col-span-4">
                <div className="font-mono text-xs font-medium text-amber-300/90 tabular-nums">
                  {item.period}
                </div>
                {item.location && (
                  <div className="mt-1 text-xs text-zinc-400">{item.location}</div>
                )}
              </div>

              <div className="md:col-span-8">
                <h3 className="text-lg font-semibold text-white">{item.role}</h3>
                <div className="mt-0.5 text-sm font-medium text-amber-200">{item.company}</div>
                {item.highlights.length > 0 && (
                  <ul className="mt-4 list-disc space-y-2 pl-4 text-[15px] leading-relaxed text-zinc-300 marker:text-amber-300/70">
                    {item.highlights.map((bullet, bIdx) => (
                      <li key={bIdx}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
