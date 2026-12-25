import { FeedTab, Product, ShippingAddress, VoucherItem } from '../types';
import { getLowestMerchantOffer } from './catalog';

export const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
] as const;

export const FREE_SHIPPING_THRESHOLD_USD = 50;
export const STANDARD_SHIPPING_USD = 7.99;

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  originalSubtotal: number;
  savings: number;
  voucherDiscount: number;
  appliedVoucherCode: string | null;
  shippingUsd: number;
  totalUsd: number;
}

export function parseVoucherDiscountUsd(voucher: VoucherItem, subtotal: number): number {
  const minMatch = voucher.minSpend.match(/\$(\d+(?:\.\d+)?)/);
  const minAmount = minMatch ? Number(minMatch[1]) : 0;
  if (subtotal < minAmount) return 0;

  const pctMatch = voucher.discountLabel.match(/(\d+(?:\.\d+)?)%/);
  if (pctMatch) {
    return Number(((subtotal * Number(pctMatch[1])) / 100).toFixed(2));
  }
  const flatMatch = voucher.discountLabel.match(/\$(\d+(?:\.\d+)?)/);
  if (flatMatch) {
    return Math.min(subtotal, Number(flatMatch[1]));
  }
  return 0;
}

export function calculateCartTotals(
  cartItems: Array<{ productId: string; quantity: number }>,
  products: Product[],
  vouchers: VoucherItem[] = [],
  promoCode = ''
): CartTotals {
  let itemCount = 0;
  let subtotal = 0;
  let originalSubtotal = 0;

  for (const entry of cartItems) {
    if (entry.quantity <= 0) continue;
    const product = products.find((p) => p.id === entry.productId);
    if (!product || !product.offers.length) continue;
    const lowest = getLowestMerchantOffer(product);
    itemCount += entry.quantity;
    subtotal += lowest.price * entry.quantity;
    originalSubtotal += Math.max(lowest.originalPrice, lowest.price) * entry.quantity;
  }

  subtotal = Number(subtotal.toFixed(2));
  originalSubtotal = Number(originalSubtotal.toFixed(2));
  const savings = Number(Math.max(0, originalSubtotal - subtotal).toFixed(2));

  let voucherDiscount = 0;
  let appliedVoucherCode: string | null = null;
  const cleanCode = promoCode.trim().toUpperCase();
  if (cleanCode && subtotal > 0) {
    const matched = vouchers.find((v) => v.active && v.code.toUpperCase() === cleanCode);
    if (matched) {
      const discount = parseVoucherDiscountUsd(matched, subtotal);
      if (discount > 0) {
        voucherDiscount = discount;
        appliedVoucherCode = matched.code.toUpperCase();
      }
    }
  }

  const afterVoucher = Math.max(0, subtotal - voucherDiscount);
  const shippingUsd =
    itemCount === 0 || afterVoucher >= FREE_SHIPPING_THRESHOLD_USD ? 0 : STANDARD_SHIPPING_USD;
  const totalUsd = Number((afterVoucher + shippingUsd).toFixed(2));

  return {
    itemCount,
    subtotal,
    originalSubtotal,
    savings,
    voucherDiscount,
    appliedVoucherCode,
    shippingUsd,
    totalUsd,
  };
}

export function validateShippingAddress(input: {
  fullName: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
}): { valid: boolean; errors: Partial<Record<keyof ShippingAddress, string>> } {
  const errors: Partial<Record<keyof ShippingAddress, string>> = {};
  if (input.fullName.trim().length < 2) {
    errors.fullName = 'Enter recipient full name.';
  }
  if (input.street.trim().length < 4) {
    errors.street = 'Enter a US street address.';
  }
  if (input.city.trim().length < 2) {
    errors.city = 'Enter city name.';
  }
  if (!US_STATES.includes(input.state.trim().toUpperCase() as (typeof US_STATES)[number])) {
    errors.state = 'Select a valid US state.';
  }
  if (!/^\d{5}(-\d{4})?$/.test(input.zip.trim())) {
    errors.zip = 'Enter a valid 5-digit US ZIP code.';
  }
  const digits = input.phone.replace(/\D/g, '');
  if (digits.length < 10) {
    errors.phone = 'Enter a valid 10-digit US phone number.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateProductAd(input: {
  title: string;
  brand: string;
  category: string;
  price: string;
  originalPrice: string;
  affiliateUrl: string;
  description: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 4) {
    errors.title = 'Enter a product title (at least 4 characters).';
  }
  if (input.brand.trim().length < 2) {
    errors.brand = 'Enter a brand or seller name.';
  }
  if (!input.category.trim() || input.category === 'All') {
    errors.category = 'Choose a product category.';
  }
  const price = Number(input.price);
  if (!Number.isFinite(price) || price <= 0) {
    errors.price = 'Enter a valid USD price above $0.';
  }
  if (input.originalPrice.trim()) {
    const orig = Number(input.originalPrice);
    if (!Number.isFinite(orig) || orig < price) {
      errors.originalPrice = 'Original price must be equal to or higher than sale price.';
    }
  }
  if (input.affiliateUrl.trim()) {
    try {
      const parsed = new URL(input.affiliateUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.affiliateUrl = 'Link must start with https:// or http://';
      }
    } catch {
      errors.affiliateUrl = 'Enter a valid store or affiliate URL.';
    }
  }
  if (input.description.trim().length < 10) {
    errors.description = 'Add a short description (at least 10 characters).';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateReturnRequest(input: {
  orderId: string;
  reason: string;
  note: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!input.orderId.trim()) {
    errors.orderId = 'Select an order.';
  }
  if (!input.reason.trim()) {
    errors.reason = 'Choose a return or exchange reason.';
  }
  if (input.note.trim().length < 5) {
    errors.note = 'Provide a brief note explaining the request.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

const VISUAL_SYNONYMS: Record<string, string[]> = {
  car: ['car', 'auto', 'dash', 'mount', 'vehicle', 'tire', 'charger', 'cars'],
  bike: ['bike', 'moto', 'motorcycle', 'parts', 'chain', 'mirror', 'exhaust'],
  helmet: ['helmet', 'visor', 'carbon', 'riding', 'full-face', 'safety'],
  phone: ['phone', 'smartphone', 'mobile', 'iphone', 'titanium', 'android'],
  pc: ['pc', 'computer', 'gaming', 'monitor', 'keyboard', 'desk', 'gpu', 'setup'],
  camera: ['camera', 'lens', 'mirrorless', 'photo', 'tripod', '35mm'],
  bed: ['bed', 'furniture', 'sofa', 'chair', 'mattress', 'linen', 'home'],
  kettle: ['kettle', 'coffee', 'grinder', 'pour-over', 'kitchen', 'mug', 'home'],
  jacket: ['jacket', 'shirt', 'hoodie', 'coat', 'fashion', 'apparel', 'men', 'women'],
  bag: ['bag', 'pack', 'backpack', 'travel', 'tote', 'carry'],
  lamp: ['lamp', 'light', 'led', 'desk'],
  headphone: ['headphone', 'headphones', 'audio', 'ear', 'anc', 'sound'],
};

export function matchProductsByVisualHints(
  products: Product[],
  rawHint: string,
  categoryFilter = 'All'
): Product[] {
  const tokens = rawHint
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const expanded = new Set<string>(tokens);
  for (const token of tokens) {
    for (const [key, group] of Object.entries(VISUAL_SYNONYMS)) {
      if (token.includes(key) || group.some((g) => token.includes(g))) {
        group.forEach((g) => expanded.add(g));
      }
    }
  }

  return products
    .filter((p) => categoryFilter === 'All' || p.category === categoryFilter)
    .map((product) => {
      const hay = [
        product.name,
        product.brand,
        product.category,
        product.amazonCategory,
        product.tagline,
        product.bestFor,
        ...(product.tags ?? []),
      ]
        .join(' ')
        .toLowerCase();

      let score = 0;
      if (categoryFilter !== 'All' && product.category === categoryFilter) {
        score += 3;
      }
      expanded.forEach((tok) => {
        if (hay.includes(tok)) score += 2;
      });
      return { product, score };
    })
    .filter((entry) => expanded.size === 0 || entry.score > 0)
    .sort((a, b) => b.score - a.score || b.product.rating - a.product.rating)
    .map((entry) => entry.product);
}

export function sortProductsByFeedTab(products: Product[], tab: FeedTab): Product[] {
  const copy = [...products];
  if (tab === 'latest') {
    return copy.sort((a, b) => {
      const adDiff = Number(Boolean(b.isSellerAd)) - Number(Boolean(a.isSellerAd));
      if (adDiff !== 0) return adDiff;
      const dateA = Date.parse(a.postedDate ?? a.testedDate) || 0;
      const dateB = Date.parse(b.postedDate ?? b.testedDate) || 0;
      return dateB - dateA;
    });
  }
  if (tab === 'top-rated') {
    return copy.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  }
  // 'for-you': featured picks first, then community ads & highest rating
  return copy.sort(
    (a, b) =>
      Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
      Number(Boolean(b.isSellerAd)) - Number(Boolean(a.isSellerAd)) ||
      b.rating - a.rating
  );
}
