import { useState } from 'react';
import { useSEO } from '@/lib/seo';
import { useSettings } from '@/hooks/useSettings';
import { buildCartMessage } from '@shared/whatsapp';
import { Button } from '@/components/ui/Button';
import { BrandIcon } from '@/components/ui/BrandIcon';
import { Mail, MapPin, MessageCircle, Phone, Clock, Send } from 'lucide-react';

export function ContactPage() {
  useSEO('Contact', 'Contactez SWEET CAROLINA sur WhatsApp, par e-mail ou via nos réseaux sociaux.');
  const { settings, whatsapp, whatsappConfigured } = useSettings();
  const [form, setForm] = useState({ name: '', subject: 'Information produit', message: '' });
  const text = `Bonjour ${settings.brand.name} 👋\n\nNom : ${form.name || '—'}\nObjet : ${form.subject}\n\n${form.message}`;
  const waUrl = whatsapp(text);
  const socials = [
    { name: 'whatsapp' as const, url: settings.socials.whatsapp, label: 'Canal WhatsApp' },
    { name: 'facebook' as const, url: settings.socials.facebook, label: 'Facebook' },
    { name: 'tiktok' as const, url: settings.socials.tiktok, label: 'TikTok' },
  ].filter((s) => s.url);
  return (
    <div className="container-luxe pt-28 pb-24">
      <p className="eyebrow mb-4">Contact</p>
      <h1 className="font-display text-4xl text-champagne sm:text-5xl">Parlons de votre parfum</h1>
      <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-cream/65">Une question sur une référence, la livraison ou l'offre 3 ml ? Écrivez-nous : nous répondons personnellement.</p>
      <div className="mt-12 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
        <form onSubmit={(e) => { e.preventDefault(); if (waUrl) window.open(waUrl, '_blank', 'noopener'); }} className="card-surface p-7 sm:p-8">
          <div className="grid gap-5">
            <div><label className="label" htmlFor="ct-name">Votre nom</label><input id="ct-name" className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} /></div>
            <div>
              <label className="label" htmlFor="ct-subject">Objet</label>
              <select id="ct-subject" className="field" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                {['Information produit', 'Prix et disponibilité', 'Livraison', 'Offre 3 ml et vente flash', 'Suivi de commande', 'Autre'].map((s) => <option key={s} className="bg-noir-2">{s}</option>)}
              </select>
            </div>
            <div><label className="label" htmlFor="ct-msg">Message</label><textarea id="ct-msg" className="field min-h-[140px] resize-y" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required minLength={10} placeholder="Bonjour, je souhaiterais…" /></div>
          </div>
          {waUrl ? (
            <Button type="submit" className="mt-6"><BrandIcon name="whatsapp" className="h-4 w-4" /> Envoyer sur WhatsApp</Button>
          ) : (
            <p className="mt-5 text-sm text-cream/55">Le numéro WhatsApp direct n'est pas encore publié. Rejoignez notre canal officiel pour être recontacté : <a href={settings.socials.whatsapp} target="_blank" rel="noopener noreferrer" className="text-rose-powder underline">ouvrir le canal</a>.</p>
          )}
          {!waUrl && whatsappConfigured === false && <p className="mt-2 text-[11px] text-cream/40"><Send className="mr-1 inline h-3 w-3" />Ce formulaire ouvre WhatsApp une fois le numéro configuré.</p>}
        </form>
        <aside className="space-y-4">
          {settings.contact.phone && <InfoLine icon={<Phone className="h-4 w-4 text-rose-powder" />} label="Téléphone" value={settings.contact.phone} href={`tel:${settings.contact.phone.replace(/\s/g, '')}`} />}
          {settings.contact.email && <InfoLine icon={<Mail className="h-4 w-4 text-rose-powder" />} label="E-mail" value={settings.contact.email} href={`mailto:${settings.contact.email}`} />}
          <InfoLine icon={<MapPin className="h-4 w-4 text-rose-powder" />} label="Adresse" value={[settings.contact.address, settings.contact.city || settings.brand.city, settings.contact.country || settings.brand.country].filter(Boolean).join(', ')} />
          {settings.contact.hours && <InfoLine icon={<Clock className="h-4 w-4 text-rose-powder" />} label="Horaires" value={settings.contact.hours} />}
          <div className="card-surface p-6">
            <p className="text-[11px] uppercase tracking-luxe text-rose-powder">Nos comptes</p>
            <ul className="mt-4 space-y-3">
              {socials.map((s) => (
                <li key={s.name}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 text-sm text-cream/75 hover:text-rose-powder">
                    <BrandIcon name={s.name} className="h-4 w-4" /> {s.label}
                    <MessageCircle className="ml-auto h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function InfoLine({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: string; href?: string }) {
  const inner = <span className="text-cream/80">{value}</span>;
  return (
    <div className="flex items-start gap-4 border-b border-white/[0.07] pb-4">
      <span className="mt-0.5">{icon}</span>
      <div>
        <p className="text-[10px] uppercase tracking-widest text-cream/45">{label}</p>
        <p className="mt-0.5 text-sm">{href ? <a href={href} className="link-underline text-cream/80">{inner}</a> : inner}</p>
      </div>
    </div>
  );
}
