import { useSEO } from '@/lib/seo';
import { useSettings } from '@/hooks/useSettings';
import { useApi } from '@/hooks/useFetch';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { Hero } from '@/components/home/Hero';
import { Collections, MenCollection, FlashSale, SocialSection, FaqPreview } from '@/components/home/Sections';
import { ProductCard } from '@/components/shop/ProductCard';
import { SectionHeading } from '@/components/ui/Misc';
import { Reveal, Stagger, Item } from '@/components/ui/Reveal';
import type { ProductDTO } from '@shared/types';

export function HomePage() {
  const { settings } = useSEOBrand();
  useSEO(undefined, settings.seo.description);
  const { data: bestsellers } = useApi<{ items: ProductDTO[] }>('/api/products?category=meilleures-ventes&limit=4', []);
  const { data: featured } = useApi<{ items: ProductDTO[] }>('/api/products?featured=1&limit=4', []);
  const highlight = bestsellers && bestsellers.items.length > 0 ? { title: 'Nos meilleures ventes', items: bestsellers.items, to: '/boutique?category=meilleures-ventes' } : featured && featured.items.length > 0 ? { title: 'Nouveautés', items: featured.items, to: '/boutique?category=nouveautes' } : null;

  return (
    <>
      <Hero />
      <Collections />
      <MenCollection />
      {highlight && (
        <section className="py-24 sm:py-32">
          <div className="container-luxe">
            <Reveal><SectionHeading eyebrow="Sélection" title={highlight.title} /></Reveal>
            <Stagger className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-4 sm:gap-x-6">
              {highlight.items.map((p, i) => <Item key={p.id}><ProductCard product={p} index={i} /></Item>)}
            </Stagger>
            <Reveal className="mt-12 text-center">
              <Link to={highlight.to} className="btn btn-outline">Voir toute la sélection <ArrowRight className="h-4 w-4" /></Link>
            </Reveal>
          </div>
        </section>
      )}
      <FlashSale />
      <SocialSection />
      <FaqPreview />
      {/* Bandeau éditorial */}
      <section className="relative overflow-hidden py-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(200,164,93,0.12),transparent_60%)]" />
        <div className="container-luxe relative text-center">
          <Reveal>
            <p className="font-display text-3xl italic leading-snug text-champagne sm:text-4xl lg:text-5xl">« Le parfum est le dernier détail&nbsp;— celui que l'on remarque quand on ferme les yeux. »</p>
            <p className="mt-6 text-[11px] uppercase tracking-luxe text-cream/50">{settings.brand.name} · {settings.brand.city}</p>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function useSEOBrand() {
  return useSettings();
}
