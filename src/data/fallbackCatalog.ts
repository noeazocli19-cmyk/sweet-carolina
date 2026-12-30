import type { CategoryDTO, ProductDTO, ProductListResponse } from '@shared/types';

const category = (id: string, slug: string, name: string, image: string): CategoryDTO => ({
  id,
  slug,
  name,
  description: '',
  image,
  sortOrder: 1,
  isActive: true,
  productCount: 15,
});

export const FALLBACK_CATEGORIES: CategoryDTO[] = [
  category('cat-femme', 'femme', 'Parfums pour femmes', '/images/illustrations/cat-femme.webp'),
  category('cat-homme', 'homme', 'Parfums pour hommes', '/images/illustrations/cat-homme.webp'),
  category('cat-mixte', 'mixte', 'Parfums mixtes', '/images/illustrations/cat-mixte.webp'),
  category('cat-mini', 'mini-parfums', 'Mini-parfums 3 ml', '/images/illustrations/mini-category.webp'),
  category('cat-marques', 'grandes-marques', 'Grandes marques', '/images/illustrations/m-302.webp'),
];

const MEN: Array<[string, string, string, string]> = [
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

export const FALLBACK_MEN_PRODUCTS: ProductDTO[] = MEN.map(([reference, name, brand, image], index) => ({
  id: `fallback-${reference}`,
  reference,
  slug: `${name}-${reference}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
  name,
  brand,
  description: 'Visuel d’illustration de la collection pour hommes.',
  notes: null,
  categoryId: 'cat-homme',
  category: { id: 'cat-homme', slug: 'homme', name: 'Parfums pour hommes' },
  gender: 'homme',
  volume: '',
  price: null,
  comparePrice: null,
  stock: 0,
  trackStock: true,
  inStock: false,
  isActive: true,
  isFeatured: index < 4,
  isBestseller: index < 4,
  isPromo: false,
  images: [`/images/illustrations/${image}.webp`],
  illustrationOnly: true,
  needsReview: true,
  sortOrder: index,
  createdAt: '2026-01-01T00:00:00.000Z',
  salesCount: 0,
  rating: { average: 0, count: 0 },
}));

export const FALLBACK_PRODUCT_RESPONSE: ProductListResponse = {
  items: FALLBACK_MEN_PRODUCTS,
  total: FALLBACK_MEN_PRODUCTS.length,
  page: 1,
  pages: 1,
  brands: [...new Set(FALLBACK_MEN_PRODUCTS.map((p) => p.brand))].map((name) => ({
    name,
    count: FALLBACK_MEN_PRODUCTS.filter((p) => p.brand === name).length,
  })),
  priceRange: { min: 0, max: 0 },
};
