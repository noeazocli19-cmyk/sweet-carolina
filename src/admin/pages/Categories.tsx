import { useEffect, useState } from 'react';
import { useApi } from '@/hooks/useFetch';
import { useToast } from '@/hooks/useToast';
import { useSEO } from '@/lib/seo';
import { api, ApiError } from '@/lib/api';
import { Panel, Field, Input, Toggle, AButton, ConfirmButton, ImagePicker } from '../ui';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';
import type { CategoryDTO } from '@shared/types';

const EMPTY = { slug: '', name: '', description: '', image: '', sortOrder: '0', isActive: true };

export function CategoriesPage() {
  useSEO('Administration — Catégories');
  const { data, loading, error, refetch } = useApi<CategoryDTO[]>('/api/admin/categories');
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  useEffect(() => { if (editing === null) setForm(EMPTY); }, [editing]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const payload = { slug: form.slug, name: form.name, description: form.description, image: form.image || null, sortOrder: Number(form.sortOrder) || 0, isActive: form.isActive };
    try {
      if (editing) await api.put(`/api/admin/categories/${editing}`, payload); else await api.post('/api/admin/categories', payload);
      toast.success(editing ? 'Catégorie mise à jour' : 'Catégorie créée');
      setEditing(null);
      refetch();
    } catch (err) {
      toast.error('Enregistrement impossible', err instanceof ApiError ? err.message : undefined);
    } finally { setBusy(false); }
  };
  const remove = async (c: CategoryDTO) => {
    try { await api.del(`/api/admin/categories/${c.id}`); toast.success('Catégorie supprimée'); refetch(); }
    catch (err) { toast.error('Suppression impossible', err instanceof ApiError ? err.message : undefined); }
  };
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBlock message={error} onRetry={refetch} />;
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow mb-2">Catalogue</p>
        <h1 className="font-display text-3xl text-champagne sm:text-4xl">Catégories</h1>
      </header>
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel title={editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Nom" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
            <Field label="Identifiant (URL)" required hint="Lettres, chiffres et tirets. Ex. : mini-parfums"><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required pattern="[\w-]+" /></Field>
            <Field label="Description"><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <Field label="Ordre d'affichage"><Input type="number" min={0} value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} /></Field>
            <ImagePicker value={form.image ? [form.image] : []} onChange={(urls) => setForm({ ...form, image: urls[0] ?? '' })} label="Visuel de la catégorie" />
            <Toggle checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} label="Visible dans la boutique" />
            <div className="flex gap-2">
              <AButton type="submit" loading={busy}>{editing ? 'Enregistrer' : 'Créer la catégorie'}</AButton>
              {editing && <AButton variant="ghost" onClick={() => setEditing(null)}>Annuler</AButton>}
            </div>
          </form>
        </Panel>
        <Panel title="Catégories existantes" className="overflow-hidden">
          <ul className="divide-y divide-white/[0.06]">
            {(data ?? []).map((c) => (
              <li key={c.id} className="flex items-center gap-4 py-3">
                {c.image ? <img src={c.image} alt="" className="h-12 w-12 rounded object-cover" /> : <span className="h-12 w-12 rounded bg-noir-3" />}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-cream">{c.name} <span className="ml-1 text-[10px] text-cream/40">/{c.slug}</span></span>
                  <span className="block text-xs text-cream/45">{c.productCount} produit(s) · {c.isActive ? 'visible' : 'masquée'}</span>
                </span>
                <button onClick={() => { setEditing(c.id); setForm({ slug: c.slug, name: c.name, description: c.description, image: c.image ?? '', sortOrder: String(c.sortOrder), isActive: c.isActive }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="text-xs text-rose-powder hover:underline">Modifier</button>
                <ConfirmButton onConfirm={() => remove(c)}>Supprimer</ConfirmButton>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
