import { ArrowUpRight, Download, FolderHeart } from 'lucide-react';
import type { PortfolioImage, PortfolioProfile } from '../types/portfolio';
import { EditorialImage } from './EditorialImage';
import { SectionBackdrop } from './SectionBackdrop';

interface HeroSectionProps {
  profile: PortfolioProfile;
  backgroundSrc: string;
  onExpandImage: (image: PortfolioImage) => void;
  onOpenDriveStudio: () => void;
  onDownloadStatic: () => void;
  isExporting: boolean;
}

export function HeroSection({
  profile,
  backgroundSrc,
  onExpandImage,
  onOpenDriveStudio,
  onDownloadStatic,
  isExporting,
}: HeroSectionProps) {
  return (
    <section id="top" className="relative overflow-hidden border-b border-white/10 py-14 lg:py-20">
      <SectionBackdrop imageSrc={backgroundSrc} opacityClass="opacity-55" />

      <div className="relative mx-auto max-w-[1180px] px-6">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="flex flex-col justify-between py-1 lg:col-span-6">
            <div>
              <p className="text-sm font-medium text-amber-300">{profile.headline}</p>
              <h1 className="mt-4 font-editorial text-[clamp(2.65rem,4.4vw,3.9rem)] font-semibold leading-[1.06] tracking-tight text-white [text-wrap:balance]">
                {profile.name}
              </h1>
              <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-zinc-200 sm:text-[17px]">
                {profile.tagline}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#contact"
                  className="inline-flex items-center justify-center rounded-md bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  Get in Touch
                </a>

                <button
                  type="button"
                  onClick={onOpenDriveStudio}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-zinc-950/70 px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 backdrop-blur-md transition-colors hover:border-amber-300 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
                >
                  <FolderHeart className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>Shared Google Photos</span>
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-5">
                {profile.linkedinUrl && (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 border-b border-white/25 py-1 text-sm font-medium text-zinc-200 whitespace-nowrap shrink-0 transition-colors hover:border-amber-300 hover:text-white"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={onDownloadStatic}
                  disabled={isExporting}
                  className="inline-flex items-center gap-1.5 border-b border-white/25 py-1 text-sm font-medium text-zinc-300 whitespace-nowrap shrink-0 transition-colors hover:border-amber-300 hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isExporting ? 'Preparing HTML...' : 'Export Static Site'}</span>
                </button>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-300">
              <span>{profile.location}</span>
              {profile.email && (
                <>
                  <span aria-hidden="true">·</span>
                  <a href={`mailto:${profile.email}`} className="hover:text-amber-200">
                    {profile.email}
                  </a>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <EditorialImage
              image={profile.heroImage}
              priority
              onExpand={onExpandImage}
              className="h-full"
              imgClassName="aspect-[4/3] lg:aspect-auto lg:h-[440px]"
            />
          </div>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/15 pt-8 lg:grid-cols-4">
          {profile.summaryMetrics.map((metric) => (
            <div key={metric.label} className="rounded-md border border-white/10 bg-zinc-950/55 px-4 py-3 backdrop-blur-sm">
              <div className="text-xs text-zinc-400">{metric.label}</div>
              <div className="mt-1 text-sm font-semibold text-white">{metric.value}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
