import { FormEvent, useState } from 'react';
import { Check, X } from 'lucide-react';
import { CATEGORIES, STUDIO_IMAGE_PRESETS } from '../data/catalog';
import { CategoryId, Product } from '../types';
import {
  buildProductFromForm,
  ProductFormInput,
  ProductValidationResult,
  validateProductForm,
} from '../utils/admin';

interface AdminProductFormProps {
  existingProduct?: Product | null;
  amazonTrackingTag: string;
  onSave: (product: Product, isEdit: boolean) => void;
  onCancel: () => void;
}

const PRODUCT_CATEGORIES = CATEGORIES.filter(
  (c): c is Exclude<CategoryId, 'All'> => c !== 'All'
);

function getInitialState(product?: Product | null): ProductFormInput {
  const amazonOffer = product?.offers.find((o) => o.isAmazon) ?? product?.offers[0];
  return {
    id: product?.id,
    name: product?.name ?? '',
    brand: product?.brand ?? '',
    category: product?.category ?? 'Desk & Tech',
    asin: product?.asin ?? '',
    price: amazonOffer ? String(amazonOffer.price) : '',
    originalPrice: amazonOffer ? String(amazonOffer.originalPrice) : '',
    amazonRatePct: product ? String(product.amazonRatePct) : '3.5',
    primeEligible: product?.primeEligible ?? true,
    featured: product?.featured ?? false,
    image: product?.image ?? STUDIO_IMAGE_PRESETS[0].url,
    tagline: product?.tagline ?? '',
    summary: product?.summary ?? '',
    keySpec: product?.keySpec ?? '',
    promoCode: amazonOffer?.promoCode ?? '',
    prosText: product?.pros.join('\n') ?? '',
    tradeoffsText: product?.tradeoffs.join('\n') ?? '',
  };
}

export function AdminProductForm({
  existingProduct,
  amazonTrackingTag,
  onSave,
  onCancel,
}: AdminProductFormProps) {
  const [form, setForm] = useState<ProductFormInput>(() => getInitialState(existingProduct));
  const [errors, setErrors] = useState<ProductValidationResult['errors']>({});

  function handleField<K extends keyof ProductFormInput>(key: K, value: ProductFormInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateProductForm(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    const built = buildProductFromForm(form, amazonTrackingTag, existingProduct ?? undefined);
    onSave(built, Boolean(existingProduct));
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="border border-[var(--color-hairline-strong)] rounded-lg bg-[var(--color-surface)] p-5 sm:p-7 space-y-5"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--color-hairline)] pb-4">
        <div>
          <p className="text-xs text-[var(--color-ink-muted)]">
            {existingProduct ? `Editing ${existingProduct.asin}` : 'New catalog listing'}
          </p>
          <h3 className="font-display text-2xl font-medium text-[var(--color-ink)]">
            {existingProduct ? 'Edit Amazon US product' : 'Add Amazon US product'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close product form"
          className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="prod-name" className="block text-sm font-medium text-[var(--color-ink)]">
            Product name
          </label>
          <input
            id="prod-name"
            type="text"
            value={form.name}
            onChange={(e) => handleField('name', e.target.value)}
            placeholder="e.g. Echo Studio Desk Monitor"
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
          />
          {errors.name && <p role="alert" className="text-xs text-red-700">{errors.name}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prod-brand" className="block text-sm font-medium text-[var(--color-ink)]">
            Brand
          </label>
          <input
            id="prod-brand"
            type="text"
            value={form.brand}
            onChange={(e) => handleField('brand', e.target.value)}
            placeholder="e.g. Kestrel Audio"
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
          />
          {errors.brand && <p role="alert" className="text-xs text-red-700">{errors.brand}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="prod-category" className="block text-sm font-medium text-[var(--color-ink)]">
            Category
          </label>
          <select
            id="prod-category"
            value={form.category}
            onChange={(e) =>
              handleField('category', e.target.value as Exclude<CategoryId, 'All'>)
            }
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md cursor-pointer"
          >
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prod-asin" className="block text-sm font-medium text-[var(--color-ink)]">
            Amazon US ASIN
          </label>
          <input
            id="prod-asin"
            type="text"
            value={form.asin}
            onChange={(e) => handleField('asin', e.target.value.toUpperCase())}
            placeholder="B0D8MERI94"
            className="w-full h-10 px-3 text-sm font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
          />
          {errors.asin && <p role="alert" className="text-xs text-red-700">{errors.asin}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prod-price" className="block text-sm font-medium text-[var(--color-ink)]">
            Sale price ($)
          </label>
          <input
            id="prod-price"
            type="number"
            min="0.01"
            step="0.01"
            value={form.price}
            onChange={(e) => handleField('price', e.target.value)}
            placeholder="149"
            className="w-full h-10 px-3 text-sm tabular-nums bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
          {errors.price && <p role="alert" className="text-xs text-red-700">{errors.price}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prod-orig" className="block text-sm font-medium text-[var(--color-ink)]">
            List price ($)
          </label>
          <input
            id="prod-orig"
            type="number"
            min="0.01"
            step="0.01"
            value={form.originalPrice}
            onChange={(e) => handleField('originalPrice', e.target.value)}
            placeholder="199"
            className="w-full h-10 px-3 text-sm tabular-nums bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
          {errors.originalPrice && (
            <p role="alert" className="text-xs text-red-700">{errors.originalPrice}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="prod-rate" className="block text-sm font-medium text-[var(--color-ink)]">
            Amazon commission (%)
          </label>
          <input
            id="prod-rate"
            type="number"
            min="0"
            max="25"
            step="0.5"
            value={form.amazonRatePct}
            onChange={(e) => handleField('amazonRatePct', e.target.value)}
            className="w-full h-10 px-3 text-sm tabular-nums bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
          {errors.amazonRatePct && (
            <p role="alert" className="text-xs text-red-700">{errors.amazonRatePct}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prod-code" className="block text-sm font-medium text-[var(--color-ink)]">
            Promo code (optional)
          </label>
          <input
            id="prod-code"
            type="text"
            value={form.promoCode}
            onChange={(e) => handleField('promoCode', e.target.value.toUpperCase())}
            placeholder="SAVE20"
            className="w-full h-10 px-3 text-sm font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prod-keyspec" className="block text-sm font-medium text-[var(--color-ink)]">
            Highlight spec
          </label>
          <input
            id="prod-keyspec"
            type="text"
            value={form.keySpec}
            onChange={(e) => handleField('keySpec', e.target.value)}
            placeholder="USB-C · 24-bit · Wireless"
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="prod-image" className="block text-sm font-medium text-[var(--color-ink)]">
          Product image URL or choose a studio preset
        </label>
        <input
          id="prod-image"
          type="text"
          value={form.image}
          onChange={(e) => handleField('image', e.target.value)}
          placeholder="https://... or /src/assets/images/..."
          className="w-full h-10 px-3 text-sm font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
        />
        <div className="flex flex-wrap gap-2">
          {STUDIO_IMAGE_PRESETS.map((preset) => {
            const active = form.image === preset.url;
            return (
              <button
                key={preset.url}
                type="button"
                onClick={() => handleField('image', preset.url)}
                className={`px-2.5 py-1 text-xs rounded border cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)] font-medium'
                    : 'border-[var(--color-hairline)] bg-[var(--color-canvas)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink-muted)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="prod-tagline" className="block text-sm font-medium text-[var(--color-ink)]">
            Short tagline
          </label>
          <input
            id="prod-tagline"
            type="text"
            value={form.tagline}
            onChange={(e) => handleField('tagline', e.target.value)}
            placeholder="One clean sentence describing why it stands out."
            className="w-full h-10 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-5">
          <label className="inline-flex items-center gap-2 text-sm text-[var(--color-ink)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.primeEligible}
              onChange={(e) => handleField('primeEligible', e.target.checked)}
              className="w-4 h-4 accent-[var(--color-accent)]"
            />
            Amazon Prime US
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-[var(--color-ink)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => handleField('featured', e.target.checked)}
              className="w-4 h-4 accent-[var(--color-accent)]"
            />
            Featured lead card
          </label>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="prod-summary" className="block text-sm font-medium text-[var(--color-ink)]">
          Editorial review summary
        </label>
        <textarea
          id="prod-summary"
          rows={3}
          value={form.summary}
          onChange={(e) => handleField('summary', e.target.value)}
          placeholder="Honest testing summary for US shoppers..."
          className="w-full p-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="prod-pros" className="block text-sm font-medium text-[var(--color-ink)]">
            Pros (one per line)
          </label>
          <textarea
            id="prod-pros"
            rows={2}
            value={form.prosText}
            onChange={(e) => handleField('prosText', e.target.value)}
            placeholder="Reliable battery life&#10;Solid build quality"
            className="w-full p-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prod-tradeoffs" className="block text-sm font-medium text-[var(--color-ink)]">
            Trade-offs (one per line)
          </label>
          <textarea
            id="prod-tradeoffs"
            rows={2}
            value={form.tradeoffsText}
            onChange={(e) => handleField('tradeoffsText', e.target.value)}
            placeholder="Slightly heavy case"
            className="w-full p-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          {existingProduct ? 'Save Product Changes' : 'Publish Product'}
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
