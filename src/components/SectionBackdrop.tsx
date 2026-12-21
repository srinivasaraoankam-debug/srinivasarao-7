import { useState } from 'react';

interface SectionBackdropProps {
  imageSrc: string;
  opacityClass?: string;
  positionClass?: string;
}

export function SectionBackdrop({
  imageSrc,
  opacityClass = 'opacity-45',
  positionClass = 'object-center',
}: SectionBackdropProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <>
      {!hasError && imageSrc && (
        <img
          src={imageSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${positionClass} ${opacityClass}`}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090B10]/78 via-[#090B10]/68 to-[#090B10]/86"
      />
    </>
  );
}
