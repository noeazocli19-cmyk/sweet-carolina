import { useParams } from 'react-router';
import { useApi } from '@/hooks/useFetch';
import { renderMarkdown } from '@/lib/markdown';
import { useSEO } from '@/lib/seo';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';
import { NotFoundPage } from './NotFoundPage';

const STATIC_PAGES: Record<string, { title: string; content: string }> = {
  'a-propos': {
    title: 'À propos',
    content: `## SWEET CAROLINA

SWEET CAROLINA est une boutique de parfumerie en ligne basée au Bénin, proposant des fragrances de grandes marques au format classique et en mini-parfums 3 ml.

## Notre promesse

- Des mini-parfums faciles à transporter et à offrir.
- Un accueil personnalisé sur WhatsApp.
- Une livraison à Cotonou et dans les environs.

Écrivez-nous depuis la page [Contact](/contact).`,
  },
  faq: {
    title: 'Questions fréquentes',
    content: `## Comment commander ?

Ajoutez vos articles au panier puis validez la commande. Vous pouvez aussi commander directement sur WhatsApp.

## Quels sont les moyens de paiement ?

Le paiement à la livraison ou par Mobile Money peut être proposé après confirmation par le vendeur.

## Combien coûtent la livraison ?

Les frais dépendent de votre quartier et du montant. Ils sont confirmés sur WhatsApp avant validation.

## L'offre « 260 parfums 3 ml » comprend-elle 260 parfums ?

Non. 260 désigne le nombre de références disponibles. Les offres sont une demi-douzaine à 6 000 FCFA et une douzaine à 12 000 FCFA.

## Puis-je être remboursé ?

La vente flash est présentée avec une garantie « Satisfait ou remboursé » dans les conditions annoncées par la boutique.`,
  },
};

export function MarkdownPage({ slug: slugProp, fallbackTitle }: { slug?: string; fallbackTitle?: string }) {
  const params = useParams();
  const slug = slugProp ?? params.slug ?? '';
  const { data, loading, error } = useApi<{ title: string; content: string }>(`/api/pages/${slug}`);
  const fallback = STATIC_PAGES[slug];
  const effectiveData = data ?? (error && fallback ? fallback : null);
  useSEO(data?.title ?? fallbackTitle ?? slug);
  if (loading && !effectiveData) return <PageLoader label="Chargement de la page" />;
  if (error === 'Page introuvable.' && !fallback) return <NotFoundPage />;
  if ((error || !data) && !effectiveData) return <div className="container-luxe pt-32 pb-24"><ErrorBlock message={error ?? 'Page introuvable.'} /></div>;
  if (!effectiveData) return null;
  return (
    <div className="container-luxe max-w-3xl pt-28 pb-24 sm:pt-32">
      <p className="eyebrow mb-4">SWEET CAROLINA</p>
      <h1 className="font-display text-4xl text-champagne sm:text-5xl">{effectiveData.title}</h1>
      <div className="prose-luxe mt-10 max-w-none">{<div dangerouslySetInnerHTML={{ __html: renderMarkdown(effectiveData.content) }} />}</div>
    </div>
  );
}
