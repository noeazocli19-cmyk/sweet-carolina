import { Hono } from 'hono';
import { z } from 'zod';
import { db, requireAuth, rateLimit, getSessionUser, SESSION_COOKIE, setSessionCookie, clearSessionCookie, hashPassword, verifyPassword, createSession } from '../auth';
import { getCookie } from 'hono/cookie';
import { getPublicSettings } from '../services/settings';
import { listProducts, listCategories, decorateProducts, productExtras, toProductDTO, VIRTUAL_CATEGORY_SLUGS } from '../services/products';
import { prepareOrder, computeDeliveryFee, generateReference } from '../services/orders';
import { buildOrderMessage, waLink, normalizePhone } from '../../shared/whatsapp';
import { VIRTUAL_CATEGORIES } from '../../shared/constants';
import type { AppEnv } from '../auth';

export const publicRoutes = new Hono<AppEnv>();

// ─── Paramètres & catégories ────────────────────────────────────────────────
publicRoutes.get('/settings', async (c) => c.json(await getPublicSettings()));

publicRoutes.get('/categories', async (c) => {
  const real = await listCategories();
  const [featured, promo, brands, sold] = await Promise.all([
    db.product.count({ where: { isActive: true, isFeatured: true } }),
    db.product.count({ where: { isActive: true, isPromo: true } }),
    db.product.count({ where: { isActive: true, brand: { not: 'SWEET CAROLINA' } } }),
    db.orderItem.groupBy({ by: ['productId'], where: { productId: { not: null }, order: { status: { not: 'CANCELLED' } } } }),
  ]);
  const bestsellers = Math.max(sold.length, await db.product.count({ where: { isActive: true, isBestseller: true } }));
  const virtual = VIRTUAL_CATEGORIES.map((v) => ({
    id: v.slug,
    slug: v.slug,
    name: v.name,
    description: '',
    image: null,
    sortOrder: 100,
    isActive: true,
    productCount: v.slug === 'nouveautes' ? featured : v.slug === 'promotions' ? promo : bestsellers,
  }));
  // « Grandes marques » est une catégorie réelle (slug) mais son compteur inclut toutes les marques.
  const merged = real.map((r) => (r.slug === 'grandes-marques' ? { ...r, productCount: brands } : r));
  return c.json([...merged, ...virtual]);
});

// ─── Produits ───────────────────────────────────────────────────────────────
publicRoutes.get('/products', async (c) => {
  const q = c.req.query();
  const num = (v?: string) => (v != null && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : undefined);
  const result = await listProducts({
    q: q.q,
    category: q.category,
    gender: q.gender,
    brand: q.brand,
    sort: q.sort,
    availability: q.availability,
    page: num(q.page),
    limit: num(q.limit),
    min: num(q.min),
    max: num(q.max),
    featured: q.featured === '1',
    ids: q.ids ? q.ids.split(',').filter(Boolean).slice(0, 60) : undefined,
  });
  return c.json(result);
});

publicRoutes.get('/products/:slug', async (c) => {
  const slug = c.req.param('slug');
  const p = await db.product.findFirst({
    where: { OR: [{ slug }, { reference: slug }], isActive: true },
    include: { category: { select: { id: true, slug: true, name: true } } },
  });
  if (!p) return c.json({ error: 'Produit introuvable.' }, 404);
  const related = await db.product.findMany({
    where: { isActive: true, id: { not: p.id }, OR: [{ categoryId: p.categoryId }, { brand: p.brand }, { gender: p.gender }] },
    include: { category: { select: { id: true, slug: true, name: true } } },
    take: 4,
    orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
  });
  const reviews = await db.review.findMany({ where: { productId: p.id, status: 'APPROVED' }, orderBy: { createdAt: 'desc' } });
  const { salesMap, ratingMap } = await productExtras([p.id]);
  return c.json({
    product: toProductDTO(p, salesMap, ratingMap),
    related: await decorateProducts(related),
    reviews,
  });
});

// ─── Promotions, contenus, pages ────────────────────────────────────────────
publicRoutes.get('/promo-offers', async (c) => {
  const offers = await db.promoOffer.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
  return c.json(offers.map((o) => ({ ...o, endsAt: o.endsAt?.toISOString() ?? null })));
});

publicRoutes.get('/promo-contents', async (c) => {
  const items = await db.promoContent.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
  return c.json(items);
});

publicRoutes.get('/pages/:slug', async (c) => {
  const page = await db.page.findUnique({ where: { slug: c.req.param('slug') } });
  if (!page) return c.json({ error: 'Page introuvable.' }, 404);
  return c.json(page);
});

publicRoutes.get('/pages', async (c) => c.json(await db.page.findMany({ orderBy: { slug: 'asc' } })));

// ─── Avis clients (soumis → en attente de modération) ──────────────────────
const reviewSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(1500),
});
publicRoutes.post('/reviews', async (c) => {
  const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  if (!rateLimit(`review:${ip}`, 3, 10 * 60 * 1000)) return c.json({ error: 'Trop d\'avis envoyés récemment.' }, 429);
  const parsed = reviewSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Avis invalide.', details: parsed.error.flatten() }, 400);
  const product = await db.product.findUnique({ where: { id: parsed.data.productId } });
  if (!product) return c.json({ error: 'Produit introuvable.' }, 404);
  const review = await db.review.create({ data: { ...parsed.data, status: 'PENDING' } });
  return c.json({ ok: true, id: review.id, message: 'Merci ! Votre avis sera publié après modération.' }, 201);
});

// ─── Commandes ──────────────────────────────────────────────────────────────
const orderSchema = z.object({
  items: z.array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(99) })).min(1).max(50),
  customer: z.object({
    name: z.string().trim().min(2).max(120),
    firstName: z.string().trim().max(80).optional().or(z.literal('')),
    lastName: z.string().trim().max(80).optional().or(z.literal('')),
    phone: z.string().trim().min(8).max(25),
    email: z.string().trim().email().max(160).optional().or(z.literal('')),
    address: z.string().trim().min(5).max(300),
    city: z.string().trim().min(2).max(80),
    deliveryInstructions: z.string().trim().max(600).optional().or(z.literal('')),
  }),
  paymentMethod: z.enum(['CASH_ON_DELIVERY', 'MOBILE_MONEY']),
  userId: z.string().optional(),
});

publicRoutes.post('/orders', async (c) => {
  const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  if (!rateLimit(`order:${ip}`, 10, 10 * 60 * 1000)) return c.json({ error: 'Trop de commandes récentes. Réessayez dans quelques minutes.' }, 429);

  const body = await c.req.json().catch(() => null);
  const parsed = orderSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: 'Formulaire invalide.', details: parsed.error.flatten() }, 400);
  const { items, customer, paymentMethod } = parsed.data;

  const settings = await getPublicSettings();
  if (paymentMethod === 'MOBILE_MONEY' && !settings.payment.mobileMoney.enabled) {
    return c.json({ error: 'Ce moyen de paiement n\'est pas disponible.' }, 400);
  }
  if (paymentMethod === 'CASH_ON_DELIVERY' && !settings.payment.cashOnDelivery) {
    return c.json({ error: 'Ce moyen de paiement n\'est pas disponible.' }, 400);
  }

  const prepared = await prepareOrder(items);
  if (prepared.errors.length || prepared.lines.length === 0) {
    return c.json({ error: prepared.errors[0] ?? 'Votre panier ne contient aucun article commandable.', errors: prepared.errors }, 400);
  }

  // Compte client : rattacher seulement si la session correspond (jamais confiance au corps de requête)
  let userId: string | null = null;
  const session = await getSessionUser(getCookie(c, SESSION_COOKIE));
  if (session && session.user.role === 'CUSTOMER') userId = session.user.id;

  const { fee, known } = computeDeliveryFee(settings.delivery, prepared.subtotal, customer.city);
  const total = prepared.subtotal + fee;

  const reference = await generateReference();
  const order = await db.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        reference,
        paymentMethod,
        customerName: customer.name,
        customerPhone: normalizePhone(customer.phone),
        customerEmail: customer.email || null,
        address: customer.address,
        city: customer.city,
        deliveryInstructions: customer.deliveryInstructions || null,
        deliveryFee: fee,
        deliveryFeeKnown: known,
        subtotal: prepared.subtotal,
        total,
        userId,
        items: {
          create: prepared.lines.map((l) => ({
            productId: l.productId,
            productReference: l.productReference,
            productName: l.productName,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
            lineTotal: l.lineTotal,
          })),
        },
      },
      include: { items: true },
    });
    for (const l of prepared.lines) {
      if (l.trackStock) await tx.product.update({ where: { id: l.productId }, data: { stock: { decrement: l.quantity } } });
    }
    return created;
  });

  const whatsappText = buildOrderMessage(
    {
      reference: order.reference,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      city: order.city,
      address: order.address,
      paymentMethod,
      total: order.total,
      deliveryFeeKnown: known,
      items: prepared.lines.map((l) => ({ name: l.productName, reference: l.productReference, quantity: l.quantity, price: l.unitPrice })),
    },
    settings.brand.name,
  );

  return c.json(
    {
      ok: true,
      reference: order.reference,
      id: order.id,
      total: order.total,
      whatsappUrl: waLink(settings.whatsapp.number, whatsappText),
      message: known
        ? 'Votre commande est enregistrée. Elle sera confirmée par le vendeur.'
        : 'Votre demande est enregistrée. Les frais de livraison et le total définitif seront confirmés par le vendeur.',
    },
    201,
  );
});

// Suivi de commande (référence + téléphone)
publicRoutes.post('/orders/lookup', async (c) => {
  const schema = z.object({ reference: z.string().trim().min(3).max(40), phone: z.string().trim().min(6).max(25) });
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Référence et téléphone requis.' }, 400);
  const order = await db.order.findFirst({
    where: { reference: parsed.data.reference.toUpperCase(), customerPhone: normalizePhone(parsed.data.phone) },
    include: { items: true },
  });
  if (!order) return c.json({ error: 'Aucune commande ne correspond.' }, 404);
  return c.json(order);
});

// ─── Compte client (optionnel) ──────────────────────────────────────────────
const credentials = z.object({ email: z.string().trim().email().max(160), password: z.string().min(8).max(200) });
const registerSchema = credentials.extend({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(25),
});

publicRoutes.post('/auth/register', async (c) => {
  const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  if (!rateLimit(`register:${ip}`, 5, 60 * 60 * 1000)) return c.json({ error: 'Trop de comptes créés récemment.' }, 429);
  const parsed = registerSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Informations invalides (e-mail valide, mot de passe de 8 caractères minimum).', details: parsed.error.flatten() }, 400);
  const data = parsed.data;
  const exists = await db.user.findUnique({ where: { email: data.email.toLowerCase() } });
  if (exists) return c.json({ error: 'Un compte existe déjà avec cette adresse e-mail.' }, 409);
  const user = await db.user.create({
    data: { email: data.email.toLowerCase(), passwordHash: hashPassword(data.password), name: data.name, phone: normalizePhone(data.phone), role: 'CUSTOMER' },
  });
  setSessionCookie(c, await createSession(user.id));
  return c.json({ user: publicUser(user) }, 201);
});

publicRoutes.post('/auth/login', async (c) => {
  const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  if (!rateLimit(`login:${ip}`, 8, 10 * 60 * 1000)) return c.json({ error: 'Tentatives trop fréquentes. Réessayez dans quelques minutes.' }, 429);
  const parsed = credentials.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Identifiants invalides.' }, 400);
  const user = await db.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return c.json({ error: 'E-mail ou mot de passe incorrect.' }, 401);
  }
  setSessionCookie(c, await createSession(user.id));
  return c.json({ user: publicUser(user) });
});

publicRoutes.post('/auth/logout', async (c) => {
  const found = await getSessionUser(getCookie(c, SESSION_COOKIE));
  if (found) await db.session.delete({ where: { id: found.id } }).catch(() => null);
  clearSessionCookie(c);
  return c.json({ ok: true });
});

publicRoutes.get('/auth/me', async (c) => {
  const found = await getSessionUser(getCookie(c, SESSION_COOKIE));
  if (!found) return c.json({ user: null });
  return c.json({ user: publicUser(found.user) });
});

publicRoutes.get('/account/orders', requireAuth('CUSTOMER'), async (c) => {
  const user = c.get('user');
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } });
  return c.json(orders);
});

export function publicUser(u: { id: string; email: string; role: string; name: string | null; phone: string | null; isActive: boolean; createdAt: Date }) {
  return { id: u.id, email: u.email, role: u.role, name: u.name, phone: u.phone, isActive: u.isActive, createdAt: u.createdAt.toISOString() };
}

export { VIRTUAL_CATEGORY_SLUGS };
