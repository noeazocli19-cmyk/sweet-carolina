import { useState, type ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/format';

/** Image chargée en différé avec fondu d'apparition et squelette. */
export function LazyImage({ src, alt, className, imgClassName, priority, sizes, ...rest }: { src: string; alt: string; className?: string; imgClassName?: string; priority?: boolean; sizes?: string } & ImgHTMLAttributes<HTMLImageElement>) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className={cn('relative overflow-hidden bg-noir-2', className)}>
      {!loaded && !failed && <div className="absolute inset-0 skeleton" aria-hidden="true" />}
      {failed ? (
        <div className="absolute inset-0 flex items-center justify-center bg-noir-2 text-[10px] uppercase tracking-widest text-cream/30">Image indisponible</div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
          sizes={sizes}
          onLoad={(e) => {
            setLoaded(true);
            rest.onLoad?.(e);
          }}
          onError={() => setFailed(true)}
          className={cn('h-full w-full object-cover transition-[opacity,transform] duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)]', loaded ? 'opacity-100' : 'opacity-0', imgClassName)}
        />
      )}
    </div>
  );
}
