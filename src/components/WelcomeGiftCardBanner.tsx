import { useEffect, useState } from 'react';
import { Check, Clock, Copy, Gift, Ticket } from 'lucide-react';
import { WelcomeGiftCardConfig } from '../types';
import { formatCountdown, pad2 } from '../utils/engagement';

interface WelcomeGiftCardBannerProps {
  config: WelcomeGiftCardConfig;
  copiedCode: string | null;
  claimedCodes: string[];
  onCopyAndClaim: (code: string) => void;
  onOpenVouchers: () => void;
}

export function WelcomeGiftCardBanner({
  config,
  copiedCode,
  claimedCodes,
  onCopyAndClaim,
  onOpenVouchers,
}: WelcomeGiftCardBannerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!config.enabled) return null;

  const countdown = formatCountdown(config.expiresAtIso, nowMs);
  const isCopied = copiedCode === config.code;
  const isClaimed = claimedCodes.includes(config.code);

  return (
    <section
      aria-label={config.title}
      className="max-w-7xl mx-auto px-5 sm:px-8 pt-10"
    >
      <div className="relative overflow-hidden rounded-xl border border-[var(--color-accent)]/25 bg-[var(--color-surface)] shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[var(--color-accent)]">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--color-accent-soft)]">
                  <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                  {config.amountLabel}
                </span>
                <span className="text-[var(--color-ink-muted)]">{config.minSpend}</span>
                {isClaimed && (
                  <span className="inline-flex items-center gap-1 text-[var(--color-accent)]">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Saved to your vouchers
                  </span>
                )}
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)]">
                {config.title}
              </h2>
              <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] max-w-2xl leading-relaxed">
                {config.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 h-10 px-3.5 rounded-md border border-dashed border-[var(--color-accent)]/50 bg-[var(--color-canvas)] font-mono text-sm font-semibold tracking-wider text-[var(--color-ink)]">
                {config.code}
              </div>

              <button
                type="button"
                onClick={() => onCopyAndClaim(config.code)}
                disabled={countdown.expired}
                className="inline-flex items-center gap-2 h-10 px-4 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                {isCopied ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    {config.buttonLabel}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenVouchers}
                className="inline-flex items-center gap-1.5 h-10 px-3 text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] whitespace-nowrap cursor-pointer"
              >
                <Ticket className="w-4 h-4" aria-hidden="true" />
                View all vouchers
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[var(--color-ink)] text-white p-6 sm:p-8 flex flex-col justify-center items-start lg:items-center text-left lg:text-center gap-3 border-t lg:border-t-0 lg:border-l border-white/10">
            <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-white/70">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{countdown.expired ? 'Offer ended' : 'Limited-time offer ends in'}</span>
            </div>

            <div
              data-testid="gift-countdown"
              aria-live="off"
              className="flex items-center gap-2 font-mono tabular-nums"
            >
              {countdown.days > 0 && (
                <>
                  <div className="px-2.5 py-2 rounded-md bg-white/10 min-w-[3.1rem]">
                    <span className="block text-2xl font-semibold leading-none">
                      {pad2(countdown.days)}
                    </span>
                    <span className="block text-[10px] uppercase tracking-wider text-white/60 mt-1">
                      Days
                    </span>
                  </div>
                  <span className="text-xl text-white/40">:</span>
                </>
              )}
              <div className="px-2.5 py-2 rounded-md bg-white/10 min-w-[3.1rem]">
                <span className="block text-2xl font-semibold leading-none">
                  {pad2(countdown.hours)}
                </span>
                <span className="block text-[10px] uppercase tracking-wider text-white/60 mt-1">
                  Hrs
                </span>
              </div>
              <span className="text-xl text-white/40">:</span>
              <div className="px-2.5 py-2 rounded-md bg-white/10 min-w-[3.1rem]">
                <span className="block text-2xl font-semibold leading-none">
                  {pad2(countdown.minutes)}
                </span>
                <span className="block text-[10px] uppercase tracking-wider text-white/60 mt-1">
                  Min
                </span>
              </div>
              <span className="text-xl text-white/40">:</span>
              <div className="px-2.5 py-2 rounded-md bg-white/10 min-w-[3.1rem]">
                <span className="block text-2xl font-semibold leading-none">
                  {pad2(countdown.seconds)}
                </span>
                <span className="block text-[10px] uppercase tracking-wider text-white/60 mt-1">
                  Sec
                </span>
              </div>
            </div>

            <p className="text-xs text-white/65">
              Valid for verified US shoppers across qualifying Amazon US deals.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
