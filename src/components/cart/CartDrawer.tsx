import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, Trash2, ArrowRight, MessageCircle } from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { useSettings } from '@/hooks/useSettings';
import { formatFCFA } from '@/lib/format';
import { buildCartMessage } from '@shared/whatsapp';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { Button, ButtonLink } from '@/components/ui/Button';
import { BrandIcon } from '@/components/ui/BrandIcon';

const ease = [0.22, 1, 0.36, 1] as const;

export function CartDrawer() {
  const { isOpen, close, lines, count, subtotal, setQuantity, removeItem, loading } = useCart();
  const { settings, whatsapp } = useSettings();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    document.documentElement.classList.add('lenis-lock');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('lenis-lock');
    };
  }, [isOpen, close]);

  const waUrl = lines.length ? whatsapp(buildCartMessage(lines.map((l) => ({ name: l.product.name, reference: l.product.reference, quantity: l.quantity, price: l.product.price })), settings.brand.name, { total: subtotal })) : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div key="backdrop" className="fixed inset-0 z-[60] bg-noir/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} aria-hidden="true" />
          <motion.aside
            key="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Panier"
            className="fixed inset-y-0 right-0 z-[61] flex w-full max-w-md flex-col bg-noir-2 border-l border-white/10"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.5, ease }}
          >
            <header className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <h2 className="flex items-center gap-3 font-display text-2xl text-cream">
                <ShoppingBag className="h-5 w-5 text-rose-powder" strokeWidth={1.5} />
                Votre panier <span className="text-sm text-cream/50">({count})</span>
              </h2>
              <button onClick={close} className="flex h-10 w-10 items-center justify-center text-cream/60 transition-colors hover:text-rose-powder" aria-label="Fermer le panier">
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {loading && lines.length === 0 && <div className="skeleton h-24 rounded-lg" />}
              {!loading && lines.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-rose-powder/30 bg-rose-powder/5">
                    <ShoppingBag className="h-8 w-8 text-rose-powder" strokeWidth={1.3} />
                  </div>
                  <p className="font-display text-2xl text-cream">Votre panier est vide</p>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-cream/55">Laissez-vous porter par la collection et découvrez nos fragrances au format 3 ml.</p>
                  <Button variant="primary" size="sm" className="mt-8" onClick={() => { close(); navigate('/boutique'); }}>
                    Découvrir la boutique <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
              <ul className="divide-y divide-white/[0.07]">
                {lines.map((l) => (
                  <motion.li key={l.productId} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="flex gap-4 py-4">
                    <Link to={`/produit/${l.product.slug}`} onClick={close} className="block h-24 w-20 shrink-0 overflow-hidden rounded-md bg-noir-3">
                      <img src={l.product.images[0]} alt={l.product.name} className="h-full w-full object-cover" loading="lazy" />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Link to={`/produit/${l.product.slug}`} onClick={close} className="text-sm font-medium text-cream hover:text-rose-powder">{l.product.name}</Link>
                          <p className="mt-0.5 text-xs text-cream/45">{l.product.brand} · {l.product.reference}</p>
                        </div>
                        <button onClick={() => removeItem(l.productId)} className="text-cream/40 transition-colors hover:text-red-400" aria-label={`Retirer ${l.product.name}`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <QuantityStepper size="sm" value={l.quantity} onChange={(q) => setQuantity(l.productId, q)} max={l.product.trackStock ? Math.max(1, l.product.stock) : 99} />
                        <span className="font-display text-lg text-cream tabular">{formatFCFA(l.lineTotal ?? 0)}</span>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </ul>
            </div>

            {lines.length > 0 && (
              <footer className="border-t border-white/10 px-6 py-5">
                <div className="mb-1 flex items-center justify-between text-sm text-cream/60">
                  <span>Sous-total</span>
                  <span className="tabular">{formatFCFA(subtotal)}</span>
                </div>
                <p className="text-xs text-cream/45">{settings.delivery.mode === 'quote' ? 'Frais de livraison confirmés par le vendeur avant validation.' : settings.delivery.freeThreshold != null && subtotal >= settings.delivery.freeThreshold ? 'Livraison offerte' : `Livraison : ${formatFCFA(settings.delivery.fixedFee)}`}</p>
                <div className="mt-4 flex flex-col gap-2">
                  <Button onClick={() => { close(); navigate('/panier'); }} fullWidth>Passer commande</Button>
                  {waUrl ? (
                    <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                      <BrandIcon name="whatsapp" className="h-4 w-4" /> Commander sur WhatsApp
                    </a>
                  ) : (
                    <Link to="/contact" onClick={close} className="btn btn-ghost btn-sm">
                      <MessageCircle className="h-4 w-4" /> Poser une question
                    </Link>
                  )}
                </div>
              </footer>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
