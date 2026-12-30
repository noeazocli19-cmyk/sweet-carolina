// Données initiales SWEET CAROLINA — idempotent (upsert).
// Les produits « relevés d'affiche » sont créés SANS prix (à renseigner dans l'admin)
// et avec needsReview = true.
import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';
import path from 'node:path';

const prisma = new PrismaClient();

// ─── Illustrations disponibles (générées, non photographies) ─────────────────
const IMG_DIR = path.resolve(import.meta.dirname, '..', 'public', 'images', 'illustrations');
const has = (n: string) => fs.existsSync(path.join(IMG_DIR, `${n}.webp`));
const img = (n: string, fallback = 'm-301') => [`/images/illustrations/${has(n) ? n : fallback}.webp`];

const CATEGORIES = [
  { slug: 'femme', name: 'Parfums pour femmes', description: 'Fragrances féminines, florales et sensuelles.', image: 'cat-femme', sortOrder: 1 },
  { slug: 'homme', name: 'Parfums pour hommes', description: 'La collection pour hommes SWEET CAROLINA.', image: 'cat-homme', sortOrder: 2 },
  { slug: 'mixte', name: 'Parfums mixtes', description: 'Des fragrances à partager, pour lui et pour elle.', image: 'cat-mixte', sortOrder: 3 },
  { slug: 'mini-parfums', name: 'Mini-parfums 3 ml', description: 'Le format voyage 3 ml des grandes marques.', image: 'mini-category', sortOrder: 4 },
  { slug: 'grandes-marques', name: 'Grandes marques', description: 'Paco Rabanne, Dior, Armani, YSL, Hermès, Versace, Hugo Boss, Calvin Klein…', image: 'm-302', sortOrder: 5 },
];

// ─── Collection hommes relevée sur l'affiche (à vérifier) ────────────────────
const MEN: Array<[reference: string, name: string, brand: string, image: string]> = [
  ['301', 'One Million Prestige For Him', 'Paco Rabanne', 'm-301'],
  ['302', 'Acqua di Gio Deep Blue For Him', 'Armani', 'm-302'],
  ['304', 'The One Pure Ego For Him', 'D&G', 'm-304'],
  ['320', "Nuit de L'Homme Obscuro", 'YSL', 'm-320'],
  ['322', "Terre d'Hermès Elemental", 'Hermès', 'm-322'],
  ['333', 'Black Code Nightfall', 'Armani', 'm-333'],
  ['394', 'Sauvage Revenant Intense', 'Dior', 'm-394'],
  ['3140', 'Eros Cupid', 'Versace', 'm-3140'],
  ['3147', 'Boss Absolu Dark Nectar', 'Hugo Boss', 'm-3147'],
  ['3150', 'Hugo Unbending Man', 'Hugo Boss', 'm-3150'],
  ['3155', 'CK One True Self', 'Calvin Klein', 'm-3155'],
  ['3157', 'The Scent Aftertouch', 'Hugo Boss', 'm-3157'],
  ['001', 'One Million Prestige For Him', 'Paco Rabanne', 'm-001'],
  ['094', 'Sauvage Revenant Intense', 'Dior', 'm-094'],
  ['FR49', 'Bleu Chanel — Forié', 'Forié', 'm-fr49'],
];

const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const PAGES: Record<string, { title: string; content: string }> = {
  'a-propos': {
    title: 'À propos',
    content: `## SWEET CAROLINA

SWEET CAROLINA est une boutique de parfumerie en ligne basée au Bénin. Elle propose des fragrances de grandes marques au format classique et au format mini-parfums 3 ml, facile à transporter et idéal pour offrir.

## Notre promesse

- Des parfums proposés au format 3 ml pour découvrir les grandes marques à petit prix.
- Un accueil personnalisé par WhatsApp pour vous conseiller et confirmer chaque commande.
- Une livraison à Cotonou et dans les environs, ou un retrait sur rendez-vous.

## Nous contacter

Écrivez-nous sur WhatsApp ou via la page [Contact](/contact). Nous répondons durant les heures d'ouverture communicées sur notre canal officiel.`,
  },
  faq: {
    title: 'Questions fréquentes',
    content: `## Comment commander ?

Ajoutez vos articles au panier puis validez la commande. Vous pouvez aussi commander directement sur WhatsApp : un message prérempli avec votre sélection est préparé pour vous.

## Quels sont les moyens de paiement ?

Le paiement à la livraison (espèces ou Mobile Money) à Cotonou et le virement Mobile Money à la confirmation de la commande. Les numéros de paiement vous sont communiqués par le vendeur après validation de la commande.

## Combien coûtent la livraison ?

Les frais de livraison dépendent de votre quartier et du montant de la commande. Ils vous sont confirmés par WhatsApp avant la validation. Le retrait sur place est gratuit sur rendez-vous.

## L'offre « 260 parfums 3 ml » comprend-elle 260 parfums ?

Non. « 260 » désigne le nombre de références de parfums 3 ml disponibles dans la vente flash. Les offres sont : la demi-douzaine (6 parfums) à 6 000 FCFA et la douzaine (12 parfums) à 12 000 FCFA.

## Les parfums sont-ils authentiques ?

La boutique présente ses parfums comme 100 % authentiques, conformément à sa communication. Pour toute question sur l'origine d'une référence, demandez conseil sur WhatsApp.

## Puis-je être remboursé ?

La vente flash est présentée avec la mention « Satisfait ou remboursé », dans les conditions annoncées par la boutique. Consultez nos [Conditions de vente](/conditions-de-vente) pour le détail.`,
  },
  livraison: {
    title: 'Livraison & retours',
    content: `## Zones de livraison

La livraison est assurée à Cotonou et dans les environs proches. Pour les autres villes du Bénin, contactez-nous afin d'organiser l'expédition.

## Délais

Les commandes confirmées en journée sont généralement livrées sous 24 à 48 heures ouvrées à Cotonou. Un délai précis vous est communiqué à la confirmation.

## Frais

Les frais de livraison sont calculés selon votre zone et confirmés avant le règlement. Le retrait sur place est possible sur rendez-vous.

## Retours

Conformément à la communication « Satisfait ou remboursé » de la vente flash, tout produit non ouvert peut être retourné dans les conditions indiquées sur votre bon de commande. Contactez-nous sur WhatsApp pour organiser un retour.`,
  },
  'conditions-de-vente': {
    title: 'Conditions de vente',
    content: `## Objet

Les présentes conditions encadrent les ventes conclues via la boutique en ligne SWEET CAROLINA. Toute commande vaut acceptation des présentes conditions.

## Prix

Les prix sont indiqués en francs CFA (FCFA), toutes taxes comprises. Les frais de livraison sont communiqués avant la validation définitive de la commande. Les prix des produits affichés « sur demande » sont confirmés par le vendeur.

## Commande

La commande enregistrée sur le site constitue une demande. Elle ne devient ferme qu'après confirmation par le vendeur (par WhatsApp ou par appel). Le vendeur peut refuser ou annuler une commande en cas d'indisponibilité d'un produit.

## Paiement

Le paiement s'effectue à la livraison (espèces ou Mobile Money) ou par Mobile Money à la confirmation de la commande. Aucun paiement en ligne n'est actuellement proposé.

## Livraison

La livraison est assurée à Cotonou et environs dans les délais communiqués à la confirmation. Le retrait sur place est possible sur rendez-vous.

## Satisfait ou remboursé

La vente flash « 260 parfums 3 ml » est présentée avec la mention « Satisfait ou remboursé ». Cette garantie s'applique aux produits de la vente flash non ouverts, dans un délai de 7 jours suivant la livraison, sur présentation du bon de commande. Le remboursement se fait par Mobile Money ou en espèces.

## Données personnelles

Voir la [Politique de confidentialité](/confidentialite).`,
  },
  confidentialite: {
    title: 'Politique de confidentialité',
    content: `## Données collectées

Lors d'une commande, nous collectons les informations nécessaires au traitement de celle-ci : nom, prénom, numéro de téléphone, adresse de livraison, ville et instructions éventuelles. L'adresse e-mail est facultative.

## Finalités

Ces données servent uniquement à traiter et livrer vos commandes, à vous contacter au sujet de votre commande et, si vous y avez consenti, à vous informer des offres de la boutique.

## Conservation

Les données de commande sont conservées pendant la durée nécessaire au traitement des commandes et aux obligations légales.

## Destinataires

Les données ne sont transmises à aucun tiers, hormis le transporteur chargé de la livraison lorsque nécessaire.

## Vos droits

Vous pouvez demander à tout moment l'accès, la rectification ou la suppression de vos données en nous contactant sur WhatsApp.

## Cookies

Le site utilise le stockage local du navigateur pour conserver votre panier et votre session. Aucun cookie publicitaire n'est utilisé.`,
  },
};

const SETTINGS: Record<string, unknown> = {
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
    // Numéro officiel à sélectionner dans l'administration (les deux numéros figurent sur des affiches différentes).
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
    mode: 'quote', // 'quote' : frais confirmés à la validation | 'fixed' : frais fixes ci-dessous
    fixedFee: 0,
    freeThreshold: null,
    pickupAvailable: true,
    pickupText: 'Retrait gratuit sur rendez-vous à Cotonou',
    zones: [] as Array<{ city: string; fee: number }>,
  },
  payment: {
    cashOnDelivery: true,
    mobileMoney: {
      enabled: true,
      numbers: [] as Array<{ provider: string; number: string }>,
    },
    onlineProvider: { name: '', configured: false },
  },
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

const SOCIALS = SETTINGS.socials as { whatsapp: string; facebook: string; tiktok: string };

async function main() {
  // Catégories
  const catIds: Record<string, string> = {};
  for (const c of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, image: img(c.image, 'm-302')[0], sortOrder: c.sortOrder },
      create: { ...c, image: img(c.image, 'm-302')[0] },
    });
    catIds[c.slug] = row.id;
  }

  // Collection hommes
  for (const [reference, name, brand, image] of MEN) {
    const slug = `${slugify(name)}-${slugify(reference)}`;
    const existing = await prisma.product.findUnique({ where: { reference } });
    await prisma.product.upsert({
      where: { reference },
      // Les données d'affiche (needsReview) sont rafraîchies ; les fiches déjà vérifiées par l'admin sont conservées.
      update: existing?.needsReview ? { images: JSON.stringify(img(image)), name, brand } : {},
      create: {
        reference,
        slug,
        name,
        brand,
        description: `${name} — ${brand}. Référence ${reference} de la collection pour hommes, relevée sur l'affiche officielle SWEET CAROLITA SHOP. Contenance et prix sur demande : contactez-nous sur WhatsApp pour la disponibilité.`,
        categoryId: catIds['homme'],
        gender: 'homme',
        volume: '',
        price: null,
        stock: 0,
        trackStock: false,
        isActive: true,
        images: JSON.stringify(img(image)),
        illustrationOnly: true,
        needsReview: true,
        sortOrder: Number(reference.replace(/\D/g, '')) || 0,
      },
    });
    // aussi dans « grandes marques » via une seconde catégorie ? Non : la marque est filtrée par le champ brand.
  }

  // Offres 3 ml (prix communiqués sur l'affiche)
  const bundles = [
    {
      reference: 'LOT-6',
      slug: 'demi-douzaine-6-parfums-3-ml',
      name: 'Demi-douzaine — 6 parfums 3 ml',
      price: 6000,
      description:
        'Six parfums de grandes marques au format 3 ml, pour 6 000 FCFA. Facile à transporter, idéal pour offrir. Indiquez vos préférences de fragrances dans les instructions de commande ; la disponibilité est confirmée par le vendeur.',
    },
    {
      reference: 'LOT-12',
      slug: 'douzaine-12-parfums-3-ml',
      name: 'Douzaine — 12 parfums 3 ml',
      price: 12000,
      description:
        'Douze parfums de grandes marques au format 3 ml, pour 12 000 FCFA. Facile à transporter, idéal pour offrir. Indiquez vos préférences de fragrances dans les instructions de commande ; la disponibilité est confirmée par le vendeur.',
    },
  ];
  for (const b of bundles) {
    const existing = await prisma.product.findUnique({ where: { reference: b.reference } });
    await prisma.product.upsert({
      where: { reference: b.reference },
      update: existing?.needsReview ? { images: JSON.stringify(img(b.reference === 'LOT-6' ? 'mini-half-dozen' : 'mini-dozen', 'mini-category')) } : {},
      create: {
        ...b,
        brand: 'SWEET CAROLINA',
        categoryId: catIds['mini-parfums'],
        gender: 'mixte',
        volume: '3 ml',
        stock: 0,
        trackStock: false,
        isPromo: true,
        needsReview: true,
        images: JSON.stringify(img(b.reference === 'LOT-6' ? 'mini-half-dozen' : 'mini-dozen', 'mini-category')),
      },
    });
  }

  // Offre promotionnelle (affiche)
  await prisma.promoOffer.upsert({
    where: { id: 'flash-3ml' },
    update: { image: img('mini-category')[0] },
    create: {
      id: 'flash-3ml',
      title: 'Vente flash — 260 parfums 3 ml, grandes marques',
      subtitle: 'Format 3 ml · Demi-douzaine 6 000 FCFA · Douzaine 12 000 FCFA',
      description: 'Facile à transporter · Idéal pour offrir · Satisfait ou remboursé*',
      badge: 'Vente flash',
      image: img('mini-category')[0],
      isActive: true,
    },
  });

  // Pages
  for (const [slug, p] of Object.entries(PAGES)) {
    await prisma.page.upsert({ where: { slug }, update: {}, create: { slug, ...p } });
  }

  // Réseaux : contenus promotionnels = liens officiels uniquement
  const socialLinks = [
    { id: 'sc-whatsapp', title: 'Canal WhatsApp officiel', platform: 'whatsapp', url: SOCIALS.whatsapp, sortOrder: 1 },
    { id: 'sc-facebook', title: 'Facebook', platform: 'facebook', url: SOCIALS.facebook, sortOrder: 2 },
    { id: 'sc-tiktok', title: 'TikTok', platform: 'tiktok', url: SOCIALS.tiktok, sortOrder: 3 },
  ];
  for (const s of socialLinks) {
    await prisma.promoContent.upsert({ where: { id: s.id }, update: { url: s.url }, create: s });
  }

  // Paramètres (créés seulement si absents : les modifications de l'admin sont conservées)
  for (const [key, value] of Object.entries(SETTINGS)) {
    const existing = await prisma.setting.findUnique({ where: { key } });
    if (!existing) await prisma.setting.create({ data: { key, value: JSON.stringify(value) } });
  }

  console.log('✔ Données initiales insérées :', Object.keys(catIds).length, 'catégories,', MEN.length + bundles.length, 'produits');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
