import { Layers } from 'lucide-react';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import type { SkillCategory } from '../types/portfolio';
import { SectionBackdrop } from './SectionBackdrop';

interface SkillsSectionProps {
  categories: SkillCategory[];
  backgroundSrc: string;
}

export function SkillsSection({ categories, backgroundSrc }: SkillsSectionProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>();

  return (
    <section
      id="skills"
      ref={ref}
      className={`relative overflow-hidden border-b border-white/10 py-20 reveal-section ${
        isVisible ? 'is-visible' : ''
      }`}
    >
      <SectionBackdrop imageSrc={backgroundSrc} opacityClass="opacity-38" />

      <div className="relative mx-auto max-w-[1180px] px-6">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
          <Layers className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>06. Capabilities</span>
        </div>
        <h2 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
          Core Competencies
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
          {categories.map((group) => (
            <div
              key={group.category}
              className="rounded-lg border border-white/12 bg-zinc-950/75 p-6 backdrop-blur-md"
            >
              <h3 className="border-b border-white/15 pb-3 text-sm font-semibold text-amber-200">
                {group.category}
              </h3>
              <ul className="mt-2 divide-y divide-white/10">
                {group.items.map((skill) => (
                  <li
                    key={skill}
                    className="py-2.5 text-[14.5px] text-zinc-300 transition-colors hover:text-white"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
