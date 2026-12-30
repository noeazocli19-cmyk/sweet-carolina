import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Plus, Pencil, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { useApi } from '@/hooks/useFetch';
import { useToast } from '@/hooks/useToast';
import { useSEO } from '@/lib/seo';
import { api, ApiError, qs } from '@/lib/api';
import { formatFCFA, cn } from '@/lib/format';
import type { CategoryDTO, ProductDTO } from '@shared/types';
import { GENDERS, BRAND_CANDIDATES } from '@shared/constants';
import { Panel, Table, EmptyRow, SearchInput, Select, Field, Input, Textarea, Toggle, AButton, ConfirmButton, ImagePicker, StatusBadge } from '../ui';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';

const TABS = [
  { value: '', label: 'Tous' },
  { value: 'active', label: 'Publiés' },
  { value: 'inactive', label: 'Masqués' },
  { value: 'review', label: 'À vérifier' },
  { value: 'unpriced', label: 'Sans prix' },
  { value: 'outofstock', label: 'Rupture' },
];

export function ProductsPage() {
  useSEO('Administration — Produits');
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState(params.get('statut') ?? '');
  const { data, loading, error, refetch } = useApi<ProductDTO[]>(`/api/admin/products${qs({ q, status })}`);
  const toast = useToast();
  const toggle = async (p: ProductDTO) => {
    try {
      await api.patch(`/api/admin/products/${p.id}`, { isActive: !p.isActive });
      refetch();
    } catch (e) {
      toast.error('Modification impossible', e instanceof ApiError ? e.message : undefined);
    }
  };
  const remove = async (p: ProductDTO) => {
    try {
      await api.del(`/api/admin/products/${p.id}`);
      toast.success('Produit supprimé', p.name);
      refetch();
    } catch (e) {
      toast.error('Suppression impossible', e instanceof ApiError ? e.message : undefined);
    }
  };
  const rows = data ?? [];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Catalogue</p>
          <h1 className="font-display text-3xl text-champagne sm:text-4xl">Produits <span className="text-lg text-cream/40">({rows.length})</span></h1>
        </div>
        <Link to="/admin/produits/nouveau" className="btn btn-primary btn-sm"><Plus className="h-4 w-4" /> Ajouter un produit</Link>
      </header>

      <Panel className="overflow-hidden">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1">
            {TABS.map((t) => (
              <button key={t.value} onClick={() => setStatus(t.value)} className={cn('rounded-full px-3.5 py-1.5 text-xs transition-colors', status === t.value ? 'bg-rose-powder text-noir' : 'text-cream/60 hover:text-cream')}>{t.label}</button>
            ))}
          </div>
          <SearchInput value={q} onChange={setQ} placeholder="Nom, marque, référence…" />
        </div>
        {loading && !data ? <PageLoader /> : error ? <ErrorBlock message={error} onRetry={refetch} /> : (
          <Table head={['Produit', 'Réf.', 'Marque', 'Prix', 'Stock', 'Statut', 'Actions']}>
            {rows.length === 0 && <EmptyRow colSpan={7} text="Aucun produit ne correspond." />}
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-white/[0.03]">
                <td className="px-4 py-3">
                  <Link to={`/admin/produits/${p.id}`} className="flex items-center gap-3">
                    <img src={p.images[0]} alt="" className="h-12 w-12 rounded object-cover" />
                    <span className="min-w-0">
                      <span className="block max-w-[220px] truncate text-sm text-cream">{p.name}</span>
                      <span className="block text-xs text-cream/45">{p.category.name}{p.isPromo ? ' · Promo' : ''}{p.isFeatured ? ' · Nouveauté' : ''}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-cream/70">{p.reference}</td>
                <td className="px-4 py-3 text-cream/70">{p.brand}</td>
                <td className="px-4 py-3 tabular text-cream">{p.price != null ? formatFCFA(p.price) : <span className="text-[11px] uppercase tracking-widest text-gold">À définir</span>}</td>
                <td className="px-4 py-3 text-cream/70">{p.trackStock ? <span className={cn(p.stock <= 0 && 'text-red-300')}>{p.stock}</span> : <span className="text-cream/40">Non suivi</span>}</td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-2">
                    {p.needsReview && <span title="Donnée relevée d'affiche à vérifier" className="text-gold"><AlertTriangle className="h-4 w-4" /></span>}
                    <StatusBadge value={p.isActive ? 'active' : 'inactive'} map={{ active: 'Publié', inactive: 'Masqué' }} tone={{ active: 'bg-emerald-400/15 text-emerald-300', inactive: 'bg-white/10 text-cream/50' }} />
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-2">
                    <Link to={`/admin/produits/${p.id}`} className="flex items-center gap-1 text-xs text-rose-powder hover:underline"><Pencil className="h-3.5 w-3.5" /> Modifier</Link>
                    <button onClick={() => void toggle(p)} className="flex items-center gap-1 text-xs text-cream/55 hover:text-cream" title={p.isActive ? 'Masquer de la boutique' : 'Publier dans la boutique'}>{p.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{p.isActive ? 'Masquer' : 'Publier'}</button>
                    <ConfirmButton onConfirm={() => remove(p)}>Supprimer</ConfirmButton>
                  </span>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  );
}

export function ProductFormPage() {
  const { id } = useParams();
  const isNew = !id;
  useSEO(isNew ? 'Administration — Nouveau produit' : 'Administration — Modifier un produit');
  const navigate = useNavigate();
  const toast = useToast();
  const { data: categories } = useApi<CategoryDTO[]>('/api/admin/categories');
  const { data: existing, loading } = useApi<ProductDTO>(isNew ? null : `/api/admin/products/${id}`);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    reference: '', name: '', brand: '', description: '', categoryId: '', gender: 'homme', volume: '', price: '', comparePrice: '',
    trackStock: true, stock: '0', isActive: true, isFeatured: false, isBestseller: false, isPromo: false, illustrationOnly: true, needsReview: false, sortOrder: '0',
    notes: { top: '', heart: '', base: '' }, images: [] as string[],
  });
  useEffect(() => {
    if (existing) {
      setForm({
        reference: existing.reference, name: existing.name, brand: existing.brand, description: existing.description, categoryId: existing.categoryId, gender: existing.gender, volume: existing.volume,
        price: existing.price?.toString() ?? '', comparePrice: existing.comparePrice?.toString() ?? '', trackStock: existing.trackStock, stock: String(existing.stock), isActive: existing.isActive,
        isFeatured: existing.isFeatured, isBestseller: existing.isBestseller, isPromo: existing.isPromo, illustrationOnly: existing.illustrationOnly, needsReview: existing.needsReview, sortOrder: String(existing.sortOrder),
        notes: { top: existing.notes?.top?.join(', ') ?? '', heart: existing.notes?.heart?.join(', ') ?? '', base: existing.notes?.base?.join(', ') ?? '' }, images: existing.images,
      });
    }
  }, [existing]);
  useEffect(() => {
    if (!form.categoryId && categories?.length) setForm((f) => ({ ...f, categoryId: f.categoryId || categories[0].id }));
  }, [categories, form.categoryId]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    if (!form.reference.trim()) return setErrors({ reference: 'La référence est requise.' });
    if (!form.name.trim()) return setErrors({ name: 'Le nom est requis.' });
    if (!form.categoryId) return setErrors({ categoryId: 'Choisissez une catégorie.' });
    if (form.price && form.comparePrice && Number(form.comparePrice) <= Number(form.price)) return setErrors({ comparePrice: 'Le prix barré doit être supérieur au prix.' });
    const payload = {
      reference: form.reference.trim(), name: form.name.trim(), brand: form.brand.trim(), description: form.description, categoryId: form.categoryId, gender: form.gender, volume: form.volume,
      price: form.price === '' ? null : Number(form.price), comparePrice: form.comparePrice === '' ? null : Number(form.comparePrice),
      trackStock: form.trackStock, stock: Number(form.stock) || 0, isActive: form.isActive, isFeatured: form.isFeatured, isBestseller: form.isBestseller, isPromo: form.isPromo,
      illustrationOnly: form.illustrationOnly, needsReview: form.needsReview, sortOrder: Number(form.sortOrder) || 0, images: form.images,
      notes: { top: list(form.notes.top), heart: list(form.notes.heart), base: list(form.notes.base) },
    };
    setSaving(true);
    try {
      const r = isNew ? await api.post<{ id: string }>('/api/admin/products', payload) : await api.put<{ id: string }>(`/api/admin/products/${id}`, payload);
      toast.success(isNew ? 'Produit créé' : 'Produit mis à jour', form.name);
      navigate(`/admin/produits/${r.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        const d = err.details as { fieldErrors?: Record<string, string[]> } | undefined;
        const fe = d?.fieldErrors ?? {};
        setErrors(Object.fromEntries(Object.entries(fe).map(([k, v]) => [k, v[0]])));
        toast.error('Enregistrement impossible', err.message);
      } else toast.error('Enregistrement impossible');
    } finally {
      setSaving(false);
    }
  };

  if (!isNew && loading) return <PageLoader />;
  if (!isNew && !existing) return <ErrorBlock message="Produit introuvable." />;

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">{isNew ? 'Catalogue' : existing ? `Réf. ${existing.reference}` : ''}</p>
          <h1 className="font-display text-3xl text-champagne sm:text-4xl">{isNew ? 'Nouveau produit' : 'Modifier le produit'}</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/produits" className="btn btn-ghost btn-sm">Annuler</Link>
          {existing && <a href={`/produit/${existing.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">Voir la fiche</a>}
          <AButton type="submit" loading={saving}>{isNew ? 'Créer le produit' : 'Enregistrer'}</AButton>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="space-y-6">
          <Panel title="Identité du produit">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Référence" required error={errors.reference} hint="Unique : 301, 302, 001, FR49…"><Input value={form.reference} onChange={(e) => set('reference', e.target.value)} invalid={!!errors.reference} /></Field>
              <Field label="Marque" required><Input list="brands" value={form.brand} onChange={(e) => set('brand', e.target.value)} /><datalist id="brands">{BRAND_CANDIDATES.map((b) => <option key={b} value={b} />)}</datalist></Field>
              <Field label="Nom" required error={errors.name} className="sm:col-span-2"><Input value={form.name} onChange={(e) => set('name', e.target.value)} invalid={!!errors.name} /></Field>
              <Field label="Catégorie" required error={errors.categoryId}>
                <Select value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>{categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
              </Field>
              <Field label="Genre"><Select value={form.gender} onChange={(e) => set('gender', e.target.value as 'homme')}>{GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}</Select></Field>
              <Field label="Contenance" hint="Ex. : 3 ml, 50 ml, 100 ml"><Input value={form.volume} onChange={(e) => set('volume', e.target.value)} /></Field>
              <Field label="Ordre d'affichage"><Input type="number" min={0} value={form.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} /></Field>
            </div>
            <Field label="Description" className="mt-4"><Textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={5} /></Field>
          </Panel>

          <Panel title="Notes olfactives" description="Uniquement si elles sont vérifiées ; laissez vide sinon. Séparez les notes par des virgules.">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Notes de tête"><Input value={form.notes.top} onChange={(e) => set('notes', { ...form.notes, top: e.target.value })} placeholder="Bergamote, poivre rose…" /></Field>
              <Field label="Notes de cœur"><Input value={form.notes.heart} onChange={(e) => set('notes', { ...form.notes, heart: e.target.value })} placeholder="Lavande, safran…" /></Field>
              <Field label="Notes de fond"><Input value={form.notes.base} onChange={(e) => set('notes', { ...form.notes, base: e.target.value })} placeholder="Ambre, bois…" /></Field>
            </div>
          </Panel>

          <Panel title="Images" description="Formats JPG, PNG ou WebP — 10 Mo maximum. La première image est l'image principale.">
            <ImagePicker multiple value={form.images} onChange={(urls) => set('images', urls)} label="Visuels du produit" />
            <div className="mt-4 max-w-md"><Toggle checked={form.illustrationOnly} onChange={(v) => set('illustrationOnly', v)} label="Visuels d'illustration" description="La fiche signale que l'image n'est pas une photographie du produit réel." /></div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Prix & stock">
            <div className="grid gap-4">
              <Field label="Prix (FCFA)" hint="Laissez vide pour « prix sur demande » — le produit se commandera via WhatsApp."><Input type="number" min={0} value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="6000" /></Field>
              <Field label="Prix barré (FCFA)" error={errors.comparePrice} hint="Optionnel : affiché barré à côté du prix."><Input type="number" min={0} value={form.comparePrice} onChange={(e) => set('comparePrice', e.target.value)} invalid={!!errors.comparePrice} /></Field>
              <Toggle checked={form.trackStock} onChange={(v) => set('trackStock', v)} label="Suivre le stock" description="Décrémenté automatiquement à chaque commande." />
              {form.trackStock && <Field label="Stock disponible"><Input type="number" min={0} value={form.stock} onChange={(e) => set('stock', e.target.value)} /></Field>}
            </div>
          </Panel>
          <Panel title="Visibilité">
            <div className="space-y-2">
              <Toggle checked={form.isActive} onChange={(v) => set('isActive', v)} label="Publié dans la boutique" description="Décochez pour masquer sans supprimer." />
              <Toggle checked={form.isPromo} onChange={(v) => set('isPromo', v)} label="Promotion" description="Affiché dans « Promotions » et avec un badge Promo." />
              <Toggle checked={form.isFeatured} onChange={(v) => set('isFeatured', v)} label="Nouveauté / mise en avant" description="Affiché dans « Nouveautés » et sur l'accueil." />
              <Toggle checked={form.isBestseller} onChange={(v) => set('isBestseller', v)} label="Meilleure vente" />
              <Toggle checked={form.needsReview} onChange={(v) => set('needsReview', v)} label="Donnée à vérifier" description="Référence relevée d'une affiche : à confirmer avant publication définitive." />
            </div>
          </Panel>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Link to="/admin/produits" className="btn btn-ghost btn-sm">Annuler</Link>
        <AButton type="submit" loading={saving}>{isNew ? 'Créer le produit' : 'Enregistrer les modifications'}</AButton>
      </div>
    </form>
  );
}
