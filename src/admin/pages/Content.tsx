import { useEffect, useState } from 'react';
import { Plus, Save } from 'lucide-react';
import { useApi } from '@/hooks/useFetch';
import { useToast } from '@/hooks/useToast';
import { useSEO } from '@/lib/seo';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/format';
import { renderMarkdown } from '@/lib/markdown';
import type { PromoOfferDTO, PromoContentDTO } from '@shared/types';
import { Panel, Field, Input, Textarea, Select, Toggle, AButton, ConfirmButton, ImagePicker, Modal } from '../ui';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';

type Tab = 'offres' | 'reseaux' | 'pages';
const PAGE_SUGGESTIONS = ['a-propos', 'faq', 'livraison', 'conditions-de-vente', 'confidentialite'];

export function ContentPage() {
  useSEO('Administration — Contenus');
  const [tab, setTab] = useState<Tab>('offres');
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow mb-2">Communication</p>
        <h1 className="font-display text-3xl text-champagne sm:text-4xl">Contenus &amp; pages</h1>
        <p className="mt-1 text-sm text-cream/50">Offres promotionnelles, publications des réseaux sociaux et pages informatives.</p>
      </header>
      <div className="flex flex-wrap gap-1">
        {([['offres', 'Offres promotionnelles'], ['reseaux', 'Réseaux sociaux & vidéos'], ['pages', 'Pages & textes']] as Array<[Tab, string]>).map(([t, l]) => (
          <button key={t} onClick={() => setTab(t)} className={cn('rounded-full px-4 py-2 text-sm transition-colors', tab === t ? 'bg-rose-powder text-noir' : 'text-cream/60 hover:text-cream')}>{l}</button>
        ))}
      </div>
      {tab === 'offres' && <OffersTab />}
      {tab === 'reseaux' && <SocialTab />}
      {tab === 'pages' && <PagesTab />}
    </div>
  );
}

function OffersTab() {
  const { data, loading, error, refetch } = useApi<PromoOfferDTO[]>('/api/admin/promo-offers');
  const { data: products } = useApi<{ items: Array<{ id: string; name: string; price: number | null }> }>('/api/products?limit=60');
  const toast = useToast();
  const [editing, setEditing] = useState<Partial<PromoOfferDTO> | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    const payload = { ...editing, price: typeof editing.price === 'number' ? editing.price : null, productId: editing.productId || null, image: editing.image || null, endsAt: editing.endsAt || null };
    try {
      if (editing.id) await api.put(`/api/admin/promo-offers/${editing.id}`, payload); else await api.post('/api/admin/promo-offers', payload);
      toast.success('Offre enregistrée');
      setEditing(null);
      refetch();
    } catch (err) { toast.error('Enregistrement impossible', err instanceof ApiError ? err.message : undefined); } finally { setBusy(false); }
  };
  const remove = async (o: PromoOfferDTO) => { await api.del(`/api/admin/promo-offers/${o.id}`); toast.success('Offre supprimée'); refetch(); };
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBlock message={error} onRetry={refetch} />;
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
      <Panel title={editing?.id ? 'Modifier l\'offre' : 'Nouvelle offre'}>
        <form onSubmit={save} className="space-y-4">
          <Field label="Titre" required><Input value={editing?.title ?? ''} onChange={(e) => setEditing({ ...(editing ?? {}), title: e.target.value })} required /></Field>
          <Field label="Sous-titre"><Input value={editing?.subtitle ?? ''} onChange={(e) => setEditing({ ...(editing ?? {}), subtitle: e.target.value })} /></Field>
          <Field label="Description / avantages affichés"><Textarea value={editing?.description ?? ''} onChange={(e) => setEditing({ ...(editing ?? {}), description: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Badge"><Input value={editing?.badge ?? ''} onChange={(e) => setEditing({ ...(editing ?? {}), badge: e.target.value })} placeholder="Vente flash" /></Field>
            <Field label="Ordre"><Input type="number" value={editing?.sortOrder ?? 0} onChange={(e) => setEditing({ ...(editing ?? {}), sortOrder: Number(e.target.value) })} /></Field>
            <Field label="Prix mis en avant (FCFA)"><Input type="number" min={0} value={editing?.price ?? ''} onChange={(e) => setEditing({ ...(editing ?? {}), price: e.target.value === '' ? (null as unknown as number) : Number(e.target.value) })} /></Field>
            <Field label="Produit lié"><Select value={editing?.productId ?? ''} onChange={(e) => setEditing({ ...(editing ?? {}), productId: e.target.value })}><option value="">—</option>{products?.items.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
            <Field label="Fin de l'offre (compte à rebours)" hint="Laissez vide : aucun compte à rebours n'est affiché."><Input type="datetime-local" value={editing?.endsAt ? editing.endsAt.slice(0, 16) : ''} onChange={(e) => setEditing({ ...(editing ?? {}), endsAt: e.target.value ? new Date(e.target.value).toISOString() : '' })} /></Field>
          </div>
          <ImagePicker value={editing?.image ? [editing.image] : []} onChange={(urls) => setEditing({ ...(editing ?? {}), image: urls[0] ?? '' })} label="Visuel" />
          <Toggle checked={editing?.isActive ?? true} onChange={(v) => setEditing({ ...(editing ?? {}), isActive: v })} label="Active" description="Affichée sur la page d'accueil." />
          <div className="flex gap-2">
            <AButton type="submit" loading={busy}><Save className="h-4 w-4" /> Enregistrer</AButton>
            {editing && <AButton variant="ghost" onClick={() => setEditing(null)}>Annuler</AButton>}
          </div>
        </form>
      </Panel>
      <Panel title="Offres existantes" className="overflow-hidden">
        <ul className="divide-y divide-white/[0.06]">
          {(data ?? []).map((o) => (
            <li key={o.id} className="flex items-start gap-4 py-3">
              {o.image && <img src={o.image} alt="" className="h-14 w-14 rounded object-cover" />}
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-cream">{o.title}</span>
                <span className="block text-xs text-cream/45">{o.subtitle} · {o.isActive ? 'active' : 'désactivée'}{o.endsAt ? ` · fin ${new Date(o.endsAt).toLocaleString('fr-FR')}` : ' · sans échéance'}</span>
              </span>
              <button onClick={() => setEditing(o)} className="text-xs text-rose-powder hover:underline">Modifier</button>
              <ConfirmButton onConfirm={() => remove(o)}>Supprimer</ConfirmButton>
            </li>
          ))}
        </ul>
        <button onClick={() => setEditing({ isActive: true, sortOrder: 0 })} className="btn btn-outline btn-sm mt-4"><Plus className="h-4 w-4" /> Ajouter une offre</button>
      </Panel>
    </div>
  );
}

const EMPTY_CONTENT = { title: '', platform: 'tiktok', url: '', thumbnail: '', caption: '', isActive: true, sortOrder: 0 };

function SocialTab() {
  const { data, loading, error, refetch } = useApi<PromoContentDTO[]>('/api/admin/promo-contents');
  const toast = useToast();
  const [editing, setEditing] = useState<Partial<PromoContentDTO> | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    const payload = { ...editing, thumbnail: editing.thumbnail || null };
    try {
      if (editing.id) await api.put(`/api/admin/promo-contents/${editing.id}`, payload); else await api.post('/api/admin/promo-contents', payload);
      toast.success('Contenu enregistré');
      setEditing(null);
      refetch();
    } catch (err) { toast.error('Enregistrement impossible', err instanceof ApiError ? err.message : undefined); } finally { setBusy(false); }
  };
  const remove = async (c: PromoContentDTO) => { await api.del(`/api/admin/promo-contents/${c.id}`); toast.success('Contenu supprimé'); refetch(); };
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBlock message={error} onRetry={refetch} />;
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
      <Panel title={editing?.id ? 'Modifier le contenu' : 'Lier une publication ou une vidéo'} description="Collez l'URL d'une vraie publication (TikTok, Facebook, WhatsApp…). Aucun flux n'est généré automatiquement.">
        <form onSubmit={save} className="space-y-4">
          <Field label="Titre" required><Input value={editing?.title ?? ''} onChange={(e) => setEditing({ ...(editing ?? {}), title: e.target.value })} required /></Field>
          <Field label="Plateforme" required><Select value={editing?.platform ?? 'tiktok'} onChange={(e) => setEditing({ ...(editing ?? {}), platform: e.target.value })}>{['tiktok', 'facebook', 'instagram', 'whatsapp', 'youtube'].map((p) => <option key={p} value={p}>{p}</option>)}</Select></Field>
          <Field label="URL de la publication" required><Input type="url" value={editing?.url ?? ''} onChange={(e) => setEditing({ ...(editing ?? {}), url: e.target.value })} required placeholder="https://www.tiktok.com/@sweet.carolita.sh/video/…" /></Field>
          <Field label="Légende"><Textarea value={editing?.caption ?? ''} onChange={(e) => setEditing({ ...(editing ?? {}), caption: e.target.value })} rows={3} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ordre"><Input type="number" value={editing?.sortOrder ?? 0} onChange={(e) => setEditing({ ...(editing ?? {}), sortOrder: Number(e.target.value) })} /></Field>
          </div>
          <ImagePicker value={editing?.thumbnail ? [editing.thumbnail] : []} onChange={(urls) => setEditing({ ...(editing ?? {}), thumbnail: urls[0] ?? '' })} label="Miniature (facultatif)" />
          <Toggle checked={editing?.isActive ?? true} onChange={(v) => setEditing({ ...(editing ?? {}), isActive: v })} label="Affiché sur la boutique" />
          <div className="flex gap-2">
            <AButton type="submit" loading={busy}><Save className="h-4 w-4" /> Enregistrer</AButton>
            {editing && <AButton variant="ghost" onClick={() => setEditing(null)}>Annuler</AButton>}
          </div>
        </form>
      </Panel>
      <Panel title="Publications liées" className="overflow-hidden">
        <ul className="divide-y divide-white/[0.06]">
          {(data ?? []).map((c) => (
            <li key={c.id} className="flex items-start gap-4 py-3">
              {c.thumbnail ? <img src={c.thumbnail} alt="" className="h-14 w-14 rounded object-cover" /> : <span className="flex h-14 w-14 items-center justify-center rounded bg-noir-3 text-xs uppercase text-rose-powder">{c.platform}</span>}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-cream">{c.title}</span>
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="block truncate text-xs text-rose-powder/70 hover:text-rose-powder">{c.url}</a>
              </span>
              <button onClick={() => setEditing(c)} className="text-xs text-rose-powder hover:underline">Modifier</button>
              <ConfirmButton onConfirm={() => remove(c)}>Supprimer</ConfirmButton>
            </li>
          ))}
        </ul>
        <button onClick={() => setEditing({ ...EMPTY_CONTENT })} className="btn btn-outline btn-sm mt-4"><Plus className="h-4 w-4" /> Ajouter un contenu</button>
      </Panel>
    </div>
  );
}

function PagesTab() {
  const { data, loading, error, refetch } = useApi<Array<{ slug: string; title: string; content: string }>>('/api/admin/pages');
  const toast = useToast();
  const [slug, setSlug] = useState('faq');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [newSlug, setNewSlug] = useState('');
  useEffect(() => {
    const p = data?.find((x) => x.slug === slug);
    if (p) { setTitle(p.title); setContent(p.content); }
    else { setTitle(''); setContent(''); }
  }, [slug, data]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await api.put(`/api/admin/pages/${slug}`, { title, content }); toast.success('Page enregistrée'); refetch(); }
    catch (err) { toast.error('Enregistrement impossible', err instanceof ApiError ? err.message : undefined); } finally { setBusy(false); }
  };
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBlock message={error} onRetry={refetch} />;
  const slugs = Array.from(new Set([...(data ?? []).map((p) => p.slug), ...PAGE_SUGGESTIONS]));
  return (
    <Panel title="Pages informatives" description="Textes édités en Markdown : ## titre, - liste, **gras**, [lien](url).">
      <form onSubmit={save} className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Page" className="min-w-[220px]"><Select value={slug} onChange={(e) => setSlug(e.target.value)}>{slugs.map((s) => <option key={s} value={s}>/{s} — {data?.find((p) => p.slug === s)?.title ?? 'nouvelle'}</option>)}</Select></Field>
          <div className="flex items-center gap-2">
            <Input placeholder="nouvelle-page" value={newSlug} onChange={(e) => setNewSlug(e.target.value)} className="w-48" />
            <AButton variant="outline" size="sm" onClick={() => { if (newSlug.trim()) setSlug(newSlug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')); }}>Créer</AButton>
          </div>
        </div>
        <Field label="Titre" required><Input value={title} onChange={(e) => setTitle(e.target.value)} required /></Field>
        <Field label="Contenu (Markdown)"><Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={18} className="min-h-[360px] font-mono text-[13px]" /></Field>
        <div className="flex flex-wrap items-center gap-2">
          <AButton type="submit" loading={busy}><Save className="h-4 w-4" /> Enregistrer la page</AButton>
          <AButton variant="outline" onClick={() => setPreview(true)}>Aperçu</AButton>
          <a href={`/${slug}`} target="_blank" rel="noopener noreferrer" className="text-xs text-rose-powder hover:underline">Ouvrir la page publique</a>
        </div>
      </form>
      <Modal open={preview} onClose={() => setPreview(false)} title={title} wide>
        <div className="prose-luxe" dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }} />
      </Modal>
    </Panel>
  );
}
