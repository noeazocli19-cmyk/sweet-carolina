import { useParams } from 'react-router';
import { useApi } from '@/hooks/useFetch';
import { renderMarkdown } from '@/lib/markdown';
import { useSEO } from '@/lib/seo';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';
import { NotFoundPage } from './NotFoundPage';

export function MarkdownPage({ slug: slugProp, fallbackTitle }: { slug?: string; fallbackTitle?: string }) {
  const params = useParams();
  const slug = slugProp ?? params.slug ?? '';
  const { data, loading, error } = useApi<{ title: string; content: string }>(`/api/pages/${slug}`);
  useSEO(data?.title ?? fallbackTitle ?? slug);
  if (loading) return <PageLoader label="Chargement de la page" />;
  if (error === 'Page introuvable.') return <NotFoundPage />;
  if (error || !data) return <div className="container-luxe pt-32 pb-24"><ErrorBlock message={error ?? 'Page introuvable.'} /></div>;
  return (
    <div className="container-luxe max-w-3xl pt-28 pb-24 sm:pt-32">
      <p className="eyebrow mb-4">SWEET CAROLINA</p>
      <h1 className="font-display text-4xl text-champagne sm:text-5xl">{data.title}</h1>
      <div className="prose-luxe mt-10 max-w-none">{<div dangerouslySetInnerHTML={{ __html: renderMarkdown(data.content) }} />}</div>
    </div>
  );
}
