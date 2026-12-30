import { Link } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Car, Gift, ShieldCheck, RotateCcw, Plus } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useApi } from '@/hooks/useFetch';
import { useSettings } from '@/hooks/useSettings';
import { SectionHeading, EmptyState } from '@/components/ui/Misc';
import { Reveal, Stagger, Item } from '@/components/ui/Reveal';
import { ProductCard } from '@/components/shop/ProductCard';
import { Price } from '@/components/ui/Price';
import { BrandIcon, platformFromUrl } from '@/components/ui/BrandIcon';
import { PLATFORM_LABELS } from '@shared/constants';
import type { CategoryDTO, ProductDTO, PromoOfferDTO, PromoContentDTO } from '@shared/types';

const COLLECTION_IMAGES: Record<string, string> = {
  femme: '/images/illustrations/cat-femme.webp',
  homme: '/images/illustrations/cat-homme.webp',
  'mini-parfums': '/images/illustrations/mini-category.webp',
  mixte: '/images/illustrations/cat-mixte.webp',
};

const MEN_FALLBACK = [
  { name: 'One Million Prestige For Him', brand: 'Paco Rabanne', reference: '301', image: '/images/illustrations/m-301.webp', slug: 'one-million-prestige-for-him' },
  { name: 'Acqua di Gio Deep Blue For Him', brand: 'Armani', reference: '302', image: '/images/illustrations/m-302.webp', slug: 'acqua-di-gio-deep-blue-for-him' },
  { name: 'The One Pure Ego For Him', brand: "D&G", reference: '304', image: '/images/illustrations/m-304.webp', slug: 'the-one-pure-ego-for-him' },
  { name: "Nuit de L'Homme Obscuro", brand: 'YSL', reference: '320', image: '/images/illustrations/m-320.webp', slug: 'nuit-de-lhomme-obscuro' },
];

const PACK_FALLBACK = [
  { name: 'Demi-douzaine - 6 parfums 3 ml', image: '/images/illustrations/mini-half-dozen.webp', description: 'Six mini-parfums 3 ml pour découvrir plusieurs fragrances.', volume: '6 x 3 ml', price: 6000, comparePrice: null, isPromo: true },
  { name: 'Douzaine - 12 parfums 3 ml', image: '/images/illustrations/mini-dozen.webp', description: 'Douze mini-parfums 3 ml pour varier les sensations.', volume: '12 x 3 ml', price: 12000, comparePrice: null, isPromo: true },
];

// ─── Collections ────────────────────────────────────────────────────────────
export function Collections() {
  const { data: categories } = useApi<CategoryDTO[]>('/api/categories', []);
  const pick = (slug: string) => categories?.find((c) => c.slug === slug);
  const cards = [
    { slug: 'femme', title: 'Elle', text: 'Fragrances féminines, florales et sensuelles.', c: pick('femme') },
    { slug: 'homme', title: 'Lui', text: 'La collection pour hommes, audacieuse et intense.', c: pick('homme') },
    { slug: 'mini-parfums', title: 'Mini-parfums 3 ml', text: 'Le format voyage des grandes marques.', c: pick('mini-parfums') },
    { slug: 'mixte', title: 'Mixte', text: 'Des essences à partager.', c: pick('mixte') },
  ];
  return (
    <section id="collections" className="relative py-24 sm:py-32">
      <div className="container-luxe">
        <Reveal>
          <SectionHeading eyebrow="Collections" title="Quatre univers, une seule signature." description="Explorez les collections SWEET CAROLINA et trouvez la fragrance qui vous ressemble." />
        </Reveal>
        <Stagger className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(({ slug, title, text, c }) => (
            <Item key={slug}>
              <Link to={`/boutique?category=${slug}`} className="group relative block aspect-[3/4] overflow-hidden bg-noir-2">
                <motion.img src={c?.image || COLLECTION_IMAGES[slug]} alt={title} loading="lazy" decoding="async" whileHover={{ scale: 1.05 }} transition={{ duration: 1.2 }} className="absolute inset-0 h-full w-full object-cover opacity-80 transition-opacity duration-700 group-hover:opacity-100" />
                <div className="absolute inset-0 bg-gradient-to-t from-noir via-noir/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="font-display text-3xl text-cream transition-colors group-hover:text-rose-powder">{title}</p>
                  <p className="mt-2 text-sm text-cream/65">{text}</p>
                  <p className="mt-4 inline-flex items-center gap-2 text-[11px] uppercase tracking-wide-luxe text-rose-powder">
                    Découvrir <ArrowRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" />
                  </p>
                  <span className="mt-2 block text-[10px] tracking-widest text-cream/40">{c ? `${c.productCount} produit${c.productCount > 1 ? 's' : ''}` : 'Bientôt disponible'}</span>
                </div>
              </Link>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

// ┐── Collection hommes (bleu nuit & or, inspirée de l'affiche) ───────────────
export function MenCollection() {
  const { settings } = useSettings();
  const { data } = useApi<{ items: ProductDTO[] }>('/api/products?category=homme&limit=8', []);
  const apiItems = data?.items ?? [];
  const items = apiItems.length > 0
    ? apiItems.map((p) => ({ name: p.name, brand: p.brand, reference: p.reference, image: p.images[0], slug: p.slug }))
    : MEN_FALLBACK;
  return (
    <section className="relative overflow-hidden bg-navy py-24 text-cream sm:py-32">
      <div className="pointer-events-none absolute inset-0 opacity-45">
        <img src="/images/illustrations/bg-men.webp" alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy/70 via-navy/40 to-navy" />
      <div className="container-luxe relative">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:items-center">
          <Reveal>
            <p className="eyebrow-gold mb-4">Collection pour hommes</p>
            <h2 className="font-display text-4xl leading-[1.05] text-balance sm:text-5xl lg:text-6xl">{settings.homepage.menTitle}</h2>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-cream/70">{settings.homepage.menSubtitle}</p>
            <p className="mt-6 text-xs leading-relaxed text-cream/50">Paco Rabanne · Armani · D&G · YSL · Hermès · Dior · Versace · Hugo Boss · Calvin Klein</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/boutique?category=homme" className="btn btn-gold">Voir toute la collection</Link>
              <Link to="/contact" className="btn btn-outline">Demander conseil</Link>
            </div>
          </Reveal>
          <div className="flex gap-4 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {items.map((p) => (
              <div key={p.reference} className="w-[220px] shrink-0 sm:w-[240px]">
                <Link to={`/produit/${p.slug}`} className="group block">
                  <div className="aspect-[4/5] overflow-hidden border border-gold/20 bg-noir-2">
                    <motion.img src={p.image} alt={`Illustration ${p.name}`} loading="lazy" decoding="async" whileHover={{ scale: 1.06 }} transition={{ duration: 1 }} className="h-full w-full object-cover" />
                  </div>
                  <p className="mt-3 text-[10px] uppercase tracking-widest text-gold">{p.brand}</p>
                  <p className="font-display text-lg leading-snug text-cream group-hover:text-gold-soft">{p.name}</p>
                  <p className="text-xs text-cream/50">Réf. {p.reference}</p>
                </Link>
              </div>
            ))}
            {items.length > 0 && (
              <Link to="/boutique?category=homme" className="flex w-[160px] shrink-0 flex-col items-center justify-center gap-3 border border-gold/20 bg-noir/30 text-center text-[11px] uppercase tracking-luxe text-gold transition-colors hover:bg-gold/10">
                Voir tout <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Vente flash 3 ml (noir & rose, inspirée de l'affiche) ───────────────────
function useCountdown(endsAt: string | null) {
  const [left, setLeft] = useState<number>(Math.max(0, endsAt ? new Date(endsAt).getTime() - Date.now() : 0));
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setLeft(Math.max(0, new Date(endsAt).getTime() - Date.now())), 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  if (!endsAt) return null;
  const d = Math.floor(left / 86400000);
  const h = Math.floor((left % 86400000) / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return { d, h, m, s, done: left <= 0 };
}

export function FlashSale() {
  const { settings } = useSettings();
  const { data: offers } = useApi<PromoOfferDTO[]>('/api/promo-offers', []);
  const { data: packs } = useApi<{ items: ProductDTO[] }>('/api/products?category=mini-parfums&limit=6', []);
  const offer = offers?.[0];
  const countdown = useCountdown(offer?.endsAt ?? null);
  const apiPacks = packs?.items ?? [];
  const displayPacks = apiPacks.length > 0
    ? apiPacks.map((p) => ({
        name: p.name,
        image: p.images[0],
        description: p.description,
        volume: p.volume,
        price: p.price,
        comparePrice: p.comparePrice,
        isPromo: p.isPromo,
      }))
    : PACK_FALLBACK;
  const benefits = [
    { icon: Car, title: 'Facile à transporter', text: 'Le format 3 ml se glisse dans un sac ou une poche.' },
    { icon: Gift, title: 'Idéal pour offrir', text: 'Une attention élégante à petit prix.' },
    { icon: ShieldCheck, title: '100 % authentique', text: 'Selon la communication de la boutique.', footnote: true },
    { icon: RotateCcw, title: 'Satisfait ou remboursé*', text: 'Dans les conditions annoncées par la boutique.', footnote: true },
  ];
  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 opacity-50">
        <img src="/images/illustrations/bg-flash.webp" alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-noir via-transparent to-noir" />
      <div className="container-luxe relative">
        <Reveal>
          <SectionHeading eyebrow={offer?.badge || 'Vente flash'} title={settings.homepage.flashTitle} description={settings.homepage.flashSubtitle} />
        </Reveal>

        {countdown && !countdown.done && (
          <Reveal className="mt-10 flex justify-center" delay={0.1}>
            <div className="glass-noir inline-flex items-center gap-3 rounded-full px-6 py-3" role="timer" aria-label="Fin de l'offre dans">
              <span className="text-[10px] uppercase tracking-luxe text-cream/60">Fin de l'offre</span>
              {[
                [countdown.d, 'j'],
                [countdown.h, 'h'],
                [countdown.m, 'min'],
                [countdown.s, 's'],
              ].map(([v, l], i) => (
                <span key={l as string} className="flex items-baseline gap-1">
                  {i > 0 && <span className="mr-1 text-cream/30">:</span>}
                  <span className="font-display text-2xl text-rose-powder tabular">{String(v).padStart(2, '0')}</span>
                  <span className="text-[10px] uppercase tracking-widest text-cream/50">{l as string}</span>
                </span>
              ))}
            </div>
          </Reveal>
        )}

        <Stagger className="mt-14 grid gap-6 md:grid-cols-2">
          {displayPacks.map((p) => (
            <Item key={p.name}>
              <div className="card-surface group grid overflow-hidden sm:grid-cols-[1fr_1.1fr]">
                <Link to="/boutique?category=mini-parfums" className="relative block aspect-square overflow-hidden sm:aspect-auto sm:min-h-[300px]">
                  <motion.img src={p.image} alt={`Illustration ${p.name}`} loading="lazy" decoding="async" whileHover={{ scale: 1.05 }} transition={{ duration: 1.2 }} className="absolute inset-0 h-full w-full object-cover" />
                  <span className="absolute left-4 top-4 bg-rose-powder px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-noir">3 ml</span>
                </Link>
                <div className="flex flex-col p-6 sm:p-8">
                  <p className="eyebrow">{p.isPromo ? 'Offre vente flash' : 'Mini-parfums'}</p>
                  <h3 className="mt-2 font-display text-2xl leading-tight text-cream sm:text-3xl">{p.name}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-cream/60">{p.description.split('\n')[0]}</p>
                  <div className="mt-5 flex items-end justify-between gap-3">
                    <Price value={p.price} compare={p.comparePrice} />
                    <span className="text-xs text-cream/50">{p.volume} · grandes marques</span>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link to="/boutique?category=mini-parfums" className="btn btn-primary btn-sm">Découvrir</Link>
                  </div>
                </div>
              </div>
            </Item>
          ))}
          {packs && packs.items.length === 0 && (
            <Item className="md:col-span-2">
              <EmptyState title="Offres 3 ml bientôt disponibles" description="La vente flash sera annoncée sur notre canal WhatsApp." action={<a className="btn btn-primary btn-sm" href={settings.socials.whatsapp} target="_blank" rel="noopener noreferrer">Suivre le canal</a>} />
            </Item>
          )}
        </Stagger>

        <Stagger className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((b) => (
            <Item key={b.title}>
              <div className="border border-white/[0.07] bg-white/[0.02] p-6 transition-colors duration-500 hover:border-rose-powder/30">
                <b.icon className="h-6 w-6 text-rose-powder" strokeWidth={1.4} />
                <p className="mt-4 font-display text-xl text-cream">{b.title}</p>
                <p className="mt-1 text-sm text-cream/55">{b.text}</p>
              </div>
            </Item>
          ))}
        </Stagger>
        <p className="mt-6 text-center text-[11px] text-cream/40">
          * Mentions reprises de la communication commerciale de la boutique.{' '}
          <Link to="/conditions-de-vente" className="text-cream/60 underline underline-offset-4 hover:text-rose-powder">Voir les conditions de vente</Link>.
        </p>
      </div>
    </section>
  );
}

// ─── Réseaux sociaux ────────────────────────────────────────────────────────
export function SocialSection() {
  const { settings } = useSettings();
  const { data: contents } = useApi<PromoContentDTO[]>('/api/promo-contents', []);
  const socials = [
    { name: 'whatsapp' as const, url: settings.socials.whatsapp, label: 'WhatsApp', desc: 'Canal officiel : nouveautés, offres et commande.' },
    { name: 'facebook' as const, url: settings.socials.facebook, label: 'Facebook', desc: 'La vie de la boutique et les collections.' },
    { name: 'tiktok' as const, url: settings.socials.tiktok, label: 'TikTok', desc: 'Vidéos, découvertes et coulisses.' },
    ...(settings.socials.instagram ? [{ name: 'instagram' as const, url: settings.socials.instagram, label: 'Instagram', desc: 'L\'univers visuel SWEET CAROLINA.' }] : []),
  ].filter((s) => s.url);
  const posts = (contents ?? []).filter((c) => !['sc-whatsapp', 'sc-facebook', 'sc-tiktok'].includes(c.id));
  return (
    <section className="relative border-t border-white/[0.06] bg-noir-2 py-24 sm:py-32">
      <div className="container-luxe">
        <Reveal>
          <SectionHeading eyebrow="Réseaux sociaux" title={settings.homepage.socialTitle} description={settings.homepage.socialSubtitle} />
        </Reveal>
        <Stagger className="mt-14 grid gap-5 sm:grid-cols-3">
          {socials.map((s) => (
            <Item key={s.name}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="group card-surface flex flex-col items-start p-7 transition-all duration-500 hover:-translate-y-1 hover:border-rose-powder/40">
                <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 text-rose-powder transition-colors duration-500 group-hover:border-rose-powder group-hover:bg-rose-powder group-hover:text-noir">
                  <BrandIcon name={s.name} className="h-6 w-6" />
                </span>
                <p className="mt-5 font-display text-2xl text-cream">{s.label}</p>
                <p className="mt-2 text-sm text-cream/55">{s.desc}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-[11px] uppercase tracking-wide-luxe text-rose-powder">Ouvrir <ArrowRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" /></span>
              </a>
            </Item>
          ))}
        </Stagger>
        {posts.length > 0 && (
          <>
            <p className="mt-16 mb-6 text-[11px] uppercase tracking-luxe text-rose-powder">Nos dernières publications</p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => {
                const brand = platformFromUrl(p.url) ?? 'facebook';
                return (
                  <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="group card-surface overflow-hidden">
                    {p.thumbnail ? (
                      <div className="aspect-video overflow-hidden"><img src={p.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>
                    ) : (
                      <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-navy to-noir-2 text-rose-powder"><BrandIcon name={brand} className="h-12 w-12" /></div>
                    )}
                    <div className="p-5">
                      <p className="text-[10px] uppercase tracking-widest text-cream/45">{PLATFORM_LABELS[p.platform] ?? p.platform}</p>
                      <p className="mt-1 font-display text-xl text-cream">{p.title}</p>
                      {p.caption && <p className="mt-1 line-clamp-2 text-sm text-cream/55">{p.caption}</p>}
                    </div>
                  </a>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

// ─── FAQ (aperçu) ───────────────────────────────────────────────────────────
export function FaqPreview() {
  const { data } = useApi<{ content: string }>('/api/pages/faq', []);
  const [open, setOpen] = useState<number | null>(0);
  const sections = (data?.content ?? '')
    .split(/\n## /)
    .slice(1)
    .map((s) => {
      const [q, ...rest] = s.split('\n');
      return { q: q.trim(), a: rest.join('\n').trim() };
    })
    .slice(0, 5);
  return (
    <section className="py-24 sm:py-32">
      <div className="container-luxe grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <Reveal>
          <SectionHeading align="left" eyebrow="FAQ" title="Questions fréquentes" description="Commande, paiement, livraison au Bénin : l'essentiel pour commander sereinement." />
          <Link to="/faq" className="btn btn-outline btn-sm mt-8">Toutes les questions</Link>
        </Reveal>
        <Stagger className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {sections.map((s, i) => (
            <Item key={s.q}>
              <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-6 py-5 text-left" aria-expanded={open === i}>
                <span className="font-display text-xl text-cream sm:text-2xl">{s.q}</span>
                <span className={`text-rose-powder transition-transform duration-300 ${open === i ? 'rotate-45' : ''}`}><Plus className="h-5 w-5" /></span>
              </button>
              <motion.div initial={false} animate={{ height: open === i ? 'auto' : 0, opacity: open === i ? 1 : 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                <p className="pb-5 text-sm leading-relaxed text-cream/65">{s.a}</p>
              </motion.div>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
