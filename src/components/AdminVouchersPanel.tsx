import { FormEvent, useState } from 'react';
import { Clock, Gift, Plus, Trash2 } from 'lucide-react';
import { VoucherItem, WelcomeGiftCardConfig } from '../types';
import { toDatetimeLocalValue, validateVoucherForm } from '../utils/engagement';

interface AdminVouchersPanelProps {
  welcomeGiftCard: WelcomeGiftCardConfig;
  vouchers: VoucherItem[];
  onUpdateGiftCard: (next: WelcomeGiftCardConfig) => void;
  onAddVoucher: (voucher: VoucherItem) => void;
  onToggleVoucher: (id: string) => void;
  onDeleteVoucher: (id: string) => void;
}

export function AdminVouchersPanel({
  welcomeGiftCard,
  vouchers,
  onUpdateGiftCard,
  onAddVoucher,
  onToggleVoucher,
  onDeleteVoucher,
}: AdminVouchersPanelProps) {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountLabel, setDiscountLabel] = useState('');
  const [minSpend, setMinSpend] = useState('Orders $50+');
  const [hoursValid, setHoursValid] = useState('48');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  function setGiftTimerHours(hours: number) {
    onUpdateGiftCard({
      ...welcomeGiftCard,
      expiresAtIso: new Date(Date.now() + hours * 60 * 60 * 1000).toISOString(),
    });
  }

  function handleCreateVoucher(event: FormEvent) {
    event.preventDefault();
    const result = validateVoucherForm({ code, title, discountLabel, minSpend, hoursValid });
    if (!result.valid) {
      setFormErrors(result.errors as Record<string, string>);
      return;
    }
    const hrs = Number(hoursValid);
    onAddVoucher({
      id: `voucher-${Date.now().toString(36)}`,
      code: code.trim().toUpperCase(),
      title: title.trim(),
      discountLabel: discountLabel.trim(),
      minSpend: minSpend.trim() || 'No minimum',
      expiresAtIso: new Date(Date.now() + hrs * 60 * 60 * 1000).toISOString(),
      active: true,
    });
    setCode('');
    setTitle('');
    setDiscountLabel('');
    setMinSpend('Orders $50+');
    setHoursValid('48');
    setFormErrors({});
  }

  return (
    <div className="space-y-8">
      <section className="border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-medium text-[var(--color-ink)] flex items-center gap-2">
              <Gift className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
              Welcome Gift Card &amp; Countdown Timer
            </h2>
            <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
              Customize the &ldquo;Welcome Gift Card For You&rdquo; banner, code, and live side
              countdown displayed on your US storefront.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={welcomeGiftCard.enabled}
              onChange={(e) =>
                onUpdateGiftCard({ ...welcomeGiftCard, enabled: e.target.checked })
              }
              className="w-4 h-4 accent-[var(--color-accent)]"
            />
            Show on storefront
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="gift-title" className="block text-sm font-medium text-[var(--color-ink)]">
              Banner headline
            </label>
            <input
              id="gift-title"
              type="text"
              value={welcomeGiftCard.title}
              onChange={(e) => onUpdateGiftCard({ ...welcomeGiftCard, title: e.target.value })}
              className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gift-amount" className="block text-sm font-medium text-[var(--color-ink)]">
              Amount / bonus badge
            </label>
            <input
              id="gift-amount"
              type="text"
              value={welcomeGiftCard.amountLabel}
              onChange={(e) =>
                onUpdateGiftCard({ ...welcomeGiftCard, amountLabel: e.target.value })
              }
              className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="gift-subtitle" className="block text-sm font-medium text-[var(--color-ink)]">
            Subtitle message
          </label>
          <textarea
            id="gift-subtitle"
            rows={2}
            value={welcomeGiftCard.subtitle}
            onChange={(e) => onUpdateGiftCard({ ...welcomeGiftCard, subtitle: e.target.value })}
            className="w-full p-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="gift-code" className="block text-sm font-medium text-[var(--color-ink)]">
              Voucher code
            </label>
            <input
              id="gift-code"
              type="text"
              value={welcomeGiftCard.code}
              onChange={(e) =>
                onUpdateGiftCard({ ...welcomeGiftCard, code: e.target.value.toUpperCase() })
              }
              className="w-full h-10 px-3 font-mono text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gift-minspend" className="block text-sm font-medium text-[var(--color-ink)]">
              Minimum spend note
            </label>
            <input
              id="gift-minspend"
              type="text"
              value={welcomeGiftCard.minSpend}
              onChange={(e) => onUpdateGiftCard({ ...welcomeGiftCard, minSpend: e.target.value })}
              className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gift-btn" className="block text-sm font-medium text-[var(--color-ink)]">
              Button label
            </label>
            <input
              id="gift-btn"
              type="text"
              value={welcomeGiftCard.buttonLabel}
              onChange={(e) =>
                onUpdateGiftCard({ ...welcomeGiftCard, buttonLabel: e.target.value })
              }
              className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--color-hairline)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="gift-expires"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-ink)]"
            >
              <Clock className="w-4 h-4 text-[var(--color-accent)]" aria-hidden="true" />
              Countdown expiration time
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '+6h', hours: 6 },
                { label: '+24h', hours: 24 },
                { label: '+72h', hours: 72 },
                { label: '+7d', hours: 168 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setGiftTimerHours(preset.hours)}
                  className="h-8 px-2.5 text-xs font-medium rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-canvas)] hover:border-[var(--color-accent)] text-[var(--color-ink)] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <input
            id="gift-expires"
            type="datetime-local"
            value={toDatetimeLocalValue(welcomeGiftCard.expiresAtIso)}
            onChange={(e) => {
              const parsed = Date.parse(e.target.value);
              if (Number.isFinite(parsed)) {
                onUpdateGiftCard({
                  ...welcomeGiftCard,
                  expiresAtIso: new Date(parsed).toISOString(),
                });
              }
            }}
            className="w-full sm:w-72 h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
        </div>
      </section>

      <section className="border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
            Customer Vouchers ({vouchers.length})
          </h2>
          <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
            Add bonus vouchers that shoppers can view and claim inside their Account modal.
          </p>
        </div>

        <form onSubmit={handleCreateVoucher} className="p-4 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-hairline)] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="space-y-1">
              <label htmlFor="v-code" className="text-xs font-medium text-[var(--color-ink)]">
                Code
              </label>
              <input
                id="v-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="SPRING20"
                className="w-full h-9 px-2.5 text-sm font-mono bg-white border border-[var(--color-hairline-strong)] rounded-md"
              />
              {formErrors.code && <p className="text-[11px] text-red-700">{formErrors.code}</p>}
            </div>

            <div className="space-y-1 lg:col-span-2">
              <label htmlFor="v-title" className="text-xs font-medium text-[var(--color-ink)]">
                Title
              </label>
              <input
                id="v-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Weekend Amazon US Audio Bonus"
                className="w-full h-9 px-2.5 text-sm bg-white border border-[var(--color-hairline-strong)] rounded-md"
              />
              {formErrors.title && <p className="text-[11px] text-red-700">{formErrors.title}</p>}
            </div>

            <div className="space-y-1">
              <label htmlFor="v-discount" className="text-xs font-medium text-[var(--color-ink)]">
                Discount
              </label>
              <input
                id="v-discount"
                type="text"
                value={discountLabel}
                onChange={(e) => setDiscountLabel(e.target.value)}
                placeholder="$20 Off"
                className="w-full h-9 px-2.5 text-sm bg-white border border-[var(--color-hairline-strong)] rounded-md"
              />
              {formErrors.discountLabel && (
                <p className="text-[11px] text-red-700">{formErrors.discountLabel}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="v-hours" className="text-xs font-medium text-[var(--color-ink)]">
                Valid (hrs)
              </label>
              <input
                id="v-hours"
                type="number"
                min={1}
                max={2160}
                value={hoursValid}
                onChange={(e) => setHoursValid(e.target.value)}
                className="w-full h-9 px-2.5 text-sm bg-white border border-[var(--color-hairline-strong)] rounded-md"
              />
              {formErrors.hoursValid && (
                <p className="text-[11px] text-red-700">{formErrors.hoursValid}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={minSpend}
              onChange={(e) => setMinSpend(e.target.value)}
              placeholder="Minimum spend (e.g. Orders $50+)"
              aria-label="Minimum spend"
              className="h-9 px-3 text-sm bg-white border border-[var(--color-hairline-strong)] rounded-md w-full sm:w-64"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 h-9 px-4 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Voucher
            </button>
          </div>
        </form>

        <div className="divide-y divide-[var(--color-hairline)] border border-[var(--color-hairline)] rounded-lg">
          {vouchers.map((voucher) => (
            <div
              key={voucher.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-semibold text-[var(--color-ink)]">
                  {voucher.title}{' '}
                  <span className="font-normal text-[var(--color-accent)]">
                    · {voucher.discountLabel}
                  </span>
                </p>
                <p className="text-xs text-[var(--color-ink-muted)] font-mono">
                  {voucher.code} · {voucher.minSpend} · Expires{' '}
                  {new Date(voucher.expiresAtIso).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleVoucher(voucher.id)}
                  className={`h-8 px-3 text-xs font-medium rounded-md border cursor-pointer ${
                    voucher.active
                      ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                      : 'border-[var(--color-hairline-strong)] bg-[var(--color-canvas)] text-[var(--color-ink-muted)]'
                  }`}
                >
                  {voucher.active ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteVoucher(voucher.id)}
                  aria-label={`Delete voucher ${voucher.code}`}
                  className="p-1.5 rounded text-[var(--color-ink-muted)] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
