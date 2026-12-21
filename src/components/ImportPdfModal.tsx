import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Download,
  FileText,
  FolderHeart,
  Image as ImageIcon,
  Loader2,
  LogOut,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_BACKGROUND_IMAGES, PHOTO_CATALOG } from '../data/defaultPortfolio';
import type { PortfolioImage, PortfolioProfile } from '../types/portfolio';
import {
  clearDriveAccessToken,
  initDriveAuth,
  signInWithGoogleDrive,
  signOutGoogleDrive,
} from '../utils/googleAuth';
import {
  DriveUnauthorizedError,
  fetchDriveThumbnailBlobUrl,
  importDrivePhotoAsPortfolioImage,
  listDriveFolders,
  listDrivePhotos,
  type DriveFolder,
  type DriveImageFile,
} from '../utils/googleDriveApi';
import {
  applyDrivePhotosAcrossPortfolio,
  attachDrivePhotosToProjectSlides,
  parseShareLinkEntries,
} from '../utils/googleDriveLinks';
import { ensureProjectImages } from '../utils/projectSlides';

export type StudioTab = 'drive' | 'photos' | 'pdf';

interface ImportPdfModalProps {
  isOpen: boolean;
  initialTab?: StudioTab;
  onClose: () => void;
  profile: PortfolioProfile;
  onApplyProfile: (updated: PortfolioProfile) => void;
  onResetDefault: () => void;
  onDownloadStatic: () => void;
  isExporting: boolean;
}

export function ImportPdfModal({
  isOpen,
  initialTab = 'drive',
  onClose,
  profile,
  onApplyProfile,
  onResetDefault,
  onDownloadStatic,
  isExporting,
}: ImportPdfModalProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  const [parseSuccess, setParseSuccess] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<
    'hero' | 'about1' | 'about2' | 'project1' | 'backdrop'
  >('hero');

  // Shared Google Photos & Drive links state
  const [driveInput, setDriveInput] = useState('');
  const [driveCategory, setDriveCategory] = useState('Shared Google Photos');
  const [driveNotice, setDriveNotice] = useState('');
  const [driveError, setDriveError] = useState('');
  const [isResolvingLinks, setIsResolvingLinks] = useState(false);

  // Optional Google Drive Best-Photo Picker state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [driveFolders, setDriveFolders] = useState<DriveFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState('');
  const [driveSearch, setDriveSearch] = useState('');
  const [driveFiles, setDriveFiles] = useState<DriveImageFile[]>([]);
  const [thumbUrls, setThumbUrls] = useState<Record<string, string>>({});
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const [isLoadingDriveFiles, setIsLoadingDriveFiles] = useState(false);
  const [isImportingSelected, setIsImportingSelected] = useState(false);
  const [driveApiError, setDriveApiError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (signedInUser, accessToken) => {
        setDriveUser(signedInUser);
        setDriveToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setDriveUser(null);
        setDriveToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, []);

  const loadDriveContent = useCallback(
    async (token: string, queryText: string, folderId: string) => {
      setIsLoadingDriveFiles(true);
      setDriveApiError('');
      try {
        const [folders, files] = await Promise.all([
          driveFolders.length > 0 ? Promise.resolve(driveFolders) : listDriveFolders(token),
          listDrivePhotos(token, {
            query: queryText,
            folderId: folderId || undefined,
          }),
        ]);
        if (driveFolders.length === 0) {
          setDriveFolders(folders);
        }
        setDriveFiles(files);
        setSelectedFileIds([]);

        const entries = await Promise.all(
          files.slice(0, 24).map(async (file) => {
            const url = await fetchDriveThumbnailBlobUrl(token, file);
            return [file.id, url] as const;
          }),
        );

        setThumbUrls((prev) => {
          Object.values(prev).forEach((oldUrl) => {
            if (oldUrl.startsWith('blob:')) URL.revokeObjectURL(oldUrl);
          });
          const next: Record<string, string> = {};
          entries.forEach(([id, url]) => {
            if (url) next[id] = url;
          });
          return next;
        });
      } catch (err) {
        if (err instanceof DriveUnauthorizedError) {
          clearDriveAccessToken();
          setDriveToken(null);
          setNeedsAuth(true);
          setAuthNotice(err.message);
        } else {
          setDriveApiError(
            err instanceof Error ? err.message : 'Unable to load photos from Google Drive.',
          );
        }
      } finally {
        setIsLoadingDriveFiles(false);
      }
    },
    [driveFolders],
  );

  useEffect(() => {
    if (isOpen && activeTab === 'drive' && driveToken && !needsAuth) {
      void loadDriveContent(driveToken, driveSearch, selectedFolderId);
    }
  }, [isOpen, activeTab, driveToken, needsAuth]);

  const parsedShareEntries = useMemo(
    () => parseShareLinkEntries(driveInput, driveCategory),
    [driveInput, driveCategory],
  );

  const combinedCatalog = useMemo(() => {
    const base =
      profile.galleryImages && profile.galleryImages.length > 0
        ? profile.galleryImages
        : PHOTO_CATALOG;
    const map = new Map<string, PortfolioImage>();
    [...base, ...PHOTO_CATALOG].forEach((img) => {
      if (!map.has(img.id)) map.set(img.id, img);
    });
    return Array.from(map.values());
  }, [profile.galleryImages]);

  const activeSharedPhotos = useMemo(
    () =>
      combinedCatalog.filter((img) =>
        Boolean(
          img.driveId ||
            img.originalUrl ||
            img.category === 'Shared Google Photos' ||
            img.category === 'Google Drive',
        ),
      ),
    [combinedCatalog],
  );

  if (!isOpen) return null;

  async function handleGoogleSignIn() {
    setIsSigningIn(true);
    setAuthNotice(null);
    setDriveApiError('');
    try {
      const result = await signInWithGoogleDrive();
      setDriveUser(result.user);
      setDriveToken(result.accessToken);
      setNeedsAuth(false);
      await loadDriveContent(result.accessToken, driveSearch, selectedFolderId);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked. Allow pop-ups and try again.';
      setAuthNotice(msg);
    } finally {
      setIsSigningIn(false);
    }
  }

  async function handleGoogleSignOut() {
    await signOutGoogleDrive();
    setDriveUser(null);
    setDriveToken(null);
    setNeedsAuth(true);
    setDriveFiles([]);
    setDriveFolders([]);
    setSelectedFileIds([]);
  }

  function toggleFileSelection(fileId: string) {
    setSelectedFileIds((prev) =>
      prev.includes(fileId) ? prev.filter((id) => id !== fileId) : [...prev, fileId],
    );
  }

  async function handleImportSelectedBestDrivePhotos() {
    if (!driveToken) return;
    const chosen = driveFiles.filter((f) => selectedFileIds.includes(f.id));
    if (chosen.length === 0) {
      setDriveApiError('Select only the best photos you want to include.');
      return;
    }

    setIsImportingSelected(true);
    setDriveApiError('');
    setDriveNotice('');

    try {
      const importedImages = await Promise.all(
        chosen.map((file) =>
          importDrivePhotoAsPortfolioImage(driveToken, file, driveCategory),
        ),
      );

      const updated = attachDrivePhotosToProjectSlides(
        profile,
        importedImages,
        'Selected Best Photos · Google Drive',
      );

      onApplyProfile(updated);
      setSelectedFileIds([]);
      setDriveNotice(
        `Added ${importedImages.length} hand-picked best photo(s) to your Project Slide and Gallery.`,
      );
    } catch (err) {
      if (err instanceof DriveUnauthorizedError) {
        clearDriveAccessToken();
        setDriveToken(null);
        setNeedsAuth(true);
        setAuthNotice(err.message);
      } else {
        setDriveApiError(
          err instanceof Error ? err.message : 'Failed to import selected Google Drive photos.',
        );
      }
    } finally {
      setIsImportingSelected(false);
    }
  }

  async function handleApplySharedLinks(mode: 'add-shared' | 'shared-only') {
    setDriveError('');
    setDriveNotice('');

    if (parsedShareEntries.length === 0) {
      setDriveError(
        'Paste at least one Google Photos share link (photos.app.goo.gl/...) or Google Drive file link.',
      );
      return;
    }

    setIsResolvingLinks(true);
    try {
      const directPhotos = parsedShareEntries
        .map((e) => e.directImage)
        .filter((img): img is PortfolioImage => Boolean(img));

      const toResolve = parsedShareEntries.filter((e) => e.needsServerResolve);
      let serverResolved: PortfolioImage[] = [];

      if (toResolve.length > 0) {
        const response = await fetch('/api/resolve-shared-photos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entries: toResolve.map((e) => ({
              url: e.url,
              caption: e.caption,
              category: e.category,
            })),
          }),
        });

        const data = (await response.json()) as {
          photos?: PortfolioImage[];
          error?: string;
        };

        if (!response.ok || !data.photos) {
          throw new Error(
            data.error || 'Unable to resolve the shared Google Photos link(s).',
          );
        }
        serverResolved = data.photos;
      }

      const finalPhotos = [...directPhotos, ...serverResolved];
      if (finalPhotos.length === 0) {
        throw new Error('No photos could be resolved from the shared link(s).');
      }

      const updated =
        mode === 'shared-only'
          ? applyDrivePhotosAcrossPortfolio(profile, finalPhotos, 'all')
          : attachDrivePhotosToProjectSlides(
              profile,
              finalPhotos,
              'Shared Google Photos Showcase',
            );

      onApplyProfile(updated);
      setDriveInput('');
      setDriveNotice(
        mode === 'shared-only'
          ? `Now showing ONLY your ${finalPhotos.length} shared photo(s) across Project Slides, Gallery, Hero, and Backdrops.`
          : `Added ${finalPhotos.length} shared photo(s) to your Project Slide and Gallery alongside your best curated photos.`,
      );
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'Unable to import shared Google Photos links.',
      );
    } finally {
      setIsResolvingLinks(false);
    }
  }

  function handleRemoveSharedPhoto(photoId: string) {
    const remainingGallery = (profile.galleryImages ?? PHOTO_CATALOG).filter(
      (img) => img.id !== photoId,
    );
    const removedImg = combinedCatalog.find((img) => img.id === photoId);
    const remainingBgs = (profile.backgroundImages ?? DEFAULT_BACKGROUND_IMAGES).filter(
      (src) => src !== removedImg?.src,
    );
    onApplyProfile({
      ...profile,
      galleryImages: remainingGallery.length > 0 ? remainingGallery : PHOTO_CATALOG,
      backgroundImages: remainingBgs.length > 0 ? remainingBgs : DEFAULT_BACKGROUND_IMAGES,
    });
  }

  async function handlePdfUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setParseError('Please upload a valid PDF file exported from LinkedIn.');
      return;
    }

    setIsParsing(true);
    setParseError('');
    setParseSuccess('');

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            resolve(reader.result);
          } else {
            reject(new Error('Failed to read PDF file.'));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read PDF file.'));
        reader.readAsDataURL(file);
      });

      const response = await fetch('/api/parse-linkedin-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pdfBase64: base64, fileName: file.name }),
      });

      const data = (await response.json()) as {
        profile?: Partial<PortfolioProfile>;
        error?: string;
      };

      if (!response.ok || !data.profile) {
        throw new Error(data.error || 'Unable to extract profile data from this PDF.');
      }

      const extracted = data.profile;
      const hydratedImportedProjects =
        extracted.projects && extracted.projects.length > 0
          ? ensureProjectImages(extracted.projects, combinedCatalog)
          : ensureProjectImages(profile.projects, combinedCatalog);

      const merged: PortfolioProfile = {
        ...profile,
        name: extracted.name || profile.name,
        headline: extracted.headline || profile.headline,
        tagline: extracted.tagline || profile.tagline,
        location: extracted.location || profile.location,
        email: extracted.email || profile.email,
        linkedinUrl: extracted.linkedinUrl || profile.linkedinUrl,
        about:
          extracted.about && extracted.about.length > 0 ? extracted.about : profile.about,
        experience:
          extracted.experience && extracted.experience.length > 0
            ? extracted.experience
            : profile.experience,
        projects: hydratedImportedProjects,
        education:
          extracted.education && extracted.education.length > 0
            ? extracted.education
            : profile.education,
        certifications:
          extracted.certifications && extracted.certifications.length > 0
            ? extracted.certifications
            : profile.certifications,
        skillCategories:
          extracted.skillCategories && extracted.skillCategories.length > 0
            ? extracted.skillCategories
            : profile.skillCategories,
        summaryMetrics: [
          {
            label: 'Focus',
            value:
              extracted.headline?.split('|')[0]?.trim() ||
              profile.summaryMetrics[0]?.value ||
              'Portfolio',
          },
          { label: 'Based In', value: extracted.location || profile.location },
          {
            label: 'Experience',
            value: `${extracted.experience?.length || profile.experience.length} Roles`,
          },
          { label: 'Availability', value: 'Open to Opportunities' },
        ],
      };

      onApplyProfile(merged);
      setParseSuccess(`Imported profile and project slides for ${merged.name} from ${file.name}.`);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'PDF parsing failed.');
    } finally {
      setIsParsing(false);
      event.target.value = '';
    }
  }

  function assignPhoto(image: PortfolioImage) {
    if (selectedSlot === 'hero') {
      onApplyProfile({ ...profile, heroImage: image });
    } else if (selectedSlot === 'about1') {
      const nextAbout = [...profile.aboutImages];
      nextAbout[0] = image;
      onApplyProfile({ ...profile, aboutImages: nextAbout });
    } else if (selectedSlot === 'about2') {
      const nextAbout = [...profile.aboutImages];
      nextAbout[1] = image;
      onApplyProfile({ ...profile, aboutImages: nextAbout });
    } else if (selectedSlot === 'project1') {
      const nextProjects = [...profile.projects];
      if (nextProjects[0]) {
        const existingSlides = nextProjects[0].slides ?? [];
        const deduped = [
          image,
          ...existingSlides.filter(
            (s) => (s.driveId || s.src) !== (image.driveId || image.src),
          ),
        ];
        nextProjects[0] = {
          ...nextProjects[0],
          image,
          slides: deduped,
        };
      }
      onApplyProfile({ ...profile, projects: nextProjects });
    } else {
      const currentBgs = profile.backgroundImages ?? DEFAULT_BACKGROUND_IMAGES;
      const nextBgs = [image.src, ...currentBgs.filter((src) => src !== image.src)];
      onApplyProfile({ ...profile, backgroundImages: nextBgs });
    }
  }

  async function handleCustomImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.readAsDataURL(file);
    });
    if (dataUrl) {
      const customPhoto: PortfolioImage = {
        id: `custom-${Date.now()}`,
        src: dataUrl,
        caption: file.name.replace(/\.[^.]+$/, ''),
        alt: `Personal photograph: ${file.name}`,
        category: 'Uploaded',
      };
      assignPhoto(customPhoto);
    }
    event.target.value = '';
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Google Photos, Drive and Portfolio Studio"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-white/15 bg-zinc-950/95 text-zinc-100 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-white">
              Shared Google Photos &amp; Portfolio Studio
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Add only the Google Photos links you choose to share, hand-pick best Drive photos, or import a LinkedIn PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-3">
          <div className="flex flex-wrap items-center gap-1 rounded-md border border-white/10 bg-zinc-900 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('drive')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'drive'
                  ? 'bg-amber-400 text-zinc-950'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <FolderHeart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Shared Photos &amp; Drive</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('photos')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'photos'
                  ? 'bg-amber-400 text-zinc-950'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Best Photo Slots</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pdf')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'pdf'
                  ? 'bg-amber-400 text-zinc-950'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>LinkedIn PDF</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onResetDefault}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Default</span>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {activeTab === 'drive' && (
            <>
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="drive-links-textarea"
                    className="block text-sm font-semibold text-white"
                  >
                    Paste Only Your Shared Google Photos Links (one per line)
                  </label>
                  <p className="mt-1 text-xs text-zinc-400">
                    Paste <span className="font-mono text-zinc-300">photos.app.goo.gl/...</span>,{' '}
                    <span className="font-mono text-zinc-300">photos.google.com/share/...</span>, or single{' '}
                    <span className="font-mono text-zinc-300">drive.google.com/file/d/.../view</span> links. Optional:{' '}
                    <span className="font-mono text-zinc-300">URL | Caption | Category</span>. Only the photos you share here are added.
                  </p>
                  <textarea
                    id="drive-links-textarea"
                    rows={3}
                    value={driveInput}
                    onChange={(e) => setDriveInput(e.target.value)}
                    placeholder={
                      'https://photos.app.goo.gl/YOUR_SHARED_LINK | Travel Dawn Ridge | Travel & Journeys\nhttps://drive.google.com/file/d/YOUR_BEST_PHOTO_ID/view?usp=sharing | Best Portrait | Shared Google Photos'
                    }
                    className="mt-2.5 w-full rounded-md border border-white/15 bg-zinc-900 px-3.5 py-2.5 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <label htmlFor="drive-default-cat" className="text-xs text-zinc-400">
                      Category
                    </label>
                    <select
                      id="drive-default-cat"
                      value={driveCategory}
                      onChange={(e) => setDriveCategory(e.target.value)}
                      className="rounded-md border border-white/15 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-100 focus:border-amber-400 focus:outline-none"
                    >
                      <option value="Shared Google Photos">Shared Google Photos</option>
                      <option value="Travel & Journeys">Travel &amp; Journeys</option>
                      <option value="Community & Documentary">Community &amp; Documentary</option>
                      <option value="Small Animals">Small Animals</option>
                    </select>
                  </div>

                  <span className="text-xs text-zinc-400 tabular-nums">
                    {parsedShareEntries.length} shared link(s) detected
                  </span>
                </div>

                {driveError && (
                  <div className="rounded-md border border-rose-500/30 bg-rose-950/50 px-4 py-3 text-xs text-rose-200">
                    {driveError}
                  </div>
                )}

                {driveNotice && (
                  <div className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>{driveNotice}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isResolvingLinks}
                    onClick={() => void handleApplySharedLinks('add-shared')}
                    className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-60 cursor-pointer"
                  >
                    {isResolvingLinks ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Add Shared Photos to Project Slide &amp; Gallery</span>
                  </button>

                  <button
                    type="button"
                    disabled={isResolvingLinks}
                    onClick={() => void handleApplySharedLinks('shared-only')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:border-amber-300 hover:text-amber-200 disabled:opacity-60 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>Show ONLY These Shared Photos</span>
                  </button>
                </div>

                {activeSharedPhotos.length > 0 && (
                  <div className="border-t border-white/10 pt-4">
                    <h3 className="text-xs font-semibold text-zinc-300">
                      Shared Photos Currently Linked ({activeSharedPhotos.length})
                    </h3>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {activeSharedPhotos.map((photo) => (
                        <div
                          key={photo.id}
                          className="flex items-center justify-between gap-3 rounded-md border border-white/10 bg-zinc-900/80 p-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <img
                              src={photo.src}
                              alt={photo.alt}
                              referrerPolicy="no-referrer"
                              className="h-12 w-16 shrink-0 rounded object-cover bg-zinc-800"
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-white">
                                {photo.caption}
                              </div>
                              <div className="truncate font-mono text-[11px] text-zinc-400">
                                {photo.category || 'Shared Photo'}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveSharedPhoto(photo.id)}
                            aria-label={`Remove ${photo.caption}`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/10 text-zinc-400 hover:border-rose-400/50 hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-white/12 bg-zinc-900/70 p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Optional: Hand-Pick Best Photos from Google Drive
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      Only the specific best photos you select will be imported—never your entire Drive library.
                    </p>
                  </div>

                  {!needsAuth && driveUser && (
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-zinc-300 truncate max-w-[200px]">
                        {driveUser.email || driveUser.displayName}
                      </span>
                      <button
                        type="button"
                        onClick={handleGoogleSignOut}
                        className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-amber-300 hover:text-white cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  )}
                </div>

                {isCheckingAuth ? (
                  <div className="mt-4 flex items-center gap-2 text-xs text-zinc-400">
                    <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                    <span>Checking Google Drive session...</span>
                  </div>
                ) : needsAuth ? (
                  <div className="mt-4 flex flex-col items-start gap-3 border-t border-white/10 pt-4">
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={isSigningIn}
                      className="gsi-material-button"
                    >
                      <div className="gsi-material-button-content-wrapper">
                        <div className="gsi-material-button-icon">
                          <svg
                            version="1.1"
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 48 48"
                            style={{ display: 'block' }}
                          >
                            <path
                              fill="#EA4335"
                              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                            />
                            <path
                              fill="#4285F4"
                              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                            />
                            <path
                              fill="#34A853"
                              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                            />
                            <path fill="none" d="M0 0h48v48H0z" />
                          </svg>
                        </div>
                        <span className="gsi-material-button-contents">
                          {isSigningIn ? 'Connecting Google Drive...' : 'Sign in with Google'}
                        </span>
                      </div>
                    </button>

                    {authNotice && (
                      <p className="text-xs text-rose-300">{authNotice}</p>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="relative sm:col-span-5">
                        <Search
                          className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400"
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          value={driveSearch}
                          onChange={(e) => setDriveSearch(e.target.value)}
                          placeholder="Filter by travel, best, LinkedIn..."
                          aria-label="Search Google Drive photos"
                          className="w-full rounded-md border border-white/15 bg-zinc-950 py-2 pl-9 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <select
                          aria-label="Filter by Google Drive folder"
                          value={selectedFolderId}
                          onChange={(e) => {
                            const folderId = e.target.value;
                            setSelectedFolderId(folderId);
                            if (driveToken) {
                              void loadDriveContent(driveToken, driveSearch, folderId);
                            }
                          }}
                          className="w-full rounded-md border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                        >
                          <option value="">All Drive Folders</option>
                          {driveFolders.map((folder) => (
                            <option key={folder.id} value={folder.id}>
                              {folder.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex gap-2 sm:col-span-3">
                        <button
                          type="button"
                          onClick={() =>
                            driveToken &&
                            void loadDriveContent(driveToken, driveSearch, selectedFolderId)
                          }
                          disabled={isLoadingDriveFiles}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-white/15 bg-zinc-950 px-3 py-2 text-xs font-medium text-white hover:border-amber-300 cursor-pointer"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${isLoadingDriveFiles ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                          />
                          <span>Search</span>
                        </button>
                      </div>
                    </div>

                    {driveApiError && (
                      <div className="rounded-md border border-rose-500/30 bg-rose-950/50 px-4 py-3 text-xs text-rose-200">
                        {driveApiError}
                      </div>
                    )}

                    {isLoadingDriveFiles ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, idx) => (
                          <div
                            key={idx}
                            className="aspect-[4/3] animate-pulse rounded-md border border-white/10 bg-zinc-800/60"
                          />
                        ))}
                      </div>
                    ) : driveFiles.length === 0 ? (
                      <div className="rounded-md border border-white/10 bg-zinc-950/60 px-4 py-6 text-center text-xs text-zinc-400">
                        No image files matched this folder or search in your Google Drive.
                      </div>
                    ) : (
                      <>
                        <div className="grid max-h-60 grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-4">
                          {driveFiles.map((file) => {
                            const isSelected = selectedFileIds.includes(file.id);
                            const thumb = thumbUrls[file.id];
                            return (
                              <button
                                key={file.id}
                                type="button"
                                onClick={() => toggleFileSelection(file.id)}
                                aria-pressed={isSelected}
                                className={`group relative overflow-hidden rounded-md border text-left transition-all cursor-pointer ${
                                  isSelected
                                    ? 'border-amber-400 ring-2 ring-amber-400/40'
                                    : 'border-white/12 hover:border-white/35'
                                }`}
                              >
                                <div className="aspect-[4/3] bg-zinc-950">
                                  {thumb ? (
                                    <img
                                      src={thumb}
                                      alt={file.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full items-center justify-center text-[11px] text-zinc-500">
                                      Image
                                    </div>
                                  )}
                                </div>
                                {isSelected && (
                                  <span className="absolute right-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-zinc-950">
                                    <Check className="h-3 w-3" />
                                  </span>
                                )}
                                <div className="truncate bg-zinc-950 px-2 py-1 text-[11px] text-zinc-300">
                                  {file.name}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                          <span className="text-xs text-zinc-400 tabular-nums">
                            {selectedFileIds.length} best photo(s) selected
                          </span>
                          <button
                            type="button"
                            disabled={isImportingSelected || selectedFileIds.length === 0}
                            onClick={() => void handleImportSelectedBestDrivePhotos()}
                            className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                          >
                            {isImportingSelected ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            <span>Add Selected Best Photos Only</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'photos' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 rounded-md border border-white/10 bg-zinc-900 p-1">
                  {[
                    { id: 'hero', label: 'Hero Photo' },
                    { id: 'project1', label: 'Project Slide 1' },
                    { id: 'about1', label: 'About Photo 1' },
                    { id: 'about2', label: 'About Photo 2' },
                    { id: 'backdrop', label: 'Hero Backdrop' },
                  ].map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() =>
                        setSelectedSlot(
                          slot.id as 'hero' | 'about1' | 'about2' | 'project1' | 'backdrop',
                        )
                      }
                      className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                        selectedSlot === slot.id
                          ? 'bg-amber-400 text-zinc-950'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-amber-300 hover:text-white">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upload Local Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCustomImageUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {combinedCatalog.map((photo) => {
                  const isActive =
                    (selectedSlot === 'hero' && profile.heroImage.id === photo.id) ||
                    (selectedSlot === 'project1' &&
                      profile.projects[0]?.image?.id === photo.id) ||
                    (selectedSlot === 'about1' && profile.aboutImages[0]?.id === photo.id) ||
                    (selectedSlot === 'about2' && profile.aboutImages[1]?.id === photo.id) ||
                    (selectedSlot === 'backdrop' &&
                      profile.backgroundImages?.[0] === photo.src);

                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => assignPhoto(photo)}
                      className={`group overflow-hidden rounded-md border text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'border-amber-400 ring-2 ring-amber-400/30'
                          : 'border-white/12 hover:border-white/35'
                      }`}
                    >
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        referrerPolicy="no-referrer"
                        className="aspect-[4/3] w-full object-cover bg-zinc-900"
                      />
                      <div className="truncate bg-zinc-900 px-2 py-1.5 text-[11px] text-zinc-300">
                        {photo.caption}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'pdf' && (
            <div className="space-y-5">
              <label
                htmlFor="linkedin-pdf-input"
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-white/20 bg-zinc-900/70 px-6 py-10 text-center transition-colors hover:border-amber-300"
              >
                {isParsing ? (
                  <>
                    <Loader2 className="h-7 w-7 animate-spin text-amber-300" />
                    <span className="mt-3 text-sm font-medium text-white">
                      Extracting LinkedIn profile structure...
                    </span>
                    <span className="mt-1 text-xs text-zinc-400">
                      Reading experience, projects, education, and skills
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="h-7 w-7 text-zinc-400" />
                    <span className="mt-3 text-sm font-medium text-white">
                      Drop your LinkedIn Profile PDF or click to browse
                    </span>
                    <span className="mt-1 text-xs text-zinc-400">
                      On LinkedIn, open your profile and select More → Save to PDF
                    </span>
                  </>
                )}
                <input
                  id="linkedin-pdf-input"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handlePdfUpload}
                  disabled={isParsing}
                  className="sr-only"
                />
              </label>

              {parseError && (
                <div className="rounded-md border border-rose-500/30 bg-rose-950/50 px-4 py-3 text-xs text-rose-200">
                  {parseError}
                </div>
              )}

              {parseSuccess && (
                <div className="rounded-md border border-emerald-500/30 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
                  {parseSuccess}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                <div className="text-xs text-zinc-400">
                  Export a pure HTML, CSS, and JavaScript single-file site with embedded photos.
                </div>
                <button
                  type="button"
                  onClick={onDownloadStatic}
                  disabled={isExporting}
                  className="inline-flex items-center gap-2 rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 whitespace-nowrap hover:bg-amber-300 disabled:opacity-60 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isExporting ? 'Generating HTML...' : 'Download Static index.html'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
