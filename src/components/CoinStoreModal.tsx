import { useState } from 'react';
import { Check, Coins, Crown, Sparkles, X } from 'lucide-react';
import { CoinPackage, LiveWallet, SubscriptionPlan } from '../types';

interface CoinStoreModalProps {
  open: boolean;
  wallet: LiveWallet | null;
  coinPackages: CoinPackage[];
  subscriptionPlans: SubscriptionPlan[];
  busy: boolean;
  onClose: () => void;
  onBuyPackage: (packageId: string) => Promise<void>;
  onSubscribePlan: (planId: 'supporter' | 'vip') => Promise<void>;
}

export function CoinStoreModal({
  open,
  wallet,
  coinPackages,
  subscriptionPlans,
  busy,
  onClose,
  onBuyPackage,
  onSubscribePlan,
}: CoinStoreModalProps) {
  const [tab, setTab] = useState<'coins' | 'subscriptions'>('coins');

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="coin-store-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] flex items-center justify-between gap-4">
          <div>
            <h2
              id="coin-store-title"
              className="font-display text-xl sm:text-2xl font-medium text-[var(--color-ink)]"
            >
              Live Coins &amp; VIP Passes
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5 flex items-center gap-2 tabular-nums">
              <span className="inline-flex items-center gap-1 font-medium text-[var(--color-accent)]">
                <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                {wallet ? wallet.coinBalance.toLocaleString('en-US') : 0} coins available
              </span>
              {wallet?.subscriptionTier && wallet.subscriptionTier !== 'none' && (
                <span>· Active: {wallet.subscriptionName}</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close coin store"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 pt-3 border-b border-[var(--color-hairline)] flex items-center gap-2 bg-[var(--color-surface)]">
          <button
            type="button"
            onClick={() => setTab('coins')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border-b-2 cursor-pointer ${
              tab === 'coins'
                ? 'border-[var(--color-accent)] text-[var(--color-accent)]'
                : 'border-transparent text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
            }`}
          >
            <Coins className="w-4 h-4" aria-hidden="true" />
            Coin Packs
          </button>
          <button
            type="button"
            onClick={() => setTab('subscriptions')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border-b-2 cursor-pointer ${
              tab === 'subscriptions'
                ? 'border-[var(--color-accent)] text-[var(--color-accent)]'
                : 'border-transparent text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
            }`}
          >
            <Crown className="w-4 h-4" aria-hidden="true" />
            VIP Subscriptions
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <p className="text-xs text-[var(--color-ink-secondary)] bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-md p-3">
            Preview checkout mode: coins and VIP badges update your server wallet immediately with
            no real card charge. Connect Stripe when launching paid billing.
          </p>

          {tab === 'coins' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {coinPackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`p-5 rounded-lg border flex flex-col justify-between gap-4 ${
                    pkg.popular
                      ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]/40'
                      : 'border-[var(--color-hairline)] bg-[var(--color-canvas)]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--color-ink-muted)]">
                        {pkg.label}
                      </span>
                      {pkg.popular && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--color-accent)] text-white">
                          Most Popular
                        </span>
                      )}
                    </div>
                    <p className="font-display text-3xl font-medium text-[var(--color-ink)] tabular-nums">
                      {pkg.coins.toLocaleString('en-US')}{' '}
                      <span className="text-base font-sans text-[var(--color-ink-secondary)]">
                        coins
                      </span>
                    </p>
                    {pkg.bonusLabel && (
                      <p className="text-xs font-medium text-[var(--color-accent)] inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        {pkg.bonusLabel}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onBuyPackage(pkg.id)}
                    className="w-full h-10 rounded-md bg-[var(--color-ink)] hover:bg-[#2a2c30] disabled:opacity-50 text-white text-sm font-medium cursor-pointer tabular-nums"
                  >
                    Add Coins · ${pkg.priceUsd.toFixed(2)}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'subscriptions' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {subscriptionPlans.map((plan) => {
                const isActive = wallet?.subscriptionTier === plan.id;
                return (
                  <div
                    key={plan.id}
                    className={`p-5 rounded-lg border flex flex-col justify-between gap-5 ${
                      plan.id === 'vip'
                        ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]/35'
                        : 'border-[var(--color-hairline)] bg-[var(--color-canvas)]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[var(--color-ink)] text-white">
                          {plan.badgeLabel}
                        </span>
                        <span className="text-sm font-semibold text-[var(--color-ink)] tabular-nums">
                          ${plan.monthlyPriceUsd.toFixed(2)}/mo
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-medium text-[var(--color-ink)]">
                        {plan.name}
                      </h3>
                      <ul className="space-y-2 text-xs text-[var(--color-ink-secondary)]">
                        {plan.perks.map((perk) => (
                          <li key={perk} className="flex items-start gap-2">
                            <Check
                              className="w-3.5 h-3.5 text-[var(--color-accent)] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      disabled={busy || isActive}
                      onClick={() => void onSubscribePlan(plan.id)}
                      className={`w-full h-10 rounded-md text-sm font-medium cursor-pointer disabled:opacity-60 ${
                        isActive
                          ? 'border border-[var(--color-accent)] bg-white text-[var(--color-accent)]'
                          : 'bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white'
                      }`}
                    >
                      {isActive ? 'Active Plan' : `Activate ${plan.badgeLabel} Pass`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
