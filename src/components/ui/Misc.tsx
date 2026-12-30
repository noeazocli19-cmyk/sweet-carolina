import type { ReactNode } from 'react';
import { PackageOpen } from 'lucide-react';
import { cn } from '@/lib/format';

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('card-surface flex flex-col items-center justify-center px-6 py-16 text-center', className)}>
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-rose-powder/30 bg-rose-powder/5 text-rose-powder">{icon ?? <PackageOpen className="h-7 w-7" strokeWidth={1.4} />}</div>
      <h3 className="font-display text-2xl text-cream">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-cream/60">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, description, align = 'center', tone = 'rose', className }: { eyebrow?: string; title: string; description?: string; align?: 'left' | 'center'; tone?: 'rose' | 'gold' | 'cream'; className?: string }) {
  return (
    <div className={cn(align === 'center' && 'mx-auto text-center', 'max-w-3xl', className)}>
      {eyebrow && <p className={cn('mb-4', tone === 'gold' ? 'eyebrow-gold' : 'eyebrow', tone === 'cream' && '!text-cream/70')}>{eyebrow}</p>}
      <h2 className={cn('font-display text-3xl leading-[1.1] text-balance sm:text-4xl lg:text-5xl', tone === 'cream' ? 'text-cream' : 'text-champagne')}>{title}</h2>
      {description && <p className={cn('mt-5 text-[15px] leading-relaxed sm:text-base', tone === 'gold' ? 'text-cream/70' : 'text-cream/65')}>{description}</p>}
      <div className={cn('mx-auto mt-6 hairline w-24', align === 'left' && 'ml-0')} />
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <div className={cn('h-6 w-6 animate-spin rounded-full border-2 border-rose-powder/30 border-t-rose-powder', className)} aria-label="Chargement" role="status" />;
}

export function PageLoader({ label = 'Chargement' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <Spinner className="h-10 w-10" />
      <p className="text-[11px] uppercase tracking-luxe text-cream/50">{label}…</p>
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card-surface mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
      <p className="font-display text-2xl text-cream">Une erreur est survenue</p>
      <p className="mt-2 text-sm text-cream/60">{message}</p>
      {onRetry && <button onClick={onRetry} className="btn btn-outline btn-sm mt-6">Réessayer</button>}
    </div>
  );
}
