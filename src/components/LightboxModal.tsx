import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { PortfolioImage } from '../types/portfolio';

interface LightboxModalProps {
  image: PortfolioImage | null;
  onClose: () => void;
}

export function LightboxModal({ image, onClose }: LightboxModalProps) {
  useEffect(() => {
    if (!image) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.caption}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-8 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close image viewer"
        className="fixed right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/20 bg-zinc-900/90 text-white transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-white"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] max-w-5xl overflow-hidden rounded-lg border border-white/15 bg-zinc-900 shadow-2xl"
      >
        <img
          src={image.src}
          alt={image.alt}
          referrerPolicy="no-referrer"
          className="max-h-[78vh] w-auto max-w-full object-contain"
        />
        <div className="border-t border-white/10 bg-zinc-950 px-5 py-3 text-sm text-zinc-200">
          {image.caption}
        </div>
      </div>
    </div>
  );
}
