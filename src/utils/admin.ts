import {
  CategoryId,
  DealFilterType,
  PartnerDeal,
  Product,
  SiteContentConfig,
} from '../types';
import { buildAmazonAffiliateUrl } from './monetization';

const FALLBACK_IMAGE = '/src/assets/images/hero_workspace_editorial_1798210548366.jpg';

export function slugifyId(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function sanitizeImageUrl(url: string, fallback = FALLBACK_IMAGE): string {
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/src/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export interface ProductFormInput {
  id?: string;
  name: string;
  brand: string;
  category: Exclude<CategoryId, 'All'>;
  asin: string;
  price: string;
  originalPrice: string;
  amazonRatePct: string;
  primeEligible: boolean;
  featured: boolean;
  image: string;
  tagline: string;
  summary: string;
  keySpec: string;
  promoCode: string;
  prosText: string;
  tradeoffsText: string;
}

export interface ProductValidationResult {
  valid: boolean;
  errors: Partial<
    Record<'name' | 'brand' | 'asin' | 'price' | 'originalPrice' | 'amazonRatePct', string>
  >;
}

export function validateProductForm(input: ProductFormInput): ProductValidationResult {
  const errors: ProductValidationResult['errors'] = {};

  if (!input.name.trim()) {
    errors.name = 'Enter a product name.';
  }
  if (!input.brand.trim()) {
    errors.brand = 'Enter the brand name.';
  }
  const cleanAsin = input.asin.trim().toUpperCase();
  if (!/^[A-Z0-9]{8,12}$/.test(cleanAsin)) {
    errors.asin = 'Enter a valid 8–12 character Amazon ASIN (e.g. B0D8MERI94).';
  }
  const priceNum = Number(input.price);
  if (!Number.isFinite(priceNum) || priceNum <= 0) {
    errors.price = 'Price must be greater than $0.';
  }
  const originalNum = Number(input.originalPrice);
  if (!Number.isFinite(originalNum) || originalNum < priceNum) {
    errors.originalPrice = 'Original price must be equal to or higher than sale price.';
  }
  const rateNum = Number(input.amazonRatePct);
  if (!Number.isFinite(rateNum) || rateNum < 0 || rateNum > 25) {
    errors.amazonRatePct = 'Commission rate must be between 0% and 25%.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildProductFromForm(
  input: ProductFormInput,
  amazonTrackingTag: string,
  existing?: Product
): Product {
  const cleanAsin = input.asin.trim().toUpperCase();
  const priceNum = Number(Number(input.price).toFixed(2));
  const originalNum = Math.max(priceNum, Number(Number(input.originalPrice).toFixed(2)));
  const rateNum = Number(Number(input.amazonRatePct).toFixed(1));
  const safeImage = sanitizeImageUrl(input.image, existing?.image ?? FALLBACK_IMAGE);
  const pros = input.prosText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const tradeoffs = input.tradeoffsText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const todayLabel = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const id = existing?.id || `${slugifyId(input.name) || 'product'}-${Date.now().toString(36).slice(-4)}`;
  const amazonOffer = {
    id: `${id}-amazon`,
    merchant: 'Amazon US',
    isAmazon: true,
    price: priceNum,
    originalPrice: originalNum,
    shipping: input.primeEligible ? 'Free Prime 2-day delivery' : 'Standard US shipping',
    inStock: true,
    promoCode: input.promoCode.trim().toUpperCase() || undefined,
    promoNote: input.promoCode.trim()
      ? 'Partner promo code verified by owner'
      : 'Verified Amazon US listing',
    affiliateUrl: buildAmazonAffiliateUrl(cleanAsin, amazonTrackingTag),
    verifiedDate: todayLabel,
  };

  const secondaryOffers = existing
    ? existing.offers.filter((offer) => !offer.isAmazon)
    : [];

  return {
    id,
    asin: cleanAsin,
    amazonCategory: existing?.amazonCategory ?? input.category,
    amazonRatePct: rateNum,
    primeEligible: input.primeEligible,
    name: input.name.trim(),
    brand: input.brand.trim(),
    category: input.category,
    tagline: input.tagline.trim() || `${input.brand.trim()} curated pick for US shoppers.`,
    verdictLabel: existing?.verdictLabel ?? 'Owner Pick',
    summary:
      input.summary.trim() ||
      `Curated Amazon US product added via ZKBS Smart Shop US Admin Panel with verified Prime status and affiliate link tracking.`,
    image: safeImage,
    imageAlt: `${input.name.trim()} product image`,
    rating: existing?.rating ?? 4.8,
    reviewCount: existing?.reviewCount ?? 42,
    testedHours: existing?.testedHours ?? 24,
    testedDate: existing?.testedDate ?? 'December 2026',
    bestFor: existing?.bestFor ?? `Daily ${input.category.toLowerCase()} shoppers`,
    keySpec: input.keySpec.trim() || `ASIN ${cleanAsin}`,
    warranty: existing?.warranty ?? '1 year',
    weight: existing?.weight ?? '—',
    featured: input.featured,
    pros: pros.length > 0 ? pros : ['Prime-eligible Amazon US fulfillment and easy returns.'],
    tradeoffs: tradeoffs.length > 0 ? tradeoffs : ['Price and coupon availability fluctuate on Amazon US.'],
    specs: [
      { label: 'Amazon US ASIN', value: cleanAsin },
      ...(existing?.specs.filter((s) => s.label !== 'Amazon US ASIN') ?? [
        { label: 'Key feature', value: input.keySpec.trim() || input.category },
      ]),
    ],
    offers: [amazonOffer, ...secondaryOffers],
  };
}

export interface DealFormInput {
  productId: string;
  merchant: string;
  brand: string;
  title: string;
  description: string;
  code: string;
  discountType: Exclude<DealFilterType, 'all'>;
  discountLabel: string;
  minSpend: string;
  expiresNote: string;
}

export function validateDealForm(input: DealFormInput): {
  valid: boolean;
  errors: Partial<Record<'title' | 'code' | 'merchant' | 'productId', string>>;
} {
  const errors: Partial<Record<'title' | 'code' | 'merchant' | 'productId', string>> = {};
  if (!input.title.trim()) errors.title = 'Enter a deal headline.';
  if (!input.code.trim()) errors.code = 'Enter a promo code.';
  if (!input.merchant.trim()) errors.merchant = 'Enter the merchant name.';
  if (!input.productId.trim()) errors.productId = 'Select a linked product.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function buildDealFromForm(
  input: DealFormInput,
  product: Product,
  amazonTrackingTag: string,
  existing?: PartnerDeal
): PartnerDeal {
  const todayLabel = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return {
    id: existing?.id || `deal-${slugifyId(input.code) || 'promo'}-${Date.now().toString(36).slice(-4)}`,
    productId: product.id,
    merchant: input.merchant.trim(),
    brand: input.brand.trim() || product.brand,
    title: input.title.trim(),
    description: input.description.trim() || `Verified coupon code for ${product.name}.`,
    code: input.code.trim().toUpperCase(),
    discountType: input.discountType,
    discountLabel: input.discountLabel.trim() || 'Verified Deal',
    minSpend: input.minSpend.trim() || 'No minimum',
    verifiedDate: todayLabel,
    expiresNote: input.expiresNote.trim() || 'Verified active',
    affiliateUrl: buildAmazonAffiliateUrl(product.asin, amazonTrackingTag),
  };
}

export interface SiteBackupPayload {
  version: number;
  exportedAt: string;
  siteContent?: SiteContentConfig;
  products?: unknown[];
  deals?: unknown[];
  videos?: unknown[];
  partners?: unknown[];
  settings?: Record<string, unknown>;
}

export function parseBackupJson(raw: string): {
  valid: boolean;
  error?: string;
  data?: SiteBackupPayload;
} {
  try {
    const parsed = JSON.parse(raw) as Partial<SiteBackupPayload>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, error: 'Backup file must be a JSON object.' };
    }
    const hasAnyKey =
      Array.isArray(parsed.products) ||
      Array.isArray(parsed.deals) ||
      Array.isArray(parsed.videos) ||
      Array.isArray(parsed.partners) ||
      Boolean(parsed.siteContent) ||
      Boolean(parsed.settings);
    if (!hasAnyKey) {
      return { valid: false, error: 'No recognizable ZKBS store data found in this JSON file.' };
    }
    return { valid: true, data: parsed as SiteBackupPayload };
  } catch {
    return { valid: false, error: 'Invalid JSON syntax. Please select a valid backup file.' };
  }
}
