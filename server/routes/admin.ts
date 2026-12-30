import { Hono } from 'hono';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import {
  db,
  requireAuth,
  rateLimit,
  getSessionUser,
  SESSION_COOKIE,
  setSessionCookie,
  clearSessionCookie,
  hashPassword,
  verifyPassword,
  createSession,
  parseJson,
} from '../auth';
import { getCookie } from 'hono/cookie';
import type { AppEnv } from '../auth';
import { getSettings, updateSetting } from '../services/settings';
import { decorateProducts, productExtras, toProductDTO, listCategories } from '../services/products';
import { publicUser } from './public';
import { DEFAULT_SETTINGS, type ShopSettings } from '../../shared/settings';

export const admin = new Hono<AppEnv>();

const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const bool = z.boolean();
const imageUrl = z.string().trim().max(600).regex(/^(\/[\w\-./%]+\.(png|jpe?g|webp|gif|avif|svg)(\?[\w=&%-]*)?|https?:\/\/\S+)$/i, 'URL d\'image invalide');

// ─── Connexion administrateur ───────────────────────────────────────────────
admin.post('/auth/login', async (c) => {
  const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  if (!rateLimit(`adminlogin:${ip}`, 8, 10 * 60 * 1000)) {
    return c.json({ error: 'Trop de tentatives. Réessayez dans quelques minutes.' }, 429);
  }
  const schema = z.object({ email: z.string().trim().email(), password: z.string().min(1).max(200) });
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Identifiants invalides.' }, 400);
  const user = await db.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || user.role !== 'ADMIN' || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return c.json({ error: 'E-mail ou mot de passe incorrect.' }, 401);
  }
  setSessionCookie(c, await createSession(user.id));
  return c.json({ user: publicUser(user) });
});

admin.post('/auth/logout', async (c) => {
  const found = await getSessionUser(getCookie(c, SESSION_COOKIE));
  if (found) await db.session.delete({ where: { id: found.id } }).catch(() => null);
  clearSessionCookie(c);
  return c.json({ ok: true });
});

admin.get('/me', requireAuth('ADMIN'), (c) => c.json({ user: publicUser(c.get('user')) }));

admin.post('/auth/change-password', requireAuth('ADMIN'), async (c) => {
  const schema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(10).max(200) });
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Nouveau mot de passe : 10 caractères minimum.' }, 400);
  const user = c.get('user');
  if (!verifyPassword(parsed.data.currentPassword, user.passwordHash)) return c.json({ error: 'Mot de passe actuel incorrect.' }, 401);
  await db.user.update({ where: { id: user.id }, data: { passwordHash: hashPassword(parsed.data.newPassword) } });
  await db.session.deleteMany({ where: { userId: user.id, id: { not: c.get('session').id } } });
  return c.json({ ok: true });
});

// ─── Tableau de bord ────────────────────────────────────────────────────────
admin.get('/stats', requireAuth('ADMIN'), async (c) => {
  const since = new Date(Date.now() - 13 * 24 * 3600 * 1000);
  const [byStatus, paid, pending, productsCount, outOfStock, topSold, recentOrders, revenueRows, usersCount, phones] = await Promise.all([
    db.order.groupBy({ by: ['status'], _count: { _all: true }, _sum: { total: true } }),
    db.order.aggregate({ where: { paymentStatus: 'PAID', status: { not: 'CANCELLED' } }, _sum: { total: true }, _count: { _all: true } }),
    db.order.aggregate({ where: { status: 'PENDING' }, _sum: { total: true }, _count: { _all: true } }),
    db.product.count(),
    db.product.count({ where: { isActive: true, trackStock: true, stock: { lte: 0 } } }),
    db.orderItem.groupBy({
      by: ['productId'],
      where: { productId: { not: null }, order: { status: { not: 'CANCELLED' } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    }),
    db.order.findMany({ orderBy: { createdAt: 'desc' }, take: 6, include: { items: true } }),
    db.order.findMany({ where: { createdAt: { gte: since }, status: { not: 'CANCELLED' } }, select: { total: true, createdAt: true, paymentStatus: true } }),
    db.user.count({ where: { role: 'CUSTOMER' } }),
    db.order.groupBy({ by: ['customerPhone'], _count: { _all: true } }),
  ]);

  const days: Array<{ date: string; label: string; total: number; paid: number }> = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push({ date: key, label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`, total: 0, paid: 0 });
  }
  const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  for (const r of revenueRows) {
    const day = days.find((d) => d.date === dayKey(r.createdAt));
    if (!day) continue;
    day.total += r.total;
    if (r.paymentStatus === 'PAID') day.paid += r.total;
  }

  const topProducts = topSold.length
    ? await db.product.findMany({
        where: { id: { in: topSold.map((t) => t.productId!) } },
        include: { category: { select: { id: true, slug: true, name: true } } },
      })
    : [];
  const { salesMap, ratingMap } = await productExtras(topProducts.map((p) => p.id));

  const statusCounts: Record<string, number> = {};
  const statusRevenue: Record<string, number> = {};
  for (const s of byStatus) {
    statusCounts[s.status] = s._count._all;
    statusRevenue[s.status] = s._sum.total ?? 0;
  }

  return c.json({
    revenue: {
      paid: paid._sum.total ?? 0,
      paidOrders: paid._count._all,
      pending: pending._sum.total ?? 0,
      all: byStatus.reduce((a, s) => a + (s._sum.total ?? 0), 0),
    },
    orders: {
      total: byStatus.reduce((a, s) => a + s._count._all, 0),
      byStatus: statusCounts,
      revenueByStatus: statusRevenue,
    },
    customers: { total: Math.max(usersCount, 0) + 0, distinctPhones: phones.length, accounts: usersCount },
    products: { total: productsCount, outOfStock },
    topProducts: topSold
      .map((t) => {
        const p = topProducts.find((x) => x.id === t.productId);
        return p ? { ...toProductDTO(p, salesMap, ratingMap), sold: t._sum.quantity ?? 0 } : null;
      })
      .filter(Boolean),
    recentOrders: recentOrders.map((o) => ({
      id: o.id,
      reference: o.reference,
      customerName: o.customerName,
      total: o.total,
      status: o.status,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt.toISOString(),
      items: o.items.length,
    })),
    revenueByDay: days,
  });
});

// ─── Produits ───────────────────────────────────────────────────────────────
const notesSchema = z
  .object({ top: z.array(z.string().trim().max(60)).max(12).optional(), heart: z.array(z.string().trim().max(60)).max(12).optional(), base: z.array(z.string().trim().max(60)).max(12).optional() })
  .nullable()
  .optional();

const productInput = z.object({
  reference: z.string().trim().min(1).max(40),
  slug: z.string().trim().max(200).optional(),
  name: z.string().trim().min(2).max(160),
  brand: z.string().trim().min(1).max(80),
  description: z.string().trim().max(6000).default(''),
  notes: notesSchema,
  categoryId: z.string().min(1),
  gender: z.enum(['homme', 'femme', 'mixte']).default('mixte'),
  volume: z.string().trim().max(40).default(''),
  price: z.number().int().min(0).max(50_000_000).nullable().optional(),
  comparePrice: z.number().int().min(0).max(50_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(1_000_000).default(0),
  trackStock: bool.default(true),
  isActive: bool.default(true),
  isFeatured: bool.default(false),
  isBestseller: bool.default(false),
  isPromo: bool.default(false),
  images: z.array(imageUrl).max(10).default([]),
  illustrationOnly: bool.default(true),
  needsReview: bool.default(false),
  sortOrder: z.number().int().min(0).max(100000).default(0),
});

async function uniqueSlug(base: string, excludeId?: string) {
  const root = slugify(base) || 'produit';
  let candidate = root;
  let i = 2;
  while (true) {
    const clash = await db.product.findFirst({ where: { slug: candidate, ...(excludeId ? { id: { not: excludeId } } : {}) }, select: { id: true } });
    if (!clash) return candidate;
    candidate = `${root}-${i++}`;
  }
}

const includeCat = { category: { select: { id: true, slug: true, name: true } } } as const;

admin.get('/products', requireAuth('ADMIN'), async (c) => {
  const q = c.req.query('q')?.trim();
  const status = c.req.query('status');
  const where: Record<string, unknown> = {};
  if (q) where.OR = [{ name: { contains: q } }, { brand: { contains: q } }, { reference: { contains: q } } ];
  if (status === 'inactive') where.isActive = false;
  else if (status === 'active') where.isActive = true;
  else if (status === 'outofstock') where.AND = [{ trackStock: true }, { stock: { lte: 0 } }];
  else if (status === 'review') where.needsReview = true;
  else if (status === 'unpriced') where.price = null;
  const rows = await db.product.findMany({ where, include: includeCat, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }], take: 500 });
  const { salesMap, ratingMap } = await productExtras(rows.map((r) => r.id));
  return c.json(rows.map((r) => toProductDTO(r, salesMap, ratingMap)));
});

admin.get('/products/:id', requireAuth('ADMIN'), async (c) => {
  const p = await db.product.findUnique({ where: { id: c.req.param('id') }, include: includeCat });
  if (!p) return c.json({ error: 'Produit introuvable.' }, 404);
  const { salesMap, ratingMap } = await productExtras([p.id]);
  return c.json(toProductDTO(p, salesMap, ratingMap));
});

admin.post('/products', requireAuth('ADMIN'), async (c) => {
  const parsed = productInput.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Données invalides.', details: parsed.error.flatten() }, 400);
  const d = parsed.data;
  if (await db.product.findUnique({ where: { reference: d.reference } })) return c.json({ error: `La référence « ${d.reference} » existe déjà.` }, 409);
  const slug = d.slug ? await uniqueSlug(d.slug) : await uniqueSlug(`${d.name}-${d.reference}`);
  const p = await db.product.create({
    data: {
      reference: d.reference,
      slug,
      name: d.name,
      brand: d.brand,
      description: d.description,
      notes: d.notes ? JSON.stringify(d.notes) : '',
      categoryId: d.categoryId,
      gender: d.gender,
      volume: d.volume,
      price: d.price ?? null,
      comparePrice: d.comparePrice ?? null,
      stock: d.stock,
      trackStock: d.trackStock,
      isActive: d.isActive,
      isFeatured: d.isFeatured,
      isBestseller: d.isBestseller,
      isPromo: d.isPromo,
      images: JSON.stringify(d.images),
      illustrationOnly: d.illustrationOnly,
      needsReview: d.needsReview,
      sortOrder: d.sortOrder,
    },
    include: includeCat,
  });
  return c.json(toProductDTO(p, new Map(), new Map()), 201);
});

admin.put('/products/:id', requireAuth('ADMIN'), async (c) => {
  const id = c.req.param('id');
  const existing = await db.product.findUnique({ where: { id } });
  if (!existing) return c.json({ error: 'Produit introuvable.' }, 404);
  const parsed = productInput.partial().safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Données invalides.', details: parsed.error.flatten() }, 400);
  const d = parsed.data;
  if (d.reference && d.reference !== existing.reference) {
    if (await db.product.findUnique({ where: { reference: d.reference } })) return c.json({ error: `La référence « ${d.reference} » existe déjà.` }, 409);
  }
  let slug = existing.slug;
  if (d.slug) slug = await uniqueSlug(d.slug, id);
  else if ((d.name || d.reference) && !d.slug) slug = await uniqueSlug(`${d.name ?? existing.name}-${d.reference ?? existing.reference}`, id);
  const p = await db.product.update({
    where: { id },
    data: {
      ...(d.reference !== undefined ? { reference: d.reference } : {}),
      slug,
      ...(d.name !== undefined ? { name: d.name } : {}),
      ...(d.brand !== undefined ? { brand: d.brand } : {}),
      ...(d.description !== undefined ? { description: d.description } : {}),
      ...(d.notes !== undefined ? { notes: d.notes ? JSON.stringify(d.notes) : '' } : {}),
      ...(d.categoryId !== undefined ? { categoryId: d.categoryId } : {}),
      ...(d.gender !== undefined ? { gender: d.gender } : {}),
      ...(d.volume !== undefined ? { volume: d.volume } : {}),
      ...(d.price !== undefined ? { price: d.price } : {}),
      ...(d.comparePrice !== undefined ? { comparePrice: d.comparePrice } : {}),
      ...(d.stock !== undefined ? { stock: d.stock } : {}),
      ...(d.trackStock !== undefined ? { trackStock: d.trackStock } : {}),
      ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
      ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
      ...(d.isBestseller !== undefined ? { isBestseller: d.isBestseller } : {}),
      ...(d.isPromo !== undefined ? { isPromo: d.isPromo } : {}),
      ...(d.images !== undefined ? { images: JSON.stringify(d.images) } : {}),
      ...(d.illustrationOnly !== undefined ? { illustrationOnly: d.illustrationOnly } : {}),
      ...(d.needsReview !== undefined ? { needsReview: d.needsReview } : {}),
      ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
    },
    include: includeCat,
  });
  const { salesMap, ratingMap } = await productExtras([p.id]);
  return c.json(toProductDTO(p, salesMap, ratingMap));
});

admin.delete('/products/:id', requireAuth('ADMIN'), async (c) => {
  const id = c.req.param('id');
  const used = await db.orderItem.count({ where: { productId: id } });
  if (used > 0) return c.json({ error: 'Ce produit figure dans des commandes : masquez-le plutôt que de le supprimer.' }, 409);
  await db.review.deleteMany({ where: { productId: id } });
  await db.product.delete({ where: { id } }).catch(() => null);
  return c.json({ ok: true });
});

// ─── Catégories ─────────────────────────────────────────────────────────────
const categoryInput = z.object({
  slug: z.string().trim().min(1).max(80).regex(/^[\w-]+$/, 'Slug : lettres, chiffres et tirets'),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(600).default(''),
  image: imageUrl.nullable().optional(),
  sortOrder: z.number().int().default(0),
  isActive: bool.default(true),
});

admin.get('/categories', requireAuth('ADMIN'), async (c) => c.json(await listCategories()));
admin.post('/categories', requireAuth('ADMIN'), async (c) => {
  const parsed = categoryInput.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Données invalides.', details: parsed.error.flatten() }, 400);
  if (await db.category.findUnique({ where: { slug: parsed.data.slug } })) return c.json({ error: 'Ce slug existe déjà.' }, 409);
  const cat = await db.category.create({ data: parsed.data });
  return c.json({ ...cat, productCount: 0 }, 201);
});
admin.put('/categories/:id', requireAuth('ADMIN'), async (c) => {
  const parsed = categoryInput.partial().safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Données invalides.', details: parsed.error.flatten() }, 400);
  const cat = await db.category.update({ where: { id: c.req.param('id') }, data: parsed.data }).catch(() => null);
  if (!cat) return c.json({ error: 'Catégorie introuvable.' }, 404);
  return c.json(cat);
});
admin.delete('/categories/:id', requireAuth('ADMIN'), async (c) => {
  const id = c.req.param('id');
  const count = await db.product.count({ where: { categoryId: id } });
  if (count > 0) return c.json({ error: `${count} produit(s) sont rattachés à cette catégorie.` }, 409);
  await db.category.delete({ where: { id } }).catch(() => null);
  return c.json({ ok: true });
});

// ─── Commandes ──────────────────────────────────────────────────────────────
admin.get('/orders', requireAuth('ADMIN'), async (c) => {
  const { status, q, payment } = c.req.query();
  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (payment) where.paymentMethod = payment;
  if (q) where.OR = [{ reference: { contains: q } }, { customerName: { contains: q } }, { customerPhone: { contains: q.replace(/\D/g, '') } }];
  const orders = await db.order.findMany({ where, include: { items: true }, orderBy: { createdAt: 'desc' }, take: 300 });
  return c.json(orders);
});

admin.get('/orders/:id', requireAuth('ADMIN'), async (c) => {
  const order = await db.order.findUnique({ where: { id: c.req.param('id') }, include: { items: true, user: { select: { id: true, email: true } } } });
  if (!order) return c.json({ error: 'Commande introuvable.' }, 404);
  return c.json(order);
});

const orderUpdate = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['UNPAID', 'PAID', 'REFUNDED']).optional(),
  note: z.string().trim().max(2000).nullable().optional(),
  cancelReason: z.string().trim().max(500).nullable().optional(),
});

admin.patch('/orders/:id', requireAuth('ADMIN'), async (c) => {
  const id = c.req.param('id');
  const existing = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!existing) return c.json({ error: 'Commande introuvable.' }, 404);
  const parsed = orderUpdate.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Données invalides.', details: parsed.error.flatten() }, 400);
  const d = parsed.data;
  const status = d.status ?? existing.status;
  const data: Record<string, unknown> = {};
  if (d.status !== undefined) data.status = d.status;
  if (d.paymentStatus !== undefined) data.paymentStatus = d.paymentStatus;
  if (d.note !== undefined) data.note = d.note;
  if (d.cancelReason !== undefined) data.cancelReason = d.cancelReason;
  if (status === 'CONFIRMED' && !existing.confirmedAt) data.confirmedAt = new Date();
  if (status === 'DELIVERED') data.deliveredAt = new Date();
  if (status === 'CANCELLED') data.cancelReason = d.cancelReason ?? existing.cancelReason ?? 'Annulée par le vendeur';
  const wasCancelled = existing.status === 'CANCELLED';
  const nowCancelled = status === 'CANCELLED';
  const order = await db.$transaction(async (tx) => {
    // Réajustement du stock à l'annulation / réactivation
    if (!wasCancelled && nowCancelled) {
      for (const it of existing.items) {
        if (it.productId) await tx.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } }).catch(() => null);
      }
    }
    if (wasCancelled && !nowCancelled) {
      for (const it of existing.items) {
        if (it.productId) await tx.product.update({ where: { id: it.productId }, data: { stock: { decrement: it.quantity } } }).catch(() => null);
      }
    }
    return tx.order.update({ where: { id }, data, include: { items: true } });
  });
  return c.json(order);
});

admin.delete('/orders/:id', requireAuth('ADMIN'), async (c) => {
  const id = c.req.param('id');
  await db.order.delete({ where: { id } }).catch(() => null);
  return c.json({ ok: true });
});

// ─── Clients ────────────────────────────────────────────────────────────────
admin.get('/customers', requireAuth('ADMIN'), async (c) => {
  const orders = await db.order.findMany({ orderBy: { createdAt: 'desc' } });
  const map = new Map<string, { phone: string; name: string; email: string | null; city: string; ordersCount: number; totalSpent: number; lastOrderAt: string; statuses: Record<string, number> }>();
  for (const o of orders) {
    const key = o.customerPhone || o.customerEmail || o.customerName;
    const cur = map.get(key) ?? {
      phone: o.customerPhone,
      name: o.customerName,
      email: o.customerEmail,
      city: o.city,
      ordersCount: 0,
      totalSpent: 0,
      lastOrderAt: o.createdAt.toISOString(),
      statuses: {},
    };
    cur.ordersCount += 1;
    if (o.status !== 'CANCELLED') cur.totalSpent += o.total;
    cur.statuses[o.status] = (cur.statuses[o.status] ?? 0) + 1;
    cur.email = cur.email ?? o.customerEmail;
    map.set(key, cur);
  }
  const users = await db.user.findMany({ where: { role: 'CUSTOMER' }, orderBy: { createdAt: 'desc' } });
  const seen = new Set<string>();
  const rows = [...map.values()].map((m) => {
    const u = users.find((x) => (x.phone && x.phone === m.phone) || (x.email && x.email === m.email));
    if (u) seen.add(u.id);
    return { ...m, account: u ? publicUser(u) : null };
  });
  for (const u of users) {
    if (seen.has(u.id)) continue;
    rows.push({ phone: u.phone ?? '', name: u.name ?? u.email, email: u.email, city: '', ordersCount: 0, totalSpent: 0, lastOrderAt: '', statuses: {}, account: publicUser(u) });
  }
  return c.json(rows);
});

admin.get('/customers/:key', requireAuth('ADMIN'), async (c) => {
  const key = decodeURIComponent(c.req.param('key'));
  const orders = await db.order.findMany({
    where: { OR: [{ customerPhone: key }, { customerEmail: key }] },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });
  return c.json(orders);
});

// ─── Avis ───────────────────────────────────────────────────────────────────
admin.get('/reviews', requireAuth('ADMIN'), async (c) => {
  const status = c.req.query('status');
  const rows = await db.review.findMany({ where: status ? { status } : {}, orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], include: { product: { select: { name: true, reference: true, slug: true } } } });
  return c.json(rows);
});
admin.patch('/reviews/:id', requireAuth('ADMIN'), async (c) => {
  const parsed = z.object({ status: z.enum(['PENDING', 'APPROVED', 'REJECTED']) }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Statut invalide.' }, 400);
  const r = await db.review.update({ where: { id: c.req.param('id') }, data: { status: parsed.data.status } }).catch(() => null);
  if (!r) return c.json({ error: 'Avis introuvable.' }, 404);
  return c.json(r);
});
admin.delete('/reviews/:id', requireAuth('ADMIN'), async (c) => {
  await db.review.delete({ where: { id: c.req.param('id') } }).catch(() => null);
  return c.json({ ok: true });
});

// ─── Offres promotionnelles ─────────────────────────────────────────────────
const offerInput = z.object({
  title: z.string().trim().min(2).max(200),
  subtitle: z.string().trim().max(300).default(''),
  description: z.string().trim().max(600).default(''),
  badge: z.string().trim().max(40).default(''),
  price: z.number().int().min(0).nullable().optional(),
  productId: z.string().nullable().optional(),
  image: imageUrl.nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  isActive: bool.default(true),
  sortOrder: z.number().int().default(0),
});
admin.get('/promo-offers', requireAuth('ADMIN'), async (c) => c.json(await db.promoOffer.findMany({ orderBy: { sortOrder: 'asc' } })));
admin.post('/promo-offers', requireAuth('ADMIN'), async (c) => {
  const parsed = offerInput.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Données invalides.', details: parsed.error.flatten() }, 400);
  const d = parsed.data;
  const o = await db.promoOffer.create({ data: { ...d, endsAt: d.endsAt ? new Date(d.endsAt) : null } });
  return c.json(o, 201);
});
admin.put('/promo-offers/:id', requireAuth('ADMIN'), async (c) => {
  const parsed = offerInput.partial().safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Données invalides.', details: parsed.error.flatten() }, 400);
  const d = parsed.data;
  const o = await db.promoOffer.update({ where: { id: c.req.param('id') }, data: { ...d, ...(d.endsAt !== undefined ? { endsAt: d.endsAt ? new Date(d.endsAt) : null } : {}) } }).catch(() => null);
  if (!o) return c.json({ error: 'Offre introuvable.' }, 404);
  return c.json(o);
});
admin.delete('/promo-offers/:id', requireAuth('ADMIN'), async (c) => {
  await db.promoOffer.delete({ where: { id: c.req.param('id') } }).catch(() => null);
  return c.json({ ok: true });
});

// ─── Contenus promotionnels (réseaux sociaux) ───────────────────────────────
const contentInput = z.object({
  title: z.string().trim().min(2).max(200),
  platform: z.enum(['whatsapp', 'facebook', 'tiktok', 'instagram', 'youtube']),
  url: z.string().trim().url(),
  thumbnail: imageUrl.nullable().optional(),
  caption: z.string().trim().max(500).default(''),
  isActive: bool.default(true),
  sortOrder: z.number().int().default(0),
});
admin.get('/promo-contents', requireAuth('ADMIN'), async (c) => c.json(await db.promoContent.findMany({ orderBy: { sortOrder: 'asc' } })));
admin.post('/promo-contents', requireAuth('ADMIN'), async (c) => {
  const parsed = contentInput.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Données invalides (URL complète requise).', details: parsed.error.flatten() }, 400);
  const row = await db.promoContent.create({ data: parsed.data });
  return c.json(row, 201);
});
admin.put('/promo-contents/:id', requireAuth('ADMIN'), async (c) => {
  const parsed = contentInput.partial().safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Données invalides.', details: parsed.error.flatten() }, 400);
  const row = await db.promoContent.update({ where: { id: c.req.param('id') }, data: parsed.data }).catch(() => null);
  if (!row) return c.json({ error: 'Contenu introuvable.' }, 404);
  return c.json(row);
});
admin.delete('/promo-contents/:id', requireAuth('ADMIN'), async (c) => {
  await db.promoContent.delete({ where: { id: c.req.param('id') } }).catch(() => null);
  return c.json({ ok: true });
});

// ─── Pages ──────────────────────────────────────────────────────────────────
admin.get('/pages', requireAuth('ADMIN'), async (c) => c.json(await db.page.findMany({ orderBy: { slug: 'asc' } })));
admin.put('/pages/:slug', requireAuth('ADMIN'), async (c) => {
  const parsed = z.object({ title: z.string().trim().min(1).max(200), content: z.string().trim().max(50000) }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Titre et contenu requis.' }, 400);
  const slug = slugify(c.req.param('slug')) || 'page';
  const page = await db.page.upsert({ where: { slug }, update: parsed.data, create: { slug, ...parsed.data } });
  return c.json(page);
});

// ─── Paramètres ─────────────────────────────────────────────────────────────
const str = z.string().trim().max(2000);
const settingSchemas: Record<keyof ShopSettings, z.ZodTypeAny> = {
  brand: z.object({ name: str.min(1), shopName: str, tagline: str, logo: imageUrl, currency: str.min(1), country: str, city: str }),
  whatsapp: z.object({ number: str.max(30), candidates: z.array(str.max(30)).max(10), channelUrl: str.url().or(z.literal('')) }),
  socials: z.object({ whatsapp: str.url().or(z.literal('')), facebook: str.url().or(z.literal('')), tiktok: str.url().or(z.literal('')), instagram: str.url().or(z.literal('')) }),
  contact: z.object({ email: str.email().or(z.literal('')), phone: str, address: str, city: str, country: str, hours: str }),
  delivery: z.object({
    mode: z.enum(['quote', 'fixed']),
    fixedFee: z.number().int().min(0),
    freeThreshold: z.number().int().min(0).nullable(),
    pickupAvailable: bool,
    pickupText: str,
    zones: z.array(z.object({ city: str.min(1), fee: z.number().int().min(0) })).max(50),
  }),
  payment: z.object({
    cashOnDelivery: bool,
    mobileMoney: z.object({ enabled: bool, numbers: z.array(z.object({ provider: str.min(1), number: str.min(1) })).max(6) }),
  }),
  homepage: z.object({
    heroTitle: str.min(1),
    heroSubtitle: str,
    heroPrimaryCta: str.min(1),
    heroSecondaryCta: str.min(1),
    menTitle: str,
    menSubtitle: str,
    flashTitle: str,
    flashSubtitle: str,
    socialTitle: str,
    socialSubtitle: str,
  }),
  seo: z.object({ title: str.max(70), description: str.max(180) }),
};

admin.get('/settings', requireAuth('ADMIN'), async (c) => c.json(await getSettings()));
admin.put('/settings/:key', requireAuth('ADMIN'), async (c) => {
  const key = c.req.param('key') as keyof ShopSettings;
  const schema = settingSchemas[key];
  if (!schema) return c.json({ error: 'Paramètre inconnu.' }, 404);
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Valeurs invalides.', details: parsed.error.flatten() }, 400);
  await updateSetting(key, parsed.data);
  return c.json(await getSettings());
});

// ─── Téléversement d'images ─────────────────────────────────────────────────
const ALLOWED = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
  ['image/avif', '.avif'],
]);
const MAX_BYTES = 10 * 1024 * 1024;
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.resolve(process.cwd(), 'data');
const uploadDir = path.join(dataDir, 'uploads');

admin.post('/upload', requireAuth('ADMIN'), async (c) => {
  let body: Record<string, string | File | (string | File)[]>;
  try {
    body = await c.req.parseBody();
  } catch {
    return c.json({ error: 'Fichier trop volumineux ou requête invalide.' }, 400);
  }
  const files = Object.values(body)
    .flat()
    .filter((v): v is File => typeof v === 'object' && v !== null && typeof (v as File).arrayBuffer === 'function');
  if (!files.length) return c.json({ error: 'Aucun fichier reçu.' }, 400);
  fs.mkdirSync(uploadDir, { recursive: true });
  const urls: string[] = [];
  for (const f of files.slice(0, 10)) {
    if (!ALLOWED.has(f.type)) return c.json({ error: `Format non autorisé (${f.type || 'inconnu'}).` }, 400);
    if (f.size > MAX_BYTES) return c.json({ error: 'Image trop lourde (10 Mo maximum).' }, 400);
    const name = `${Date.now().toString(36)}-${randomBytes(4).toString('hex')}${ALLOWED.get(f.type)}`;
    fs.writeFileSync(path.join(uploadDir, name), Buffer.from(await f.arrayBuffer()));
    urls.push(`/uploads/${name}`);
  }
  return c.json({ urls }, 201);
});

// Liste des images déjà téléversées (pour la médiathèque de l'admin)
admin.get('/uploads', requireAuth('ADMIN'), async (c) => {
  if (!fs.existsSync(uploadDir)) return c.json([]);
  const names = fs.readdirSync(uploadDir).filter((n) => !n.startsWith('.')).sort().reverse();
  return c.json(names.slice(0, 300).map((n) => `/uploads/${n}`));
});
admin.delete('/uploads/:name', requireAuth('ADMIN'), async (c) => {
  const name = path.basename(c.req.param('name'));
  const used = await db.product.findFirst({ where: { images: { contains: name } } });
  if (used) return c.json({ error: 'Cette image est utilisée par un produit.' }, 409);
  fs.rmSync(path.join(uploadDir, name), { force: true });
  return c.json({ ok: true });
});

export { DEFAULT_SETTINGS };
