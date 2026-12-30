import { Link, useNavigate } from 'react-router';
import { Trash2, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { useSettings } from '@/hooks/useSettings';
import { useSEO } from '@/lib/seo';
import { buildCartMessage } from '@shared/whatsapp';
import { formatFCFA } from '@/lib/format';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { Button, ButtonLink } from '@/components/ui/Button';
import { BrandIcon } from '@/components/ui/BrandIcon';

export function CartPage() {
  useSEO('Panier', 'Votre sélection de parfums SWEET CAROLINA.');
  const { lines, subtotal, setQuantity, removeItem, loading } = useCart();
  const { settings, whatsapp } = useSettings();
  const navigate = useNavigate();
  const waUrl = lines.length ? whatsapp(buildCartMessage(lines.map((l) => ({ name: l.product.name, reference: l.product.reference, quantity: l.quantity, price: l.product.price })), settings.brand.name, { total: subtotal })) : null;

  return (
    <div className="pt-28 pb-24">
      <div className="container-luxe">
        <p className="eyebrow mb-4">Panier</p>
        <h1 className="font-display text-4xl text-champagne sm:text-5xl">Votre sélection</h1>
        {lines.length === 0 && !loading ? (
          <div className="card-surface mt-10 flex flex-col items-center px-6 py-20 text-center">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-rose-powder/30 bg-rose-powder/5"><ShoppingBag className="h-8 w-8 text-rose-powder" strokeWidth={1.3} /></div>
            <p className="font-display text-3xl text-cream">Votre panier est vide</p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-cream/55">Explorez la collection pour hommes, l'offre mini-parfums 3 ml et les grandes marques.</p>
            <ButtonLink to="/boutique" className="mt-8">Découvrir la boutique</ButtonLink>
          </div>
        ) : (
          <div className="mt-12 grid gap-12 lg:grid-cols-[1.6fr_1fr]">
            <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {lines.map((l) => (
                <li key={l.productId} className="flex flex-col gap-5 py-6 sm:flex-row sm:items-center">
                  <Link to={`/produit/${l.product.slug}`} className="block h-32 w-24 shrink-0 overflow-hidden bg-noir-3 sm:h-36 sm:w-28">
                    <img src={l.product.images[0]} alt={l.product.name} className="h-full w-full object-cover" loading="lazy" />
                  </Link>
                  <div className="flex-1">
                    <p className="text-[10px] uppercase tracking-widest text-rose-powder/80">{l.product.brand}</p>
                    <Link to={`/produit/${l.product.slug}`} className="font-display text-xl text-cream hover:text-rose-powder sm:text-2xl">{l.product.name}</Link>
                    <p className="mt-1 text-xs text-cream/45">Réf. {l.product.reference}{l.product.volume ? ` · ${l.product.volume}` : ''}</p>
                    <p className="mt-2 text-sm text-cream/60">{formatFCFA(l.product.price)} / unité</p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <QuantityStepper value={l.quantity} onChange={(q) => setQuantity(l.productId, q)} max={l.product.trackStock ? Math.max(1, l.product.stock) : 99} />
                    <div className="flex items-center gap-4">
                      <span className="font-display text-2xl text-cream tabular">{formatFCFA(l.lineTotal ?? 0)}</span>
                      <button onClick={() => removeItem(l.productId)} className="text-cream/40 transition-colors hover:text-red-400" aria-label={`Retirer ${l.product.name}`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="card-surface h-fit p-7 sm:p-8">
              <h2 className="font-display text-2xl text-cream">Récapitulatif</h2>
              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-cream/70"><span>Sous-total ({lines.length} article{lines.length > 1 ? 's' : ''})</span><span className="tabular text-cream">{formatFCFA(subtotal)}</span></div>
                <div className="flex justify-between text-cream/70">
                  <span>Livraison</span>
                  <span className="text-cream">{settings.delivery.mode === 'quote' ? 'Confirmée par le vendeur' : settings.delivery.freeThreshold != null && subtotal >= settings.delivery.freeThreshold ? 'Offerte' : formatFCFA(settings.delivery.fixedFee)}</span>
                </div>
              </div>
              {settings.delivery.pickupAvailable && <p className="mt-2 text-xs text-cream/45">{settings.delivery.pickupText}.</p>}
              <div className="hairline my-5" />
              <div className="flex justify-between"><span className="text-sm uppercase tracking-widest text-cream/60">Total estimé</span><span className="font-display text-2xl text-rose-powder tabular">{formatFCFA(subtotal)}</span></div>
              {settings.delivery.mode === 'quote' && <p className="mt-1 text-[11px] text-cream/40">Hors frais de livraison, confirmés avant validation.</p>}
              <Button className="mt-6" fullWidth onClick={() => navigate('/commande')}>Passer commande <ArrowRight className="h-4 w-4" /></Button>
              {waUrl && (
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-3 w-full"><BrandIcon name="whatsapp" className="h-4 w-4" /> Commander sur WhatsApp</a>
              )}
              <Link to="/boutique" className="mt-5 block text-center text-[11px] uppercase tracking-wide-luxe text-cream/50 hover:text-rose-powder">Continuer mes achats</Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
