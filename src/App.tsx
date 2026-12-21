import { useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { ContactSection } from './components/ContactSection';
import { EducationSection } from './components/EducationSection';
import { ExperienceSection } from './components/ExperienceSection';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { ImportPdfModal, type StudioTab } from './components/ImportPdfModal';
import { LightboxModal } from './components/LightboxModal';
import { Navbar } from './components/Navbar';
import { ProjectsSection } from './components/ProjectsSection';
import { SkillsSection } from './components/SkillsSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import {
  DEFAULT_BACKGROUND_IMAGES,
  DEFAULT_PORTFOLIO,
  PHOTO_CATALOG,
} from './data/defaultPortfolio';
import type {
  PortfolioImage,
  PortfolioProfile,
  TestimonialItem,
} from './types/portfolio';
import { ensureProjectImages } from './utils/projectSlides';
import { generateStandaloneHtml } from './utils/staticHtmlExporter';

const STORAGE_KEY = 'editorial_portfolio_profile_v2';

export default function App() {
  const [profile, setProfile] = useState<PortfolioProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PortfolioProfile>;
        const rawGallery =
          parsed.galleryImages && parsed.galleryImages.length > 0
            ? parsed.galleryImages
            : PHOTO_CATALOG;
        const baseProjects =
          parsed.projects && parsed.projects.length > 0
            ? parsed.projects
            : DEFAULT_PORTFOLIO.projects;
        const hasTravelProject = baseProjects.some(
          (p) => p.id === 'travel-field-journeys',
        );
        const mergedProjects =
          !parsed.useDriveForAll && !hasTravelProject
            ? [DEFAULT_PORTFOLIO.projects[0]!, ...baseProjects]
            : baseProjects;

        return {
          ...DEFAULT_PORTFOLIO,
          ...parsed,
          projects: ensureProjectImages(mergedProjects, rawGallery),
          testimonials:
            parsed.testimonials && parsed.testimonials.length > 0
              ? parsed.testimonials
              : DEFAULT_PORTFOLIO.testimonials,
          galleryImages: rawGallery,
          backgroundImages:
            parsed.backgroundImages && parsed.backgroundImages.length > 0
              ? parsed.backgroundImages
              : DEFAULT_BACKGROUND_IMAGES,
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PORTFOLIO;
  });

  const [lightboxImage, setLightboxImage] = useState<PortfolioImage | null>(null);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<StudioTab>('drive');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    document.title = `${profile.name} — Editorial Portfolio`;
  }, [profile.name]);

  function openStudio(tab: StudioTab = 'drive') {
    setStudioTab(tab);
    setIsStudioOpen(true);
  }

  function handleApplyProfile(updated: PortfolioProfile) {
    setProfile(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage quota errors
    }
  }

  function handleAddTestimonial(item: TestimonialItem) {
    const updated: PortfolioProfile = {
      ...profile,
      testimonials: [item, ...(profile.testimonials || [])],
    };
    handleApplyProfile(updated);
  }

  function handleResetDefault() {
    setProfile(DEFAULT_PORTFOLIO);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  async function handleDownloadStatic() {
    setIsExporting(true);
    try {
      const html = await generateStandaloneHtml(profile);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = profile.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      link.href = url;
      link.download = `${slug || 'portfolio'}-index.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  }

  const backgrounds =
    profile.backgroundImages && profile.backgroundImages.length > 0
      ? profile.backgroundImages
      : DEFAULT_BACKGROUND_IMAGES;
  const getBg = (index: number) => backgrounds[index % backgrounds.length];

  const galleryImages =
    profile.galleryImages && profile.galleryImages.length > 0
      ? profile.galleryImages
      : PHOTO_CATALOG;

  return (
    <div className="relative min-h-screen bg-[#090B10] text-zinc-100">
      <Navbar name={profile.name} onOpenStudio={() => openStudio('drive')} />

      <main>
        <HeroSection
          profile={profile}
          backgroundSrc={getBg(0)}
          onExpandImage={setLightboxImage}
          onOpenDriveStudio={() => openStudio('drive')}
          onDownloadStatic={handleDownloadStatic}
          isExporting={isExporting}
        />

        <AboutSection
          paragraphs={profile.about}
          images={profile.aboutImages}
          backgroundSrc={getBg(1)}
          onExpandImage={setLightboxImage}
        />

        <ExperienceSection items={profile.experience} backgroundSrc={getBg(2)} />

        <ProjectsSection
          projects={profile.projects}
          backgroundSrc={getBg(3)}
          onExpandImage={setLightboxImage}
          onOpenStudio={() => openStudio('pdf')}
          onOpenDriveStudio={() => openStudio('drive')}
        />

        <TestimonialsSection
          testimonials={profile.testimonials || DEFAULT_PORTFOLIO.testimonials}
          backgroundSrc={getBg(4)}
          onAddTestimonial={handleAddTestimonial}
        />

        <GallerySection
          images={galleryImages}
          backgroundSrc={getBg(5)}
          onExpandImage={setLightboxImage}
          onOpenDriveStudio={() => openStudio('drive')}
        />

        <SkillsSection categories={profile.skillCategories} backgroundSrc={getBg(6)} />

        <EducationSection
          education={profile.education}
          certifications={profile.certifications}
          backgroundSrc={getBg(1)}
        />

        <ContactSection
          name={profile.name}
          email={profile.email}
          linkedinUrl={profile.linkedinUrl}
          backgroundSrc={getBg(0)}
          onDownloadStatic={handleDownloadStatic}
          isExporting={isExporting}
        />
      </main>

      <footer className="border-t border-white/10 bg-[#090B10]/95 py-8 text-zinc-400">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-4 px-6 text-xs">
          <span>
            &copy; {new Date().getFullYear()} {profile.name}
          </span>
          <div className="flex items-center gap-6">
            {profile.linkedinUrl && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white"
              >
                LinkedIn
              </a>
            )}
            {profile.email && (
              <a href={`mailto:${profile.email}`} className="hover:text-white">
                Email
              </a>
            )}
            <button
              type="button"
              onClick={() => openStudio('drive')}
              className="hover:text-white cursor-pointer"
            >
              Google Drive &amp; PDF Studio
            </button>
          </div>
        </div>
      </footer>

      <LightboxModal image={lightboxImage} onClose={() => setLightboxImage(null)} />

      <ImportPdfModal
        isOpen={isStudioOpen}
        initialTab={studioTab}
        onClose={() => setIsStudioOpen(false)}
        profile={profile}
        onApplyProfile={handleApplyProfile}
        onResetDefault={handleResetDefault}
        onDownloadStatic={handleDownloadStatic}
        isExporting={isExporting}
      />
    </div>
  );
}
