import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { UserRound, LogOut, PackageSearch } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/lib/seo';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import { STATUS_LABELS, PAYMENT_LABELS, formatDate, formatFCFA, cn } from '@/lib/format';
import { Button, ButtonLink } from '@/components/ui/Button';
import { useApi } from '@/hooks/useFetch';
import { Logo } from '@/components/layout/Header';
import type { OrderDTO } from '@shared/types';

export function LoginPage() {
  useSEO('Connexion', 'Accédez à votre compte client SWEET CAROLINA.');
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ email: '', password: '', name: '', phone: '' });
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form);
      toast.success(mode === 'login' ? 'Bienvenue' : 'Compte créé', mode === 'login' ? 'Vous êtes connecté(e).' : 'Votre compte client est prêt.');
      navigate('/compte');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Opération impossible.');
    } finally {
      setSending(false);
    }
  };
  return (
    <div className="grain relative flex min-h-[100svh] items-center justify-center px-5 py-28">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(232,166,181,0.16),transparent_60%)]" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="card-surface relative w-full max-w-md p-8 sm:p-10">
        <Logo className="mx-auto mb-4" imgClassName="h-20 w-20" />
        <h1 className="text-center font-display text-3xl text-champagne">{mode === 'login' ? 'Connexion' : 'Créer un compte'}</h1>
        <p className="mt-2 text-center text-sm text-cream/55">{mode === 'login' ? 'Retrouvez vos commandes et vos coordonnées.' : 'Commandez plus rapidement et suivez vos commandes.'}</p>
        <div className="mt-6 grid grid-cols-2 border border-white/10 text-xs uppercase tracking-widest">
          <button onClick={() => setMode('login')} className={cn('py-3 transition-colors', mode === 'login' ? 'bg-rose-powder text-noir' : 'text-cream/60 hover:text-cream')}>Connexion</button>
          <button onClick={() => setMode('register')} className={cn('py-3 transition-colors', mode === 'register' ? 'bg-rose-powder text-noir' : 'text-cream/60 hover:text-cream')}>Inscription</button>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <AnimatePresence initial={false}>
            {mode === 'register' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden">
                <div><label className="label" htmlFor="ac-name">Nom complet</label><input id="ac-name" className="field" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></div>
                <div><label className="label" htmlFor="ac-phone">Téléphone</label><input id="ac-phone" type="tel" dir="ltr" className="field" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" /></div>
              </motion.div>
            )}
          </AnimatePresence>
          <div><label className="label" htmlFor="ac-email">E-mail</label><input id="ac-email" type="email" className="field" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></div>
          <div><label className="label" htmlFor="ac-pass">Mot de passe</label><input id="ac-pass" type="password" className="field" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />{mode === 'register' && <p className="mt-1 text-[11px] text-cream/40">8 caractères minimum.</p>}</div>
          {error && <p className="border border-red-400/40 bg-red-400/10 px-3 py-2 text-xs text-red-200" role="alert">{error}</p>}
          <Button type="submit" loading={sending} fullWidth>{mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</Button>
        </form>
        <p className="mt-5 text-center text-xs text-cream/45">Commande sans compte ? Le panier permet de commander directement, en invité.</p>
      </motion.div>
    </div>
  );
}

export function AccountPage() {
  useSEO('Mon compte', 'Vos informations et vos commandes SWEET CAROLINA.');
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const { data: orders, loading: loadingOrders } = useApi<OrderDTO[]>(user ? '/api/account/orders' : null);
  if (loading) return <div className="pt-40 text-center text-sm text-cream/50">Chargement…</div>;
  if (!user) return <div className="container-luxe pt-32 pb-24 text-center"><p className="font-display text-3xl text-cream">Vous n'êtes pas connecté(e)</p><ButtonLink to="/connexion" className="mt-6">Se connecter</ButtonLink></div>;
  return (
    <div className="container-luxe max-w-4xl pt-28 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-4">Mon compte</p>
          <h1 className="font-display text-4xl text-champagne sm:text-5xl">Bonjour, {user.name?.split(' ')[0] ?? 'bienvenue'}</h1>
        </div>
        <Button variant="outline" size="sm" onClick={async () => { await logout(); navigate('/'); }}><LogOut className="h-4 w-4" /> Se déconnecter</Button>
      </div>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <div className="card-surface p-6 md:col-span-1">
          <div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-powder/15 text-rose-powder"><UserRound className="h-5 w-5" /></span><div><p className="text-sm text-cream">{user.name}</p><p className="text-xs text-cream/50">{user.email}</p></div></div>
          <p className="mt-4 text-xs text-cream/50">{user.phone ? `Téléphone : ${user.phone}` : ''}</p>
          <p className="mt-1 text-xs text-cream/40">Membre depuis le {new Date(user.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="md:col-span-2">
          <h2 className="mb-4 font-display text-2xl text-cream">Mes commandes</h2>
          {loadingOrders && <div className="skeleton h-24" />}
          {orders && orders.length === 0 && (
            <div className="card-surface flex flex-col items-center p-8 text-center">
              <PackageSearch className="h-8 w-8 text-rose-powder" strokeWidth={1.3} />
              <p className="mt-3 text-sm text-cream/60">Aucune commande pour le moment.</p>
              <ButtonLink to="/boutique" size="sm" className="mt-4">Découvrir la boutique</ButtonLink>
            </div>
          )}
          <ul className="space-y-4">
            {orders?.map((o) => (
              <li key={o.id} className="card-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm text-cream">{o.reference}</p>
                    <p className="text-xs text-cream/45">{formatDate(o.createdAt)} · {PAYMENT_LABELS[o.paymentMethod]}</p>
                  </div>
                  <div className="text-right">
                    <span className={cn('text-xs uppercase tracking-widest', o.status === 'DELIVERED' ? 'text-emerald-300' : o.status === 'CANCELLED' ? 'text-red-300' : 'text-rose-powder')}>{STATUS_LABELS[o.status]}</span>
                    <p className="mt-1 font-display text-lg text-cream">{formatFCFA(o.total)}</p>
                  </div>
                </div>
                <p className="mt-2 line-clamp-1 text-xs text-cream/50">{o.items.map((i) => `${i.productName} × ${i.quantity}`).join(' · ')}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-cream/45">Pour une commande passée en invité, utilisez <Link to="/suivi-commande" className="text-rose-powder underline">Suivre ma commande</Link>.</p>
        </div>
      </div>
    </div>
  );
}
