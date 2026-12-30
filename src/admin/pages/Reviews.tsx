import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useApi } from '@/hooks/useFetch';
import { useToast } from '@/hooks/useToast';
import { useSEO } from '@/lib/seo';
import { api } from '@/lib/api';
import { cn, formatDate } from '@/lib/format';
import { Panel, AButton, ConfirmButton, StatusBadge, STATUS_TONE } from '../ui';
import { Rating } from '@/components/ui/Rating';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';
import type { ReviewDTO } from '@shared/types';

interface ReviewRow extends ReviewDTO { product: { name: string; reference: string; slug: string } }

export function ReviewsPage() {
  useSEO('Administration — Avis');
  const [status, setStatus] = useState<'PENDING' | 'APPROVED' | 'ALL'>('PENDING');
  const { data, loading, error, refetch } = useApi<ReviewRow[]>(`/api/admin/reviews${status !== 'ALL' ? `?status=${status}` : ''}`);
  const toast = useToast();
  const set = async (id: string, s: 'APPROVED' | 'REJECTED') => {
    await api.patch(`/api/admin/reviews/${id}`, { status: s });
    toast.success(s === 'APPROVED' ? 'Avis publié' : 'Avis rejeté');
    refetch();
  };
  const rows = data ?? [];
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow mb-2">Modération</p>
        <h1 className="font-display text-3xl text-champagne sm:text-4xl">Avis clients</h1>
        <p className="mt-1 text-sm text-cream/50">Seuls les avis approuvés sont publiés sur les fiches produits.</p>
      </header>
      <div className="flex gap-1">
        {(['PENDING', 'APPROVED', 'ALL'] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={cn('rounded-full px-3.5 py-1.5 text-xs transition-colors', status === s ? 'bg-rose-powder text-noir' : 'text-cream/60 hover:text-cream')}>{s === 'ALL' ? 'Tous' : s === 'PENDING' ? 'En attente' : 'Approuvés'}</button>
        ))}
      </div>
      {loading && !data ? <PageLoader /> : error ? <ErrorBlock message={error} onRetry={refetch} /> : rows.length === 0 ? (
        <Panel><p className="text-sm text-cream/50">Aucun avis dans cette catégorie.</p></Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((r) => (
            <Panel key={r.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-cream">{r.authorName}</p>
                  <p className="text-xs text-cream/45">{r.product.name} · {r.product.reference} · {formatDate(r.createdAt)}</p>
                </div>
                <StatusBadge value={r.status} map={{ PENDING: 'En attente', APPROVED: 'Publié', REJECTED: 'Rejeté' }} tone={STATUS_TONE} />
              </div>
              <Rating value={r.rating} className="mt-3" />
              <p className="mt-2 text-sm leading-relaxed text-cream/75">{r.comment}</p>
              <div className="mt-4 flex gap-2">
                {r.status !== 'APPROVED' && <AButton size="sm" onClick={() => void set(r.id, 'APPROVED')}><Check className="h-3.5 w-3.5" /> Approuver</AButton>}
                {r.status !== 'REJECTED' && <AButton size="sm" variant="outline" onClick={() => void set(r.id, 'REJECTED')}><X className="h-3.5 w-3.5" /> Rejeter</AButton>}
                <ConfirmButton onConfirm={async () => { await api.del(`/api/admin/reviews/${r.id}`); refetch(); }}>Supprimer</ConfirmButton>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
