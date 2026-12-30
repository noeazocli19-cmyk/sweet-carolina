import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Menu, Search, ShoppingBag, User, X, ChevronDown, ChevronRight } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import { useApi } from '@/hooks/useFetch';
import { BrandIcon } from '@/components/ui/BrandIcon';
import { cn } from '@/lib/format';
import type { CategoryDTO } from '@shared/types';

export function Logo({ className, imgClassName, priority }: { className?: string; imgClassName?: string; priority?: boolean }) {
  const { settings } = useSettings();
  return (
    <Link to="/" className={cn('inline-flex items-center justify-center', className)} aria-label={`${settings.brand.name} — Accueil`}>
      <img
        src={settings.brand.logo.replace(/\.png$/, '.webp')}
        alt={`Logo ${settings.brand.name}`}
        width={160}
        height={160}
        fetchPriority={priority ? 'high' : undefined}
        className={cn('h-20 w-20 object-contain sm:h-24 sm:w-24', imgClassName)}
      />
    </Link>
  );
}

const NAV_BASE = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/boutique', label: 'Boutique' },
  { to: '/boutique?category=homme', label: 'Homme' },
  { to: '/boutique?category=femme', label: 'Femme' },
  { to: '/boutique?category=promotions', label: 'Promotions' },
  { to: '/a-propos', label: 'À propos' },
  { to: '/contact', label: 'Contact' },
];

function useNavItems() {
  const { data: categories } = useApi<CategoryDTO[]>('/api/categories', []);
  return useMemo(() => {
    const collections = (categories ?? []).filter((c) => !['homme', 'femme'].includes(c.slug)).map((c) => ({ to: `/boutique?category=${c.slug}`, label: c.name.replace(/^Parfums (pour |mixtes)/, '') }));
    return [
      NAV_BASE[0],
      NAV_BASE[1],
      NAV_BASE[2],
      NAV_BASE[3],
      { to: '/boutique', label: 'Collections', children: collections },
      NAV_BASE[4],
      NAV_BASE[5],
      NAV_BASE[6],
    ];
  }, [categories]);
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const { count, open: openCart } = useCart();
  const { user } = useAuth();
  const location = useLocation();
  const nav = useNavItems();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Ferme le menu à chaque navigation et remonte en haut
  useEffect(() => {
    setMenuOpen(false);
    document.documentElement.classList.remove('lenis-lock');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname, location.search]);

  useEffect(() => {
    document.documentElement.classList.toggle('lenis-lock', menuOpen);
    return () => document.documentElement.classList.remove('lenis-lock');
  }, [menuOpen]);

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500',
          scrolled || menuOpen ? 'glass-noir border-b border-white/[0.06]' : 'border-b border-transparent bg-gradient-to-b from-noir/80 to-transparent',
        )}
      >
        <div className="container-luxe grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-3 sm:py-2 lg:grid-cols-[1fr_auto_1fr]">
          {/* Gauche : navigation desktop / burger mobile */}
          <div className="flex items-center">
            <button
              onClick={() => setMenuOpen(true)}
              className="flex h-11 w-11 items-center justify-center text-cream transition-colors hover:text-rose-powder lg:hidden"
              aria-label="Ouvrir le menu"
              aria-expanded={menuOpen}
            >
              <Menu className="h-5 w-5" strokeWidth={1.6} />
            </button>
            <nav className="hidden items-center gap-5 whitespace-nowrap lg:flex xl:gap-7" aria-label="Navigation principale">
              {nav.slice(0, 4).map((item) => (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={'end' in item && item.end}
                  className={({ isActive }) => cn('link-underline text-[11px] uppercase tracking-wide-luxe text-cream/80 transition-colors hover:text-cream xl:text-[12px]', isActive && item.to !== '/boutique' && 'nav-active')}
                >
                  {item.label}
                </NavLink>
              ))}
              <div
                className="relative"
                onMouseEnter={() => setCollectionsOpen(true)}
                onMouseLeave={() => setCollectionsOpen(false)}
              >
                <button
                  onClick={() => setCollectionsOpen((v) => !v)}
                  className={cn('flex items-center gap-1 text-[11px] uppercase tracking-wide-luxe text-cream/80 transition-colors hover:text-cream xl:text-[12px]', collectionsOpen && 'text-rose-powder')}
                  aria-expanded={collectionsOpen}
                >
                  Collections <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-300', collectionsOpen && 'rotate-180')} />
                </button>
                <AnimatePresence>
                  {collectionsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.25 }}
                      className="absolute left-1/2 top-full z-50 w-64 -translate-x-1/2 pt-4"
                    >
                      <ul className="glass-noir border border-white/10 py-2">
                        {'children' in nav[4] && nav[4].children?.map((c) => (
                          <li key={c.to}>
                            <Link to={c.to} className="flex items-center justify-between px-5 py-2.5 text-sm text-cream/80 transition-colors hover:bg-white/5 hover:text-rose-powder">
                              {c.label} <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                            </Link>
                          </li>
                        ))}
                        <li className="mt-1 border-t border-white/10 pt-1">
                          <Link to="/boutique" className="flex items-center justify-between px-5 py-2.5 text-sm text-rose-powder transition-colors hover:bg-white/5">
                            Toute la boutique <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </li>
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              {nav.slice(5).map((item) => (
                <NavLink key={item.label} to={item.to} className={({ isActive }) => cn('link-underline text-[11px] uppercase tracking-wide-luxe text-cream/80 transition-colors hover:text-cream xl:text-[12px]', isActive && 'nav-active')}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Centre : logo officiel */}
          <Logo className="justify-self-center" priority />

          {/* Droite : recherche, compte, panier */}
          <div className="flex items-center justify-end gap-1 sm:gap-2">
            <button onClick={() => setSearchOpen(true)} className="flex h-11 w-11 items-center justify-center text-cream transition-colors hover:text-rose-powder" aria-label="Rechercher">
              <Search className="h-5 w-5" strokeWidth={1.6} />
            </button>
            <Link to={user ? '/compte' : '/connexion'} className="hidden h-11 w-11 items-center justify-center text-cream transition-colors hover:text-rose-powder sm:flex" aria-label="Mon compte">
              <User className="h-5 w-5" strokeWidth={1.6} />
            </Link>
            <button onClick={openCart} className="relative flex h-11 w-11 items-center justify-center text-cream transition-colors hover:text-rose-powder" aria-label={`Panier (${count} article${count > 1 ? 's' : ''})`}>
              <ShoppingBag className="h-5 w-5" strokeWidth={1.6} />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-powder px-1 text-[10px] font-semibold text-noir tabular"
                  >
                    {count > 99 ? '99+' : count}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>
      </header>

      {/* Menu mobile plein écran */}
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} nav={nav} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

function MobileMenu({ open, onClose, nav, user }: { open: boolean; onClose: () => void; nav: ReturnType<typeof useNavItems>; user?: boolean }) {
  const { settings } = useSettings();
  const { user: account } = useAuth();
  const reduce = useReducedMotion();
  const socials = settings.socials;
  const links = [
    { to: '/', label: 'Accueil' },
    { to: '/boutique', label: 'Boutique' },
    { to: '/boutique?category=homme', label: 'Homme' },
    { to: '/boutique?category=femme', label: 'Femme' },
    ...['mini-parfums', 'mixte', 'grandes-marques', 'nouveautes', 'meilleures-ventes'].map((s) => ({
      to: `/boutique?category=${s}`,
      label: { 'mini-parfums': 'Mini-parfums 3 ml', mixte: 'Parfums mixtes', 'grandes-marques': 'Grandes marques', nouveautes: 'Nouveautés', 'meilleures-ventes': 'Meilleures ventes' }[s] ?? s,
    })),
    { to: '/boutique?category=promotions', label: 'Promotions' },
    { to: '/a-propos', label: 'À propos' },
    { to: '/contact', label: 'Contact' },
    { to: account ? '/compte' : '/connexion', label: account ? 'Mon compte' : 'Connexion' },
  ];
  void nav;
  void user;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex flex-col bg-noir/95 backdrop-blur-xl lg:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.35 }}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="grain absolute inset-0" />
          <div className="relative flex items-center justify-between px-5 py-3">
            <Logo className="scale-[0.8] justify-self-start" imgClassName="h-14 w-14" />
            <button onClick={onClose} className="flex h-11 w-11 items-center justify-center text-cream hover:text-rose-powder" aria-label="Fermer le menu">
              <X className="h-6 w-6" strokeWidth={1.4} />
            </button>
          </div>
          <nav className="relative flex-1 overflow-y-auto px-8 pt-4" aria-label="Navigation mobile">
            <ul className="flex flex-col">
              {links.map((l, i) => (
                <motion.li
                  key={l.to + l.label}
                  initial={{ opacity: 0, x: reduce ? 0 : -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + i * 0.045, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link to={l.to} className="flex items-center justify-between border-b border-white/[0.06] py-4 font-display text-[26px] text-cream transition-colors hover:text-rose-powder">
                    {l.label}
                    <ChevronRight className="h-4 w-4 text-rose-powder/60" />
                  </Link>
                </motion.li>
              ))}
            </ul>
          </nav>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="relative flex items-center justify-between px-8 pb-8">
            <p className="text-[10px] uppercase tracking-luxe text-cream/40">{settings.brand.name}</p>
            <div className="flex items-center gap-4">
              {socials.whatsapp && <a href={socials.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="text-cream/70 transition-colors hover:text-rose-powder"><BrandIcon name="whatsapp" /></a>}
              {socials.facebook && <a href={socials.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-cream/70 transition-colors hover:text-rose-powder"><BrandIcon name="facebook" /></a>}
              {socials.tiktok && <a href={socials.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="text-cream/70 transition-colors hover:text-rose-powder"><BrandIcon name="tiktok" /></a>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const { data } = useApi<{ items: Array<{ slug: string; name: string; brand: string; reference: string; images: string[]; price: number | null }> }>(
    q.trim().length >= 2 ? `/api/products?q=${encodeURIComponent(q.trim())}&limit=6` : null,
  );
  const go = (to: string) => {
    onClose();
    setQ('');
    navigate(to);
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex flex-col bg-noir/95 backdrop-blur-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Recherche">
          <div className="container-luxe flex items-center gap-4 border-b border-white/10 py-4">
            <Search className="h-5 w-5 text-rose-powder" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && q.trim() && go(`/boutique?q=${encodeURIComponent(q.trim())}`)}
              placeholder="Rechercher un parfum, une marque, une référence…"
              className="h-12 flex-1 bg-transparent font-display text-xl text-cream outline-none placeholder:text-cream/30 sm:text-2xl"
              aria-label="Rechercher"
            />
            <button onClick={onClose} className="flex h-11 w-11 items-center justify-center text-cream/70 hover:text-rose-powder" aria-label="Fermer la recherche">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="container-luxe flex-1 overflow-y-auto py-6">
            {q.trim().length < 2 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-2 text-[11px] uppercase tracking-luxe text-cream/50">Suggestions</span>
                {['Dior', 'Armani', 'Paco Rabanne', '3 ml', 'Hugo Boss'].map((s) => (
                  <button key={s} onClick={() => go(`/boutique?q=${encodeURIComponent(s)}`)} className="border border-white/10 px-4 py-2 text-sm text-cream/70 transition-colors hover:border-rose-powder/50 hover:text-rose-powder">
                    {s}
                  </button>
                ))}
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {data?.items.length === 0 && <li className="py-8 text-sm text-cream/60">Aucun résultat pour « {q} ».</li>}
                {data?.items.map((p) => (
                  <li key={p.slug}>
                    <button onClick={() => go(`/produit/${p.slug}`)} className="flex w-full items-center gap-4 py-3 text-left transition-colors hover:text-rose-powder">
                      <img src={p.images[0]} alt="" className="h-14 w-14 rounded-md object-cover" loading="lazy" />
                      <span className="flex-1">
                        <span className="block text-sm text-cream">{p.name}</span>
                        <span className="block text-xs text-cream/50">{p.brand} · {p.reference}</span>
                      </span>
                      <span className="text-xs text-cream/60">{p.price != null ? `${p.price.toLocaleString('fr-FR')} FCFA` : 'Sur demande'}</span>
                    </button>
                  </li>
                ))}
                <li>
                  <button onClick={() => go(`/boutique?q=${encodeURIComponent(q.trim())}`)} className="mt-4 text-[11px] uppercase tracking-wide-luxe text-rose-powder hover:underline">
                    Voir tous les résultats →
                  </button>
                </li>
              </ul>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
