export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  location?: string;
  highlights: string[];
}

export interface EducationItem {
  institution: string;
  degree: string;
  field?: string;
  period: string;
}

export interface CertificationItem {
  title: string;
  issuer: string;
  year?: string;
}

export interface SkillCategory {
  category: string;
  items: string[];
}

export type TestimonialRelationship = 'Manager' | 'Colleague' | 'Program Partner';

export interface TestimonialItem {
  id: string;
  author: string;
  role: string;
  organization: string;
  relationship: TestimonialRelationship;
  period: string;
  quote: string;
  outcome: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  period: string;
  role?: string;
  description: string;
  achievements: string[];
  stack: string[];
  liveUrl?: string;
  repoUrl?: string;
  image?: PortfolioImage;
  slides?: PortfolioImage[];
}

export interface PortfolioImage {
  id: string;
  src: string;
  caption: string;
  alt: string;
  category?: string;
  driveId?: string;
  originalUrl?: string;
}

export interface PortfolioProfile {
  name: string;
  headline: string;
  tagline: string;
  location: string;
  email: string;
  linkedinUrl: string;
  about: string[];
  summaryMetrics: {
    label: string;
    value: string;
  }[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  testimonials: TestimonialItem[];
  education: EducationItem[];
  certifications: CertificationItem[];
  skillCategories: SkillCategory[];
  heroImage: PortfolioImage;
  aboutImages: PortfolioImage[];
  galleryImages?: PortfolioImage[];
  backgroundImages?: string[];
  useDriveForAll?: boolean;
}
