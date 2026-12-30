import { Link } from 'react-router';
import { Mail, MapPin, Clock, Phone } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';
import { useApi } from '@/hooks/useFetch';
import { BrandIcon } from '@/components/ui/BrandIcon';
import { Logo } from './Header';
import type { CategoryDTO, PromoContentDTO } from '@shared/types';
import { PLATFORM_LABELS } from '@shared/constants';

export function Footer() {
  const { settings } = useSettings();
  const { data: categories } = useApi<CategoryDTO[]>('/api/categories', []);
  const { data: contents } = useApi<PromoContentDTO[]>('/api/promo-contents', []);
  const { data: pages } = useApi<Array<{ slug: string; title: string }>>('/api/pages', []);
  const s = settings.socials;
  const contact = settings.contact;
  const socialList = [
    { name: 'whatsapp' as const, url: s.whatsapp, label: 'WhatsApp' },
    { name: 'facebook' as const, url: s.facebook, label: 'Facebook' },
    { name: 'tiktok' as const, url: s.tiktok, label: 'TikTok' },
    ...(s.instagram ? [{ name: 'instagram' as const, url: s.instagram, label: 'Instagram' }] : []),
  ].filter((x) => x.url);
  const customerPages = (pages ?? []).filter((p) => ['faq', 'livraison', 'conditions-de-vente', 'confidentialite'].includes(p.slug));

  return (
    <footer className="relative border-t border-white/[0.06] bg-noir">
      <div className="container-luxe grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr] lg:gap-10">
        <div>
          <Logo className="justify-start" imgClassName="h-20 w-20 sm:h-24 sm:w-24" />
          <p className="mt-5 max-w-sm font-display text-xl italic leading-snug text-cream/80">{settings.brand.tagline}</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream/55">
            {settings.brand.name} — {settings.brand.shopName}. Parfums de grandes marques au format classique et mini-parfums 3 ml. {settings.brand.city}, {settings.brand.country}.
          </p>
          <div className="mt-6 flex items-center gap-3">
            {socialList.map((x) => (
              <a key={x.name} href={x.url!} target="_blank" rel="noopener noreferrer" aria-label={x.label} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-cream/70 transition-all duration-300 hover:border-rose-powder/60 hover:text-rose-powder">
                <BrandIcon name={x.name} className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <FooterCol title="Boutique">
          <FooterLink to="/boutique">Tous les parfums</FooterLink>
          {(categories ?? []).filter((c) => c.productCount > 0).map((c) => (
            <FooterLink key={c.slug} to={`/boutique?category=${c.slug}`}>{c.name}</FooterLink>
          ))}
          <FooterLink to="/boutique?category=nouveautes">Nouveautés</FooterLink>
          <FooterLink to="/boutique?category=promotions">Promotions</FooterLink>
        </FooterCol>

        <FooterCol title="Information">
          <FooterLink to="/a-propos">À propos</FooterLink>
          <FooterLink to="/contact">Contact</FooterLink>
          {customerPages.map((p) => (
            <FooterLink key={p.slug} to={`/${p.slug}`}>{p.title}</FooterLink>
          ))}
          <FooterLink to="/suivi-commande">Suivre ma commande</FooterLink>
          {contents && contents.length > 0 && (
            <div className="mt-6">
              <p className="mb-3 text-[11px] uppercase tracking-wide-luxe text-cream/40">Nos comptes</p>
              <ul className="space-y-2">
                {contents.map((ct) => (
                  <li key={ct.id}>
                    <a href={ct.url} target="_blank" rel="noopener noreferrer" className="link-underline inline-flex items-center gap-2 text-sm text-cream/65 transition-colors hover:text-rose-powder">
                      <BrandIcon name={(ct.platform as 'whatsapp' | 'facebook' | 'tiktok' | 'instagram') ?? 'facebook'} className="h-3.5 w-3.5" />
                      {PLATFORM_LABELS[ct.platform] ?? ct.platform}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </FooterCol>

        <FooterCol title="Contact">
          <ul className="space-y-3 text-sm text-cream/65">
            {contact.phone && (
              <li className="flex items-start gap-3"><Phone className="mt-0.5 h-4 w-4 text-rose-powder" /> <span dir="ltr">{contact.phone}</span></li>
            )}
            {contact.email && (
              <li className="flex items-start gap-3"><Mail className="mt-0.5 h-4 w-4 text-rose-powder" /> <a href={`mailto:${contact.email}`} className="link-underline">{contact.email}</a></li>
            )}
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 text-rose-powder" />
              <span>{[contact.address, contact.city || settings.brand.city, contact.country || settings.brand.country].filter(Boolean).join(', ')}</span>
            </li>
            {contact.hours && (
              <li className="flex items-start gap-3"><Clock className="mt-0.5 h-4 w-4 text-rose-powder" /> <span>{contact.hours}</span></li>
            )}
          </ul>
          <Link to="/contact" className="btn btn-outline btn-sm mt-6">Nous écrire</Link>
        </FooterCol>
      </div>

      <div className="border-t border-white/[0.06]">
        <div className="container-luxe flex flex-col items-center justify-between gap-3 py-6 text-[11px] uppercase tracking-widest text-cream/40 sm:flex-row">
          <p>© {new Date().getFullYear()} {settings.brand.name} · {settings.brand.shopName}. Tous droits réservés.</p>
          <div className="flex items-center gap-5">
            <Link to="/conditions-de-vente" className="transition-colors hover:text-cream">Conditions de vente</Link>
            <Link to="/confidentialite" className="transition-colors hover:text-cream">Confidentialité</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-5 text-[11px] uppercase tracking-luxe text-rose-powder">{title}</p>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  );
}
function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link to={to} className="link-underline text-sm text-cream/65 transition-colors hover:text-rose-powder">{children}</Link>
    </li>
  );
}
