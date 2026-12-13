import { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  aspectClass?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

export function EditorialImage({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  imgClassName = '',
  priority = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#F3ECE2] via-[#E8D8CC] to-[#DFCBB9] flex items-center justify-center ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="text-center px-6 space-y-2">
          <Sparkles className="w-5 h-5 mx-auto text-[#A6844C] opacity-70" strokeWidth={1.25} />
          <p className="font-serif text-base text-[#4A4540]">{alt}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#EDE5DA] ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${imgClassName}`}
      />
    </div>
  );
}
