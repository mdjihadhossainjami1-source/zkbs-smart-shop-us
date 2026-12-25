import { Check, Copy, ExternalLink } from 'lucide-react';
import { DealFilterType, PartnerDeal } from '../types';
import { filterDeals } from '../utils/catalog';

interface DealsSectionProps {
  deals: PartnerDeal[];
  filterType: DealFilterType;
  copiedCode: string | null;
  onFilterChange: (next: DealFilterType) => void;
  onCopyCode: (code: string) => void;
  onInspectProductId: (productId: string) => void;
}

const DEAL_FILTERS: Array<{ id: DealFilterType; label: string }> = [
  { id: 'all', label: 'All Deals' },
  { id: 'percent', label: 'Price Drops' },
  { id: 'shipping', label: 'Free Shipping' },
  { id: 'bundle', label: 'Bundles' },
];

export function DealsSection({
  deals,
  filterType,
  copiedCode,
  onFilterChange,
  onCopyCode,
  onInspectProductId,
}: DealsSectionProps) {
  const visibleDeals = filterDeals(deals, filterType);

  return (
    <section
      id="deals"
      className="scroll-mt-16 border-t border-[var(--color-hairline)] bg-[var(--color-surface)]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-sm text-[var(--color-ink-muted)] mb-2">
              Verified partner codes
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[var(--color-ink)] mb-3">
              Active US deals &amp; coupons
            </h2>
            <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] leading-relaxed">
              Every promo code below is verified for Amazon US checkout and US shipping addresses.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter partner deals"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--color-surface-muted)] self-start md:self-auto"
          >
            {DEAL_FILTERS.map((tab) => {
              const active = filterType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onFilterChange(tab.id)}
                  className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                      : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[var(--color-hairline)] divide-y divide-[var(--color-hairline)]">
          {visibleDeals.map((deal) => {
            const isCopied = copiedCode === deal.code;
            return (
              <div
                key={deal.id}
                className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    <span className="font-medium text-[var(--color-accent)]">
                      {deal.discountLabel}
                    </span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>{deal.merchant}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>{deal.minSpend}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>Checked {deal.verifiedDate}</span>
                  </p>
                  <h3 className="text-lg font-semibold text-[var(--color-ink)]">
                    {deal.title}
                  </h3>
                  <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">
                    {deal.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onCopyCode(deal.code)}
                    aria-label={`Copy promo code ${deal.code} for ${deal.merchant}`}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-mono font-medium border border-dashed border-[var(--color-hairline-strong)] bg-[var(--color-canvas)] rounded-md text-[var(--color-ink)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-4 h-4 text-[var(--color-accent)]" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        {deal.code}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectProductId(deal.productId)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[var(--color-ink)] hover:bg-[#2a2c30] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    View Offer
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
