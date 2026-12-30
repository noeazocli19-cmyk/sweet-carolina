import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Banknote, Smartphone, MessageCircle, ShieldCheck, Loader2 } from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { useSettings } from '@/hooks/useSettings';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/lib/seo';
import { api, ApiError } from '@/lib/api';
import { formatFCFA, cn } from '@/lib/format';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Misc';

type Payment = 'CASH_ON_DELIVERY' | 'MOBILE_MONEY';

export function CheckoutPage() {
  useSEO('Commande', 'Validez votre commande SWEET CAROLINA : livraison à Cotonou, paiement à la livraison ou Mobile Money.');
  const { lines, subtotal, items, clear } = useCart();
  const { settings } = useSettings();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    lastName: '', firstName: '', phone: '', email: '', address: '', city: settings.brand.city, deliveryInstructions: '',
  });
  const [payment, setPayment] = useState<Payment>('CASH_ON_DELIVERY');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, email: f.email || user.email, firstName: f.firstName || user.name?.split(' ')[0] || '', lastName: f.lastName || user.name?.split(' ').slice(1).join(' ') || '', phone: f.phone || user.phone || '' }));
  }, [user]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    if (!form.lastName.trim() || !form.firstName.trim()) {
      setFieldErrors({ name: ['Indiquez votre nom et votre prénom.'] });
      return;
    }
    setSending(true);
    try {
      const r = await api.post<{ reference: string; whatsappUrl: string | null; message: string }>('/api/orders', {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        customer: {
          name: `${form.firstName.trim()} ${form.lastName.trim()}`,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          deliveryInstructions: form.deliveryInstructions.trim(),
        },
        paymentMethod: payment,
      });
      clear();
      navigate(`/commande/${r.reference}/confirmation`, { state: { message: r.message, whatsappUrl: r.whatsappUrl } });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        const details = err.details as { fieldErrors?: Record<string, string[]> } | undefined;
        if (details?.fieldErrors) setFieldErrors(details.fieldErrors);
      } else setError('La commande n\'a pas pu être enregistrée. Réessayez.');
    } finally {
      setSending(false);
    }
  };

  if (lines.length === 0) {
    return (
      <div className="container-luxe pt-28 pb-24">
        <EmptyState title="Aucun article à commander" description="Ajoutez des parfums à votre panier pour passer commande." action={<ButtonLink to="/boutique">Retour à la boutique</ButtonLink>} />
      </div>
    );
  }

  const deliveryText = settings.delivery.mode === 'quote' ? 'Confirmés par le vendeur' : settings.delivery.freeThreshold != null && subtotal >= settings.delivery.freeThreshold ? 'Offerts' : formatFCFA(settings.delivery.fixedFee);
  const mm = settings.payment.mobileMoney;

  return (
    <div className="pt-28 pb-24">
      <div className="container-luxe">
        <p className="eyebrow mb-4">Commande</p>
        <h1 className="font-display text-4xl text-champagne sm:text-5xl">Finaliser ma commande</h1>
        <form onSubmit={submit} className="mt-12 grid gap-12 lg:grid-cols-[1.5fr_1fr]" noValidate>
          <div className="space-y-10">
            <fieldset>
              <legend className="mb-5 font-display text-2xl text-cream">1. Vos coordonnées</legend>
              {fieldErrors.name && <p className="mb-3 text-xs text-red-300">{fieldErrors.name[0]}</p>}
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label className="label" htmlFor="co-lastname">Nom *</label><input id="co-lastname" className={cn('field', fieldErrors.lastName && 'field-error')} value={form.lastName} onChange={set('lastName')} required autoComplete="family-name" /></div>
                <div><label className="label" htmlFor="co-firstname">Prénom *</label><input id="co-firstname" className={cn('field', fieldErrors.firstName && 'field-error')} value={form.firstName} onChange={set('firstName')} required autoComplete="given-name" /></div>
                <div><label className="label" htmlFor="co-phone">Téléphone *</label><input id="co-phone" type="tel" inputMode="tel" className={cn('field', fieldErrors.phone && 'field-error')} value={form.phone} onChange={set('phone')} placeholder="+229 01 92 59 66 91" required autoComplete="tel" dir="ltr" /></div>
                <div><label className="label" htmlFor="co-email">E-mail (facultatif)</label><input id="co-email" type="email" className={cn('field', fieldErrors.email && 'field-error')} value={form.email} onChange={set('email')} autoComplete="email" /></div>
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-5 font-display text-2xl text-cream">2. Adresse de livraison</legend>
              <div className="grid gap-5">
                <div><label className="label" htmlFor="co-address">Adresse *</label><input id="co-address" className={cn('field', fieldErrors.address && 'field-error')} value={form.address} onChange={set('address')} placeholder="Quartier, rue, repère…" required autoComplete="street-address" /></div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div><label className="label" htmlFor="co-city">Ville *</label><input id="co-city" className={cn('field', fieldErrors.city && 'field-error')} value={form.city} onChange={set('city')} required autoComplete="address-level2" /></div>
                  <div><label className="label" htmlFor="co-instructions">Instructions de livraison</label><input id="co-instructions" className="field" value={form.deliveryInstructions} onChange={set('deliveryInstructions')} placeholder="Appartement, horaires, préférences de fragrances…" /></div>
                </div>
                {settings.delivery.pickupAvailable && <p className="text-xs text-cream/50">{settings.delivery.pickupText} — indiquez « retrait » dans les instructions.</p>}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-5 font-display text-2xl text-cream">3. Moyen de paiement</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {settings.payment.cashOnDelivery && (
                  <label className={cn('flex cursor-pointer items-start gap-4 border p-5 transition-all duration-300', payment === 'CASH_ON_DELIVERY' ? 'border-rose-powder bg-rose-powder/5' : 'border-white/10 hover:border-cream/30')}>
                    <input type="radio" name="payment" className="sr-only" checked={payment === 'CASH_ON_DELIVERY'} onChange={() => setPayment('CASH_ON_DELIVERY')} />
                    <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-rose-powder" />
                    <span>
                      <span className="block font-medium text-cream">Paiement à la livraison</span>
                      <span className="mt-1 block text-xs leading-relaxed text-cream/55">Espèces ou Mobile Money remis au livreur à {settings.brand.city}.</span>
                    </span>
                  </label>
                )}
                {mm.enabled && (
                  <label className={cn('flex cursor-pointer items-start gap-4 border p-5 transition-all duration-300', payment === 'MOBILE_MONEY' ? 'border-rose-powder bg-rose-powder/5' : 'border-white/10 hover:border-cream/30')}>
                    <input type="radio" name="payment" className="sr-only" checked={payment === 'MOBILE_MONEY'} onChange={() => setPayment('MOBILE_MONEY')} />
                    <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-rose-powder" />
                    <span>
                      <span className="block font-medium text-cream">Mobile Money</span>
                      <span className="mt-1 block text-xs leading-relaxed text-cream/55">
                        {mm.numbers.length ? 'Transfert vers le numéro communiqué à la confirmation.' : 'Le numéro de paiement vous est communiqué par WhatsApp après validation de la commande.'}
                      </span>
                    </span>
                  </label>
                )}
              </div>
              <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-cream/45">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                Aucun paiement n'est encaissé sur ce site. Votre commande est enregistrée comme demande et confirmée par le vendeur avant tout règlement.
              </p>
            </fieldset>
            {error && <p className="border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200" role="alert">{error}</p>}
          </div>

          <aside className="h-fit lg:sticky lg:top-28">
            <div className="card-surface p-7">
              <h2 className="font-display text-2xl text-cream">Votre commande</h2>
              <ul className="mt-5 divide-y divide-white/[0.07]">
                {lines.map((l) => (
                  <li key={l.productId} className="flex items-center gap-3 py-3 text-sm">
                    <img src={l.product.images[0]} alt="" className="h-12 w-12 rounded object-cover" loading="lazy" />
                    <span className="flex-1 text-cream/80">{l.product.name} <span className="text-cream/40">× {l.quantity}</span></span>
                    <span className="tabular text-cream">{formatFCFA(l.lineTotal ?? 0)}</span>
                  </li>
                ))}
              </ul>
              <div className="hairline my-4" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-cream/70"><span>Sous-total</span><span className="tabular">{formatFCFA(subtotal)}</span></div>
                <div className="flex justify-between text-cream/70"><span>Livraison</span><span>{deliveryText}</span></div>
                <div className="flex justify-between pt-2 font-display text-xl text-cream"><span>Total estimé</span><span className="text-rose-powder tabular">{formatFCFA(subtotal)}</span></div>
              </div>
              <Button type="submit" loading={sending} fullWidth className="mt-6">
                {sending ? <><Loader2 className="h-4 w-4 animate-spin" /> Enregistrement…</> : 'Confirmer ma commande'}
              </Button>
              <p className="mt-3 text-center text-[11px] leading-relaxed text-cream/45">En validant, vous acceptez nos <Link to="/conditions-de-vente" className="underline hover:text-cream">conditions de vente</Link>.</p>
              <div className="hairline my-4" />
              <p className="text-xs text-cream/50">Préférez WhatsApp ?</p>
              <Link to="/panier" className="mt-2 inline-flex items-center gap-2 text-sm text-rose-powder hover:underline"><MessageCircle className="h-4 w-4" /> Commander sur WhatsApp depuis le panier</Link>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
