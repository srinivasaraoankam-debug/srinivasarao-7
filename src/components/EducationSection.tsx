import { GraduationCap } from 'lucide-react';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import type { CertificationItem, EducationItem } from '../types/portfolio';
import { SectionBackdrop } from './SectionBackdrop';

interface EducationSectionProps {
  education: EducationItem[];
  certifications: CertificationItem[];
  backgroundSrc: string;
}

export function EducationSection({
  education,
  certifications,
  backgroundSrc,
}: EducationSectionProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>();

  return (
    <section
      id="education"
      ref={ref}
      className={`relative overflow-hidden border-b border-white/10 py-20 reveal-section ${
        isVisible ? 'is-visible' : ''
      }`}
    >
      <SectionBackdrop imageSrc={backgroundSrc} opacityClass="opacity-38" />

      <div className="relative mx-auto max-w-[1180px] px-6">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
          <GraduationCap className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>07. Education</span>
        </div>
        <h2 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
          Academic Background &amp; Credentials
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {education.map((edu, index) => (
            <div
              key={`${edu.institution}-${index}`}
              className="rounded-lg border border-white/12 bg-zinc-950/75 p-6 backdrop-blur-md"
            >
              <div className="font-mono text-xs text-amber-300/90 tabular-nums">{edu.period}</div>
              <h3 className="mt-2 text-lg font-semibold text-white">{edu.institution}</h3>
              <p className="mt-1 text-sm text-zinc-300">
                {edu.degree}
                {edu.field ? ` · ${edu.field}` : ''}
              </p>
            </div>
          ))}

          {certifications.map((cert, index) => (
            <div
              key={`${cert.title}-${index}`}
              className="rounded-lg border border-white/12 bg-zinc-950/75 p-6 backdrop-blur-md"
            >
              {cert.year && (
                <div className="font-mono text-xs text-amber-300/90 tabular-nums">{cert.year}</div>
              )}
              <h3 className="mt-2 text-lg font-semibold text-white">{cert.title}</h3>
              <p className="mt-1 text-sm text-zinc-300">{cert.issuer}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
