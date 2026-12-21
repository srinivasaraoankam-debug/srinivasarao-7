export function isAllowedGooglePhotosHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'photos.app.goo.gl' ||
    host === 'photos.google.com' ||
    host === 'lh3.googleusercontent.com' ||
    host.endsWith('.googleusercontent.com')
  );
}

export function isGooglePhotosShareUrl(rawInput: string): boolean {
  try {
    const url = new URL(rawInput.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    return isAllowedGooglePhotosHost(url.hostname);
  } catch {
    return false;
  }
}

export function toGooglePhotosProxyUrl(imageUrl: string): string {
  return `/api/proxy-image?url=${encodeURIComponent(imageUrl)}`;
}

export function normalizeGoogleUserContentUrl(rawUrl: string, width = 1600): string {
  const cleaned = rawUrl
    .replace(/\\u003d/g, '=')
    .replace(/\\u0026/g, '&')
    .replace(/&amp;/g, '&')
    .trim();

  // Strip existing trailing size directives like =w800-h600 or =s1024 and apply crisp width
  const base = cleaned.replace(/=[whs]\d+[^"'\s\\)]*$/i, '');
  return `${base}=w${width}`;
}

export function extractGooglePhotosUrlsFromHtml(html: string, maxPhotos = 24): string[] {
  const found = new Set<string>();

  // 1. Check og:image / twitter:image meta tags first (primary shared photo)
  const metaRegex =
    /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["'](https:\/\/lh3\.googleusercontent\.com\/[^"']+)["']/gi;
  let metaMatch: RegExpExecArray | null;
  while ((metaMatch = metaRegex.exec(html)) !== null) {
    if (metaMatch[1]) {
      found.add(normalizeGoogleUserContentUrl(metaMatch[1]));
    }
  }

  // Also handle content before property attribute ordering
  const metaReverseRegex =
    /<meta[^>]+content=["'](https:\/\/lh3\.googleusercontent\.com\/[^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/gi;
  while ((metaMatch = metaReverseRegex.exec(html)) !== null) {
    if (metaMatch[1]) {
      found.add(normalizeGoogleUserContentUrl(metaMatch[1]));
    }
  }

  // 2. Extract album / shared photo URLs embedded in Google Photos payload
  const contentRegex =
    /https:\/\/lh3\.googleusercontent\.com\/(?:pw\/|a\/)?[a-zA-Z0-9_-]{20,}(?:=[^"'\s\\<>,\]]*)?/g;
  let match: RegExpExecArray | null;
  while ((match = contentRegex.exec(html)) !== null) {
    const candidate = match[0];
    // Skip tiny UI icons / profile avatars (=s32, =s64, =w36, etc.)
    if (/=(?:s|w)(?:16|24|32|36|40|48|64|72|96)\b/i.test(candidate)) {
      continue;
    }
    if (candidate.includes('/a/')) {
      continue;
    }
    found.add(normalizeGoogleUserContentUrl(candidate));
    if (found.size >= maxPhotos) break;
  }

  return Array.from(found).slice(0, maxPhotos);
}
