import { useEffect } from 'react';
import { useSettings } from '@/hooks/useSettings';

/** Métadonnées par page (SPA) : titre + description. */
export function useSEO(title?: string, description?: string) {
  const { settings } = useSettings();
  useEffect(() => {
    const site = settings?.seo.title ?? 'SWEET CAROLINA';
    document.title = title ? `${title} | ${site}` : site;
    const desc = description ?? settings?.seo.description ?? '';
    let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'description');
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', desc);
    const og = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    og?.setAttribute('content', document.title);
  }, [title, description, settings]);
}
