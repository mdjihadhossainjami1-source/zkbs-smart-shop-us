import { Bookmark, Check, Scale, ShoppingCart, Star } from 'lucide-react';
import { Product } from '../types';
import {
  calculateSavings,
  calculateSavingsPercent,
  formatCurrency,
  getLowestMerchantOffer,
} from '../utils/catalog';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  isSaved: boolean;
  isCompared: boolean;
  onInspect: (product: Product) => void;
  onAddToCart: (productId: string) => void;
  onToggleSave: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
}

export function FeaturedProductCard({
  product,
  isSaved,
  isCompared,
  onInspect,
  onAddToCart,
  onToggleSave,
  onToggleCompare,
}: ProductCardProps) {
  const lowest = getLowestMerchantOffer(product);
  const savings = calculateSavings(lowest.price, lowest.originalPrice);
  const savingsPct = calculateSavingsPercent(lowest.price, lowest.originalPrice);

  return (
    <article className="grid grid-cols-1 lg:grid-cols-12 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] overflow-hidden items-stretch">
      <button
        type="button"
        onClick={() => onInspect(product)}
        aria-label={`Inspect full review for ${product.name}`}
        className="lg:col-span-6 block bg-[var(--color-surface-muted)] overflow-hidden cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--color-accent)]"
      >
        <ResilientImage
          src={product.image}
          alt={product.imageAlt}
          fallbackTitle={product.name}
          className="w-full h-full object-cover aspect-[4/3] lg:aspect-auto transition-transform duration-300 ease-out hover:scale-[1.02]"
        />
      </button>

      <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
        <div>
          <p className="text-xs text-[var(--color-ink-muted)] mb-2">
            <span>{product.verdictLabel}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{product.category}</span>
            {product.primeEligible && (
              <>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>Amazon Prime US</span>
              </>
            )}
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)] mb-3">
            <button
              type="button"
              onClick={() => onInspect(product)}
              className="text-left hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
            >
              {product.name}
            </button>
          </h3>
          <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] leading-relaxed mb-5">
            {product.tagline}
          </p>

          <ul className="space-y-2 text-sm text-[var(--color-ink-secondary)]">
            {product.pros.slice(0, 2).map((pro) => (
              <li key={pro} className="flex items-start gap-2.5">
                <Check
                  className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{pro}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-5 border-t border-[var(--color-hairline)] flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="text-2xl font-semibold text-[var(--color-ink)]">
                {formatCurrency(lowest.price)}
              </span>
              {savings > 0 && (
                <span className="text-sm text-[var(--color-ink-muted)] line-through">
                  {formatCurrency(lowest.originalPrice)}
                </span>
              )}
              {savingsPct > 0 && (
                <span className="text-xs font-medium text-[var(--color-accent)]">
                  Save {savingsPct}% at {lowest.merchant}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-sm text-[var(--color-ink-secondary)] tabular-nums">
              <Star className="w-4 h-4 fill-[var(--color-ink)] text-[var(--color-ink)]" aria-hidden="true" />
              <span className="font-medium text-[var(--color-ink)]">{product.rating.toFixed(1)}</span>
              <span className="text-[var(--color-ink-muted)]">({product.reviewCount})</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onAddToCart(product.id)}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              Add to Cart
            </button>
            <button
              type="button"
              onClick={() => onInspect(product)}
              className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-ink)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Deal
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(product.id)}
              aria-pressed={isSaved}
              aria-label={isSaved ? `Remove ${product.name} from saved picks` : `Save ${product.name}`}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] ${
                isSaved
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                  : 'border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-ink)]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
              {isSaved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => onToggleCompare(product.id)}
              aria-pressed={isCompared}
              aria-label={isCompared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] ${
                isCompared
                  ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-white'
                  : 'border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-ink)]'
              }`}
            >
              <Scale className="w-4 h-4" aria-hidden="true" />
              {isCompared ? 'Comparing' : 'Compare'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductCard({
  product,
  isSaved,
  isCompared,
  onInspect,
  onAddToCart,
  onToggleSave,
  onToggleCompare,
}: ProductCardProps) {
  const lowest = getLowestMerchantOffer(product);
  const savings = calculateSavings(lowest.price, lowest.originalPrice);
  const savingsPct = calculateSavingsPercent(lowest.price, lowest.originalPrice);

  return (
    <article className="group flex flex-col border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] overflow-hidden transition-transform duration-200 ease-out hover:-translate-y-0.5">
      <button
        type="button"
        onClick={() => onInspect(product)}
        aria-label={`Inspect full review for ${product.name}`}
        className="block aspect-[4/3] w-full bg-[var(--color-surface-muted)] overflow-hidden cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--color-accent)]"
      >
        <ResilientImage
          src={product.image}
          alt={product.imageAlt}
          fallbackTitle={product.name}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
        />
      </button>

      <div className="p-6 flex flex-col flex-1 justify-between gap-5">
        <div>
          <p className="text-xs text-[var(--color-ink-muted)] mb-1.5">
            {product.isSellerAd ? (
              <>
                <span className="font-medium text-[var(--color-accent)]">Seller Ad</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
              </>
            ) : null}
            <span>{product.category}</span>
            {product.primeEligible && !product.isSellerAd && (
              <>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>Prime US</span>
              </>
            )}
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span className="font-mono">{product.asin}</span>
          </p>
          <h3 className="text-lg font-semibold text-[var(--color-ink)] leading-snug mb-2">
            <button
              type="button"
              onClick={() => onInspect(product)}
              className="text-left hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
            >
              {product.name}
            </button>
          </h3>
          <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">
            {product.tagline}
          </p>
        </div>

        <div className="pt-4 border-t border-[var(--color-hairline)] flex flex-col gap-3.5">
          <div className="flex items-baseline justify-between gap-2 tabular-nums">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-semibold text-[var(--color-ink)]">
                {formatCurrency(lowest.price)}
              </span>
              {savings > 0 && (
                <span className="text-xs text-[var(--color-ink-muted)] line-through">
                  {formatCurrency(lowest.originalPrice)}
                </span>
              )}
              {savingsPct > 0 && (
                <span className="text-xs font-medium text-[var(--color-accent)]">
                  -{savingsPct}%
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-secondary)]">
              <Star className="w-3.5 h-3.5 fill-[var(--color-ink)] text-[var(--color-ink)]" aria-hidden="true" />
              <span className="font-medium text-[var(--color-ink)]">{product.rating.toFixed(1)}</span>
              <span className="text-[var(--color-ink-muted)]">({product.reviewCount})</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onAddToCart(product.id)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              Add to Cart
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(product.id)}
              aria-pressed={isSaved}
              aria-label={isSaved ? `Remove ${product.name} from saved picks` : `Save ${product.name}`}
              className={`h-9 w-9 inline-flex items-center justify-center border rounded-md transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] ${
                isSaved
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                  : 'border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onToggleCompare(product.id)}
              aria-pressed={isCompared}
              aria-label={isCompared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
              className={`h-9 w-9 inline-flex items-center justify-center border rounded-md transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] ${
                isCompared
                  ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-white'
                  : 'border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)]'
              }`}
            >
              <Scale className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
