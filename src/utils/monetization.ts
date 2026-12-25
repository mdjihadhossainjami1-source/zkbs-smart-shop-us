import {
  AdsterraSlotConfig,
  AffiliateClickEvent,
  AmazonEarningEntry,
  PartnerProfile,
} from '../types';

export function sanitizeTrackingTag(rawTag: string): string {
  const cleaned = rawTag.trim().replace(/[^a-zA-Z0-9-_]/g, '');
  return cleaned || 'zkbssmartshopus-20';
}

export function sanitizePartnerHandle(rawHandle: string): string {
  return rawHandle
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function buildAmazonAffiliateUrl(
  asin: string,
  trackingTag: string,
  partnerRef?: string
): string {
  const tag = sanitizeTrackingTag(trackingTag);
  const url = new URL(`https://www.amazon.com/dp/${encodeURIComponent(asin)}`);
  url.searchParams.set('tag', tag);
  url.searchParams.set('linkCode', 'll1');
  if (partnerRef) {
    const cleanRef = sanitizePartnerHandle(partnerRef);
    if (cleanRef) {
      url.searchParams.set('ascsubtag', cleanRef);
    }
  }
  return url.toString();
}

export function buildPartnerReferralUrl(
  origin: string,
  productId: string,
  asin: string,
  partnerHandle: string
): string {
  const safeOrigin = origin && origin.startsWith('http') ? origin : 'https://zkbssmartshop.com';
  const cleanHandle = sanitizePartnerHandle(partnerHandle);
  const url = new URL(safeOrigin);
  url.searchParams.set('ref', cleanHandle || 'partner');
  url.searchParams.set('product', productId);
  url.searchParams.set('asin', asin);
  return url.toString();
}

export function calculatePartnerCommissionPerSale(
  productPrice: number,
  amazonRatePct: number,
  partnerSharePct: number
): { amazonTotal: number; partnerPayout: number; ownerKeeps: number } {
  if (productPrice <= 0 || amazonRatePct <= 0) {
    return { amazonTotal: 0, partnerPayout: 0, ownerKeeps: 0 };
  }
  const clampedShare = Math.min(Math.max(partnerSharePct, 0), 90);
  const amazonTotal = Number(((productPrice * amazonRatePct) / 100).toFixed(2));
  const partnerPayout = Number(((amazonTotal * clampedShare) / 100).toFixed(2));
  const ownerKeeps = Number((amazonTotal - partnerPayout).toFixed(2));
  return { amazonTotal, partnerPayout, ownerKeeps };
}

export function calculateProjectedAmazonFromClicks(
  clickEvents: AffiliateClickEvent[],
  conversionRatePct: number
): { amazonClicks: number; projectedOrders: number; projectedCommissionUsd: number } {
  const amazonClicksList = clickEvents.filter((event) => event.isAmazon);
  const rate = Math.max(0, conversionRatePct) / 100;
  let projectedCommissionUsd = 0;

  for (const click of amazonClicksList) {
    projectedCommissionUsd += ((click.price * click.amazonRatePct) / 100) * rate;
  }

  return {
    amazonClicks: amazonClicksList.length,
    projectedOrders: Number((amazonClicksList.length * rate).toFixed(2)),
    projectedCommissionUsd: Number(projectedCommissionUsd.toFixed(2)),
  };
}

export function calculateAdsterraRevenue(impressions: number, cpmUsd: number): number {
  if (impressions <= 0 || cpmUsd <= 0) return 0;
  return Number(((impressions / 1000) * cpmUsd).toFixed(2));
}

export function sumAmazonEntries(entries: AmazonEarningEntry[]): {
  totalOrders: number;
  totalCommissionUsd: number;
} {
  return entries.reduce(
    (acc, entry) => ({
      totalOrders: acc.totalOrders + Math.max(0, entry.orders),
      totalCommissionUsd: Number((acc.totalCommissionUsd + Math.max(0, entry.commissionUsd)).toFixed(2)),
    }),
    { totalOrders: 0, totalCommissionUsd: 0 }
  );
}

export function buildAdsterraSnippet(publisherId: string, slot: AdsterraSlotConfig): string {
  const safePub = publisherId.trim().replace(/[^a-zA-Z0-9-_]/g, '') || 'YOUR_PUBLISHER_ID';
  const safeZone = slot.zoneId.trim().replace(/[^a-zA-Z0-9-_]/g, '') || 'YOUR_ZONE_ID';
  return [
    `<!-- Adsterra ${slot.label} (${slot.format}) -->`,
    `<div id="adsterra-${safeZone}" data-publisher="${safePub}"></div>`,
    `<!-- Replace YOUR_ADSTERRA_SCRIPT_URL with the official invoke.js URL from your Adsterra dashboard -->`,
    `<script async src="https://YOUR_ADSTERRA_SCRIPT_URL/${safeZone}/invoke.js"></script>`,
  ].join('\n');
}

export function validatePartnerApplication(input: {
  name: string;
  email: string;
  handle: string;
  channel: PartnerProfile['channel'];
}): { valid: boolean; errors: Partial<Record<'name' | 'email' | 'handle', string>> } {
  const errors: Partial<Record<'name' | 'email' | 'handle', string>> = {};

  if (input.name.trim().length < 2) {
    errors.name = 'Enter your full name or creator name.';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(input.email.trim())) {
    errors.email = 'Enter a valid email address for commission payouts.';
  }

  const cleanHandle = sanitizePartnerHandle(input.handle);
  if (cleanHandle.length < 3) {
    errors.handle = 'Choose a referral handle with at least 3 letters or numbers.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateAmazonEntry(input: {
  date: string;
  orders: string;
  commissionUsd: string;
}): { valid: boolean; error: string } {
  if (!input.date.trim()) {
    return { valid: false, error: 'Please select a report date.' };
  }
  const orders = Number(input.orders);
  const commission = Number(input.commissionUsd);
  if (!Number.isFinite(orders) || orders < 0 || !Number.isInteger(orders)) {
    return { valid: false, error: 'Orders must be a whole number (0 or higher).' };
  }
  if (!Number.isFinite(commission) || commission < 0) {
    return { valid: false, error: 'Commission amount must be $0 or higher.' };
  }
  return { valid: true, error: '' };
}
