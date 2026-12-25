import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MONETIZATION_SETTINGS, INITIAL_AMAZON_ENTRIES } from '../data/catalog';
import {
  buildAdsterraSnippet,
  buildAmazonAffiliateUrl,
  buildPartnerReferralUrl,
  calculateAdsterraRevenue,
  calculatePartnerCommissionPerSale,
  calculateProjectedAmazonFromClicks,
  sumAmazonEntries,
  validateAmazonEntry,
  validatePartnerApplication,
} from './monetization';

test('buildAmazonAffiliateUrl injects sanitized Amazon US tag and partner subtag', () => {
  const url = buildAmazonAffiliateUrl('B0D8MERI94', 'myusstore-20', 'Desk Notes!');
  assert.equal(
    url,
    'https://www.amazon.com/dp/B0D8MERI94?tag=myusstore-20&linkCode=ll1&ascsubtag=desk-notes'
  );
});

test('buildPartnerReferralUrl builds clean shareable referral URL', () => {
  const url = buildPartnerReferralUrl(
    'https://zkbssmartshop.com',
    'meridian-pro-anc',
    'B0D8MERI94',
    'Tech Deals US'
  );
  assert.equal(
    url,
    'https://zkbssmartshop.com/?ref=tech-deals-us&product=meridian-pro-anc&asin=B0D8MERI94'
  );
});

test('calculatePartnerCommissionPerSale splits Amazon commission correctly', () => {
  const split = calculatePartnerCommissionPerSale(200, 4, 50);
  assert.equal(split.amazonTotal, 8);
  assert.equal(split.partnerPayout, 4);
  assert.equal(split.ownerKeeps, 4);
});

test('calculateProjectedAmazonFromClicks counts only Amazon clicks', () => {
  const projected = calculateProjectedAmazonFromClicks(
    [
      {
        id: '1',
        productId: 'p1',
        productName: 'Headphones',
        merchant: 'Amazon US',
        isAmazon: true,
        price: 300,
        amazonRatePct: 3,
        timestamp: '2026-12-25T00:00:00.000Z',
      },
      {
        id: '2',
        productId: 'p2',
        productName: 'Grinder',
        merchant: 'Alder Provisions',
        isAmazon: false,
        price: 200,
        amazonRatePct: 4,
        timestamp: '2026-12-25T00:00:00.000Z',
      },
    ],
    10
  );
  assert.equal(projected.amazonClicks, 1);
  assert.equal(projected.projectedOrders, 0.1);
  assert.equal(projected.projectedCommissionUsd, 0.9);
});

test('calculateAdsterraRevenue and sumAmazonEntries compute totals accurately', () => {
  assert.equal(calculateAdsterraRevenue(5000, 3.4), 17);
  assert.equal(calculateAdsterraRevenue(0, 3.4), 0);
  const sum = sumAmazonEntries(INITIAL_AMAZON_ENTRIES);
  assert.equal(sum.totalOrders, 10);
  assert.equal(sum.totalCommissionUsd, 103);
});

test('buildAdsterraSnippet produces clean non-XSS integration snippet', () => {
  const snippet = buildAdsterraSnippet('PUB<script>', DEFAULT_MONETIZATION_SETTINGS.adSlots.heroLeaderboard);
  assert.ok(snippet.includes('PUBscript'));
  assert.ok(!snippet.includes('PUB<script>'));
});

test('validatePartnerApplication and validateAmazonEntry catch invalid fields', () => {
  const badPartner = validatePartnerApplication({
    name: 'A',
    email: 'invalid',
    handle: 'x',
    channel: 'YouTube',
  });
  assert.equal(badPartner.valid, false);
  assert.ok(badPartner.errors.name);
  assert.ok(badPartner.errors.email);
  assert.ok(badPartner.errors.handle);

  const goodPartner = validatePartnerApplication({
    name: 'Rafi Ahmed',
    email: 'rafi@deals.example',
    handle: 'rafi-us-picks',
    channel: 'TikTok / Reels',
  });
  assert.equal(goodPartner.valid, true);

  assert.equal(validateAmazonEntry({ date: '', orders: '2', commissionUsd: '15' }).valid, false);
  assert.equal(validateAmazonEntry({ date: '2026-12-25', orders: '2.5', commissionUsd: '15' }).valid, false);
  assert.equal(validateAmazonEntry({ date: '2026-12-25', orders: '3', commissionUsd: '24.50' }).valid, true);
});
