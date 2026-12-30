import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { useAdminAuth } from '../AdminApp';
import { Logo } from '@/components/layout/Header';
import { Field, Input, AButton } from '../ui';
import { ApiError } from '@/lib/api';
import { useSEO } from '@/lib/seo';

export function LoginPage() {
  useSEO('Administration — Connexion');
  const { login } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(form.email, form.password);
      navigate((location.state as { from?: string } | null)?.from ?? '/admin/tableau-de-bord', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Connexion impossible.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grain relative flex min-h-screen items-center justify-center px-5 py-16">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(232,166,181,0.14),transparent_60%)]" />
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="card-surface relative w-full max-w-md p-8 sm:p-10">
        <Logo className="mx-auto" imgClassName="h-20 w-20" />
        <p className="mt-3 text-center text-[11px] uppercase tracking-luxe text-rose-powder">Espace administrateur</p>
        <h1 className="mt-2 text-center font-display text-3xl text-champagne">Connexion</h1>
        <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
          <Field label="Adresse e-mail" required><Input type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
          <Field label="Mot de passe" required><Input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Field>
          {error && <p className="rounded-md border border-red-400/40 bg-red-400/10 px-3 py-2 text-sm text-red-200" role="alert">{error}</p>}
          <AButton type="submit" loading={busy} className="w-full">Se connecter</AButton>
        </form>
        <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-cream/45">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          Accès réservé à la gérance. Le premier compte se crée avec la commande <code className="rounded bg-white/10 px-1">pnpm admin:create</code>.
        </p>
        <Link to="/" className="mt-4 block text-center text-xs text-cream/50 hover:text-rose-powder">← Retour à la boutique</Link>
      </motion.div>
    </div>
  );
}
