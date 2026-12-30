import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useApi } from '@/hooks/useFetch';
import { useSEO } from '@/lib/seo';
import { useSettings } from '@/hooks/useSettings';
import { qs } from '@/lib/api';
import { cn, formatFCFA } from '@/lib/format';
import { ProductCard } from '@/components/shop/ProductCard';
import { Button } from '@/components/ui/Button';
import { EmptyState, PageLoader, ErrorBlock } from '@/components/ui/Misc';
import { SORT_OPTIONS, GENDERS } from '@shared/constants';
import type { CategoryDTO, ProductListResponse } from '@shared/types';
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCT_RESPONSE } from '@/data/fallbackCatalog';

const TITLES: Record<string, string> = {
  '': 'Tous les parfums',
  homme: 'Parfums pour hommes',
  femme: 'Parfums pour femmes',
  mixte: 'Parfums mixtes',
  'mini-parfums': 'Mini-parfums 3 ml',
  'grandes-marques': 'Grandes marques',
  nouveautes: 'Nouveautés',
  promotions: 'Promotions',
  'meilleures-ventes': 'Meilleures ventes',
};
const SUBTITLES: Record<string, string> = {
  homme: 'La collection pour hommes SWEET CAROLINA : des fragrances audacieuses signées par les plus grandes maisons.',
  femme: 'Des fragrances féminines, florales et sensuelles, pour révéler votre personnalité.',
  mixte: 'Des essences à partager, pour lui et pour elle.',
  'mini-parfums': 'Le format voyage 3 ml des grandes marques : facile à transporter, idéal pour offrir.',
  'grandes-marques': 'Paco Rabanne, Dior, Armani, YSL, Hermès, Versace, Hugo Boss, Calvin Klein et plus.',
  nouveautes: 'Les dernières références arrivées dans la boutique.',
  promotions: 'Les offres du moment, dont la vente flash 260 parfums 3 ml.',
  'meilleures-ventes': 'Les parfums les plus commandés par nos clients.',
  '': 'Parfums pour hommes, pour femmes, mixtes et mini-parfums 3 ml des grandes marques. Livraison à Cotonou et commande par WhatsApp.',
};

export function ShopPage() {
  const [params, setParams] = useSearchParams();
  // Filtres dépliés par défaut sur grand écran, repliés sur mobile
  const [desktop] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches);
  const { settings } = useSettings();
  const category = params.get('category') ?? '';
  const q = params.get('q') ?? '';
  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);
  useEffect(() => {
    const t = setTimeout(() => {
      if (search !== q) {
        const next = new URLSearchParams(params);
        if (search) next.set('q', search);
        else next.delete('q');
        next.delete('page');
        setParams(next, { replace: true });
      }
    }, 400);
    return () => clearTimeout(t);
  }, [search, q, params, setParams]);

  const url = qs({
    q: q || undefined,
    category: category || undefined,
    gender: params.get('gender') || undefined,
    brand: params.get('brand') || undefined,
    sort: params.get('sort') || undefined,
    availability: params.get('availability') || undefined,
    min: params.get('min') || undefined,
    max: params.get('max') || undefined,
    page: params.get('page') || 1,
    limit: 12,
  });
  const { data, loading, error, refetch } = useApi<ProductListResponse>(`/api/products${url}`);
  const { data: categories, error: categoriesError } = useApi<CategoryDTO[]>('/api/categories', []);
  const effectiveData = data ?? (error ? FALLBACK_PRODUCT_RESPONSE : null);
  const effectiveCategories = categories ?? (categoriesError ? FALLBACK_CATEGORIES : []);
  useSEO(TITLES[category] ?? 'Boutique', SUBTITLES[category] ?? settings.seo.description);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === '') next.delete(k);
      else next.set(k, v);
    }
    next.delete('page');
    setParams(next);
  };

  const activeFilters = useMemo(() => ['gender', 'brand', 'availability', 'min', 'max'].filter((k) => params.get(k)), [params]);
  const currentCategoryName = effectiveCategories.find((c) => c.slug === category)?.name ?? TITLES[category] ?? 'Boutique';

  return (
    <div className="pt-24 sm:pt-28">
      {/* En-tête boutique */}
      <section className="relative overflow-hidden border-b border-white/[0.06] py-14 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(232,166,181,0.14),transparent_60%)]" />
        <div className="container-luxe relative">
          <p className="eyebrow mb-4">Boutique</p>
          <h1 className="font-display text-4xl text-champagne sm:text-5xl lg:text-6xl">{currentCategoryName}</h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-cream/65">{SUBTITLES[category] ?? settings.seo.description}</p>
          {q && (
            <p className="mt-4 inline-flex items-center gap-2 border border-rose-powder/30 px-3 py-1.5 text-sm text-cream/70">
              Recherche : <span className="text-rose-powder">« {q} »</span>
              <button onClick={() => { setSearch(''); update({ q: null }); }} aria-label="Effacer la recherche"><X className="h-3.5 w-3.5" /></button>
            </p>
          )}
        </div>
      </section>

      <section className="container-luxe py-10 sm:py-14">
        {/* Barre de recherche + tri */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/40" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un parfum, une marque…" className="field pl-11" aria-label="Rechercher dans la boutique" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {activeFilters.length > 0 && (
              <button onClick={() => update({ gender: null, brand: null, availability: null, min: null, max: null })} className="text-[11px] uppercase tracking-wide-luxe text-rose-powder hover:underline">
                Réinitialiser les filtres ({activeFilters.length})
              </button>
            )}
            <label className="flex items-center gap-3 text-xs uppercase tracking-widest text-cream/60">
              <SlidersHorizontal className="h-4 w-4" /> Trier
              <select value={params.get('sort') ?? 'default'} onChange={(e) => update({ sort: e.target.value === 'default' ? null : e.target.value })} className="field w-auto py-2.5 text-xs capitalize tracking-normal">
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value} className="bg-noir-2">{o.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
          {/* Filtres */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <details className="group border-b border-white/[0.08] py-4 lg:border-none lg:py-0" {...(desktop ? { open: true } : {})}>
              <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] uppercase tracking-luxe text-rose-powder">
                Catégories <span className="lg:hidden group-open:hidden">+</span><span className="hidden lg:hidden group-open:inline">−</span>
              </summary>
              <ul className="mt-4 space-y-2.5">
                <li><button onClick={() => update({ category: null })} className={cn('link-underline text-sm transition-colors', !category ? 'text-rose-powder' : 'text-cream/65 hover:text-cream')}>Tous les parfums</button></li>
                {effectiveCategories.map((c) => (
                  <li key={c.slug} className="flex items-center justify-between">
                    <button onClick={() => update({ category: c.slug })} className={cn('link-underline text-left text-sm transition-colors', category === c.slug ? 'text-rose-powder' : 'text-cream/65 hover:text-cream')}>{c.name}</button>
                    <span className="text-xs text-cream/35 tabular">{c.productCount}</span>
                  </li>
                ))}
              </ul>
            </details>
            <details className="group border-b border-white/[0.08] py-4 lg:border-none lg:py-0" {...(desktop ? { open: true } : {})}>
              <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] uppercase tracking-luxe text-rose-powder lg:mt-8">Genre <span className="lg:hidden group-open:hidden">+</span><span className="hidden lg:hidden group-open:inline">−</span></summary>
              <ul className="mt-4 flex flex-wrap gap-2 lg:flex-col lg:space-y-2.5">
                {GENDERS.map((g) => (
                  <li key={g.value}>
                    <button onClick={() => update({ gender: params.get('gender') === g.value ? null : g.value })} className={cn('border px-3 py-1.5 text-sm transition-colors lg:border-0 lg:p-0', params.get('gender') === g.value ? 'border-rose-powder text-rose-powder' : 'border-white/10 text-cream/65 hover:text-cream lg:border-white/10 lg:px-3 lg:py-1.5')}>
                      {g.label}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
            <details className="group border-b border-white/[0.08] py-4 lg:border-none lg:py-0" {...(desktop ? { open: true } : {})}>
              <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] uppercase tracking-luxe text-rose-powder lg:mt-8">Marques <span className="lg:hidden group-open:hidden">+</span><span className="hidden lg:hidden group-open:inline">−</span></summary>
              <ul className="mt-4 max-h-56 space-y-2 overflow-y-auto lg:max-h-none">
                {(effectiveData?.brands ?? []).map((b) => (
                  <li key={b.name}>
                    <button onClick={() => update({ brand: params.get('brand') === b.name ? null : b.name })} className={cn('flex w-full items-center justify-between text-left text-sm transition-colors', params.get('brand') === b.name ? 'text-rose-powder' : 'text-cream/65 hover:text-cream')}>
                      <span>{b.name}</span><span className="text-xs text-cream/35 tabular">{b.count}</span>
                    </button>
                  </li>
                ))}
                {!effectiveData && <li className="skeleton h-4 w-32" />}
              </ul>
            </details>
            <details className="group border-b border-white/[0.08] py-4 lg:border-none lg:py-0" {...(desktop ? { open: true } : {})}>
              <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] uppercase tracking-luxe text-rose-powder lg:mt-8">Disponibilité <span className="lg:hidden group-open:hidden">+</span><span className="hidden lg:hidden group-open:inline">−</span></summary>
              <label className="mt-4 flex items-center gap-3 text-sm text-cream/70">
                <input type="checkbox" checked={params.get('availability') === 'in-stock'} onChange={(e) => update({ availability: e.target.checked ? 'in-stock' : null })} className="h-4 w-4 accent-[#E8A6B5]" />
                En stock uniquement
              </label>
            </details>
            <details className="group py-4 lg:border-none lg:py-0" {...(desktop ? { open: true } : {})}>
              <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] uppercase tracking-luxe text-rose-powder lg:mt-8">Prix (FCFA) <span className="lg:hidden group-open:hidden">+</span><span className="hidden lg:hidden group-open:inline">−</span></summary>
              <div className="mt-4 flex items-center gap-3">
                <input type="number" min={0} placeholder="Min" value={params.get('min') ?? ''} onChange={(e) => update({ min: e.target.value || null })} className="field py-2 text-sm" aria-label="Prix minimum" />
                <span className="text-cream/30">—</span>
                <input type="number" min={0} placeholder="Max" value={params.get('max') ?? ''} onChange={(e) => update({ max: e.target.value || null })} className="field py-2 text-sm" aria-label="Prix maximum" />
              </div>
              {effectiveData && effectiveData.priceRange.max > 0 && <p className="mt-2 text-xs text-cream/40">Fourchette : {formatFCFA(effectiveData.priceRange.min)} – {formatFCFA(effectiveData.priceRange.max)}</p>}
            </details>
          </aside>

          {/* Grille produits */}
          <div className="min-w-0">
            {loading && !data && (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i}><div className="skeleton aspect-[4/5]" /><div className="skeleton mt-4 h-4 w-2/3" /><div className="skeleton mt-2 h-3 w-1/3" /></div>
                ))}
              </div>
            )}
            {error && !effectiveData && <ErrorBlock message={error} onRetry={refetch} />}
            {effectiveData && effectiveData.items.length === 0 && (
              <EmptyState
                icon={<SearchX className="h-7 w-7" strokeWidth={1.4} />}
                title={q ? `Aucun résultat pour « ${q} »` : category === 'nouveautes' ? 'Aucune nouveauté référencée pour le moment' : 'Aucun produit dans cette catégorie pour le moment'}
                description="Les références de la boutique sont mises à jour régulièrement. Contactez-nous sur WhatsApp pour connaître la disponibilité d'une fragrance."
                action={<Button variant="outline" size="sm" onClick={() => { setSearch(''); setParams({}, { replace: true }); }}>Voir toute la boutique</Button>}
              />
            )}
            {effectiveData && effectiveData.items.length > 0 && (
              <>
                <p className="mb-6 text-xs text-cream/45">{effectiveData.total} produit{effectiveData.total > 1 ? 's' : ''}{q ? ` pour « ${q} »` : ''}</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:gap-x-8">
                  {effectiveData.items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
                </div>
                {effectiveData.pages > 1 && (
                  <nav className="mt-14 flex items-center justify-center gap-2" aria-label="Pagination">
                    {Array.from({ length: effectiveData.pages }).map((_, i) => (
                      <button key={i} onClick={() => update({ page: String(i + 1) })} className={cn('flex h-10 w-10 items-center justify-center border text-sm transition-colors', effectiveData.page === i + 1 ? 'border-rose-powder bg-rose-powder text-noir' : 'border-white/10 text-cream/60 hover:border-rose-powder/50 hover:text-cream')} aria-current={effectiveData.page === i + 1 ? 'page' : undefined}>
                        {i + 1}
                      </button>
                    ))}
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
