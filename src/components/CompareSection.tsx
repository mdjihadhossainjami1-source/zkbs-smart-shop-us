import { Check, Copy, RotateCcw, Star } from 'lucide-react';
import { Product } from '../types';
import {
  calculateSavings,
  calculateSavingsPercent,
  formatCurrency,
  getLowestMerchantOffer,
} from '../utils/catalog';

interface CompareSectionProps {
  allProducts: Product[];
  comparedIds: string[];
  copiedCode: string | null;
  onToggleCompare: (productId: string) => void;
  onResetCompare: () => void;
  onInspect: (product: Product) => void;
  onCopyCode: (code: string) => void;
}

export function CompareSection({
  allProducts,
  comparedIds,
  copiedCode,
  onToggleCompare,
  onResetCompare,
  onInspect,
  onCopyCode,
}: CompareSectionProps) {
  const comparedProducts = comparedIds
    .map((id) => allProducts.find((item) => item.id === id))
    .filter((item): item is Product => Boolean(item));

  return (
    <section
      id="compare"
      className="scroll-mt-16 border-t border-[var(--color-hairline)] bg-[var(--color-surface)]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-xl">
            <p className="text-sm text-[var(--color-ink-muted)] mb-2">
              Side-by-side matrix
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[var(--color-ink)] mb-3">
              Compare your shortlist
            </h2>
            <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] leading-relaxed">
              Select up to three products below to weigh lowest verified pricing, warranties,
              weight, and active partner codes side by side.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetCompare}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:border-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset to Top 3
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-8">
          {allProducts.map((product) => {
            const active = comparedIds.includes(product.id);
            const disabled = !active && comparedIds.length >= 3;

            return (
              <button
                key={product.id}
                type="button"
                onClick={() => onToggleCompare(product.id)}
                disabled={disabled}
                aria-pressed={active}
                className={`px-3.5 py-2 text-sm font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)] cursor-pointer'
                    : disabled
                    ? 'border-[var(--color-hairline)] bg-[var(--color-canvas)] text-[var(--color-ink-muted)] cursor-not-allowed'
                    : 'border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer'
                }`}
              >
                {active ? `Selected: ${product.name}` : product.name}
              </button>
            );
          })}
        </div>

        {comparedProducts.length === 0 ? (
          <div className="rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] p-10 text-center">
            <p className="text-base font-medium text-[var(--color-ink)] mb-2">
              No products selected for comparison
            </p>
            <p className="text-sm text-[var(--color-ink-secondary)] mb-5">
              Choose up to three items above or click Compare on any product card.
            </p>
            <button
              type="button"
              onClick={onResetCompare}
              className="px-4 py-2 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
            >
              Load Top 3 Picks
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--color-hairline)] rounded-lg">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-hairline)] bg-[var(--color-canvas)]">
                  <th className="py-4 px-5 text-xs font-medium text-[var(--color-ink-muted)] w-44">
                    Attribute
                  </th>
                  {comparedProducts.map((product) => (
                    <th key={product.id} className="py-4 px-5 align-top">
                      <p className="text-xs font-normal text-[var(--color-ink-muted)] mb-1">
                        {product.category}
                      </p>
                      <button
                        type="button"
                        onClick={() => onInspect(product)}
                        className="text-base font-semibold text-[var(--color-ink)] hover:underline underline-offset-4 text-left cursor-pointer"
                      >
                        {product.name}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-hairline)] text-sm">
                <tr>
                  <th className="py-3.5 px-5 font-medium text-[var(--color-ink-muted)]">
                    Best price
                  </th>
                  {comparedProducts.map((product) => {
                    const lowest = getLowestMerchantOffer(product);
                    const savings = calculateSavings(lowest.price, lowest.originalPrice);
                    const savingsPct = calculateSavingsPercent(lowest.price, lowest.originalPrice);
                    return (
                      <td key={product.id} className="py-3.5 px-5 tabular-nums">
                        <span className="font-semibold text-[var(--color-ink)] mr-2">
                          {formatCurrency(lowest.price)}
                        </span>
                        {savings > 0 && (
                          <span className="text-xs text-[var(--color-accent)] font-medium">
                            Save {formatCurrency(savings)} ({savingsPct}%)
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <th className="py-3.5 px-5 font-medium text-[var(--color-ink-muted)]">
                    Lowest merchant
                  </th>
                  {comparedProducts.map((product) => {
                    const lowest = getLowestMerchantOffer(product);
                    return (
                      <td key={product.id} className="py-3.5 px-5 text-[var(--color-ink-secondary)]">
                        {lowest.merchant}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <th className="py-3.5 px-5 font-medium text-[var(--color-ink-muted)]">
                    Reader rating
                  </th>
                  {comparedProducts.map((product) => (
                    <td key={product.id} className="py-3.5 px-5 tabular-nums">
                      <span className="inline-flex items-center gap-1.5 text-[var(--color-ink)]">
                        <Star className="w-3.5 h-3.5 fill-[var(--color-ink)] text-[var(--color-ink)]" aria-hidden="true" />
                        <span className="font-medium">{product.rating.toFixed(1)}</span>
                        <span className="text-[var(--color-ink-muted)]">({product.reviewCount})</span>
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="py-3.5 px-5 font-medium text-[var(--color-ink-muted)]">
                    Key highlight
                  </th>
                  {comparedProducts.map((product) => (
                    <td key={product.id} className="py-3.5 px-5 text-[var(--color-ink-secondary)]">
                      {product.keySpec}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="py-3.5 px-5 font-medium text-[var(--color-ink-muted)]">
                    Best for
                  </th>
                  {comparedProducts.map((product) => (
                    <td key={product.id} className="py-3.5 px-5 text-[var(--color-ink-secondary)]">
                      {product.bestFor}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="py-3.5 px-5 font-medium text-[var(--color-ink-muted)]">
                    Warranty
                  </th>
                  {comparedProducts.map((product) => (
                    <td key={product.id} className="py-3.5 px-5 text-[var(--color-ink-secondary)]">
                      {product.warranty}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="py-3.5 px-5 font-medium text-[var(--color-ink-muted)]">
                    Weight
                  </th>
                  {comparedProducts.map((product) => (
                    <td
                      key={product.id}
                      className="py-3.5 px-5 text-[var(--color-ink-secondary)] tabular-nums"
                    >
                      {product.weight}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="py-3.5 px-5 font-medium text-[var(--color-ink-muted)]">
                    Promo code
                  </th>
                  {comparedProducts.map((product) => {
                    const lowest = getLowestMerchantOffer(product);
                    const isCopied = lowest.promoCode ? copiedCode === lowest.promoCode : false;
                    return (
                      <td key={product.id} className="py-3.5 px-5">
                        {lowest.promoCode ? (
                          <button
                            type="button"
                            onClick={() => onCopyCode(lowest.promoCode!)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium border border-dashed border-[var(--color-hairline-strong)] rounded text-[var(--color-ink)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                {lowest.promoCode}
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="text-[var(--color-ink-muted)]">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <th className="py-4 px-5 font-medium text-[var(--color-ink-muted)]">Action</th>
                  {comparedProducts.map((product) => (
                    <td key={product.id} className="py-4 px-5">
                      <button
                        type="button"
                        onClick={() => onInspect(product)}
                        className="px-3.5 py-2 text-xs font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md whitespace-nowrap cursor-pointer"
                      >
                        Check Merchant Prices
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
