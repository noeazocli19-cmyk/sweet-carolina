import { Star } from 'lucide-react';
import { cn } from '@/lib/format';

export function Rating({ value, count, size = 'h-3.5 w-3.5', className, showValue }: { value: number; count?: number; size?: string; className?: string; showValue?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)} aria-label={`Note ${value.toFixed(1)} sur 5${count ? ` (${count} avis)` : ''}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(size, i <= Math.round(value) ? 'fill-gold text-gold' : 'text-cream/25')} strokeWidth={1.5} />
      ))}
      {showValue && <span className="ml-1 text-xs text-cream/60 tabular">{value.toFixed(1)}</span>}
      {count != null && <span className="text-xs text-cream/50">({count})</span>}
    </span>
  );
}

export function RatingInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Votre note">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} onClick={() => onChange(i)} className="p-0.5 transition-transform hover:scale-110">
          <Star className={cn('h-6 w-6', i <= value ? 'fill-gold text-gold' : 'text-cream/30')} />
        </button>
      ))}
    </div>
  );
}
