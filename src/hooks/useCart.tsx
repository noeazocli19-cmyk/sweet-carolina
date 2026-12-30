import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ProductDTO } from '@shared/types';
import { api } from '@/lib/api';
import { useToast } from './useToast';

export interface CartItem {
  productId: string;
  quantity: number;
}
export interface CartLine extends CartItem {
  product: ProductDTO;
  lineTotal: number | null;
}

interface CartContextValue {
  items: CartItem[];
  lines: CartLine[];
  count: number;
  subtotal: number;
  loading: boolean;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  addItem: (product: ProductDTO, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
}

const STORAGE_KEY = 'sc_cart_v1';
const Ctx = createContext<CartContextValue | null>(null);

function readStorage(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is CartItem => !!x && typeof x === 'object' && typeof (x as CartItem).productId === 'string')
      .map((x) => ({ productId: x.productId, quantity: Math.max(1, Math.min(99, Math.floor(Number(x.quantity) || 1))) }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [items, setItems] = useState<CartItem[]>(readStorage);
  const [products, setProducts] = useState<Record<string, ProductDTO>>({});
  const [loading, setLoading] = useState(false);
  const [isOpen, setOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* stockage indisponible : panier conservé en mémoire */
    }
  }, [items]);

  // Détails des produits du panier (prix et stock toujours lus côté serveur)
  useEffect(() => {
    const ids = items.map((i) => i.productId).filter((id) => !products[id]);
    if (!ids.length) return;
    let alive = true;
    setLoading(true);
    api
      .get<{ items: ProductDTO[] }>(`/api/products?ids=${encodeURIComponent(ids.join(','))}&limit=60`)
      .then((res) => {
        if (!alive) return;
        setProducts((prev) => {
          const next = { ...prev };
          for (const p of res.items) next[p.id] = p;
          return next;
        });
      })
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.map((i) => i.productId).join('|')]);

  const lines = useMemo(
    () =>
      items
        .map((i) => {
          const product = products[i.productId];
          return product ? { ...i, product, lineTotal: product.price != null ? product.price * i.quantity : null } : null;
        })
        .filter((l): l is CartLine => !!l),
    [items, products],
  );

  const subtotal = useMemo(() => lines.reduce((sum, l) => sum + (l.lineTotal ?? 0), 0), [lines]);
  const count = useMemo(() => items.reduce((n, i) => n + i.quantity, 0), [items]);

  const addItem = useCallback(
    (product: ProductDTO, quantity = 1) => {
      if (product.price == null) {
        toast.info('Prix sur demande', 'Ce produit se commande directement sur WhatsApp.');
        return;
      }
      if (product.trackStock && product.stock <= 0) {
        toast.error('Produit indisponible', 'Cette référence est momentanément en rupture.');
        return;
      }
      setItems((prev) => {
        const max = product.trackStock ? product.stock : 99;
        const existing = prev.find((i) => i.productId === product.id);
        const nextQty = Math.min(max, (existing?.quantity ?? 0) + quantity);
        if (existing) return prev.map((i) => (i.productId === product.id ? { ...i, quantity: nextQty } : i));
        return [...prev, { productId: product.id, quantity: nextQty }];
      });
      toast.success('Ajouté au panier', product.name);
    },
    [toast],
  );

  const setQuantity = useCallback((productId: string, quantity: number) => {
    const q = Math.max(1, Math.min(99, Math.floor(quantity) || 1));
    setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: q } : i)));
  }, []);
  const removeItem = useCallback((productId: string) => setItems((prev) => prev.filter((i) => i.productId !== productId)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({ items, lines, count, subtotal, loading, isOpen, open: () => setOpen(true), close: () => setOpen(false), addItem, setQuantity, removeItem, clear }),
    [items, lines, count, subtotal, loading, isOpen, addItem, setQuantity, removeItem, clear],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCart doit être utilisé dans <CartProvider>');
  return ctx;
}
