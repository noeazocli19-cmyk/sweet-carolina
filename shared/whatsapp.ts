import type { PaymentMethod } from './types';

/** Ne conserve que les chiffres d'un numéro (« +229 01 92 59 66 91 » → « 2290192596691 »). */
export function normalizePhone(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '');
}

export function isValidPhone(value: string): boolean {
  const digits = normalizePhone(value);
  return digits.length >= 8 && digits.length <= 15;
}

/** Lien wa.me valide uniquement si un numéro officiel est configuré. */
export function waLink(number: string | null | undefined, text: string): string | null {
  const digits = normalizePhone(number);
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const fmtFCFA = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n)} FCFA`;

export interface WailableLine {
  name: string;
  reference: string;
  quantity: number;
  price: number | null;
}

export function buildCartMessage(
  lines: WailableLine[],
  brandName: string,
  extra?: { customerName?: string; total?: number | null },
): string {
  const parts = [`Bonjour ${brandName} 👋`, '', 'Je souhaite commander :'];
  for (const l of lines) {
    const price = l.price != null ? ` — ${fmtFCFA(l.price)}` : ' — prix à confirmer';
    parts.push(`• ${l.name} (${l.reference}) × ${l.quantity}${price}`);
  }
  if (extra?.total != null) parts.push('', `Total estimé : ${fmtFCFA(extra.total)}`);
  if (extra?.customerName) parts.push('', `Nom : ${extra.customerName}`);
  parts.push('', 'Merci de confirmer la disponibilité de ma commande.');
  return parts.join('\n');
}

export function buildProductMessage(p: { name: string; reference: string; price: number | null }, brandName: string): string {
  const price = p.price != null ? ` à ${fmtFCFA(p.price)}` : '';
  return (
    `Bonjour ${brandName} 👋\n\n` +
    `Je suis intéressé(e) par : ${p.name} (${p.reference})${price}.\n` +
    `Pourriez-vous me confirmer sa disponibilité et les modalités de livraison ?`
  );
}

export function buildOrderMessage(o: {
  reference: string;
  customerName: string;
  customerPhone: string;
  city: string;
  address: string;
  paymentMethod: PaymentMethod;
  total: number;
  deliveryFeeKnown: boolean;
  items: WailableLine[];
}, brandName: string): string {
  const parts = [
    `Bonjour ${brandName} 👋`,
    '',
    `Nouvelle commande ${o.reference}`,
    '',
    'Articles :',
    ...o.items.map((l) => {
      const price = l.price != null ? ` — ${fmtFCFA((l.price ?? 0) * l.quantity)}` : ' — prix à confirmer';
      return `• ${l.name} (${l.reference}) × ${l.quantity}${price}`;
    }),
    '',
    o.deliveryFeeKnown ? `Total : ${fmtFCFA(o.total)}` : `Total articles : ${fmtFCFA(o.total)} (frais de livraison à confirmer)`,
    '',
    `Nom : ${o.customerName}`,
    `Téléphone : ${o.customerPhone}`,
    `Ville : ${o.city}`,
    `Adresse : ${o.address}`,
    `Paiement : ${o.paymentMethod === 'CASH_ON_DELIVERY' ? 'À la livraison' : o.paymentMethod === 'MOBILE_MONEY' ? 'Mobile Money' : 'WhatsApp'}`,
    '',
    'Merci de confirmer ma commande.',
  ];
  return parts.join('\n');
}
