import { useState } from 'react';
import { Utensils } from 'lucide-react';
import { PhotoCropMode } from '../types';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  cropMode?: PhotoCropMode;
  loading?: 'eager' | 'lazy';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  cropMode = 'full',
  loading = 'lazy',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-[#F3ECE0] px-4 text-center text-[#123C2D]/60 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Utensils className="mb-2 h-6 w-6 opacity-70" strokeWidth={1.5} />
        <span className="font-display text-lg font-medium tracking-wide text-[#123C2D]/75">
          DAAM HOUSE
        </span>
      </div>
    );
  }

  // Cropped WhatsApp real kitchen dish photos: isolate the plate without UI labels or timestamps
  if (cropMode !== 'full') {
    const translateClass =
      cropMode === 'single_wa'
        ? '-translate-y-[22%] w-[104%] -left-[2%]'
        : cropMode === 'top_pair'
        ? '-translate-y-[12%] w-[108%] -left-[2.5%]'
        : '-translate-y-[62.5%] w-[108%] -left-[2.5%]';

    return (
      <div className={`relative h-full w-full overflow-hidden bg-[#EDE5D8] ${className}`}>
        <img
          src={src}
          alt={alt}
          loading={loading}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`pointer-events-none absolute top-0 h-auto max-w-none select-none transition-transform duration-500 ${translateClass}`}
        />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
