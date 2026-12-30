const nf = new Intl.NumberFormat('fr-FR');

export const formatFCFA = (n: number | null | undefined) =>
  n == null ? 'Prix sur demande' : `${nf.format(n)} FCFA`;

export const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

export const truncate = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);

export const STATUS_LABELS: Record<string, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  SHIPPED: 'En cours de livraison',
  DELIVERED: 'Livrée',
  CANCELLED: 'Annulée',
};
export const PAYMENT_LABELS: Record<string, string> = {
  CASH_ON_DELIVERY: 'Paiement à la livraison',
  MOBILE_MONEY: 'Mobile Money',
  WHATSAPP: 'Commande via WhatsApp',
};
export const PAYMENT_STATUS_LABELS: Record<string, string> = { UNPAID: 'Non payée', PAID: 'Payée', REFUNDED: 'Remboursée' };

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
