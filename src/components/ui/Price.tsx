import type { ReactNode } from 'react';
import { cn, formatFCFA } from '@/lib/format';

export function Price({ value, compare, className, size = 'md' }: { value: number | null; compare?: number | null; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  if (value == null) {
    return <span className={cn('text-[11px] uppercase tracking-wide-luxe text-gold', className)}>Prix sur demande</span>;
  }
  return (
    <span className={cn('inline-flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular', className)}>
      <span className={cn('font-display text-cream', size === 'sm' && 'text-xl', size === 'md' && 'text-2xl', size === 'lg' && 'text-4xl')}>{formatFCFA(value)}</span>
      {compare != null && compare > value && (
        <span className="text-sm text-cream/40 line-through decoration-rose-powder/60">{formatFCFA(compare)}</span>
      )}
    </span>
  );
}

export function IllustrationTag({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-cream/45', className)} title="Visuel d'illustration, non photographie du produit">
      <span className="h-1 w-1 rounded-full bg-gold/70" />
      {children ?? 'Visuel d\'illustration'}
    </span>
  );
}
