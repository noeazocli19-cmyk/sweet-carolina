import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, Download, Phone, MapPin, CreditCard, StickyNote } from 'lucide-react';
import { useApi } from '@/hooks/useFetch';
import { useToast } from '@/hooks/useToast';
import { useSettings } from '@/hooks/useSettings';
import { useSEO } from '@/lib/seo';
import { api, ApiError, qs } from '@/lib/api';
import { buildOrderMessage } from '@shared/whatsapp';
import { formatFCFA, formatDate, STATUS_LABELS, PAYMENT_LABELS, PAYMENT_STATUS_LABELS, cn } from '@/lib/format';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@shared/constants';
import type { OrderDTO } from '@shared/types';
import { Panel, Table, EmptyRow, SearchInput, Select, AButton, StatusBadge, STATUS_TONE, ConfirmButton, Field, Textarea, Input } from '../ui';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';
import { BrandIcon } from '@/components/ui/BrandIcon';

export function OrdersPage() {
  useSEO('Administration — Commandes');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const status = params.get('statut') ?? '';
  const { data, loading, error, refetch } = useApi<OrderDTO[]>(`/api/admin/orders${qs({ status, q })}`);
  const navigate = useNavigate();
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const o of data ?? []) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [data]);
  const tabs = [{ value: '', label: 'Toutes' }, ...ORDER_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))];
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow mb-2">Ventes</p>
        <h1 className="font-display text-3xl text-champagne sm:text-4xl">Commandes</h1>
      </header>
      <Panel className="overflow-hidden">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1">
            {tabs.map((t) => (
              <button key={t.value} onClick={() => setParams(t.value ? { statut: t.value } : {})} className={cn('rounded-full px-3.5 py-1.5 text-xs transition-colors', status === t.value ? 'bg-rose-powder text-noir' : 'text-cream/60 hover:text-cream')}>
                {t.label}{t.value && <span className="ml-1.5 opacity-60">{counts[t.value] ?? 0}</span>}
              </button>
            ))}
          </div>
          <SearchInput value={q} onChange={setQ} placeholder="Référence, client, téléphone…" />
        </div>
        {loading && !data ? <PageLoader /> : error ? <ErrorBlock message={error} onRetry={refetch} /> : (
          <Table head={['Référence', 'Client', 'Articles', 'Total', 'Paiement', 'Statut', 'Date']}>
            {(data ?? []).length === 0 && <EmptyRow colSpan={7} text="Aucune commande." />}
            {(data ?? []).map((o) => (
              <tr key={o.id} onClick={() => navigate(`/admin/commandes/${o.id}`)} className="cursor-pointer hover:bg-white/[0.03]">
                <td className="px-4 py-3 font-medium text-cream">{o.reference}</td>
                <td className="px-4 py-3"><span className="block text-cream/80">{o.customerName}</span><span className="block text-xs text-cream/45" dir="ltr">{o.customerPhone} · {o.city}</span></td>
                <td className="px-4 py-3 text-xs text-cream/60">{o.items.reduce((n, i) => n + i.quantity, 0)} article(s)<span className="block max-w-[220px] truncate">{o.items.map((i) => i.productName).join(', ')}</span></td>
                <td className="px-4 py-3 tabular text-cream">{formatFCFA(o.total)}{!o.deliveryFeeKnown && <span className="block text-[10px] text-cream/40">hors livraison</span>}</td>
                <td className="px-4 py-3"><StatusBadge value={o.paymentStatus} map={PAYMENT_STATUS_LABELS} tone={STATUS_TONE} /><span className="block text-[10px] text-cream/40">{PAYMENT_LABELS[o.paymentMethod]}</span></td>
                <td className="px-4 py-3"><StatusBadge value={o.status} map={STATUS_LABELS} tone={STATUS_TONE} /></td>
                <td className="px-4 py-3 text-xs text-cream/45">{formatDate(o.createdAt)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  useSEO('Administration — Commande');
  const { data: order, loading, error, refetch } = useApi<OrderDTO & { user?: { email: string } | null }>(`/api/admin/orders/${id}`);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => { if (order?.note != null) setNote(order.note); }, [order?.note]);
  const toast = useToast();
  const { settings, whatsapp } = useSettings();
  const navigate = useNavigate();
  const update = async (patch: Record<string, unknown>) => {
    setSaving(true);
    try {
      await api.patch(`/api/admin/orders/${id}`, patch);
      toast.success('Commande mise à jour');
      refetch();
    } catch (e) {
      toast.error('Mise à jour impossible', e instanceof ApiError ? e.message : undefined);
    } finally {
      setSaving(false);
    }
  };
  if (loading && !order) return <PageLoader />;
  if (error || !order) return <ErrorBlock message={error ?? 'Commande introuvable.'} />;
  const waUrl = whatsapp(buildOrderMessage({ reference: order.reference, customerName: order.customerName, customerPhone: order.customerPhone, city: order.city, address: order.address, paymentMethod: order.paymentMethod, total: order.total, deliveryFeeKnown: order.deliveryFeeKnown, items: order.items.map((i) => ({ name: i.productName, reference: i.productReference, quantity: i.quantity, price: i.unitPrice })) }, settings.brand.name));
  const customerWa = `https://wa.me/${order.customerPhone}?text=${encodeURIComponent(`Bonjour ${order.customerName}, je vous contacte au sujet de votre commande ${order.reference} (${settings.brand.name}).`)}`;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to="/admin/commandes" className="mb-2 inline-flex items-center gap-1 text-xs text-cream/50 hover:text-rose-powder"><ArrowLeft className="h-3.5 w-3.5" /> Commandes</Link>
          <h1 className="font-display text-3xl text-champagne sm:text-4xl">Commande {order.reference}</h1>
          <p className="mt-1 text-sm text-cream/50">Passée le {formatDate(order.createdAt)} · {PAYMENT_LABELS[order.paymentMethod]}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge value={order.status} map={STATUS_LABELS} tone={STATUS_TONE} />
          <StatusBadge value={order.paymentStatus} map={PAYMENT_STATUS_LABELS} tone={STATUS_TONE} />
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Articles" className="overflow-hidden">
          <Table head={['Produit', 'Réf.', 'Prix unit.', 'Qté', 'Total']}>
            {order.items.map((it) => (
              <tr key={it.id}>
                <td className="px-4 py-3"><span className="flex items-center gap-3">{it.image && <img src={it.image} alt="" className="h-10 w-10 rounded object-cover" />}<span className="text-cream">{it.productName}</span></span></td>
                <td className="px-4 py-3 font-mono text-xs text-cream/60">{it.productReference}</td>
                <td className="px-4 py-3 tabular text-cream/70">{it.unitPrice != null ? formatFCFA(it.unitPrice) : 'À confirmer'}</td>
                <td className="px-4 py-3 tabular text-cream/70">{it.quantity}</td>
                <td className="px-4 py-3 tabular text-cream">{it.lineTotal != null ? formatFCFA(it.lineTotal) : '—'}</td>
              </tr>
            ))}
          </Table>
          <div className="mt-4 ml-auto max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-cream/60"><span>Sous-total</span><span className="tabular">{formatFCFA(order.subtotal)}</span></div>
            <div className="flex justify-between text-cream/60"><span>Livraison</span><span>{order.deliveryFeeKnown ? formatFCFA(order.deliveryFee) : 'À confirmer'}</span></div>
            <div className="flex justify-between border-t border-white/10 pt-2 font-display text-xl text-cream"><span>Total</span><span className="text-rose-powder">{formatFCFA(order.total)}</span></div>
          </div>
          {order.deliveryInstructions && <p className="mt-4 rounded-md border border-gold/30 bg-gold/5 px-3 py-2 text-sm text-gold-soft"><StickyNote className="mr-1 inline h-4 w-4" />Instructions : {order.deliveryInstructions}</p>}
        </Panel>

        <div className="space-y-6">
          <Panel title="Client">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-cream/50">Nom</dt><dd className="text-cream">{order.customerName}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-cream/50"><Phone className="inline h-3.5 w-3.5" /> Téléphone</dt><dd><a href={customerWa} target="_blank" rel="noopener noreferrer" className="text-rose-powder hover:underline" dir="ltr">{order.customerPhone}</a></dd></div>
              {order.customerEmail && <div className="flex justify-between gap-3"><dt className="text-cream/50">E-mail</dt><dd className="text-cream">{order.customerEmail}</dd></div>}
              {order.user?.email && <div className="flex justify-between gap-3"><dt className="text-cream/50">Compte</dt><dd className="text-cream">{order.user.email}</dd></div>}
              <div className="flex justify-between gap-3"><dt className="text-cream/50"><MapPin className="inline h-3.5 w-3.5" /> Livraison</dt><dd className="text-right text-cream">{order.address}<br /><span className="text-cream/55">{order.city}</span></dd></div>
              <div className="flex justify-between gap-3"><dt className="text-cream/50"><CreditCard className="inline h-3.5 w-3.5" /> Paiement</dt><dd className="text-right text-cream">{PAYMENT_LABELS[order.paymentMethod]}<br /><span className="text-cream/55">{PAYMENT_STATUS_LABELS[order.paymentStatus]}</span></dd></div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={customerWa} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm"><BrandIcon name="whatsapp" className="h-4 w-4" /> Écrire au client</a>
              {waUrl && <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm" title="Renvoyer le récapitulatif sur le numéro de la boutique">Récapitulatif WhatsApp</a>}
            </div>
          </Panel>

          <Panel title="Statut de la commande">
            <div className="grid grid-cols-2 gap-2">
              {ORDER_STATUSES.filter((s) => s !== 'CANCELLED').map((s) => (
                <AButton key={s} size="sm" variant={order.status === s ? 'primary' : 'outline'} loading={saving} onClick={() => void update({ status: s, ...(s === 'DELIVERED' && order.paymentMethod === 'CASH_ON_DELIVERY' ? { paymentStatus: 'PAID' } : {}) })}>
                  {s === 'PENDING' ? 'Remettre en attente' : s === 'CONFIRMED' ? 'Confirmer' : s === 'SHIPPED' ? 'En cours de livraison' : 'Marquer livrée'}
                </AButton>
              ))}
              <AButton size="sm" variant={order.paymentStatus === 'PAID' ? 'primary' : 'outline'} loading={saving} onClick={() => void update({ paymentStatus: 'PAID' })} className="col-span-2">Marquer comme payée</AButton>
            </div>
            {order.status !== 'CANCELLED' ? (
              <CancelBox onCancel={(reason) => void update({ status: 'CANCELLED', cancelReason: reason })} busy={saving} />
            ) : (
              <div className="mt-4 rounded-md border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">
                Commande annulée{order.cancelReason ? ` — ${order.cancelReason}` : ''}.
                <button onClick={() => void update({ status: 'PENDING' })} className="mt-2 block text-xs underline">Réactiver (le stock est décompté à nouveau)</button>
              </div>
            )}
            <Field label="Note interne" className="mt-4"><Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Visible uniquement par l'administrateur" /></Field>
            <AButton size="sm" variant="outline" loading={saving} onClick={() => void update({ note })} className="mt-2">Enregistrer la note</AButton>
            <p className="mt-2 text-[11px] text-cream/40">Paiement : {PAYMENT_STATUSES.map((p) => PAYMENT_STATUS_LABELS[p]).join(' · ')}</p>
            <div className="mt-2 flex gap-2">
              {PAYMENT_STATUSES.map((p) => <button key={p} onClick={() => void update({ paymentStatus: p })} className={cn('rounded-md border px-2.5 py-1 text-xs', order.paymentStatus === p ? 'border-rose-powder text-rose-powder' : 'border-white/10 text-cream/55 hover:text-cream')}>{PAYMENT_STATUS_LABELS[p]}</button>)}
            </div>
          </Panel>
        </div>
      </div>
      <div className="flex justify-end"><ConfirmButton onConfirm={async () => { await api.del(`/admin/commandes/${id}`); toast.success('Commande supprimée'); navigate('/admin/commandes'); }} confirmLabel="Supprimer définitivement">Supprimer la commande</ConfirmButton></div>
    </div>
  );
}

function CancelBox({ onCancel, busy }: { onCancel: (reason: string) => void; busy: boolean }) {
  const [reason, setReason] = useState('');
  const [armed, setArmed] = useState(false);
  return armed ? (
    <div className="mt-4 rounded-md border border-red-400/30 p-3">
      <Field label="Motif d'annulation"><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Client indisponible, rupture…" /></Field>
      <div className="mt-2 flex gap-2">
        <AButton size="sm" variant="danger" loading={busy} onClick={() => onCancel(reason)}>Annuler la commande</AButton>
        <AButton size="sm" variant="ghost" onClick={() => setArmed(false)}>Retour</AButton>
      </div>
      <p className="mt-2 text-[11px] text-cream/40">Le stock des articles est remis en disponibilité.</p>
    </div>
  ) : (
    <button onClick={() => setArmed(true)} className="mt-4 text-xs text-red-300 hover:underline">Annuler cette commande…</button>
  );
}
