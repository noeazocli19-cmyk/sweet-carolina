import { Link } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { Plus, MessageCircle } from 'lucide-react';
import type { ProductDTO } from '@shared/types';
import { useCart } from '@/hooks/useCart';
import { useSettings } from '@/hooks/useSettings';
import { buildProductMessage } from '@shared/whatsapp';
import { Price, IllustrationTag } from '@/components/ui/Price';
import { Rating } from '@/components/ui/Rating';
import { BrandIcon } from '@/components/ui/BrandIcon';
import { cn } from '@/lib/format';

export function ProductCard({ product, index = 0, className }: { product: ProductDTO; index?: number; className?: string }) {
  const { addItem } = useCart();
  const { settings, whatsapp } = useSettings();
  const reduce = useReducedMotion();
  const waUrl = whatsapp(buildProductMessage(product, settings.brand.name));
  const priced = product.price != null;
  const soldOut = !product.inStock;

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay: Math.min(index, 5) * 0.07, ease: [0.22, 1, 0.36, 1] }}
      className={cn('group relative flex flex-col', className)}
    >
      <Link to={`/produit/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-noir-2" aria-label={`${product.name} — ${product.brand}`}>
        <motion.img
          src={product.images[0]}
          alt={`Visuel d'illustration — ${product.name}`}
          loading="lazy"
          decoding="async"
          width={512}
          height={640}
          whileHover={reduce ? undefined : { scale: 1.06 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-noir/85 via-noir/10 to-transparent opacity-80 transition-opacity duration-700 group-hover:opacity-100" />
        <div className="absolute left-4 top-4 flex flex-col items-start gap-2">
          {product.isPromo && <span className="bg-rose-powder px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-noir">Promo</span>}
          {product.isFeatured && <span className="border border-gold/60 px-2.5 py-1 text-[10px] uppercase tracking-widest text-gold">Nouveauté</span>}
          {soldOut && <span className="bg-noir/80 px-2.5 py-1 text-[10px] uppercase tracking-widest text-cream/80 backdrop-blur">Rupture</span>}
        </div>
        <span className="absolute right-4 top-4 bg-noir/60 px-2 py-1 text-[10px] tracking-widest text-cream/80 backdrop-blur-sm">Réf. {product.reference}</span>
      </Link>
        {/* Actions au survol */}
      <div className="absolute inset-x-4 bottom-[calc(20%+4.5rem)] sm:bottom-[calc(20%+4.5rem)] flex translate-y-3 flex-col gap-2 opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100 sm:opacity-0 max-sm:translate-y-0 max-sm:opacity-100">
          {priced && !soldOut ? (
            <button
              onClick={(e) => {
                e.preventDefault();
                addItem(product);
              }}
              className="btn btn-primary btn-sm w-full"
            >
              <Plus className="h-4 w-4" /> Ajouter au panier
            </button>
          ) : waUrl ? (
            <a href={waUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="btn btn-outline btn-sm w-full backdrop-blur-md">
              <BrandIcon name="whatsapp" className="h-4 w-4" /> {soldOut ? 'Être prévenu' : 'Demander le prix'}
            </a>
          ) : null}
        </div>

      <div className="flex flex-1 flex-col pt-4">
        <p className="text-[10px] uppercase tracking-widest text-rose-powder/80">{product.brand}</p>
        <h3 className="mt-1 font-display text-xl leading-snug text-cream">
          <Link to={`/produit/${product.slug}`} className="transition-colors hover:text-rose-powder">{product.name}</Link>
        </h3>
        <p className="mt-1 text-xs text-cream/45">{product.volume || product.category.name}</p>
        <div className="mt-3 flex items-end justify-between gap-3">
          <Price value={product.price} compare={product.comparePrice} size="sm" />
          {product.rating.count > 0 && <Rating value={product.rating.average} count={product.rating.count} />}
        </div>
        {product.illustrationOnly && <IllustrationTag className="mt-2" />}
      </div>
      {!priced && waUrl && (
        <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm mt-3 self-start sm:hidden">
          <MessageCircle className="h-4 w-4" /> Commander sur WhatsApp
        </a>
      )}
    </motion.article>
  );
}
