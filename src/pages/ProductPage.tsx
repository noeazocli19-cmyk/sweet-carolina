import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, ShieldCheck, Truck, RotateCcw, CheckCircle2 } from 'lucide-react';
import { useApi } from '@/hooks/useFetch';
import { useSEO } from '@/lib/seo';
import { useCart } from '@/hooks/useCart';
import { useSettings } from '@/hooks/useSettings';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import { buildProductMessage } from '@shared/whatsapp';
import type { ProductDTO, ReviewDTO } from '@shared/types';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Price, IllustrationTag } from '@/components/ui/Price';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { Rating, RatingInput } from '@/components/ui/Rating';
import { BrandIcon } from '@/components/ui/BrandIcon';
import { ProductCard } from '@/components/shop/ProductCard';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';
import { cn } from '@/lib/format';
import { FALLBACK_MEN_PRODUCTS } from '@/data/fallbackCatalog';

export function ProductPage() {
  const { slug } = useParams();
  const { data, loading, error, refetch } = useApi<{ product: ProductDTO; related: ProductDTO[]; reviews: ReviewDTO[] }>(`/api/products/${slug}`);
  const fallbackProduct = FALLBACK_MEN_PRODUCTS.find((p) => p.slug === slug);
  const effectiveData = data ?? (error && fallbackProduct ? { product: fallbackProduct, related: FALLBACK_MEN_PRODUCTS.filter((p) => p.id !== fallbackProduct.id).slice(0, 4), reviews: [] } : null);
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const { settings, whatsapp } = useSettings();
  const { addItem, open } = useCart();
  const toast = useToast();
  const p = effectiveData?.product;
  useSEO(p ? `${p.name} — ${p.brand} · Réf. ${p.reference}` : 'Produit', p?.description);

  useEffect(() => {
    setActive(0);
    setQty(1);
  }, [slug]);

  if (loading && !effectiveData) return <PageLoader label="Chargement du produit" />;
  if (error && !fallbackProduct || !p) return <div className="pt-32 pb-20"><ErrorBlock message={error ?? 'Produit introuvable.'} onRetry={refetch} /><div className="mt-6 text-center"><ButtonLink to="/boutique" variant="outline" size="sm">Retour à la boutique</ButtonLink></div></div>;

  const waUrl = whatsapp(buildProductMessage(p, settings.brand.name));
  const priced = p.price != null;
  const max = p.trackStock ? p.stock : 99;

  return (
    <div className="pt-24 pb-24 sm:pt-28">
      <nav className="container-luxe mb-6 text-[11px] uppercase tracking-widest text-cream/45" aria-label="Fil d'Ariane">
        <Link to="/boutique" className="hover:text-rose-powder">Boutique</Link> <span className="mx-2">/</span>
        <Link to={`/boutique?category=${p.category.slug}`} className="hover:text-rose-powder">{p.category.name}</Link> <span className="mx-2">/</span>
        <span className="text-cream/70">{p.name}</span>
      </nav>

      <div className="container-luxe grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        {/* Galerie */}
        <div className="flex flex-col-reverse gap-4 sm:flex-row">
          <div className="flex gap-3 overflow-x-auto sm:w-20 sm:flex-col sm:overflow-visible">
            {p.images.map((src, i) => (
              <button key={src + i} onClick={() => setActive(i)} className={cn('aspect-square w-16 shrink-0 overflow-hidden border transition-all duration-300 sm:w-20', i === active ? 'border-rose-powder' : 'border-white/10 opacity-60 hover:opacity-100')} aria-label={`Image ${i + 1}`} aria-current={i === active}>
                <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <div className="relative flex-1 overflow-hidden bg-noir-2">
            <AnimatePresence mode="wait">
              <motion.img key={p.images[active]} src={p.images[active]} alt={`Visuel d'illustration — ${p.name}`} initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="aspect-[4/5] w-full object-cover" />
            </AnimatePresence>
            <div className="absolute left-4 top-4 flex flex-col gap-2">
              {p.isPromo && <span className="bg-rose-powder px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-noir">Promotion</span>}
              {p.isFeatured && <span className="border border-gold/60 bg-noir/60 px-2.5 py-1 text-[10px] uppercase tracking-widest text-gold backdrop-blur">Nouveauté</span>}
            </div>
          </div>
        </div>

        {/* Informations */}
        <div>
          <p className="text-[11px] uppercase tracking-luxe text-rose-powder">{p.brand}</p>
          <h1 className="mt-3 font-display text-4xl leading-[1.05] text-cream sm:text-5xl">{p.name}</h1>
          <p className="mt-3 text-sm text-cream/50">Référence <span className="text-cream/80">{p.reference}</span>{p.volume && <> · Contenance <span className="text-cream/80">{p.volume}</span></>}</p>
          {p.rating.count > 0 && <div className="mt-3"><Rating value={p.rating.average} count={p.rating.count} showValue /></div>}
          <div className="mt-6"><Price value={p.price} compare={p.comparePrice} size="lg" /></div>
          {p.comparePrice != null && p.price != null && p.comparePrice > p.price && (
            <p className="mt-1 text-xs text-rose-powder">Économisez {new Intl.NumberFormat('fr-FR').format(p.comparePrice - p.price)} FCFA</p>
          )}
          <p className="mt-6 text-[15px] leading-relaxed text-cream/70">{p.description}</p>
          {p.illustrationOnly && <IllustrationTag className="mt-3">Visuel d'illustration — photo du produit bientôt disponible</IllustrationTag>}
          {p.needsReview && (
            <p className="mt-3 border border-gold/30 bg-gold/5 px-3 py-2 text-xs text-gold-soft">Référence relevée sur l'affiche officielle : nom, contenance et prix sont confirmés par le vendeur.</p>
          )}

          {/* Notes olfactives (uniquement si vérifiées) */}
          {p.notes && !!p.notes && (p.notes.top?.length || p.notes.heart?.length || p.notes.base?.length) && (
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-6">
              {(['top', 'heart', 'base'] as const).map((k, i) => (
                <div key={k}>
                  <p className="text-[10px] uppercase tracking-widest text-cream/45">{['Notes de tête', 'Notes de cœur', 'Notes de fond'][i]}</p>
                  <p className="mt-1 text-sm text-cream/80">{p.notes?.[k]?.join(', ') || '—'}</p>
                </div>
              ))}
            </div>
          )}

          {/* Disponibilité & achat */}
          <div className="mt-8 border-t border-white/[0.08] pt-6">
            <p className="flex items-center gap-2 text-sm">
              <span className={cn('h-2 w-2 rounded-full', p.inStock ? 'bg-emerald-400' : 'bg-red-400')} />
              <span className={p.inStock ? 'text-cream/80' : 'text-red-300'}>
                {p.inStock ? (p.trackStock ? `En stock${p.stock <= 5 ? ` — plus que ${p.stock}` : ''}` : 'Disponible') : 'Rupture de stock'}
              </span>
            </p>
            {priced && p.inStock && (
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <QuantityStepper value={qty} onChange={setQty} max={max} />
                <Button
                  onClick={() => {
                    addItem(p, qty);
                    setQty(1);
                    setTimeout(open, 350);
                  }}
                >
                  <ShoppingBag className="h-4 w-4" /> Ajouter au panier
                </Button>
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              {waUrl && (
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className={cn('btn', priced ? 'btn-outline' : 'btn-primary')}>
                  <BrandIcon name="whatsapp" className="h-4 w-4" /> {priced ? 'Commander sur WhatsApp' : 'Demander le prix sur WhatsApp'}
                </a>
              )}
              {!priced && !waUrl && <ButtonLink to="/contact" variant="outline">Nous contacter</ButtonLink>}
            </div>
            {!priced && <p className="mt-3 text-xs text-cream/50">Le prix de cette référence n'est pas encore publié. Il vous sera communiqué par le vendeur.</p>}
          </div>

          <ul className="mt-8 grid grid-cols-1 gap-3 border-t border-white/[0.08] pt-6 text-xs text-cream/60 sm:grid-cols-3">
            <li className="flex items-start gap-2"><Truck className="mt-0.5 h-4 w-4 text-rose-powder" /> Livraison à {settings.brand.city} &amp; environs</li>
            <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 text-rose-powder" /> 100 % authentique*</li>
            <li className="flex items-start gap-2"><RotateCcw className="mt-0.5 h-4 w-4 text-rose-powder" /> Satisfait ou remboursé*</li>
          </ul>
          <p className="mt-2 text-[10px] text-cream/35">* Selon la communication et les conditions de la boutique. <Link to="/conditions-de-vente" className="underline hover:text-cream">Conditions de vente</Link></p>
        </div>
      </div>

      {/* Avis clients */}
      <ReviewsSection product={p} reviews={effectiveData.reviews} onAdded={refetch} />

      {/* Produits similaires */}
      {effectiveData.related.length > 0 && (
        <section className="container-luxe mt-24">
          <div className="mb-10 flex items-end justify-between">
            <h2 className="font-display text-3xl text-champagne sm:text-4xl">Vous aimerez aussi</h2>
            <Link to="/boutique" className="link-underline hidden text-[11px] uppercase tracking-wide-luxe text-rose-powder sm:inline">Toute la boutique</Link>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-4 sm:gap-x-6">
            {effectiveData.related.map((r, i) => <ProductCard key={r.id} product={r} index={i} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function ReviewsSection({ product, reviews, onAdded }: { product: ProductDTO; reviews: ReviewDTO[]; onAdded: () => void }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ authorName: '', rating: 5, comment: '' });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const r = await api.post<{ message: string }>('/api/reviews', { productId: product.id, ...form });
      toast.success('Avis envoyé', r.message);
      setOpen(false);
      setForm({ authorName: '', rating: 5, comment: '' });
      onAdded();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Envoi impossible.');
    } finally {
      setSending(false);
    }
  };
  return (
    <section className="container-luxe mt-24 border-t border-white/[0.08] pt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-display text-3xl text-champagne sm:text-4xl">Avis clients</h2>
        <Button variant="outline" size="sm" onClick={() => setOpen((v) => !v)}>{open ? 'Annuler' : 'Donner mon avis'}</Button>
      </div>
      {reviews.length === 0 ? (
        <p className="mt-6 text-sm text-cream/55">Aucun avis publié pour ce produit pour le moment. Les avis sont publiés après modération.</p>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {reviews.map((r) => (
            <article key={r.id} className="card-surface p-6">
              <div className="flex items-center justify-between">
                <p className="font-medium text-cream">{r.authorName}</p>
                <Rating value={r.rating} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-cream/70">{r.comment}</p>
              <p className="mt-3 text-[10px] uppercase tracking-widest text-cream/35">{new Date(r.createdAt).toLocaleDateString('fr-FR')}</p>
            </article>
          ))}
        </div>
      )}
      <AnimatePresence>
        {open && (
          <motion.form onSubmit={submit} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4 }} className="overflow-hidden">
            <div className="card-surface mt-8 grid gap-5 p-6 sm:grid-cols-[1fr_2fr]">
              <div>
                <label className="label" htmlFor="review-name">Votre nom</label>
                <input id="review-name" className="field" required minLength={2} maxLength={80} value={form.authorName} onChange={(e) => setForm({ ...form, authorName: e.target.value })} placeholder="Prénom ou initiales" />
                <p className="label mt-5">Votre note</p>
                <RatingInput value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
              </div>
              <div>
                <label className="label" htmlFor="review-text">Votre avis</label>
                <textarea id="review-text" className="field min-h-[140px] resize-y" required minLength={10} maxLength={1500} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="Partagez votre expérience avec ce parfum…" />
                {error && <p className="mt-2 text-xs text-red-300">{error}</p>}
                <div className="mt-4 flex justify-end">
                  <Button type="submit" loading={sending} size="sm"><CheckCircle2 className="h-4 w-4" /> Publier mon avis</Button>
                </div>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  );
}
