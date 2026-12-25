import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTNER_DEALS, PRODUCTS } from '../data/catalog';
import {
  calculateSavings,
  calculateSavingsPercent,
  calculateShortlistTotals,
  filterAndSortProducts,
  filterDeals,
  getLowestMerchantOffer,
  validateNewsletterEmail,
} from './catalog';

test('getLowestMerchantOffer selects the lowest in-stock offer', () => {
  const meridian = PRODUCTS[0];
  const lowest = getLowestMerchantOffer(meridian);
  assert.equal(lowest.merchant, 'Amazon US');
  assert.equal(lowest.price, 279);
});

test('calculateSavings and calculateSavingsPercent handle normal and edge prices', () => {
  assert.equal(calculateSavings(279, 349), 70);
  assert.equal(calculateSavings(350, 349), 0);
  assert.equal(calculateSavingsPercent(279, 349), 20);
  assert.equal(calculateSavingsPercent(200, 0), 0);
});

test('filterAndSortProducts filters by category and search query accurately', () => {
  const deskItems = filterAndSortProducts(PRODUCTS, {
    query: '',
    category: 'Desk & Tech',
    sortBy: 'featured',
  });
  assert.equal(deskItems.length, 2);
  assert.ok(deskItems.every((item) => item.category === 'Desk & Tech'));

  const searched = filterAndSortProducts(PRODUCTS, {
    query: 'keyboard',
    category: 'All',
    sortBy: 'featured',
  });
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, 'tactile-75-wireless');

  const sortedByPrice = filterAndSortProducts(PRODUCTS, {
    query: '',
    category: 'All',
    sortBy: 'price-asc',
  });
  assert.ok(sortedByPrice.length >= 5);
  assert.ok(
    getLowestMerchantOffer(sortedByPrice[0]).price <=
      getLowestMerchantOffer(sortedByPrice[sortedByPrice.length - 1]).price
  );
  for (let i = 1; i < sortedByPrice.length; i++) {
    assert.ok(
      getLowestMerchantOffer(sortedByPrice[i - 1]).price <=
        getLowestMerchantOffer(sortedByPrice[i]).price
    );
  }
});

test('filterAndSortProducts sorts by savings descending', () => {
  const sortedBySavings = filterAndSortProducts(PRODUCTS, {
    query: '',
    category: 'All',
    sortBy: 'savings-desc',
  });
  assert.ok(sortedBySavings.length >= 5);
  for (let i = 1; i < sortedBySavings.length; i++) {
    const prev = getLowestMerchantOffer(sortedBySavings[i - 1]);
    const curr = getLowestMerchantOffer(sortedBySavings[i]);
    assert.ok(
      calculateSavings(prev.price, prev.originalPrice) >=
        calculateSavings(curr.price, curr.originalPrice)
    );
  }
});

test('filterDeals narrows partner deals by discount type', () => {
  assert.equal(filterDeals(PARTNER_DEALS, 'all').length, PARTNER_DEALS.length);
  const bundles = filterDeals(PARTNER_DEALS, 'bundle');
  assert.ok(bundles.length >= 2);
  assert.ok(bundles.every((deal) => deal.discountType === 'bundle'));
});

test('calculateShortlistTotals sums prices and savings accurately', () => {
  const empty = calculateShortlistTotals([]);
  assert.equal(empty.count, 0);
  assert.equal(empty.totalSavings, 0);

  const selection = [PRODUCTS[0], PRODUCTS[1]]; // $279 (was $349) + $169 (was $215)
  const totals = calculateShortlistTotals(selection);
  assert.equal(totals.count, 2);
  assert.equal(totals.totalCurrentPrice, 448);
  assert.equal(totals.totalOriginalPrice, 564);
  assert.equal(totals.totalSavings, 116);
  assert.equal(totals.averageSavingsPercent, 21);
});

test('validateNewsletterEmail catches empty and malformed addresses', () => {
  assert.equal(validateNewsletterEmail('').valid, false);
  assert.equal(validateNewsletterEmail('not-an-email').valid, false);
  assert.equal(validateNewsletterEmail('reader@').valid, false);
  assert.equal(validateNewsletterEmail('reader@example.com').valid, true);
  assert.equal(validateNewsletterEmail('  buyer@domain.org  ').valid, true);
});
