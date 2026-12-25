import { useEffect } from 'react';
import { Check, Copy, Trash2, X } from 'lucide-react';
import { Product } from '../types';
import {
  calculateShortlistTotals,
  formatCurrency,
  getLowestMerchantOffer,
} from '../utils/catalog';
import { ResilientImage } from './ResilientImage';

interface SavedDrawerProps {
  open: boolean;
  savedProducts: Product[];
  recentlyChecked: Array<{ productName: string; merchant: string; price: number; timestamp: string }>;
  copiedCode: string | null;
  onClose: () => void;
  onRemoveSaved: (productId: string) => void;
  onClearSaved: () => void;
  onInspectProduct: (product: Product) => void;
  onCopyCode: (code: string) => void;
}

export function SavedDrawer({
  open,
  savedProducts,
  recentlyChecked,
  copiedCode,
  onClose,
  onRemoveSaved,
  onClearSaved,
  onInspectProduct,
  onCopyCode,
}: SavedDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const totals = calculateShortlistTotals(savedProducts);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="saved-drawer-title"
        className="w-full max-w-md h-full bg-[var(--color-surface)] border-l border-[var(--color-hairline)] shadow-xl flex flex-col"
      >
        <div className="px-6 py-5 border-b border-[var(--color-hairline)] flex items-center justify-between gap-4">
          <div>
            <h2
              id="saved-drawer-title"
              className="font-display text-xl font-medium text-[var(--color-ink)]"
            >
              Saved Picks
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
              {totals.count} {totals.count === 1 ? 'item' : 'items'} in your shortlist
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved picks drawer"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {savedProducts.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-medium text-[var(--color-ink)]">
                Your shortlist is empty
              </p>
              <p className="text-sm text-[var(--color-ink-secondary)] max-w-xs mx-auto leading-relaxed">
                Save products as you browse to keep track of active merchant prices and promo
                codes in one place.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-hairline)]">
              {savedProducts.map((product) => {
                const lowest = getLowestMerchantOffer(product);
                const isCopied = lowest.promoCode ? copiedCode === lowest.promoCode : false;

                return (
                  <li key={product.id} className="py-4 first:pt-0 flex gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspectProduct(product);
                      }}
                      className="w-20 h-16 rounded-md overflow-hidden border border-[var(--color-hairline)] bg-[var(--color-surface-muted)] shrink-0 cursor-pointer"
                    >
                      <ResilientImage
                        src={product.image}
                        alt={product.imageAlt}
                        fallbackTitle={product.name}
                        className="w-full h-full object-cover"
                      />
                    </button>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onInspectProduct(product);
                          }}
                          className="text-sm font-semibold text-[var(--color-ink)] text-left leading-snug hover:underline underline-offset-2 cursor-pointer"
                        >
                          {product.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveSaved(product.id)}
                          aria-label={`Remove ${product.name} from saved picks`}
                          className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                        <span className="font-semibold text-[var(--color-ink)]">
                          {formatCurrency(lowest.price)}
                        </span>{' '}
                        <span className="line-through mr-1.5">
                          {formatCurrency(lowest.originalPrice)}
                        </span>
                        <span>at {lowest.merchant}</span>
                      </p>

                      {lowest.promoCode && (
                        <button
                          type="button"
                          onClick={() => onCopyCode(lowest.promoCode!)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono border border-dashed border-[var(--color-hairline-strong)] rounded text-[var(--color-ink)] hover:border-[var(--color-accent)] cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3 text-[var(--color-accent)]" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              {lowest.promoCode}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {recentlyChecked.length > 0 && (
            <div className="pt-5 border-t border-[var(--color-hairline)]">
              <h3 className="text-xs font-medium text-[var(--color-ink-muted)] mb-3">
                Recently checked offers
              </h3>
              <ul className="space-y-2 text-xs text-[var(--color-ink-secondary)]">
                {recentlyChecked.slice(0, 4).map((entry, idx) => (
                  <li
                    key={`${entry.productName}-${idx}`}
                    className="flex items-baseline justify-between gap-3 tabular-nums"
                  >
                    <span className="truncate">
                      {entry.productName} · {entry.merchant}
                    </span>
                    <span className="shrink-0 font-medium text-[var(--color-ink)]">
                      {formatCurrency(entry.price)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {savedProducts.length > 0 && (
          <div className="px-6 py-5 border-t border-[var(--color-hairline)] bg-[var(--color-canvas)] space-y-4">
            <div className="space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-[var(--color-ink-secondary)]">
                <span>Combined best price</span>
                <span className="font-semibold text-[var(--color-ink)]">
                  {formatCurrency(totals.totalCurrentPrice)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--color-accent)] font-medium">
                <span>Estimated total savings</span>
                <span>
                  {formatCurrency(totals.totalSavings)} ({totals.averageSavingsPercent}%)
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <a
                href="#compare"
                onClick={onClose}
                className="flex-1 inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md transition-colors whitespace-nowrap"
              >
                Compare Shortlist
              </a>
              <button
                type="button"
                onClick={onClearSaved}
                className="px-3.5 py-2.5 text-sm font-medium text-[var(--color-ink-secondary)] border border-[var(--color-hairline-strong)] rounded-md hover:text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer whitespace-nowrap"
              >
                Clear All
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
