import { siWhatsapp, siFacebook, siTiktok, siInstagram } from 'simple-icons';
import type { SVGProps } from 'react';
import { cn } from '@/lib/format';

// Icônes officielles des marques (Simple Icons), rendues en SVG inline.
const ICONS = {
  whatsapp: siWhatsapp,
  facebook: siFacebook,
  tiktok: siTiktok,
  instagram: siInstagram,
} as const;
export type BrandName = keyof typeof ICONS;

export function BrandIcon({ name, className, ...rest }: { name: BrandName; className?: string } & SVGProps<SVGSVGElement>) {
  const icon = ICONS[name];
  if (!icon) return null;
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label={icon.title} fill="currentColor" className={cn('h-5 w-5', className)} {...rest}>
      <path d={icon.path} />
    </svg>
  );
}

/** Découvre la plateforme depuis une URL (pour les contenus promotionnels). */
export function platformFromUrl(url: string): BrandName | null {
  const u = url.toLowerCase();
  if (u.includes('whatsapp')) return 'whatsapp';
  if (u.includes('facebook') || u.includes('fb.')) return 'facebook';
  if (u.includes('tiktok')) return 'tiktok';
  if (u.includes('instagram')) return 'instagram';
  return null;
}
