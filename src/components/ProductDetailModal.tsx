import { useEffect } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Minus,
  Scale,
  ShoppingCart,
  Star,
  X,
} from 'lucide-react';
import { MerchantOffer, Product } from '../types';
import {
  calculateSavingsPercent,
  formatCurrency,
  getLowestMerchantOffer,
} from '../utils/catalog';
import { buildAmazonAffiliateUrl } from '../utils/monetization';
import { ResilientImage } from './ResilientImage';

interface ProductDetailModalProps {
  product: Product | null;
  amazonTrackingTag: string;
  activePartnerRef: string | null;
  isSaved: boolean;
  isCompared: boolean;
  copiedCode: string | null;
  selectedHandoffOffer: MerchantOffer | null;
  onClose: () => void;
  onAddToCart: (productId: string) => void;
  onToggleSave: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
  onCopyCode: (code: string) => void;
  onStartHandoff: (product: Product, offer: MerchantOffer) => void;
  onClearHandoff: () => void;
}

export function ProductDetailModal({
  product,
  amazonTrackingTag,
  activePartnerRef,
  isSaved,
  isCompared,
  copiedCode,
  selectedHandoffOffer,
  onClose,
  onAddToCart,
  onToggleSave,
  onToggleCompare,
  onCopyCode,
  onStartHandoff,
  onClearHandoff,
}: ProductDetailModalProps) {
  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [product, onClose]);

  if (!product) return null;

  const lowest = getLowestMerchantOffer(product);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdp-modal-title"
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--color-hairline)] bg-[var(--color-surface)]/95 backdrop-blur-sm">
          <p className="text-xs text-[var(--color-ink-muted)] truncate">
            <span>{product.brand}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{product.category}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>Tested {product.testedHours} hours</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product review"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
            <div className="md:col-span-5 overflow-hidden rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-muted)] aspect-[4/3]">
              <ResilientImage
                src={product.image}
                alt={product.imageAlt}
                fallbackTitle={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-7 flex flex-col gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--color-accent)] mb-1.5">
                  {product.verdictLabel}
                </p>
                <h2
                  id="pdp-modal-title"
                  className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)] mb-2"
                >
                  {product.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--color-ink-secondary)] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-4 h-4 fill-[var(--color-ink)] text-[var(--color-ink)]" aria-hidden="true" />
                    <strong className="font-medium text-[var(--color-ink)]">
                      {product.rating.toFixed(1)}
                    </strong>
                    <span>({product.reviewCount} reader ratings)</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Best for: {product.bestFor}</span>
                </div>
              </div>

              <p className="text-sm sm:text-base leading-relaxed text-[var(--color-ink-secondary)]">
                {product.summary}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onAddToCart(product.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
                >
                  <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  Add to Cart ({formatCurrency(lowest.price)})
                </button>
                <button
                  type="button"
                  onClick={() => onStartHandoff(product, lowest)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-ink)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Shop Store
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSave(product.id)}
                  aria-pressed={isSaved}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSaved
                      ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                      : 'border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-ink)]'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                  {isSaved ? 'Saved' : 'Save Pick'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleCompare(product.id)}
                  aria-pressed={isCompared}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCompared
                      ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-white'
                      : 'border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-ink)]'
                  }`}
                >
                  <Scale className="w-4 h-4" aria-hidden="true" />
                  {isCompared ? 'In Compare' : 'Compare'}
                </button>
              </div>
            </div>
          </div>

          {selectedHandoffOffer && (
            <div className="p-5 rounded-lg border border-[var(--color-accent)]/30 bg-[var(--color-accent-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--color-ink)]">
                  Ready to visit {selectedHandoffOffer.merchant} ({formatCurrency(selectedHandoffOffer.price)})
                </p>
                <p className="text-xs text-[var(--color-ink-secondary)]">
                  {selectedHandoffOffer.isAmazon
                    ? `Amazon Associates tag: ${amazonTrackingTag}${activePartnerRef ? ` · Subtag: ${activePartnerRef}` : ''}. Click logged in Earnings.`
                    : 'Partner affiliate link: ZKBS Smart Shop US may earn a commission at zero extra cost to you.'}
                  {selectedHandoffOffer.promoCode && (
                    <>
                      {' '}
                      Code:{' '}
                      <span className="font-mono font-medium text-[var(--color-ink)]">
                        {selectedHandoffOffer.promoCode}
                      </span>
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={
                    selectedHandoffOffer.isAmazon
                      ? buildAmazonAffiliateUrl(
                          product.asin,
                          amazonTrackingTag,
                          activePartnerRef ?? undefined
                        )
                      : selectedHandoffOffer.affiliateUrl
                  }
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md whitespace-nowrap"
                >
                  Continue to {selectedHandoffOffer.isAmazon ? 'Amazon US' : 'Store'}
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={onClearHandoff}
                  className="px-3 py-2 text-sm text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h3 className="text-base font-semibold text-[var(--color-ink)]">
                Where to buy
              </h3>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Authorized partners · Prices verified daily
              </p>
            </div>
            <div className="border border-[var(--color-hairline)] rounded-lg divide-y divide-[var(--color-hairline)] overflow-hidden">
              {product.offers.map((offer) => {
                const isLowest = offer.id === lowest.id;
                const savingsPct = calculateSavingsPercent(offer.price, offer.originalPrice);
                const isCopied = offer.promoCode ? copiedCode === offer.promoCode : false;

                return (
                  <div
                    key={offer.id}
                    className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isLowest ? 'bg-[var(--color-canvas)]' : 'bg-[var(--color-surface)]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-[var(--color-ink)]">
                          {offer.merchant}
                        </span>
                        {isLowest && (
                          <span className="text-xs font-medium text-[var(--color-accent)]">
                            Lowest price
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        <span>{offer.shipping}</span>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span>Checked {offer.verifiedDate}</span>
                      </p>
                      {offer.promoCode && (
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onCopyCode(offer.promoCode!)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium border border-dashed border-[var(--color-hairline-strong)] bg-[var(--color-surface)] rounded text-[var(--color-ink)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] transition-colors cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                                Copied {offer.promoCode}
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                {offer.promoCode}
                              </>
                            )}
                          </button>
                          {offer.promoNote && (
                            <span className="text-xs text-[var(--color-ink-secondary)]">
                              {offer.promoNote}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                      <div className="text-left sm:text-right tabular-nums">
                        <p className="text-lg font-semibold text-[var(--color-ink)]">
                          {formatCurrency(offer.price)}
                        </p>
                        {savingsPct > 0 && (
                          <p className="text-xs text-[var(--color-ink-muted)]">
                            <span className="line-through mr-1.5">
                              {formatCurrency(offer.originalPrice)}
                            </span>
                            <span className="text-[var(--color-accent)] font-medium">
                              -{savingsPct}%
                            </span>
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartHandoff(product, offer)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          isLowest
                            ? 'text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)]'
                            : 'text-[var(--color-ink)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-ink)]'
                        }`}
                      >
                        Go to Store
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2 border-t border-[var(--color-hairline)]">
            <div>
              <h3 className="text-base font-semibold text-[var(--color-ink)] mb-3">
                What stood out
              </h3>
              <ul className="space-y-2.5 text-sm text-[var(--color-ink-secondary)] leading-relaxed">
                {product.pros.map((pro) => (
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
            <div>
              <h3 className="text-base font-semibold text-[var(--color-ink)] mb-3">
                Trade-offs to note
              </h3>
              <ul className="space-y-2.5 text-sm text-[var(--color-ink-secondary)] leading-relaxed">
                {product.tradeoffs.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Minus
                      className="w-4 h-4 text-[var(--color-ink-muted)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--color-hairline)]">
            <h3 className="text-base font-semibold text-[var(--color-ink)] mb-3">
              Key specifications
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
              {product.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex justify-between gap-4 pb-2.5 border-b border-[var(--color-hairline)]"
                >
                  <dt className="text-[var(--color-ink-muted)]">{spec.label}</dt>
                  <dd className="text-right font-medium text-[var(--color-ink)] tabular-nums">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
