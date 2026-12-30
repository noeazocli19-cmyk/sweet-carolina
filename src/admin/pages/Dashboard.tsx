import { Link } from 'react-router';
import { Banknote, ShoppingCart, Clock, CheckCircle2, Users, Package, AlertTriangle, TrendingUp } from 'lucide-react';
import { useApi } from '@/hooks/useFetch';
import { useSEO } from '@/lib/seo';
import { useSettings } from '@/hooks/useSettings';
import { formatFCFA, formatDate, cn, STATUS_LABELS } from '@/lib/format';
import { StatCard, StatusBadge, STATUS_TONE, Panel, Table, EmptyRow } from '../ui';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';
import { useState } from 'react';

interface Stats {
  revenue: { paid: number; paidOrders: number; pending: number; all: number };
  orders: { total: number; byStatus: Record<string, number>; revenueByStatus: Record<string, number> };
  customers: { total: number; distinctPhones: number; accounts: number };
  products: { total: number; outOfStock: number };
  topProducts: Array<{ id: string; name: string; reference: string; sold: number; images: string[]; price: number | null }>;
  recentOrders: Array<{ id: string; reference: string; customerName: string; total: number; status: string; paymentStatus: string; createdAt: string; items: number }>;
  revenueByDay: Array<{ date: string; label: string; total: number; paid: number }>;
}

export function DashboardPage() {
  useSEO('Administration — Tableau de bord');
  const { data, loading, error, refetch } = useApi<Stats>('/api/admin/stats');
  const { data: review } = useApi<Array<{ id: string }>>('/api/admin/products?status=review');
  const { data: unpriced } = useApi<Array<{ id: string }>>('/api/admin/products?status=unpriced');
  const { settings, whatsappConfigured } = useSettings();
  const [range, setRange] = useState(14);
  if (loading && !data) return <PageLoader label="Chargement des statistiques" />;
  if (error || !data) return <ErrorBlock message={error ?? 'Statistiques indisponibles.'} onRetry={refetch} />;

  const checklist = [
    { done: whatsappConfigured, text: 'Sélectionner le numéro WhatsApp officiel', to: '/admin/parametres#whatsapp' },
    { done: settings.delivery.mode === 'fixed', text: 'Configurer les frais de livraison (ou laisser « confirmés par le vendeur »)', to: '/admin/parametres#livraison' },
    { done: (unpriced?.length ?? 0) === 0, text: `${unpriced?.length ?? 0} produit(s) sans prix publié`, to: '/admin/produits?statut=unpriced' },
    { done: (review?.length ?? 0) === 0, text: `${review?.length ?? 0} référence(s) relevée(s) d'affiche à vérifier`, to: '/admin/produits?statut=review' },
  ];
  const days = data.revenueByDay.slice(-range);
  const max = Math.max(1, ...days.map((d) => d.total));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Administration</p>
          <h1 className="font-display text-3xl text-champagne sm:text-4xl">Tableau de bord</h1>
        </div>
        <Link to="/admin/produits/nouveau" className="btn btn-primary btn-sm">+ Nouveau produit</Link>
      </header>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Chiffre d'affaires encaissé" value={formatFCFA(data.revenue.paid)} sub={`${data.revenue.paidOrders} commande(s) payée(s)`} icon={<Banknote className="h-5 w-5" />} accent="gold" />
        <StatCard label="Commandes" value={data.orders.total} sub={`${data.orders.byStatus.PENDING ?? 0} en attente · ${(data.orders.byStatus.CONFIRMED ?? 0) + (data.orders.byStatus.SHIPPED ?? 0)} en cours`} icon={<ShoppingCart className="h-5 w-5" />} />
        <StatCard label="Clients" value={data.customers.distinctPhones} sub={`${data.customers.accounts} compte(s) client`} icon={<Users className="h-5 w-5" />} accent="cream" />
        <StatCard label="Produits" value={data.products.total} sub={data.products.outOfStock ? `${data.products.outOfStock} en rupture` : 'Aucune rupture'} icon={<Package className="h-5 w-5" />} accent={data.products.outOfStock ? 'rose' : 'green'} />
      </div>

      {/* États des commandes */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
          <Link key={s} to={`/admin/commandes?statut=${s}`} className="card-surface flex flex-col gap-2 p-4 transition-colors hover:border-rose-powder/30">
            <StatusBadge value={s} map={STATUS_LABELS} tone={STATUS_TONE} />
            <p className="font-display text-2xl text-cream tabular">{data.orders.byStatus[s] ?? 0}</p>
            <p className="text-xs text-cream/45">{formatFCFA(data.orders.revenueByStatus[s] ?? 0)}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {/* Revenus */}
        <Panel title="Revenus des 14 derniers jours" description="Montant des commandes (hors annulées) et part encaissée." actions={<span className="flex items-center gap-1 text-xs text-cream/50"><TrendingUp className="h-4 w-4 text-rose-powder" /> FCFA</span>}>
          <div className="flex h-48 items-end gap-1.5 sm:gap-2">
            {days.map((d) => (
              <div key={d.date} className="group flex flex-1 flex-col items-center gap-1">
                <div className="flex h-36 w-full flex-col justify-end sm:h-40">
                  <div className="w-full rounded-t-sm bg-gold/60 transition-all group-hover:bg-gold" style={{ height: `${(d.paid / max) * 100}%` }} title={`Encaissé : ${formatFCFA(d.paid)}`} />
                  <div className="w-full bg-rose-powder/70 transition-all group-hover:bg-rose-powder" style={{ height: `${((d.total - d.paid) / max) * 100}%` }} title={`En attente : ${formatFCFA(d.total - d.paid)}`} />
                </div>
                <span className="text-[9px] text-cream/40 sm:text-[10px]">{d.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-5 text-xs text-cream/55">
            <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-gold" /> Encaissé</span>
            <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-rose-powder" /> En attente de paiement</span>
          </div>
        </Panel>

        {/* Configuration */}
        <Panel title="Démarrage de la boutique" description="Étapes à finaliser pour une boutique pleinement opérationnelle.">
          <ul className="space-y-3">
            {checklist.map((c) => (
              <li key={c.text}>
                <Link to={c.to} className={cn('flex items-start gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors', c.done ? 'border-white/[0.06] text-cream/45' : 'border-gold/30 bg-gold/5 text-cream hover:border-gold/60')}>
                  {c.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold" />}
                  <span>{c.text}{!c.done && <span className="ml-1 text-gold">→</span>}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Dernières commandes" actions={<Link to="/admin/commandes" className="text-xs text-rose-powder hover:underline">Tout voir</Link>} className="overflow-hidden">
          <Table head={['Réf.', 'Client', 'Montant', 'Statut', 'Date']}>
            {data.recentOrders.length === 0 && <EmptyRow colSpan={5} text="Aucune commande pour l'instant." />}
            {data.recentOrders.map((o) => (
              <tr key={o.id} className="hover:bg-white/[0.03]">
                <td className="px-4 py-3"><Link to={`/admin/commandes/${o.id}`} className="font-medium text-cream hover:text-rose-powder">{o.reference}</Link></td>
                <td className="px-4 py-3 text-cream/70">{o.customerName}</td>
                <td className="px-4 py-3 tabular text-cream">{formatFCFA(o.total)}</td>
                <td className="px-4 py-3"><StatusBadge value={o.status} map={STATUS_LABELS} tone={STATUS_TONE} /></td>
                <td className="px-4 py-3 text-xs text-cream/45">{formatDate(o.createdAt)}</td>
              </tr>
            ))}
          </Table>
        </Panel>
        <Panel title="Produits les plus vendus" actions={<Clock className="h-4 w-4 text-cream/40" />}>
          {data.topProducts.length === 0 && <p className="text-sm text-cream/50">Aucune vente enregistrée : le classement s'alimente dès les premières commandes.</p>}
          <ol className="space-y-3">
            {data.topProducts.map((p, i) => (
              <li key={p.id}>
                <Link to={`/admin/produits/${p.id}`} className="flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-white/[0.04]">
                  <span className="w-5 text-center font-display text-lg text-gold">{i + 1}</span>
                  <img src={p.images[0]} alt="" className="h-12 w-12 rounded object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-cream">{p.name}</span>
                    <span className="block text-xs text-cream/45">{p.reference} · {p.sold} vendu(s)</span>
                  </span>
                  <span className="text-sm text-cream/70 tabular">{p.price != null ? formatFCFA(p.price) : 'Sur demande'}</span>
                </Link>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
