// Paramètres de la boutique (stockés en JSON dans la table Setting, éditables dans l'admin).
export interface BrandSettings {
  name: string;
  shopName: string;
  tagline: string;
  logo: string;
  currency: string;
  country: string;
  city: string;
}

export interface WhatsappSettings {
  number: string; // numéro officiel sélectionné par l'administrateur ("" = non configuré)
  candidates: string[]; // numéros relevés sur les affiches, à sélectionner
  channelUrl: string;
}

export interface SocialsSettings {
  whatsapp: string;
  facebook: string;
  tiktok: string;
  instagram: string;
}

export interface ContactSettings {
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  hours: string;
}

export interface DeliverySettings {
  mode: 'quote' | 'fixed'; // quote : frais confirmés par le vendeur | fixed : frais fixes
  fixedFee: number;
  freeThreshold: number | null;
  pickupAvailable: boolean;
  pickupText: string;
  zones: Array<{ city: string; fee: number }>;
}

export interface PaymentSettings {
  cashOnDelivery: boolean;
  mobileMoney: {
    enabled: boolean;
    numbers: Array<{ provider: string; number: string }>;
  };
}

export interface HomepageSettings {
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  menTitle: string;
  menSubtitle: string;
  flashTitle: string;
  flashSubtitle: string;
  socialTitle: string;
  socialSubtitle: string;
}

export interface SeoSettings {
  title: string;
  description: string;
}

export interface ShopSettings {
  brand: BrandSettings;
  whatsapp: WhatsappSettings;
  socials: SocialsSettings;
  contact: ContactSettings;
  delivery: DeliverySettings;
  payment: PaymentSettings;
  homepage: HomepageSettings;
  seo: SeoSettings;
}

export const DEFAULT_SETTINGS: ShopSettings = {
  brand: {
    name: 'SWEET CAROLINA',
    shopName: 'SWEET CAROLITA SHOP',
    tagline: "L'élégance a désormais son parfum.",
    logo: '/brand/logo.png',
    currency: 'FCFA',
    country: 'Bénin',
    city: 'Cotonou',
  },
  whatsapp: {
    number: '',
    candidates: ['+229 01 92 59 66 91', '+229 07 49 24 62 88'],
    channelUrl: 'https://whatsapp.com/channel/0029VbCXbS32phHSwL1VVv3d',
  },
  socials: {
    whatsapp: 'https://whatsapp.com/channel/0029VbCXbS32phHSwL1VVv3d',
    facebook: 'https://www.facebook.com/profile.php?id=61584846539404',
    tiktok: 'https://www.tiktok.com/@sweet.carolita.sh',
    instagram: '',
  },
  contact: { email: '', phone: '', address: '', city: 'Cotonou', country: 'Bénin', hours: '' },
  delivery: {
    mode: 'quote',
    fixedFee: 0,
    freeThreshold: null,
    pickupAvailable: true,
    pickupText: 'Retrait gratuit sur rendez-vous à Cotonou',
    zones: [],
  },
  payment: { cashOnDelivery: true, mobileMoney: { enabled: true, numbers: [] } },
  homepage: {
    heroTitle: "L'ÉLÉGANCE A DÉSORMAIS SON PARFUM.",
    heroSubtitle: 'Découvrez des fragrances qui révèlent votre personnalité et subliment chaque instant.',
    heroPrimaryCta: 'Découvrir nos parfums',
    heroSecondaryCta: 'Explorer la collection',
    menTitle: 'La collection pour hommes',
    menSubtitle: 'Des fragrances audacieuses, relevées sur notre affiche officielle.',
    flashTitle: '260 parfums 3 ml — grandes marques',
    flashSubtitle: 'La vente flash du format voyage : facile à transporter, idéal pour offrir.',
    socialTitle: 'Retrouvez SWEET CAROLINA sur les réseaux',
    socialSubtitle: 'Suivez nos nouveautés, offres et vidéos sur nos comptes officiels.',
  },
  seo: {
    title: 'SWEET CAROLINA — Boutique de parfumerie en ligne',
    description:
      'Parfums homme, femme, mixte et mini-parfums 3 ml des grandes marques. Livraison à Cotonou, commande par WhatsApp.',
  },
};

/** Fusionne les valeurs stockées avec les défauts (clés manquantes). */
export function mergeSettings(stored: Record<string, unknown> | null): ShopSettings {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(DEFAULT_SETTINGS) as Array<keyof ShopSettings>) {
    const def = DEFAULT_SETTINGS[key] as unknown as Record<string, unknown>;
    const val = (stored?.[key] ?? {}) as Record<string, unknown>;
    out[key] = { ...def, ...val };
  }
  return out as unknown as ShopSettings;
}
