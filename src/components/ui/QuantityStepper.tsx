import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/format';

export function QuantityStepper({ value, onChange, min = 1, max = 99, size = 'md', className }: { value: number; onChange: (v: number) => void; min?: number; max?: number; size?: 'sm' | 'md'; className?: string }) {
  const dim = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm';
  const clamp = (v: number) => Math.max(min, Math.min(max, Math.floor(v) || min));
  return (
    <div className={cn('inline-flex items-center border border-cream/15 bg-white/[0.03]', className)}>
      <button type="button" onClick={() => onChange(clamp(value - 1))} disabled={value <= min} className={cn('flex items-center justify-center text-cream/70 transition-colors hover:text-rose-powder disabled:opacity-30', dim)} aria-label="Réduire la quantité">
        <Minus className="h-3.5 w-3.5" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        aria-label="Quantité"
        className={cn('h-8 w-10 bg-transparent text-center text-sm tabular text-cream outline-none sm:h-10 sm:w-12', size === 'sm' && 'h-8')}
      />
      <button type="button" onClick={() => onChange(clamp(value + 1))} disabled={value >= max} className={cn('flex items-center justify-center text-cream/70 transition-colors hover:text-rose-powder disabled:opacity-30', dim)} aria-label="Augmenter la quantité">
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
