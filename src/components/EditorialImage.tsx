import { useState } from 'react';
import { Maximize2, ImageOff } from 'lucide-react';
import type { PortfolioImage } from '../types/portfolio';

interface EditorialImageProps {
  image: PortfolioImage;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  onExpand?: (image: PortfolioImage) => void;
}

export function EditorialImage({
  image,
  className = '',
  imgClassName = '',
  priority = false,
  onExpand,
}: EditorialImageProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <figure
      className={`group relative flex flex-col overflow-hidden rounded-lg border border-white/15 bg-zinc-950/75 backdrop-blur-md ${className}`}
    >
      <div className="relative flex-1 overflow-hidden bg-zinc-900">
        {hasError ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 bg-zinc-900/90 p-6 text-center text-zinc-400">
            <ImageOff className="h-5 w-5 text-zinc-500" aria-hidden="true" />
            <span className="text-xs font-medium text-zinc-300">{image.caption}</span>
          </div>
        ) : (
          <img
            src={image.src}
            alt={image.alt}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            onError={() => setHasError(true)}
            className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015] ${imgClassName}`}
          />
        )}

        {onExpand && !hasError && (
          <button
            type="button"
            onClick={() => onExpand(image)}
            aria-label={`View full size: ${image.caption}`}
            className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-zinc-950/80 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 hover:bg-zinc-900 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-amber-300 group-hover:opacity-100 cursor-pointer"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <figcaption className="flex items-center justify-between gap-3 border-t border-white/10 bg-zinc-950/85 px-4 py-2.5 text-xs text-zinc-300">
        <span className="truncate">{image.caption}</span>
        {onExpand && !hasError && (
          <button
            type="button"
            onClick={() => onExpand(image)}
            className="shrink-0 whitespace-nowrap text-xs font-medium text-amber-300 underline-offset-4 hover:text-amber-200 hover:underline focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
          >
            Inspect
          </button>
        )}
      </figcaption>
    </figure>
  );
}
