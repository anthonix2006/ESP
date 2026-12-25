import { useState } from 'react';
import { Compass } from 'lucide-react';

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function MediaImage({ src, alt, className = '', fallbackTitle }: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFEDE7] text-[#525C65] p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Compass className="w-7 h-7 stroke-[1.5] text-[#1C5D4E] mb-2" />
        {fallbackTitle && (
          <span className="text-sm font-medium text-center text-[#14191D]">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
