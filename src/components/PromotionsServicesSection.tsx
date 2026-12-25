import {
  Camera,
  Check,
  Copy,
  Headphones,
  Megaphone,
  Radio,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { ViewMode, VoucherItem } from '../types';

interface PromotionsServicesSectionProps {
  vouchers: VoucherItem[];
  copiedCode: string | null;
  onCopyAndClaim: (code: string) => void;
  onOpenCameraSearch: () => void;
  onOpenPostAd: () => void;
  onSelectView: (view: ViewMode) => void;
  onOpenAccountReturns: () => void;
}

export function PromotionsServicesSection({
  vouchers,
  copiedCode,
  onCopyAndClaim,
  onOpenCameraSearch,
  onOpenPostAd,
  onSelectView,
  onOpenAccountReturns,
}: PromotionsServicesSectionProps) {
  const activePromos = vouchers.filter((v) => v.active).slice(0, 3);

  const services = [
    {
      icon: Truck,
      title: 'US Shipping & Tracking',
      desc: 'Free US shipping threshold on qualifying orders plus live order tracking in Account.',
      actionLabel: 'Check Orders',
      onClick: onOpenAccountReturns,
    },
    {
      icon: RotateCcw,
      title: 'Returns, Refunds & Exchanges',
      desc: 'Submit refund or exchange requests directly against any placed order.',
      actionLabel: 'Open Returns',
      onClick: onOpenAccountReturns,
    },
    {
      icon: Camera,
      title: 'Photo & Camera Search',
      desc: 'Snap or upload any product photo beside the search bar to match deals instantly.',
      actionLabel: 'Try Camera',
      onClick: onOpenCameraSearch,
    },
    {
      icon: Megaphone,
      title: 'Seller Product Ads',
      desc: 'Post products or verified Amazon US offers straight into For You & Latest feeds.',
      actionLabel: 'Post Ad',
      onClick: onOpenPostAd,
    },
    {
      icon: Radio,
      title: 'Live Affiliate Shopping',
      desc: 'Watch live demos, pin Amazon US products, send virtual gifts, or go live yourself.',
      actionLabel: 'Open Live',
      onClick: () => onSelectView('live'),
    },
    {
      icon: Headphones,
      title: 'Video Feed & AI Helpline',
      desc: 'Watch real customer review videos and chat with support anytime from the storefront.',
      actionLabel: 'Watch Feed',
      onClick: () => onSelectView('feed'),
    },
  ];

  return (
    <section
      id="services"
      className="scroll-mt-16 border-t border-[var(--color-hairline)] bg-[var(--color-surface)]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-16 space-y-12">
        {activePromos.length > 0 && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
              <div>
                <p className="text-xs text-[var(--color-ink-muted)] mb-1">
                  Updated daily · US checkout verified
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[var(--color-ink)]">
                  Today&apos;s active promotions
                </h2>
              </div>
              <a
                href="#deals"
                className="text-sm font-medium text-[var(--color-accent)] hover:underline underline-offset-4 whitespace-nowrap"
              >
                Browse all deals
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {activePromos.map((promo) => {
                const isCopied = copiedCode === promo.code;
                return (
                  <div
                    key={promo.id}
                    className="p-5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        <span className="font-semibold text-[var(--color-accent)]">
                          {promo.discountLabel}
                        </span>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span>{promo.minSpend}</span>
                      </p>
                      <h3 className="text-base font-semibold text-[var(--color-ink)] leading-snug">
                        {promo.title}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--color-hairline)]">
                      <span className="font-mono text-xs font-medium text-[var(--color-ink)]">
                        {promo.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopyAndClaim(promo.code)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-white bg-[var(--color-ink)] hover:bg-[#2a2c30] rounded-md cursor-pointer whitespace-nowrap"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            Copy Code
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-8 border-t border-[var(--color-hairline)]">
          <div className="mb-6">
            <p className="text-xs text-[var(--color-ink-muted)] mb-1">
              Everything under one roof
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[var(--color-ink)]">
              Store services &amp; tools
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.title}
                  className="p-5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <span className="w-9 h-9 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] inline-flex items-center justify-center text-[var(--color-accent)]">
                      <Icon className="w-4 h-4 stroke-[1.75]" aria-hidden="true" />
                    </span>
                    <h3 className="text-sm font-semibold text-[var(--color-ink)]">{svc.title}</h3>
                    <p className="text-xs text-[var(--color-ink-secondary)] leading-relaxed">
                      {svc.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={svc.onClick}
                    className="self-start text-xs font-medium text-[var(--color-accent)] hover:underline underline-offset-4 cursor-pointer"
                  >
                    {svc.actionLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
