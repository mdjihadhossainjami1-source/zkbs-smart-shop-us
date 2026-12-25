import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  matchProductsByVisualHints,
  sortProductsByFeedTab,
  validateProductAd,
  validateReturnRequest,
  validateShippingAddress,
} from './marketplace';
import { Product, VoucherItem } from '../types';

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'helmet-1',
    asin: 'B0HELMET1',
    amazonCategory: 'Automotive & Riding',
    amazonRatePct: 4,
    primeEligible: true,
    name: 'Apex Carbon Motorcycle Helmet',
    brand: 'Apex Moto',
    category: 'Helmets',
    tagline: 'DOT full-face carbon shell',
    verdictLabel: 'Top Pick',
    summary: 'Lightweight helmet.',
    image: '',
    imageAlt: 'Helmet',
    rating: 4.9,
    reviewCount: 120,
    testedHours: 40,
    testedDate: 'December 2026',
    bestFor: 'Riders',
    keySpec: 'DOT certified',
    warranty: '2 years',
    weight: '3.1 lb',
    featured: true,
    pros: [],
    tradeoffs: [],
    specs: [],
    tags: ['helmet', 'motorcycle', 'visor'],
    offers: [
      {
        id: 'o1',
        merchant: 'Amazon US',
        isAmazon: true,
        price: 150,
        originalPrice: 200,
        shipping: 'Free Prime',
        inStock: true,
        affiliateUrl: 'https://amazon.com/dp/B0HELMET1',
        verifiedDate: 'Dec 24, 2026',
      },
    ],
  },
  {
    id: 'kettle-1',
    asin: 'B0KETTLE1',
    amazonCategory: 'Home & Kitchen',
    amazonRatePct: 4,
    primeEligible: true,
    name: 'Verve Gooseneck Kettle',
    brand: 'Verve',
    category: 'Home & Kettles',
    tagline: 'Electric pour-over kettle',
    verdictLabel: 'Value',
    summary: 'Fast boil.',
    image: '',
    imageAlt: 'Kettle',
    rating: 4.6,
    reviewCount: 80,
    testedHours: 25,
    testedDate: 'November 2026',
    postedDate: '2026-12-25',
    isSellerAd: true,
    bestFor: 'Home tea & coffee',
    keySpec: '1200W',
    warranty: '1 year',
    weight: '2.4 lb',
    featured: false,
    pros: [],
    tradeoffs: [],
    specs: [],
    tags: ['kettle', 'home', 'coffee'],
    offers: [
      {
        id: 'o2',
        merchant: 'Amazon US',
        isAmazon: true,
        price: 30,
        originalPrice: 40,
        shipping: 'Free Prime',
        inStock: true,
        affiliateUrl: 'https://amazon.com/dp/B0KETTLE1',
        verifiedDate: 'Dec 24, 2026',
      },
    ],
  },
];

const VOUCHERS: VoucherItem[] = [
  {
    id: 'v1',
    code: 'WELCOME25',
    title: 'Welcome',
    discountLabel: '$25 Off',
    minSpend: 'Orders $125+',
    expiresAtIso: '2030-01-01T00:00:00.000Z',
    active: true,
  },
];

describe('marketplace helpers', () => {
  it('calculates cart totals, free shipping threshold, and voucher discounts', () => {
    const totals = calculateCartTotals(
      [{ productId: 'helmet-1', quantity: 1 }],
      SAMPLE_PRODUCTS,
      VOUCHERS,
      'welcome25'
    );
    assert.equal(totals.itemCount, 1);
    assert.equal(totals.subtotal, 150);
    assert.equal(totals.savings, 50);
    assert.equal(totals.voucherDiscount, 25);
    assert.equal(totals.appliedVoucherCode, 'WELCOME25');
    assert.equal(totals.shippingUsd, 0);
    assert.equal(totals.totalUsd, 125);

    const underThreshold = calculateCartTotals(
      [{ productId: 'kettle-1', quantity: 1 }],
      SAMPLE_PRODUCTS,
      VOUCHERS,
      'WELCOME25'
    );
    assert.equal(underThreshold.voucherDiscount, 0);
    assert.equal(underThreshold.shippingUsd, 7.99);
    assert.equal(underThreshold.totalUsd, 37.99);
  });

  it('validates US shipping addresses accurately', () => {
    assert.equal(
      validateShippingAddress({
        fullName: 'Alex Morgan',
        street: '742 Evergreen Ave',
        city: 'Austin',
        state: 'TX',
        zip: '78701',
        phone: '512-555-0199',
      }).valid,
      true
    );
    const invalid = validateShippingAddress({
      fullName: 'A',
      street: '1',
      city: '',
      state: 'ZZ',
      zip: '123',
      phone: '55',
    });
    assert.equal(invalid.valid, false);
    assert.ok(invalid.errors.state);
    assert.ok(invalid.errors.zip);
  });

  it('validates seller ad listings and return requests', () => {
    assert.equal(
      validateProductAd({
        title: 'Carbon Moto Jacket',
        brand: 'RoadCraft',
        category: "Men's Fashion",
        price: '89',
        originalPrice: '120',
        affiliateUrl: 'https://www.amazon.com/dp/B0TEST123',
        description: 'All-weather riding jacket with armor pockets.',
      }).valid,
      true
    );
    assert.equal(
      validateProductAd({
        title: 'Hi',
        brand: '',
        category: 'All',
        price: '-5',
        originalPrice: '1',
        affiliateUrl: 'ftp://bad',
        description: 'short',
      }).valid,
      false
    );
    assert.equal(
      validateReturnRequest({
        orderId: 'ZKBS-1042',
        reason: 'Wrong size',
        note: 'Would like to exchange for size Large.',
      }).valid,
      true
    );
  });

  it('matches products via camera/visual hints and sorts feed tabs', () => {
    const matched = matchProductsByVisualHints(SAMPLE_PRODUCTS, 'IMG_moto_visor.jpg');
    assert.equal(matched[0]?.id, 'helmet-1');

    const latest = sortProductsByFeedTab(SAMPLE_PRODUCTS, 'latest');
    assert.equal(latest[0]?.id, 'kettle-1');

    const topRated = sortProductsByFeedTab(SAMPLE_PRODUCTS, 'top-rated');
    assert.equal(topRated[0]?.id, 'helmet-1');
  });
});
