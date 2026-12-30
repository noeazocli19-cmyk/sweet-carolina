import { useState, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes, type ButtonHTMLAttributes } from 'react';
import { X, Upload, Loader2, ImagePlus, Trash2, Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/format';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { useApi } from '@/hooks/useFetch';

// ─── Champs de formulaire ────────────────────────────────────────────────────
export function Field({ label, hint, error, children, className, required }: { label: string; hint?: string; error?: string | string[]; children: ReactNode; className?: string; required?: boolean }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-cream/60">
        {label}{required && <span className="text-rose-powder"> *</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-cream/40">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-300">{Array.isArray(error) ? error[0] : error}</span>}
    </label>
  );
}

const inputCls = 'w-full rounded-md border bg-white/[0.04] px-3.5 py-2.5 text-sm text-cream placeholder:text-cream/30 outline-none transition-colors focus:border-rose-powder/70 focus:bg-white/[0.06]';

export function Input({ className, invalid, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input className={cn(inputCls, invalid ? 'border-red-400/60' : 'border-white/10', className)} {...rest} />;
}
export function Textarea({ className, invalid, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea className={cn(inputCls, 'min-h-[110px] resize-y', invalid ? 'border-red-400/60' : 'border-white/10', className)} {...rest} />;
}
export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputCls, 'cursor-pointer appearance-none bg-[right_0.9rem_center_no-repeat] pr-9 [&>option]:bg-noir-2', className)} style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23E8A6B5' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")` }} {...rest} />
  );
}
export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-start justify-between gap-4 rounded-md border border-white/10 px-4 py-3 text-left transition-colors hover:border-white/20">
      <span>
        <span className="block text-sm text-cream">{label}</span>
        {description && <span className="block text-xs text-cream/45">{description}</span>}
      </span>
      <span className={cn('relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors duration-300', checked ? 'bg-rose-powder' : 'bg-white/15')}>
        <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-noir transition-transform duration-300', checked ? 'translate-x-[18px]' : 'translate-x-0.5')} />
      </span>
    </button>
  );
}

// ─── Boutons ────────────────────────────────────────────────────────────────
export function AButton({ variant = 'primary', size = 'md', loading, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost' | 'danger'; size?: 'sm' | 'md'; loading?: boolean }) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer';
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2.5 text-sm' };
  const variants = {
    primary: 'bg-rose-powder text-noir hover:bg-rose-champagne',
    outline: 'border border-white/15 text-cream hover:border-rose-powder/60 hover:text-rose-powder',
    ghost: 'text-cream/70 hover:text-rose-powder',
    danger: 'border border-red-400/40 text-red-300 hover:bg-red-400/10',
  };
  return (
    <button className={cn(base, sizes[size], variants[variant], className)} disabled={rest.disabled || loading} {...rest}>
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function ConfirmButton({ onConfirm, confirmLabel = 'Confirmer', children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { onConfirm: () => Promise<void> | void; confirmLabel?: string }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  return armed ? (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <AButton size="sm" variant="danger" loading={busy} onClick={async () => { setBusy(true); await onConfirm(); setBusy(false); setArmed(false); }}>{confirmLabel}</AButton>
      <AButton size="sm" variant="ghost" onClick={() => setArmed(false)}><X className="h-3.5 w-3.5" /></AButton>
    </span>
  ) : (
    <button type="button" {...rest} className={cn('inline-flex items-center gap-1.5 text-xs text-cream/55 transition-colors hover:text-red-300 cursor-pointer', className)} onClick={() => setArmed(true)}>
      <Trash2 className="h-3.5 w-3.5" />{children}
    </button>
  );
}

// ─── Badges & statistiques ──────────────────────────────────────────────────
export function StatusBadge({ value, map, tone }: { value: string; map: Record<string, string>; tone?: Record<string, string> }) {
  const t = tone?.[value] ?? 'bg-white/10 text-cream/70';
  return <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider', t)}>{map[value] ?? value}</span>;
}
export const STATUS_TONE: Record<string, string> = {
  PENDING: 'bg-gold/15 text-gold-soft',
  CONFIRMED: 'bg-rose-powder/15 text-rose-powder',
  SHIPPED: 'bg-sky-400/15 text-sky-300',
  DELIVERED: 'bg-emerald-400/15 text-emerald-300',
  CANCELLED: 'bg-red-400/15 text-red-300',
  PAID: 'bg-emerald-400/15 text-emerald-300',
  UNPAID: 'bg-gold/15 text-gold-soft',
  REFUNDED: 'bg-red-400/15 text-red-300',
  APPROVED: 'bg-emerald-400/15 text-emerald-300',
  REJECTED: 'bg-red-400/15 text-red-300',
};

export function StatCard({ label, value, sub, icon, accent = 'rose' }: { label: string; value: ReactNode; sub?: string; icon: ReactNode; accent?: 'rose' | 'gold' | 'cream' | 'green' }) {
  const colors = { rose: 'text-rose-powder', gold: 'text-gold', cream: 'text-cream/70', green: 'text-emerald-300' }[accent];
  return (
    <div className="card-surface p-5">
      <div className="flex items-start justify-between">
        <p className="text-[11px] uppercase tracking-widest text-cream/50">{label}</p>
        <span className={colors}>{icon}</span>
      </div>
      <p className={cn('mt-3 font-display text-3xl tabular', 'text-cream')}>{value}</p>
      {sub && <p className="mt-1 text-xs text-cream/45">{sub}</p>}
    </div>
  );
}

// ─── Panneau / modale ───────────────────────────────────────────────────────
export function Panel({ title, description, actions, children, className, id }: { title?: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn('card-surface', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] px-5 py-4 sm:px-6">
          <div>
            {title && <h2 className="font-display text-xl text-cream sm:text-2xl">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-cream/50">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </header>
      )}
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-noir/80 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className={cn('card-surface max-h-[92vh] w-full overflow-y-auto', wide ? 'max-w-3xl' : 'max-w-lg')} onClick={(e) => e.stopPropagation()}>
            <header className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <h2 className="font-display text-xl text-cream">{title}</h2>
              <button onClick={onClose} className="text-cream/50 hover:text-cream" aria-label="Fermer"><X className="h-5 w-5" /></button>
            </header>
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Sélecteur d'images (téléversement + médiathèque) ───────────────────────
export function ImagePicker({ value, onChange, multiple, label = 'Images' }: { value: string[]; onChange: (urls: string[]) => void; multiple?: boolean; label?: string }) {
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const { data: library, refetch } = useApi<string[]>(pickerOpen ? '/api/admin/uploads' : null);
  const { data: settings } = useApi<{ brand: { logo: string } }>('/api/settings', []);
  void settings;
  const files = async (list: FileList | null) => {
    if (!list?.length) return;
    setUploading(true);
    try {
      const urls = await api.upload(Array.from(list));
      onChange(multiple ? [...value, ...urls].slice(0, 10) : [urls[0]]);
      refetch();
      toast.success('Image téléversée');
    } catch (e) {
      toast.error('Téléversement impossible', e instanceof ApiError ? e.message : undefined);
    } finally {
      setUploading(false);
    }
  };
  return (
    <div>
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-cream/60">{label}</span>
      <div className="flex flex-wrap gap-3">
        {value.map((url, i) => (
          <div key={url + i} className="group relative h-24 w-24 overflow-hidden rounded-md border border-white/10">
            <img src={url} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute right-1 top-1 rounded-full bg-noir/70 p-1 text-cream/80 opacity-0 transition-opacity group-hover:opacity-100" aria-label="Retirer l'image"><X className="h-3.5 w-3.5" /></button>
            {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-rose-powder px-1.5 py-0.5 text-[9px] font-semibold uppercase text-noir">Principale</span>}
          </div>
        ))}
        <label className={cn('flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-white/20 text-cream/50 transition-colors hover:border-rose-powder hover:text-rose-powder', uploading && 'pointer-events-none opacity-50')}>
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
          <span className="text-[10px]">Téléverser</span>
          <input type="file" accept="image/*" multiple={multiple} className="sr-only" onChange={(e) => { void files(e.target.files); e.target.value = ''; }} />
        </label>
        <button type="button" onClick={() => setPickerOpen(true)} className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-white/20 text-cream/50 transition-colors hover:border-rose-powder hover:text-rose-powder">
          <ImagePlus className="h-5 w-5" /><span className="text-[10px]">Médiathèque</span>
        </button>
      </div>
      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} title="Médiathèque" wide>
        {!library?.length ? (
          <p className="text-sm text-cream/50">Aucune image téléversée pour le moment.</p>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {library.map((url) => (
              <button key={url} type="button" onClick={() => { onChange(multiple ? (value.includes(url) ? value : [...value, url]) : [url]); setPickerOpen(false); }} className={cn('group relative aspect-square overflow-hidden rounded-md border-2', value.includes(url) ? 'border-rose-powder' : 'border-transparent')}>
                <img src={url} alt="" className="h-full w-full object-cover" />
                {value.includes(url) && <span className="absolute right-1 top-1 rounded-full bg-rose-powder p-1 text-noir"><Check className="h-3 w-3" /></span>}
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

// ─── Tableau responsive ─────────────────────────────────────────────────────
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-widest text-cream/45">
            {head.map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.06]">{children}</tbody>
      </table>
    </div>
  );
}

export function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <tr><td colSpan={colSpan} className="px-4 py-12 text-center text-sm text-cream/45">{text}</td></tr>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder ?? 'Rechercher…'} className="max-w-xs" />;
}
