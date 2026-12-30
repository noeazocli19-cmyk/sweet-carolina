import { db, parseJson } from '../auth';
import type { Product } from '@prisma/client';
import type { CategoryDTO, ProductDTO, ProductListResponse } from '../../shared/types';
import { VIRTUAL_CATEGORIES } from '../../shared/constants';

export const GRANDES_MARQUES = 'grandes-marques';

type ProductWithCategory = Product & { category: { id: string; slug: string; name: string } };

export async function productExtras(productIds: string[]) {
  const [sales, ratings] = await Promise.all([
    db.orderItem.groupBy({
      by: ['productId'],
      where: { productId: { in: productIds }, order: { status: { not: 'CANCELLED' } } },
      _sum: { quantity: true },
    }),
    db.review.groupBy({
      by: ['productId'],
      where: { productId: { in: productIds }, status: 'APPROVED' },
      _avg: { rating: true },
      _count: { _all: true },
    }),
  ]);
  const salesMap = new Map(sales.map((s) => [s.productId!, s._sum.quantity ?? 0]));
  const ratingMap = new Map(ratings.map((r) => [r.productId, { average: r._avg.rating ?? 0, count: r._count._all }]));
  return { salesMap, ratingMap };
}

export function toProductDTO(
  p: ProductWithCategory,
  salesMap: Map<string, number>,
  ratingMap: Map<string, { average: number; count: number }>,
): ProductDTO {
  return {
    id: p.id,
    reference: p.reference,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    description: p.description,
    notes: p.notes ? parseJson<Record<string, string[]> | null>(p.notes, null) : null,
    categoryId: p.categoryId,
    category: p.category,
    gender: (p.gender as ProductDTO['gender']) || 'mixte',
    volume: p.volume,
    price: p.price,
    comparePrice: p.comparePrice,
    stock: p.stock,
    trackStock: p.trackStock,
    inStock: !p.trackStock || p.stock > 0,
    isActive: p.isActive,
    isFeatured: p.isFeatured,
    isBestseller: p.isBestseller,
    isPromo: p.isPromo,
    images: parseJson<string[]>(p.images, []),
    illustrationOnly: p.illustrationOnly,
    needsReview: p.needsReview,
    sortOrder: p.sortOrder,
    createdAt: p.createdAt.toISOString(),
    salesCount: salesMap.get(p.id) ?? 0,
    rating: ratingMap.get(p.id) ?? { average: 0, count: 0 },
  };
}

export async function decorateProducts(products: ProductWithCategory[]): Promise<ProductDTO[]> {
  if (products.length === 0) return [];
  const { salesMap, ratingMap } = await productExtras(products.map((p) => p.id));
  return products.map((p) => toProductDTO(p, salesMap, ratingMap));
}

export interface ListParams {
  q?: string;
  category?: string;
  gender?: string;
  brand?: string;
  sort?: string;
  availability?: string;
  page?: number;
  limit?: number;
  min?: number;
  max?: number;
  featured?: boolean;
  ids?: string[];
}

export async function listProducts(params: ListParams): Promise<ProductListResponse> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(60, Math.max(1, params.limit ?? 12));
  const where: Record<string, unknown> = { isActive: true };

  if (params.q) {
    const q = params.q.trim();
    where.OR = [
      { name: { contains: q } },
      { brand: { contains: q } },
      { reference: { contains: q } },
      { description: { contains: q } },
    ];
  }
  if (params.category) {
    const cat = params.category;
    if (cat === 'nouveautes') where.isFeatured = true;
    else if (cat === 'promotions') where.isPromo = true;
    else if (cat === 'meilleures-ventes') {
      // Produits réellement vendus (ou marqués « meilleure vente »)
      const sold = await db.orderItem.groupBy({
        by: ['productId'],
        where: { productId: { not: null }, order: { status: { not: 'CANCELLED' } } },
        _sum: { quantity: true },
      });
      const ids = sold.map((s) => s.productId!);
      where.OR = [{ id: { in: ids } }, { isBestseller: true }];
    } else if (cat === GRANDES_MARQUES) where.brand = { not: 'SWEET CAROLINA' };
    else where.category = { slug: cat };
  }
  if (params.gender) where.gender = params.gender;
  if (params.brand) where.brand = params.brand;
  if (params.min != null || params.max != null) {
    where.price = {};
    if (params.min != null) (where.price as Record<string, number>).gte = params.min;
    if (params.max != null) (where.price as Record<string, number>).lte = params.max;
  }
  if (params.availability === 'in-stock') {
    where.AND = [...(Array.isArray(where.AND) ? where.AND : []), { OR: [{ trackStock: false }, { stock: { gt: 0 } }] }];
  }
  if (params.featured) where.isFeatured = true;
  if (params.ids?.length) where.id = { in: params.ids };

  // Tri
  let orderBy: Record<string, 'asc' | 'desc'>[] = [{ sortOrder: 'asc' }, { createdAt: 'desc' }];
  if (params.sort === 'price-asc') orderBy = [{ price: 'asc' }];
  else if (params.sort === 'price-desc') orderBy = [{ price: 'desc' }];
  else if (params.sort === 'alpha') orderBy = [{ name: 'asc' }];
  else if (params.sort === 'newest') orderBy = [{ createdAt: 'desc' }];
  else if (params.sort === 'popular') {
    const sold = await db.orderItem.groupBy({
      by: ['productId'],
      where: { productId: { not: null }, order: { status: { not: 'CANCELLED' } } },
      _sum: { quantity: true },
    });
    orderBy = [];
    // Tri en mémoire après récupération (volume catalogue raisonnable)
    const all = await db.product.findMany({ where, include: { category: { select: { id: true, slug: true, name: true } } } });
    all.sort((a, b) => (salesOf(sold, b.id) - salesOf(sold, a.id)) || a.name.localeCompare(b.name));
    const total = all.length;
    const slice = all.slice((page - 1) * limit, page * limit);
    return finish(slice.map((p) => p as ProductWithCategory), total, page, limit, where);
  }

  const [rows, total] = await Promise.all([
    db.product.findMany({
      where,
      include: { category: { select: { id: true, slug: true, name: true } } },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.product.count({ where }),
  ]);
  return finish(rows as ProductWithCategory[], total, page, limit, where);
}

function salesOf(sold: Array<{ productId: string | null; _sum: { quantity: number | null } }>, id: string) {
  return sold.find((s) => s.productId === id)?._sum.quantity ?? 0;
}

async function finish(rows: ProductWithCategory[], total: number, page: number, limit: number, where: Record<string, unknown>) {
  const [items, brands, priced] = await Promise.all([
    decorateProducts(rows),
    db.product.groupBy({ by: ['brand'], where: { isActive: true, ...(where.category ? { category: where.category } : {}) }, _count: { _all: true } }),
    db.product.aggregate({ where: { isActive: true, price: { not: null } }, _min: { price: true }, _max: { price: true } }),
  ]);
  return {
    items,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    brands: brands
      .map((b) => ({ name: b.brand, count: b._count._all }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    priceRange: { min: priced._min.price ?? 0, max: priced._max.price ?? 0 },
  };
}

export async function listCategories() {
  const cats = await db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
  const counts = await db.product.groupBy({ by: ['categoryId'], where: { isActive: true }, _count: { _all: true } });
  const countMap = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  return cats.map(
    (c): CategoryDTO => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      image: c.image,
      sortOrder: c.sortOrder,
      isActive: c.isActive,
      productCount: countMap.get(c.id) ?? 0,
    }),
  );
}

export const VIRTUAL_CATEGORY_SLUGS = VIRTUAL_CATEGORIES.map((v) => v.slug);
