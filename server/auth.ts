import { PrismaClient } from '@prisma/client';
import type { User, Session } from '@prisma/client';
import type { MiddlewareHandler } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Context } from 'hono';

export const db = new PrismaClient();

export const parseJson = <T>(raw: string | null | undefined, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

// ─── Mot de passe (scrypt — Node natif, aucun identifiant codé en dur) ───────
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const test = scryptSync(password, salt, 64);
  const orig = Buffer.from(hash, 'hex');
  return orig.length === test.length && timingSafeEqual(orig, test);
}

// ─── Sessions (jeton aléatoire, empreinte stockée en base, cookie HttpOnly) ──
export const SESSION_COOKIE = 'sc_session';
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await db.session.create({
    data: { id: sha256(token), userId, expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });
  return token;
}

export async function getSessionUser(token: string | undefined) {
  if (!token) return null;
  const session = await db.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
  if (!session || session.expiresAt.getTime() < Date.now() || !session.user.isActive) return null;
  return session;
}

export function isSecureRequest(c: Context): boolean {
  const proto = c.req.header('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  return c.req.url.startsWith('https://');
}

export function setSessionCookie(c: Context, token: string) {
  setCookie(c, SESSION_COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'Strict',
    secure: isSecureRequest(c),
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export function clearSessionCookie(c: Context) {
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

// ─── Middleware d'authentification ──────────────────────────────────────────
export type AppEnv = {
  Variables: {
    user: User;
    session: Session;
  };
};

export function requireAuth(role?: 'ADMIN' | 'CUSTOMER'): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const found = await getSessionUser(getCookie(c, SESSION_COOKIE));
    if (!found) return c.json({ error: 'Authentification requise.' }, 401);
    if (role && found.user.role !== role) return c.json({ error: 'Non autorisé.' }, 403);
    c.set('user', found.user);
    c.set('session', found);
    await next();
  };
}

/** Anti-CSRF : les cookies sont SameSite=Strict ; on refuse en plus les requêtes explicitement cross-site. */
export const csrfGuard: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) return next();
  const site = c.req.header('sec-fetch-site');
  if (site && site === 'cross-site') return c.json({ error: 'Requête refusée (origine externe).' }, 403);
  await next();
};

// ─── Limitation de débit (mémoire, par IP) ─────────────────────────────────
const buckets = new Map<string, { count: number; reset: number }>();
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= max;
}
