import { useEffect, useState, type ReactNode } from 'react';
import { useApi } from '@/hooks/useFetch';
import { useToast } from '@/hooks/useToast';
import { useSettings } from '@/hooks/useSettings';
import { useSEO } from '@/lib/seo';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/format';
import type { ShopSettings } from '@shared/settings';
import { Panel, Field, Input, Textarea, Toggle, AButton, ImagePicker } from '../ui';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';
import { Button } from '@/components/ui/Button';

export function SettingsPage() {
  useSEO('Administration — Paramètres');
  const { data, loading, error, refetch } = useApi<ShopSettings>('/api/admin/settings');
  const toast = useToast();
  const { refresh } = useSettings();
  const [busy, setBusy] = useState<string | null>(null);
  const [local, setLocal] = useState<ShopSettings | null>(null);
  useEffect(() => { setLocal(data ?? null); }, [data]);
  useEffect(() => {
    const id = window.location.hash.replace('#', '');
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
  }, []);
  if (loading && !data) return <PageLoader />;
  if (error || !local) return <ErrorBlock message={error ?? 'Paramètres indisponibles.'} onRetry={refetch} />;

  const save = async (key: keyof ShopSettings) => {
    if (!local) return;
    setBusy(key);
    try {
      await api.put(`/api/admin/settings/${key}`, local[key]);
      toast.success('Paramètres enregistrés');
      refetch();
      refresh();
    } catch (err) {
      toast.error('Enregistrement impossible', err instanceof ApiError ? err.message : undefined);
    } finally {
      setBusy(null);
    }
  };
  const set = <K extends keyof ShopSettings>(key: K, patch: Partial<ShopSettings[K]>) => setLocal((l) => (l ? { ...l, [key]: { ...(l[key] as object), ...patch } } as ShopSettings : l));
  const u = local;

  const Save = ({ k, label = 'Enregistrer' }: { k: keyof ShopSettings; label?: string }) => <AButton onClick={() => void save(k)} loading={busy === k}>{label}</AButton>;

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow mb-2">Configuration</p>
        <h1 className="font-display text-3xl text-champagne sm:text-4xl">Paramètres de la boutique</h1>
      </header>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel id="marque" title="Marque" description="Le nom commercial est configurable ; le logo officiel n'est jamais redessiné." className="scroll-mt-24" actions={<Save k="brand" />}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom de la marque"><Input value={u.brand.name} onChange={(e) => set('brand', { name: e.target.value })} /></Field>
            <Field label="Nom de la boutique"><Input value={u.brand.shopName} onChange={(e) => set('brand', { shopName: e.target.value })} /></Field>
            <Field label="Devise"><Input value={u.brand.currency} onChange={(e) => set('brand', { currency: e.target.value })} /></Field>
            <Field label="Ville"><Input value={u.brand.city} onChange={(e) => set('brand', { city: e.target.value })} /></Field>
            <Field label="Pays"><Input value={u.brand.country} onChange={(e) => set('brand', { country: e.target.value })} /></Field>
            <Field label="Slogan"><Input value={u.brand.tagline} onChange={(e) => set('brand', { tagline: e.target.value })} /></Field>
          </div>
          <div className="mt-4"><ImagePicker value={[u.brand.logo]} onChange={(urls) => set('brand', { logo: urls[0] ?? u.brand.logo })} label="Logo" /></div>
          <p className="mt-2 text-[11px] text-cream/40">Fichier original conservé dans <code>public/brand/</code>.</p>
        </Panel>

        <Panel id="whatsapp" title="WhatsApp" description="Deux numéros figurent sur des affiches différentes : sélectionnez le numéro officiel. Tant qu'aucun n'est choisi, les boutons de commande WhatsApp orientent vers le canal." className="scroll-mt-24" actions={<Save k="whatsapp" />}>
          <div className="space-y-2">
            {u.whatsapp.candidates.map((n) => (
              <label key={n} className={cn('flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 transition-colors', u.whatsapp.number === n ? 'border-rose-powder bg-rose-powder/5' : 'border-white/10 hover:border-white/25')}>
                <input type="radio" name="wa" className="accent-[#E8A6B5]" checked={u.whatsapp.number === n} onChange={() => set('whatsapp', { number: n })} />
                <span className="text-sm text-cream" dir="ltr">{n}</span>
                <span className="ml-auto text-[10px] uppercase tracking-widest text-cream/40">affiche</span>
              </label>
            ))}
            <label className={cn('flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 transition-colors', u.whatsapp.number && !u.whatsapp.candidates.includes(u.whatsapp.number) ? 'border-rose-powder bg-rose-powder/5' : 'border-white/10 hover:border-white/25')}>
              <input type="radio" name="wa" className="accent-[#E8A6B5]" checked={!!u.whatsapp.number && !u.whatsapp.candidates.includes(u.whatsapp.number)} onChange={() => set('whatsapp', { number: u.whatsapp.number || '+229 ' })} />
              <Input value={u.whatsapp.number && !u.whatsapp.candidates.includes(u.whatsapp.number) ? u.whatsapp.number : ''} onChange={(e) => set('whatsapp', { number: e.target.value })} placeholder="Autre numéro (+229 …)" dir="ltr" className="max-w-xs" />
            </label>
            <button type="button" onClick={() => set('whatsapp', { number: '' })} className="text-xs text-cream/50 hover:text-rose-powder">Aucun numéro sélectionné (orienter vers le canal)</button>
          </div>
          <Field label="Canal WhatsApp officiel" className="mt-4"><Input value={u.whatsapp.channelUrl} onChange={(e) => set('whatsapp', { channelUrl: e.target.value })} /></Field>
          {u.whatsapp.number ? (
            <a href={`https://wa.me/${u.whatsapp.number.replace(/\D/g, '')}?text=${encodeURIComponent('Bonjour, message de test depuis l\'administration.')}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm mt-3">Tester le numéro sur WhatsApp</a>
          ) : (
            <p className="mt-3 rounded-md border border-gold/30 bg-gold/5 px-3 py-2 text-xs text-gold-soft">Aucun numéro officiel sélectionné : les boutons « Commander sur WhatsApp » renvoient vers le canal officiel.</p>
          )}
        </Panel>

        <Panel id="reseaux" title="Réseaux sociaux" description="Chaque icône ouvre le compte officiel correspondant." className="scroll-mt-24" actions={<Save k="socials" />}>
          <div className="grid gap-4">
            <Field label="WhatsApp (canal)"><Input value={u.socials.whatsapp} onChange={(e) => set('socials', { whatsapp: e.target.value })} /></Field>
            <Field label="Facebook"><Input value={u.socials.facebook} onChange={(e) => set('socials', { facebook: e.target.value })} /></Field>
            <Field label="TikTok"><Input value={u.socials.tiktok} onChange={(e) => set('socials', { tiktok: e.target.value })} /></Field>
            <Field label="Instagram (facultatif)"><Input value={u.socials.instagram} onChange={(e) => set('socials', { instagram: e.target.value })} /></Field>
          </div>
        </Panel>

        <Panel id="contact" title="Coordonnées de contact" className="scroll-mt-24" actions={<Save k="contact" />}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Téléphone"><Input value={u.contact.phone} onChange={(e) => set('contact', { phone: e.target.value })} dir="ltr" /></Field>
            <Field label="E-mail"><Input type="email" value={u.contact.email} onChange={(e) => set('contact', { email: e.target.value })} /></Field>
            <Field label="Adresse"><Input value={u.contact.address} onChange={(e) => set('contact', { address: e.target.value })} /></Field>
            <Field label="Ville"><Input value={u.contact.city} onChange={(e) => set('contact', { city: e.target.value })} /></Field>
            <Field label="Horaires" className="sm:col-span-2"><Input value={u.contact.hours} onChange={(e) => set('contact', { hours: e.target.value })} placeholder="Lun – Sam, 9h – 18h" /></Field>
          </div>
        </Panel>

        <Panel id="livraison" title="Livraison" description="« Confirmés par le vendeur » : les frais sont annoncés à la validation. « Frais configurés » : calculés selon la ville." className="scroll-mt-24" actions={<Save k="delivery" />}>
          <div className="space-y-3">
            <Field label="Mode">
              <select className="field" value={u.delivery.mode} onChange={(e) => set('delivery', { mode: e.target.value as 'quote' })}>
                <option value="quote" className="bg-noir-2">Frais confirmés par le vendeur</option>
                <option value="fixed" className="bg-noir-2">Frais configurés ci-dessous</option>
              </select>
            </Field>
            {u.delivery.mode === 'fixed' && (
              <>
                <Field label="Frais par défaut (FCFA)"><Input type="number" min={0} value={u.delivery.fixedFee} onChange={(e) => set('delivery', { fixedFee: Number(e.target.value) })} /></Field>
                <Field label="Livraison offerte à partir de (FCFA)"><Input type="number" min={0} value={u.delivery.freeThreshold ?? ''} onChange={(e) => set('delivery', { freeThreshold: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
                <Field label="Zones (ville : frais)">
                  <Textarea value={u.delivery.zones.map((z) => `${z.city}: ${z.fee}`).join('\n')} onChange={(e) => set('delivery', { zones: e.target.value.split('\n').map((l) => l.split(/[:;]/)).filter((p) => p[0]?.trim()).map((p) => ({ city: p[0].trim(), fee: Number(p[1]) || 0 })) })} placeholder="Cotonou: 1000&#10;Calavi: 1500" />
                </Field>
              </>
            )}
            <Toggle checked={u.delivery.pickupAvailable} onChange={(v) => set('delivery', { pickupAvailable: v })} label="Retrait sur place proposé" />
            <Field label="Texte du retrait"><Input value={u.delivery.pickupText} onChange={(e) => set('delivery', { pickupText: e.target.value })} /></Field>
          </div>
        </Panel>

        <Panel id="paiement" title="Paiement" description="Aucun paiement n'est simulé : les moyens ci-dessous sont confirmés par le vendeur." className="scroll-mt-24" actions={<Save k="payment" />}>
          <div className="space-y-3">
            <Toggle checked={u.payment.cashOnDelivery} onChange={(v) => set('payment', { cashOnDelivery: v })} label="Paiement à la livraison" />
            <Toggle checked={u.payment.mobileMoney.enabled} onChange={(v) => set('payment', { mobileMoney: { ...u.payment.mobileMoney, enabled: v } })} label="Mobile Money (paiement à la confirmation)" description="Les numéros sont communiqués au client après validation de la commande." />
            {u.payment.mobileMoney.numbers.map((n, i) => (
              <div key={i} className="flex gap-2">
                <Input value={n.provider} placeholder="MTN Money" onChange={(e) => { const z = [...u.payment.mobileMoney.numbers]; z[i] = { ...z[i], provider: e.target.value }; set('payment', { mobileMoney: { ...u.payment.mobileMoney, numbers: z } }); }} />
                <Input value={n.number} placeholder="+229 …" dir="ltr" onChange={(e) => { const z = [...u.payment.mobileMoney.numbers]; z[i] = { ...z[i], number: e.target.value }; set('payment', { mobileMoney: { ...u.payment.mobileMoney, numbers: z } }); }} />
                <Button variant="ghost" size="sm" onClick={() => set('payment', { mobileMoney: { ...u.payment.mobileMoney, numbers: u.payment.mobileMoney.numbers.filter((_, j) => j !== i) } })}>Retirer</Button>
              </div>
            ))}
            <button type="button" onClick={() => set('payment', { mobileMoney: { ...u.payment.mobileMoney, numbers: [...u.payment.mobileMoney.numbers, { provider: '', number: '' }] } })} className="text-xs text-rose-powder hover:underline">+ Ajouter un numéro Mobile Money</button>
            <p className="rounded-md border border-white/10 px-3 py-2 text-xs text-cream/45">Paiement Mobile Money en ligne (Kkiapay) : intégration préparée côté serveur, désactivée tant que les clés <code>KKIAPAY_*</code> ne sont pas renseignées dans <code>.env</code>.</p>
          </div>
        </Panel>

        <Panel id="accueil" title="Textes de l'accueil" className="scroll-mt-24" actions={<Save k="homepage" />}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Titre du hero" className="sm:col-span-2"><Input value={u.homepage.heroTitle} onChange={(e) => set('homepage', { heroTitle: e.target.value })} /></Field>
            <Field label="Sous-titre du hero" className="sm:col-span-2"><Input value={u.homepage.heroSubtitle} onChange={(e) => set('homepage', { heroSubtitle: e.target.value })} /></Field>
            <Field label="Bouton principal"><Input value={u.homepage.heroPrimaryCta} onChange={(e) => set('homepage', { heroPrimaryCta: e.target.value })} /></Field>
            <Field label="Bouton secondaire"><Input value={u.homepage.heroSecondaryCta} onChange={(e) => set('homepage', { heroSecondaryCta: e.target.value })} /></Field>
            <Field label="Titre collection hommes"><Input value={u.homepage.menTitle} onChange={(e) => set('homepage', { menTitle: e.target.value })} /></Field>
            <Field label="Sous-titre collection hommes"><Input value={u.homepage.menSubtitle} onChange={(e) => set('homepage', { menSubtitle: e.target.value })} /></Field>
            <Field label="Titre vente flash"><Input value={u.homepage.flashTitle} onChange={(e) => set('homepage', { flashTitle: e.target.value })} /></Field>
            <Field label="Sous-titre vente flash"><Input value={u.homepage.flashSubtitle} onChange={(e) => set('homepage', { flashSubtitle: e.target.value })} /></Field>
            <Field label="Titre réseaux sociaux"><Input value={u.homepage.socialTitle} onChange={(e) => set('homepage', { socialTitle: e.target.value })} /></Field>
            <Field label="Sous-titre réseaux sociaux"><Input value={u.homepage.socialSubtitle} onChange={(e) => set('homepage', { socialSubtitle: e.target.value })} /></Field>
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel id="seo" title="Référencement" className="scroll-mt-24" actions={<Save k="seo" />}>
            <Field label="Titre du site (max. 70 caractères)"><Input value={u.seo.title} maxLength={70} onChange={(e) => set('seo', { title: e.target.value })} /></Field>
            <Field label="Description (max. 180 caractères)" className="mt-4"><Textarea value={u.seo.description} maxLength={180} rows={3} onChange={(e) => set('seo', { description: e.target.value })} /></Field>
          </Panel>
          <SecurityPanel />
        </div>
      </div>
    </div>
  );
}

function SecurityPanel() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.newPassword.length < 10) return setError('Le nouveau mot de passe doit comporter au moins 10 caractères.');
    if (form.newPassword !== form.confirm) return setError('La confirmation ne correspond pas.');
    setBusy(true);
    try {
      await api.post('/api/admin/auth/change-password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success('Mot de passe modifié', 'Les autres sessions ont été déconnectées.');
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Modification impossible.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel id="securite" title="Sécurité" description="Modifier votre mot de passe administrateur." className="scroll-mt-24">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Mot de passe actuel"><Input type="password" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required /></Field>
        <Field label="Nouveau mot de passe" hint="10 caractères minimum, avec majuscules et chiffres."><Input type="password" autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required /></Field>
        <Field label="Confirmer"><Input type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required /></Field>
        {error && <p className="text-xs text-red-300">{error}</p>}
        <AButton type="submit" loading={busy}>Mettre à jour le mot de passe</AButton>
      </form>
    </Panel>
  );
}
