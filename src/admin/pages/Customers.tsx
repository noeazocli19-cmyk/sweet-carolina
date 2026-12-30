import { useState } from 'react';
import { Link } from 'react-router';
import { Phone, Mail, ShoppingBag } from 'lucide-react';
import { useApi } from '@/hooks/useFetch';
import { useSEO } from '@/lib/seo';
import { formatFCFA, formatDate, STATUS_LABELS, cn } from '@/lib/format';
import { Panel, Table, EmptyRow, SearchInput, StatusBadge, STATUS_TONE } from '../ui';
import { PageLoader, ErrorBlock } from '@/components/ui/Misc';
import type { OrderDTO } from '@shared/types';

interface CustomerRow { phone: string; name: string; email: string | null; city: string; ordersCount: number; totalSpent: number; lastOrderAt: string; statuses: Record<string, number>; account: { email: string } | null }

export function CustomersPage() {
  useSEO('Administration — Clients');
  const { data, loading, error, refetch } = useApi<CustomerRow[]>('/api/admin/customers');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<CustomerRow | null>(null);
  const { data: orders } = useApi<OrderDTO[]>(selected ? `/api/admin/customers/${encodeURIComponent(selected.phone || selected.email || '')}` : null);
  const rows = (data ?? []).filter((c) => !q || `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow mb-2">Relation client</p>
        <h1 className="font-display text-3xl text-champagne sm:text-4xl">Clients <span className="text-lg text-cream/40">({data?.length ?? 0})</span></h1>
      </header>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel className="overflow-hidden">
          <div className="mb-4"><SearchInput value={q} onChange={setQ} placeholder="Nom, téléphone, e-mail…" /></div>
          {loading && !data ? <PageLoader /> : error ? <ErrorBlock message={error} onRetry={refetch} /> : (
            <Table head={['Client', 'Contact', 'Commandes', 'Total dépensé', 'Dernière commande']}>
              {rows.length === 0 && <EmptyRow colSpan={5} text="Aucun client pour l'instant. Les clients apparaissent dès la première commande." />}
              {rows.map((c) => (
                <tr key={c.phone || c.email} onClick={() => setSelected(c)} className={cn('cursor-pointer hover:bg-white/[0.03]', selected?.phone === c.phone && selected?.email === c.email && 'bg-rose-powder/[0.06]')}>
                  <td className="px-4 py-3"><span className="block text-cream">{c.name}</span><span className="block text-xs text-cream/45">{c.city}{c.account ? ' · Compte client' : ' · Invité'}</span></td>
                  <td className="px-4 py-3 text-xs text-cream/60"><span className="block" dir="ltr">{c.phone}</span>{c.email && <span className="block">{c.email}</span>}</td>
                  <td className="px-4 py-3 tabular text-cream/70">{c.ordersCount}</td>
                  <td className="px-4 py-3 tabular text-cream">{formatFCFA(c.totalSpent)}</td>
                  <td className="px-4 py-3 text-xs text-cream/45">{c.lastOrderAt ? formatDate(c.lastOrderAt) : '—'}</td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
        <Panel title={selected ? selected.name : 'Détail du client'} description={selected ? 'Coordonnées nécessaires au traitement des commandes.' : 'Sélectionnez un client pour afficher ses commandes.'}>
          {selected && (
            <div className="space-y-4">
              <ul className="space-y-2 text-sm">
                {selected.phone && <li className="flex items-center gap-2 text-cream/80"><Phone className="h-4 w-4 text-rose-powder" /><span dir="ltr">{selected.phone}</span></li>}
                {selected.email && <li className="flex items-center gap-2 text-cream/80"><Mail className="h-4 w-4 text-rose-powder" />{selected.email}</li>}
                <li className="flex items-center gap-2 text-cream/60"><ShoppingBag className="h-4 w-4 text-rose-powder" />{selected.ordersCount} commande(s) · {formatFCFA(selected.totalSpent)}</li>
              </ul>
              <ul className="divide-y divide-white/[0.06]">
                {orders?.map((o) => (
                  <li key={o.id} className="py-3">
                    <Link to={`/admin/commandes/${o.id}`} className="flex items-center justify-between gap-3">
                      <span><span className="block text-sm text-cream hover:text-rose-powder">{o.reference}</span><span className="block text-xs text-cream/45">{formatDate(o.createdAt)} · {o.items.length} article(s)</span></span>
                      <span className="text-right"><span className="block text-sm tabular text-cream">{formatFCFA(o.total)}</span><StatusBadge value={o.status} map={STATUS_LABELS} tone={STATUS_TONE} /></span>
                    </Link>
                  </li>
                ))}
                {orders && orders.length === 0 && <li className="text-sm text-cream/50">Compte créé sans commande.</li>}
              </ul>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
