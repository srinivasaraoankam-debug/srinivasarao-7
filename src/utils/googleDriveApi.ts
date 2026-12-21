import type { PortfolioImage } from '../types/portfolio';

export interface DriveImageFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  webViewLink?: string;
  createdTime?: string;
  description?: string;
  parents?: string[];
}

export interface DriveFolder {
  id: string;
  name: string;
}

export class DriveUnauthorizedError extends Error {
  constructor(message = 'Your Google Drive session has expired. Please sign in again.') {
    super(message);
    this.name = 'DriveUnauthorizedError';
  }
}

export async function listDriveFolders(accessToken: string): Promise<DriveFolder[]> {
  const params = new URLSearchParams({
    q: "mimeType = 'application/vnd.google-apps.folder' and trashed = false",
    fields: 'files(id, name)',
    orderBy: 'modifiedTime desc',
    pageSize: '30',
  });

  const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401) {
    throw new DriveUnauthorizedError();
  }
  if (!response.ok) {
    throw new Error(`Unable to load Google Drive folders (${response.status}).`);
  }

  const data = (await response.json()) as { files?: DriveFolder[] };
  return data.files ?? [];
}

export async function listDrivePhotos(
  accessToken: string,
  options: { query?: string; folderId?: string; pageSize?: number } = {},
): Promise<DriveImageFile[]> {
  const clauses: string[] = ["mimeType contains 'image/'", 'trashed = false'];

  if (options.folderId && /^[a-zA-Z0-9_-]+$/.test(options.folderId)) {
    clauses.push(`'${options.folderId}' in parents`);
  }

  const trimmedQuery = options.query?.trim();
  if (trimmedQuery) {
    const safeQuery = trimmedQuery.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    clauses.push(`(name contains '${safeQuery}' or fullText contains '${safeQuery}')`);
  }

  const params = new URLSearchParams({
    q: clauses.join(' and '),
    fields: 'files(id, name, mimeType, thumbnailLink, webViewLink, createdTime, description, parents)',
    orderBy: 'modifiedTime desc',
    pageSize: String(options.pageSize ?? 40),
  });

  const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401) {
    throw new DriveUnauthorizedError();
  }
  if (!response.ok) {
    throw new Error(`Unable to fetch Google Drive photos (${response.status}).`);
  }

  const data = (await response.json()) as { files?: DriveImageFile[] };
  return data.files ?? [];
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode image.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to encode image.'));
    reader.readAsDataURL(blob);
  });
}

export async function fetchDriveThumbnailBlobUrl(
  accessToken: string,
  file: DriveImageFile,
): Promise<string | null> {
  const targetUrl = file.thumbnailLink
    ? file.thumbnailLink.replace(/=s\d+$/, '=s640')
    : `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`;

  try {
    const res = await fetch(targetUrl, {
      headers: file.thumbnailLink ? undefined : { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      const mediaRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (!mediaRes.ok) return null;
      const mediaBlob = await mediaRes.blob();
      return URL.createObjectURL(mediaBlob);
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function importDrivePhotoAsPortfolioImage(
  accessToken: string,
  file: DriveImageFile,
  category = 'Google Drive',
): Promise<PortfolioImage> {
  const mediaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (mediaRes.status === 401) {
    throw new DriveUnauthorizedError();
  }

  let dataUrl = '';
  if (mediaRes.ok) {
    const blob = await mediaRes.blob();
    dataUrl = await blobToDataUrl(blob);
  } else if (file.thumbnailLink) {
    const thumbRes = await fetch(file.thumbnailLink.replace(/=s\d+$/, '=s1600'));
    if (thumbRes.ok) {
      dataUrl = await blobToDataUrl(await thumbRes.blob());
    }
  }

  if (!dataUrl) {
    throw new Error(`Could not download "${file.name}" from Google Drive.`);
  }

  const cleanCaption = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();

  return {
    id: `drive-${file.id}`,
    src: dataUrl,
    caption: cleanCaption || 'Google Drive Photo',
    alt: file.description || `${cleanCaption || 'Google Drive'} photograph`,
    category,
    driveId: file.id,
    originalUrl: file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`,
  };
}
