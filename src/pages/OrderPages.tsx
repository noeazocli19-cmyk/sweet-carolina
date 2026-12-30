import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { motion } from 'motion/react';
import { CheckCircle2, PackageSearch, MessageCircle, Search, ShieldCheck, Clock, Truck, XCircle, CheckCircle, CircleDashed } from 'lucide-react';
import { useSEO } from '@/lib/seo';
import { useSettings } from '@/hooks/useSettings';
import { api, ApiError } from '@/lib/api';
import { STATUS_LABELS, PAYMENT_LABELS, formatDate, formatFCFA, cn } from '@/lib/format';
import { Button, ButtonLink } from '@/components/ui/Button';
import { BrandIcon } from '@/components/ui/BrandIcon';
import type { OrderDTO } from '@shared/types';

const STEPS: Array<{ key: string; label: string }> = [
  { key: 'PENDING', label: 'En attente' },
  { key: 'CONFIRMED', label: 'Confirmée' },
  { key: 'SHIPPED', label: 'Livraison' },
  { key: 'DELIVERED', label: 'Livrée' },
];

export function OrderConfirmationPage() {
  const { reference } = useParams();
  const location = useLocation();
  const state = (location.state ?? null) as { message?: string; whatsappUrl?: string | null } | null;
  const { settings } = useSettings();
  const { whatsappConfigured } = useSettings();
  useSEO('Commande enregistrée', 'Votre commande SWEET CAROLINA a bien été enregistrée.');
  const waUrl = state?.whatsappUrl ?? null;
  return (
    <div className="pt-28 pb-24">
      <div className="container-luxe max-w-2xl">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="card-surface px-6 py-12 text-center sm:px-12">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-rose-powder/40 bg-rose-powder/10">
            <CheckCircle2 className="h-10 w-10 text-rose-powder" strokeWidth={1.3} />
          </div>
          <h1 className="mt-7 font-display text-3xl text-champagne sm:text-4xl">Commande enregistrée</h1>
          <p className="mt-2 text-sm uppercase tracking-luxe text-cream/50">Référence <span className="text-rose-powder">{reference}</span></p>
          <p className="mt-6 text-[15px] leading-relaxed text-cream/70">
            {state?.message ?? 'Votre demande a bien été enregistrée. Elle sera confirmée par le vendeur par WhatsApp ou par appel.'}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-cream/55">Conservez cette référence pour suivre votre commande.</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {waUrl ? (
              <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary"><BrandIcon name="whatsapp" className="h-4 w-4" /> Envoyer ma commande sur WhatsApp</a>
            ) : (
              !whatsappConfigured && <a href={settings.socials.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-primary"><BrandIcon name="whatsapp" className="h-4 w-4" /> Rejoindre le canal WhatsApp</a>
            )}
            <ButtonLink to="/suivi-commande" variant="outline">Suivre ma commande</ButtonLink>
          </div>
          <Link to="/boutique" className="mt-6 inline-block text-[11px] uppercase tracking-wide-luxe text-cream/50 hover:text-rose-powder">Continuer mes achats</Link>
        </motion.div>
      </div>
    </div>
  );
}

export function TrackOrderPage() {
  useSEO('Suivi de commande', 'Retrouvez l\'état de votre commande SWEET CAROLINA.');
  const [form, setForm] = useState({ reference: '', phone: '' });
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setOrder(await api.post<OrderDTO>('/api/orders/lookup', form));
    } catch (err) {
      setOrder(null);
      setError(err instanceof ApiError ? err.message : 'Recherche impossible.');
    } finally {
      setLoading(false);
    }
  };
  const idx = STEPS.findIndex((s) => s.key === order?.status);
  return (
    <div className="container-luxe max-w-2xl pt-28 pb-24">
      <p className="eyebrow mb-4">Suivi</p>
      <h1 className="font-display text-4xl text-champagne sm:text-5xl">Suivre ma commande</h1>
      <form onSubmit={submit} className="card-surface mt-10 grid gap-4 p-6 sm:grid-cols-2">
        <div><label className="label" htmlFor="tr-ref">Référence de commande</label><input id="tr-ref" className="field" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="SC-20261230-A1B2" required /></div>
        <div><label className="label" htmlFor="tr-phone">Téléphone utilisé</label><input id="tr-phone" type="tel" dir="ltr" className="field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+229 …" required /></div>
        <div className="sm:col-span-2"><Button type="submit" loading={loading} size="sm"><Search className="h-4 w-4" /> Rechercher</Button></div>
      </form>
      {error && <p className="mt-4 border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
      {order && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card-surface mt-8 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-luxe text-rose-powder">Commande {order.reference}</p>
              <p className="mt-1 font-display text-2xl text-cream">{STATUS_LABELS[order.status]}</p>
              <p className="mt-1 text-xs text-cream/45">Passée le {formatDate(order.createdAt)}</p>
            </div>
            <div className="text-right text-sm text-cream/60">
              <p>{PAYMENT_LABELS[order.paymentMethod]}</p>
              <p className={cn('mt-1', order.paymentStatus === 'PAID' ? 'text-emerald-300' : 'text-cream/50')}>{order.paymentStatus === 'PAID' ? 'Payée' : order.paymentStatus === 'REFUNDED' ? 'Remboursée' : 'Non payée'}</p>
            </div>
          </div>
          {/* Étapes */}
          {order.status !== 'CANCELLED' ? (
            <ol className="mt-8 grid grid-cols-4 gap-2">
              {STEPS.map((s, i) => (
                <li key={s.key} className="text-center">
                  <span className={cn('mx-auto flex h-9 w-9 items-center justify-center rounded-full border text-xs transition-colors', i <= idx ? 'border-rose-powder bg-rose-powder text-noir' : 'border-white/15 text-cream/40')}>{i < idx ? <CheckCircle className="h-4 w-4" /> : i === idx ? <Clock className="h-4 w-4" /> : <CircleDashed className="h-4 w-4" />}</span>
                  <p className={cn('mt-2 text-[10px] uppercase tracking-widest sm:text-[11px]', i <= idx ? 'text-rose-powder' : 'text-cream/40')}>{s.label}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-6 flex items-center gap-2 text-sm text-red-300"><XCircle className="h-4 w-4" /> Commande annulée{order.cancelReason ? ` — ${order.cancelReason}` : ''}</p>
          )}
          <ul className="mt-8 divide-y divide-white/[0.07]">
            {order.items.map((it) => (
              <li key={it.id} className="flex items-center gap-3 py-3 text-sm">
                {it.image && <img src={it.image} alt="" className="h-12 w-12 rounded object-cover" />}
                <span className="flex-1 text-cream/80">{it.productName} <span className="text-cream/40">× {it.quantity}</span></span>
                <span className="tabular text-cream">{it.lineTotal != null ? formatFCFA(it.lineTotal) : 'Prix à confirmer'}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between text-cream/60"><span>Sous-total</span><span>{formatFCFA(order.subtotal)}</span></div>
            <div className="flex justify-between text-cream/60"><span>Livraison</span><span>{order.deliveryFeeKnown ? formatFCFA(order.deliveryFee) : 'Confirmée par le vendeur'}</span></div>
            <div className="flex justify-between pt-2 font-display text-xl text-cream"><span>Total</span><span className="text-rose-powder">{formatFCFA(order.total)}</span></div>
          </div>
          <p className="mt-5 flex items-start gap-2 text-xs text-cream/45"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" /> Votre commande est confirmée par le vendeur avant livraison. Gardez votre référence pour tout échange.</p>
        </motion.div>
      )}
    </div>
  );
}
