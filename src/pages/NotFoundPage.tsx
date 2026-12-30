import { Link } from 'react-router';
import { useSEO } from '@/lib/seo';
import { ButtonLink } from '@/components/ui/Button';

export function NotFoundPage() {
  useSEO('Page introuvable', 'Cette page n\'existe pas.');
  return (
    <section className="grain relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6 pt-24 text-center">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(232,166,181,0.18),transparent_60%)]" />
      <p className="eyebrow relative">Erreur 404</p>
      <h1 className="relative mt-4 font-display text-[clamp(3.5rem,12vw,9rem)] leading-none text-champagne">Perdu&nbsp;?</h1>
      <p className="relative mt-6 max-w-md text-[15px] leading-relaxed text-cream/65">Cette page s'est évaporée comme un parfum. Retournez à la boutique pour retrouver vos fragrances.</p>
      <div className="relative mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink to="/" variant="primary">Accueil</ButtonLink>
        <ButtonLink to="/boutique" variant="outline">Boutique</ButtonLink>
      </div>
      <Link to="/contact" className="relative mt-8 text-[11px] uppercase tracking-wide-luxe text-cream/50 hover:text-rose-powder">Nous contacter</Link>
    </section>
  );
}
