import { db } from '../auth';
import type { PaymentMethod } from '../../shared/types';
import type { Order, OrderItem } from '@prisma/client';
import type { DeliverySettings } from '../../shared/settings';
import { randomBytes } from 'node:crypto';

export interface CartLineInput {
  productId: string;
  quantity: number;
}

export interface PreparedLine {
  productId: string;
  productReference: string;
  productName: string;
  unitPrice: number | null;
  quantity: number;
  lineTotal: number | null;
  image: string | null;
  trackStock: boolean;
  stock: number;
}

export interface PreparedOrder {
  lines: PreparedLine[];
  subtotal: number;
  errors: string[];
}

/** Recalcule tout à partir de la base : jamais confiance aux prix envoyés par le navigateur. */
export async function prepareOrder(items: CartLineInput[]): Promise<PreparedOrder> {
  const errors: string[] = [];
  const lines: PreparedLine[] = [];
  let subtotal = 0;
  for (const item of items) {
    const p = await db.product.findUnique({ where: { id: item.productId } });
    if (!p || !p.isActive) {
      errors.push('Un article de votre panier n\'est plus disponible.');
      continue;
    }
    const quantity = Math.max(1, Math.min(99, Math.floor(item.quantity)));
    if (p.trackStock && p.stock < quantity) {
      errors.push(`Stock insuffisant pour « ${p.name} » (disponible : ${p.stock}).`);
      continue;
    }
    if (p.price == null) {
      errors.push(`Le prix de « ${p.name} » doit être confirmé par le vendeur. Commandez-le sur WhatsApp.`);
      continue;
    }
    const lineTotal = p.price * quantity;
    subtotal += lineTotal;
    lines.push({
      productId: p.id,
      productReference: p.reference,
      productName: p.name,
      unitPrice: p.price,
      quantity,
      lineTotal,
      image: JSON.parse(p.images || '[]')[0] ?? null,
      trackStock: p.trackStock,
      stock: p.stock,
    });
  }
  return { lines, subtotal, errors };
}

export function computeDeliveryFee(settings: DeliverySettings, subtotal: number, city?: string): { fee: number; known: boolean } {
  if (settings.mode === 'quote') return { fee: 0, known: false };
  const zone = city ? settings.zones.find((z) => z.city.trim().toLowerCase() === city.trim().toLowerCase()) : undefined;
  let fee = zone ? zone.fee : settings.fixedFee;
  if (settings.freeThreshold != null && subtotal >= settings.freeThreshold) fee = 0;
  return { fee, known: true };
}

export async function generateReference(): Promise<string> {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  for (let i = 0; i < 10; i++) {
    const suffix = randomBytes(3).toString('hex').toUpperCase().slice(0, 4);
    const ref = `SC-${ymd}-${suffix}`;
    const exists = await db.order.findUnique({ where: { reference: ref } });
    if (!exists) return ref;
  }
  return `SC-${ymd}-${Date.now().toString(36).toUpperCase()}`;
}

export function toOrderDTO(o: Order & { items: Array<OrderItem & { image?: string | null }> }) {
  return {
    id: o.id,
    reference: o.reference,
    status: o.status,
    paymentMethod: o.paymentMethod as PaymentMethod,
    paymentStatus: o.paymentStatus,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    customerEmail: o.customerEmail,
    address: o.address,
    city: o.city,
    deliveryInstructions: o.deliveryInstructions,
    deliveryFee: o.deliveryFee,
    deliveryFeeKnown: o.deliveryFeeKnown,
    subtotal: o.subtotal,
    discount: o.discount,
    total: o.total,
    items: o.items.map((it) => ({
      id: it.id,
      productId: it.productId,
      productReference: it.productReference,
      productName: it.productName,
      unitPrice: it.unitPrice,
      quantity: it.quantity,
      lineTotal: it.lineTotal,
      image: it.image ?? null,
    })),
    note: o.note,
    cancelReason: o.cancelReason,
    confirmedAt: o.confirmedAt?.toISOString() ?? null,
    deliveredAt: o.deliveredAt?.toISOString() ?? null,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}
