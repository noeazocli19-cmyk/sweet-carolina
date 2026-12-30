import type { OrderStatus, PaymentMethod, PaymentStatus } from './types';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  SHIPPED: 'En cours de livraison',
  DELIVERED: 'Livrée',
  CANCELLED: 'Annulée',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH_ON_DELIVERY: 'Paiement à la livraison',
  MOBILE_MONEY: 'Mobile Money',
  WHATSAPP: 'Commande via WhatsApp',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: 'Non payée',
  PAID: 'Payée',
  REFUNDED: 'Remboursée',
};

export const ORDER_STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];
export const PAYMENT_METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];
export const PAYMENT_STATUSES = Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[];

/** Catégories « virtuelles » (indicateurs produit) — les catégories réelles viennent de la base. */
export const VIRTUAL_CATEGORIES = [
  { slug: 'nouveautes', name: 'Nouveautés' },
  { slug: 'promotions', name: 'Promotions' },
  { slug: 'meilleures-ventes', name: 'Meilleures ventes' },
];

export const PLATFORM_LABELS: Record<string, string> = {
  whatsapp: 'WhatsApp',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  instagram: 'Instagram',
  youtube: 'YouTube',
};

export const SORT_OPTIONS = [
  { value: 'default', label: 'Tri par défaut' },
  { value: 'popular', label: 'Popularité' },
  { value: 'newest', label: 'Nouveautés' },
  { value: 'price-asc', label: 'Prix croissant' },
  { value: 'price-desc', label: 'Prix décroissant' },
  { value: 'alpha', label: 'Ordre alphabétique' },
] as const;

export const BRAND_CANDIDATES = [
  'Paco Rabanne',
  'Armani',
  'D&G',
  'YSL',
  'Hermès',
  'Dior',
  'Versace',
  'Hugo Boss',
  'Calvin Klein',
  'Forié',
  'Chanel',
  'SWEET CAROLINA',
];

export const GENDERS = [
  { value: 'homme', label: 'Homme' },
  { value: 'femme', label: 'Femme' },
  { value: 'mixte', label: 'Mixte' },
] as const;
