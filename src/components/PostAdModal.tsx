import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Megaphone, Upload, X } from 'lucide-react';
import { CATEGORY_DIRECTORY, STUDIO_IMAGE_PRESETS } from '../data/catalog';
import { CategoryId, Product } from '../types';
import { validateProductAd } from '../utils/marketplace';

interface PostAdModalProps {
  open: boolean;
  defaultSellerName?: string;
  onClose: () => void;
  onSubmitAd: (product: Product) => void;
}

export function PostAdModal({
  open,
  defaultSellerName = '',
  onClose,
  onSubmitAd,
}: PostAdModalProps) {
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState(defaultSellerName);
  const [category, setCategory] = useState<Exclude<CategoryId, 'All'>>('Cars');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [affiliateUrl, setAffiliateUrl] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(STUDIO_IMAGE_PRESETS[0].url);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateProductAd({
      title,
      brand,
      category,
      price,
      originalPrice,
      affiliateUrl,
      description,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    const salePrice = Number(Number(price).toFixed(2));
    const listPrice = originalPrice.trim()
      ? Math.max(salePrice, Number(Number(originalPrice).toFixed(2)))
      : salePrice;
    const id = `ad-${Date.now()}`;
    const today = new Date().toISOString().slice(0, 10);

    const newAd: Product = {
      id,
      asin: `AD${Date.now().toString().slice(-8)}`,
      amazonCategory: category,
      amazonRatePct: 4.0,
      primeEligible: true,
      name: title.trim(),
      brand: brand.trim(),
      category,
      tagline: description.trim().slice(0, 96),
      verdictLabel: 'Seller Ad',
      summary: description.trim(),
      image: imageUrl || STUDIO_IMAGE_PRESETS[0].url,
      imageAlt: title.trim(),
      rating: 4.8,
      reviewCount: 1,
      testedHours: 1,
      testedDate: 'Listed today',
      postedDate: today,
      isSellerAd: true,
      sellerName: brand.trim(),
      bestFor: `${category} shoppers`,
      keySpec: promoCode.trim() ? `Promo: ${promoCode.trim().toUpperCase()}` : 'Direct Seller Listing',
      warranty: 'Seller policy applies',
      weight: 'Standard US shipping',
      featured: false,
      tags: [category.toLowerCase(), brand.toLowerCase(), ...title.toLowerCase().split(/\s+/)],
      pros: ['Published directly via ZKBS Product Ads.', 'Available for Cart & US affiliate sharing.'],
      tradeoffs: ['Verify seller shipping timeframe and return terms before checkout.'],
      specs: [
        { label: 'Listing Type', value: 'Community / Seller Ad' },
        { label: 'Department', value: category },
        { label: 'Posted Date', value: today },
      ],
      offers: [
        {
          id: `${id}-offer`,
          merchant: brand.trim(),
          isAmazon: affiliateUrl.toLowerCase().includes('amazon.'),
          price: salePrice,
          originalPrice: listPrice,
          shipping: 'US shipping available',
          inStock: true,
          promoCode: promoCode.trim() ? promoCode.trim().toUpperCase() : undefined,
          promoNote: promoCode.trim() ? 'Seller promotional code' : undefined,
          affiliateUrl:
            affiliateUrl.trim() || 'https://www.amazon.com/?tag=zkbssmartshopus-20',
          verifiedDate: 'Today',
        },
      ],
    };

    onSubmitAd(newAd);
    setTitle('');
    setPrice('');
    setOriginalPrice('');
    setPromoCode('');
    setAffiliateUrl('');
    setDescription('');
    setErrors({});
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-ad-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
            <div>
              <h2 id="post-ad-title" className="font-display text-xl font-medium text-[var(--color-ink)]">
                Post a Product Ad
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)]">
                List your product or Amazon US deal in the For You &amp; Latest feeds
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post ad modal"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="ad-title" className="block text-sm font-medium text-[var(--color-ink)]">
              Product title
            </label>
            <input
              id="ad-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Carbon Touring Helmet with Anti-Fog Visor"
              className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
            />
            {errors.title && <p className="text-xs text-red-700">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ad-brand" className="block text-sm font-medium text-[var(--color-ink)]">
                Brand / seller name
              </label>
              <input
                id="ad-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Apex Moto US"
                className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
              />
              {errors.brand && <p className="text-xs text-red-700">{errors.brand}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ad-category" className="block text-sm font-medium text-[var(--color-ink)]">
                Department
              </label>
              <select
                id="ad-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Exclude<CategoryId, 'All'>)}
                className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] cursor-pointer"
              >
                {CATEGORY_DIRECTORY.filter((c) => c.id !== 'All').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              {errors.category && <p className="text-xs text-red-700">{errors.category}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ad-price" className="block text-sm font-medium text-[var(--color-ink)]">
                Sale price (USD)
              </label>
              <input
                id="ad-price"
                type="number"
                min="1"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="89"
                className="w-full h-10 px-3 text-sm tabular-nums rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
              />
              {errors.price && <p className="text-xs text-red-700">{errors.price}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ad-orig" className="block text-sm font-medium text-[var(--color-ink)]">
                Original price (opt.)
              </label>
              <input
                id="ad-orig"
                type="number"
                min="1"
                step="0.01"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder="120"
                className="w-full h-10 px-3 text-sm tabular-nums rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
              />
              {errors.originalPrice && <p className="text-xs text-red-700">{errors.originalPrice}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ad-promo" className="block text-sm font-medium text-[var(--color-ink)]">
                Promo code (opt.)
              </label>
              <input
                id="ad-promo"
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="SAVE15"
                className="w-full h-10 px-3 text-sm font-mono rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ad-url" className="block text-sm font-medium text-[var(--color-ink)]">
              Store or Amazon US link (optional)
            </label>
            <input
              id="ad-url"
              type="url"
              value={affiliateUrl}
              onChange={(e) => setAffiliateUrl(e.target.value)}
              placeholder="https://www.amazon.com/dp/..."
              className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
            />
            {errors.affiliateUrl && <p className="text-xs text-red-700">{errors.affiliateUrl}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ad-desc" className="block text-sm font-medium text-[var(--color-ink)]">
              Description
            </label>
            <textarea
              id="ad-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Highlight key specs, shipping speed, or discount details..."
              className="w-full p-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
            />
            {errors.description && <p className="text-xs text-red-700">{errors.description}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 h-9 px-3 text-xs font-medium rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] cursor-pointer hover:border-[var(--color-ink)]">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Upload Product Photo
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            <select
              aria-label="Or choose studio photo preset"
              value={STUDIO_IMAGE_PRESETS.some((p) => p.url === imageUrl) ? imageUrl : ''}
              onChange={(e) => {
                if (e.target.value) setImageUrl(e.target.value);
              }}
              className="h-9 px-2.5 text-xs rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] cursor-pointer"
            >
              <option value="">Use uploaded / studio photo</option>
              {STUDIO_IMAGE_PRESETS.map((preset) => (
                <option key={preset.label} value={preset.url}>
                  Preset: {preset.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--color-hairline)]">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
            >
              <Megaphone className="w-4 h-4" aria-hidden="true" />
              Publish Product Ad
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
