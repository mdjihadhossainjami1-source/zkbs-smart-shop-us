import { FormEvent, useState } from 'react';
import { Check, X } from 'lucide-react';
import { DealFilterType, PartnerDeal, Product } from '../types';
import { buildDealFromForm, DealFormInput, validateDealForm } from '../utils/admin';

interface AdminDealFormProps {
  products: Product[];
  existingDeal?: PartnerDeal | null;
  amazonTrackingTag: string;
  onSave: (deal: PartnerDeal, isEdit: boolean) => void;
  onCancel: () => void;
}

export function AdminDealForm({
  products,
  existingDeal,
  amazonTrackingTag,
  onSave,
  onCancel,
}: AdminDealFormProps) {
  const [form, setForm] = useState<DealFormInput>({
    productId: existingDeal?.productId ?? products[0]?.id ?? '',
    merchant: existingDeal?.merchant ?? 'Amazon US',
    brand: existingDeal?.brand ?? products[0]?.brand ?? '',
    title: existingDeal?.title ?? '',
    description: existingDeal?.description ?? '',
    code: existingDeal?.code ?? '',
    discountType: existingDeal?.discountType ?? 'percent',
    discountLabel: existingDeal?.discountLabel ?? '',
    minSpend: existingDeal?.minSpend ?? 'No minimum',
    expiresNote: existingDeal?.expiresNote ?? 'Verified active',
  });
  const [errors, setErrors] = useState<
    Partial<Record<'title' | 'code' | 'merchant' | 'productId', string>>
  >({});

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateDealForm(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    const product = products.find((p) => p.id === form.productId) ?? products[0];
    if (!product) return;
    const deal = buildDealFromForm(form, product, amazonTrackingTag, existingDeal ?? undefined);
    onSave(deal, Boolean(existingDeal));
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="border border-[var(--color-hairline-strong)] rounded-lg bg-[var(--color-surface)] p-5 sm:p-7 space-y-4"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--color-hairline)] pb-4">
        <div>
          <p className="text-xs text-[var(--color-ink-muted)]">Promo code manager</p>
          <h3 className="font-display text-2xl font-medium text-[var(--color-ink)]">
            {existingDeal ? 'Edit promo deal' : 'Add promo deal'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close deal form"
          className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="deal-title" className="block text-sm font-medium text-[var(--color-ink)]">
            Deal headline
          </label>
          <input
            id="deal-title"
            type="text"
            value={form.title}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, title: e.target.value }));
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
            placeholder="20% off with Prime US shipping"
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
          {errors.title && <p role="alert" className="text-xs text-red-700">{errors.title}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="deal-product" className="block text-sm font-medium text-[var(--color-ink)]">
            Linked product
          </label>
          <select
            id="deal-product"
            value={form.productId}
            onChange={(e) => {
              const selected = products.find((p) => p.id === e.target.value);
              setForm((prev) => ({
                ...prev,
                productId: e.target.value,
                brand: selected?.brand ?? prev.brand,
              }));
            }}
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md cursor-pointer"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="deal-code" className="block text-sm font-medium text-[var(--color-ink)]">
            Promo code
          </label>
          <input
            id="deal-code"
            type="text"
            value={form.code}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }));
              if (errors.code) setErrors((prev) => ({ ...prev, code: undefined }));
            }}
            placeholder="ZKBS20"
            className="w-full h-10 px-3 text-sm font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
          {errors.code && <p role="alert" className="text-xs text-red-700">{errors.code}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="deal-merchant" className="block text-sm font-medium text-[var(--color-ink)]">
            Merchant
          </label>
          <input
            id="deal-merchant"
            type="text"
            value={form.merchant}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, merchant: e.target.value }));
              if (errors.merchant) setErrors((prev) => ({ ...prev, merchant: undefined }));
            }}
            placeholder="Amazon US"
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
          {errors.merchant && (
            <p role="alert" className="text-xs text-red-700">{errors.merchant}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="deal-type" className="block text-sm font-medium text-[var(--color-ink)]">
            Discount type
          </label>
          <select
            id="deal-type"
            value={form.discountType}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                discountType: e.target.value as Exclude<DealFilterType, 'all'>,
              }))
            }
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md cursor-pointer"
          >
            <option value="percent">Percent / $ off</option>
            <option value="shipping">Prime / Shipping</option>
            <option value="bundle">Bundle bonus</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="deal-label" className="block text-sm font-medium text-[var(--color-ink)]">
            Badge label
          </label>
          <input
            id="deal-label"
            type="text"
            value={form.discountLabel}
            onChange={(e) => setForm((prev) => ({ ...prev, discountLabel: e.target.value }))}
            placeholder="20% off"
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="deal-min" className="block text-sm font-medium text-[var(--color-ink)]">
            Minimum spend
          </label>
          <input
            id="deal-min"
            type="text"
            value={form.minSpend}
            onChange={(e) => setForm((prev) => ({ ...prev, minSpend: e.target.value }))}
            placeholder="No minimum"
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="deal-exp" className="block text-sm font-medium text-[var(--color-ink)]">
            Expiry note
          </label>
          <input
            id="deal-exp"
            type="text"
            value={form.expiresNote}
            onChange={(e) => setForm((prev) => ({ ...prev, expiresNote: e.target.value }))}
            placeholder="Valid through Jan 31"
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="deal-desc" className="block text-sm font-medium text-[var(--color-ink)]">
          Short note
        </label>
        <input
          id="deal-desc"
          type="text"
          value={form.description}
          onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
          placeholder="Explains terms or eligible finishes."
          className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          {existingDeal ? 'Save Deal Changes' : 'Publish Deal'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
