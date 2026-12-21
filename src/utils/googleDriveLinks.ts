import type { PortfolioImage, PortfolioProfile } from '../types/portfolio';
import {
  isGooglePhotosShareUrl,
  normalizeGoogleUserContentUrl,
  toGooglePhotosProxyUrl,
} from './googlePhotosParser';

const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{15,120}$/;

export function extractGoogleDriveFileId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (DRIVE_ID_REGEX.test(trimmed) && !trimmed.includes('.') && !trimmed.includes('/')) {
    return trimmed;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsedUrl.hostname.toLowerCase();

  if (host === 'drive.google.com' || host === 'docs.google.com') {
    const fileMatch = parsedUrl.pathname.match(
      /\/(?:file|document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]{15,120})/,
    );
    if (fileMatch?.[1]) {
      return fileMatch[1];
    }

    const idParam = parsedUrl.searchParams.get('id');
    if (idParam && DRIVE_ID_REGEX.test(idParam)) {
      return idParam;
    }
  }

  if (host === 'lh3.googleusercontent.com' || host.endsWith('.googleusercontent.com')) {
    const lhMatch = parsedUrl.pathname.match(/\/d\/([a-zA-Z0-9_-]{15,120})/);
    if (lhMatch?.[1]) {
      return lhMatch[1];
    }
  }

  return null;
}

export function toDriveProxyUrl(fileId: string): string {
  return `/api/drive-image?id=${encodeURIComponent(fileId)}`;
}

export function toDriveDirectThumbnailUrl(fileId: string, width = 2000): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${width}`;
}

export function normalizePhotoUrl(
  rawInput: string,
): {
  src: string;
  driveId: string | null;
  originalUrl: string;
  needsServerResolve?: boolean;
} | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return {
      src: toDriveProxyUrl(driveId),
      driveId,
      originalUrl: trimmed.startsWith('http')
        ? trimmed
        : `https://drive.google.com/file/d/${driveId}/view`,
    };
  }

  if (isGooglePhotosShareUrl(trimmed)) {
    if (/^https:\/\/lh3\.googleusercontent\.com\//i.test(trimmed)) {
      const normalized = normalizeGoogleUserContentUrl(trimmed);
      return {
        src: toGooglePhotosProxyUrl(normalized),
        driveId: null,
        originalUrl: trimmed,
      };
    }
    return {
      src: trimmed,
      driveId: null,
      originalUrl: trimmed,
      needsServerResolve: true,
    };
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return {
        src: url.toString(),
        driveId: null,
        originalUrl: url.toString(),
      };
    }
  } catch {
    // Allow app-local /photos/... or /src/assets/... paths
    if (trimmed.startsWith('/')) {
      return {
        src: trimmed,
        driveId: null,
        originalUrl: trimmed,
      };
    }
  }

  return null;
}

export interface ParsedShareLinkEntry {
  url: string;
  caption: string;
  category: string;
  needsServerResolve: boolean;
  directImage?: PortfolioImage;
}

export function parseShareLinkEntries(
  rawText: string,
  defaultCategory = 'Shared Google Photos',
): ParsedShareLinkEntry[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const entries: ParsedShareLinkEntry[] = [];

  lines.forEach((line, index) => {
    const parts = line.split('|').map((part) => part.trim());
    const urlPart = parts[0] || '';
    const customCaption = parts[1] || '';
    const customCategory = parts[2] || defaultCategory;

    const normalized = normalizePhotoUrl(urlPart);
    if (!normalized) return;

    const dedupeKey = normalized.driveId ?? normalized.originalUrl;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    if (normalized.needsServerResolve) {
      entries.push({
        url: normalized.originalUrl,
        caption: customCaption,
        category: customCategory,
        needsServerResolve: true,
      });
      return;
    }

    const shortCode = normalized.driveId ? normalized.driveId.slice(0, 6) : `${index + 1}`;
    const caption =
      customCaption ||
      (normalized.driveId ? `Google Drive Photo · ${shortCode}` : `Shared Photo · ${shortCode}`);

    entries.push({
      url: normalized.originalUrl,
      caption,
      category: customCategory,
      needsServerResolve: false,
      directImage: {
        id: normalized.driveId ? `drive-${normalized.driveId}` : `shared-url-${Date.now()}-${index}`,
        src: normalized.src,
        caption,
        alt: `${caption} photograph`,
        category: customCategory,
        driveId: normalized.driveId ?? undefined,
        originalUrl: normalized.originalUrl,
      },
    });
  });

  return entries;
}

export function parseBulkDrivePhotoInput(
  rawText: string,
  defaultCategory = 'Google Drive',
): PortfolioImage[] {
  return parseShareLinkEntries(rawText, defaultCategory)
    .map((entry) => entry.directImage)
    .filter((img): img is PortfolioImage => Boolean(img));
}

export function applyDrivePhotosAcrossPortfolio(
  profile: PortfolioProfile,
  drivePhotos: PortfolioImage[],
  mode: 'all' | 'append',
): PortfolioProfile {
  if (drivePhotos.length === 0) return profile;

  const pickAt = (idx: number) => drivePhotos[idx % drivePhotos.length];

  if (mode === 'append') {
    const existingGallery = profile.galleryImages ?? [];
    const existingIds = new Set(existingGallery.map((img) => img.driveId || img.src));
    const additions = drivePhotos.filter(
      (img) => !existingIds.has(img.driveId || img.src),
    );
    const mergedGallery = [...additions, ...existingGallery];
    const existingBgs = profile.backgroundImages ?? [];
    const mergedBgs = Array.from(
      new Set([...drivePhotos.map((p) => p.src), ...existingBgs]),
    );

    return {
      ...profile,
      galleryImages: mergedGallery,
      backgroundImages: mergedBgs,
    };
  }

  // mode === 'all': Route every visual surface (Hero, About, Projects, Project Slides, Gallery, and Section Backgrounds)
  // to the user's Google Drive link photos.
  const updatedProjects = profile.projects.map((project, idx) => {
    const primary = pickAt(idx + 3);
    const secondary = pickAt(idx + 4);
    const primarySlide: PortfolioImage = {
      ...primary,
      id: `drive-proj-${project.id}`,
      caption: primary.caption || project.title,
      alt: `${project.title} — ${primary.alt}`,
    };
    const slideSet =
      drivePhotos.length > 1
        ? [
            primarySlide,
            {
              ...secondary,
              id: `drive-proj-${project.id}-2`,
              caption: secondary.caption || project.title,
              alt: `${project.title} — ${secondary.alt}`,
            },
          ]
        : [primarySlide];

    return {
      ...project,
      image: primarySlide,
      slides: slideSet,
    };
  });

  return {
    ...profile,
    useDriveForAll: true,
    heroImage: pickAt(0),
    aboutImages: [pickAt(1), pickAt(2)],
    projects: updatedProjects,
    galleryImages: drivePhotos,
    backgroundImages: drivePhotos.map((p) => p.src),
  };
}

export function attachDrivePhotosToProjectSlides(
  profile: PortfolioProfile,
  drivePhotos: PortfolioImage[],
  projectTitle = 'Google Drive & Travel Photo Collection',
): PortfolioProfile {
  if (drivePhotos.length === 0) return profile;

  const existingDriveProjIndex = profile.projects.findIndex(
    (p) => p.id === 'google-drive-photo-showcase',
  );

  const driveProject = {
    id: 'google-drive-photo-showcase',
    title: projectTitle,
    category: 'Google Drive & Travel',
    period: String(new Date().getFullYear()),
    role: 'Connected Google Drive Showcase',
    description:
      'Live photo showcase imported directly from your Google Drive account and shared travel albums—synchronized across your interactive Project Slide and Visual Exhibition.',
    achievements: [
      `Imported ${drivePhotos.length} verified photo(s) from Google Drive into the interactive Project Slide`,
      'Automatically paired captions, lightbox inspection, and responsive slide transitions',
    ],
    stack: ['Google Drive', 'Travel & Documentary', 'Project Slide'],
    liveUrl: '#gallery',
    image: drivePhotos[0],
    slides: drivePhotos,
  };

  const nextProjects = [...profile.projects];
  if (existingDriveProjIndex >= 0) {
    const existing = nextProjects[existingDriveProjIndex];
    const mergedSlides = [...drivePhotos, ...(existing.slides ?? [])].filter(
      (img, index, arr) =>
        arr.findIndex((other) => (other.driveId || other.src) === (img.driveId || img.src)) === index,
    );
    nextProjects[existingDriveProjIndex] = {
      ...existing,
      image: mergedSlides[0],
      slides: mergedSlides,
    };
  } else {
    nextProjects.unshift(driveProject);
  }

  const existingGallery = profile.galleryImages ?? [];
  const existingKeys = new Set(existingGallery.map((img) => img.driveId || img.src));
  const additions = drivePhotos.filter((img) => !existingKeys.has(img.driveId || img.src));

  return {
    ...profile,
    projects: nextProjects,
    galleryImages: [...additions, ...existingGallery],
    backgroundImages: Array.from(
      new Set([...drivePhotos.map((p) => p.src), ...(profile.backgroundImages ?? [])]),
    ),
  };
}
