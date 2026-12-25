import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDealFromForm,
  buildProductFromForm,
  parseBackupJson,
  sanitizeImageUrl,
  slugifyId,
  validateDealForm,
  validateProductForm,
} from './admin.ts';

test('slugifyId normalizes titles safely', () => {
  assert.equal(slugifyId('Sony WH-1000XM5 (US Deal!)'), 'sony-wh-1000xm5-us-deal');
  assert.equal(slugifyId('   ---  '), '');
});

test('sanitizeImageUrl allows local studio paths and https URLs while rejecting unsafe schemes', () => {
  assert.equal(
    sanitizeImageUrl('/src/assets/images/product_anc_headphones_1798210549085.jpg'),
    '/src/assets/images/product_anc_headphones_1798210549085.jpg'
  );
  assert.equal(
    sanitizeImageUrl('https://images.example.com/item.jpg'),
    'https://images.example.com/item.jpg'
  );
  assert.equal(
    sanitizeImageUrl('javascript:alert(1)', '/assets/fallback.jpg'),
    '/assets/fallback.jpg'
  );
  assert.equal(
    sanitizeImageUrl('data:text/html,<script>x</script>', '/assets/fallback.jpg'),
    '/assets/fallback.jpg'
  );
});

test('validateProductForm catches invalid ASIN, price, and commission rate', () => {
  const invalid = validateProductForm({
    name: '',
    brand: 'TestBrand',
    category: 'Audio',
    asin: 'bad',
    price: '120',
    originalPrice: '100',
    amazonRatePct: '30',
    primeEligible: true,
    featured: false,
    image: '',
    tagline: '',
    summary: '',
    keySpec: '',
    promoCode: '',
    prosText: '',
    tradeoffsText: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.asin);
  assert.ok(invalid.errors.originalPrice);
  assert.ok(invalid.errors.amazonRatePct);

  const valid = validateProductForm({
    name: 'Focus Studio Mic',
    brand: 'ClearVoice',
    category: 'Desk & Tech',
    asin: 'B0D9MIC123',
    price: '99',
    originalPrice: '129',
    amazonRatePct: '4',
    primeEligible: true,
    featured: false,
    image: '/assets/test.jpg',
    tagline: 'Clean USB-C cardioid capture.',
    summary: 'Plug-and-play voice clarity.',
    keySpec: 'USB-C · 24-bit',
    promoCode: 'MIC15',
    prosText: 'Clear vocal tone\nSolid metal stand',
    tradeoffsText: 'No XLR output',
  });
  assert.equal(valid.valid, true);
});

test('buildProductFromForm constructs complete Amazon US product with affiliate URL', () => {
  const product = buildProductFromForm(
    {
      name: 'Focus Studio Mic',
      brand: 'ClearVoice',
      category: 'Desk & Tech',
      asin: 'b0d9mic123',
      price: '99',
      originalPrice: '129',
      amazonRatePct: '4',
      primeEligible: true,
      featured: true,
      image: 'https://example.com/mic.jpg',
      tagline: 'Clean USB-C capture',
      summary: 'Simple desk setup.',
      keySpec: 'USB-C',
      promoCode: 'mic10',
      prosText: 'Great voice\nMetal build',
      tradeoffsText: 'Short cable',
    },
    'zkbs-20'
  );
  assert.equal(product.asin, 'B0D9MIC123');
  assert.equal(product.offers[0].merchant, 'Amazon US');
  assert.equal(product.offers[0].promoCode, 'MIC10');
  assert.match(product.offers[0].affiliateUrl, /amazon\.com\/dp\/B0D9MIC123\?tag=zkbs-20/);
  assert.equal(product.pros.length, 2);
});

test('validateDealForm and buildDealFromForm produce linked Amazon US deal', () => {
  const bad = validateDealForm({
    productId: '',
    merchant: '',
    brand: '',
    title: '',
    description: '',
    code: '',
    discountType: 'percent',
    discountLabel: '',
    minSpend: '',
    expiresNote: '',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.title && bad.errors.code && bad.errors.merchant && bad.errors.productId);

  const product = buildProductFromForm(
    {
      name: 'Desk Lamp',
      brand: 'Lumen',
      category: 'Desk & Tech',
      asin: 'B0D5HALO96',
      price: '120',
      originalPrice: '150',
      amazonRatePct: '3.5',
      primeEligible: true,
      featured: false,
      image: '',
      tagline: '',
      summary: '',
      keySpec: '',
      promoCode: '',
      prosText: '',
      tradeoffsText: '',
    },
    'zkbs-20'
  );

  const deal = buildDealFromForm(
    {
      productId: product.id,
      merchant: 'Amazon US',
      brand: 'Lumen',
      title: '$30 off Desk Lamp',
      description: 'Valid this week',
      code: 'lamp30',
      discountType: 'percent',
      discountLabel: '$30 off',
      minSpend: 'No minimum',
      expiresNote: 'Dec 31',
    },
    product,
    'zkbs-20'
  );
  assert.equal(deal.code, 'LAMP30');
  assert.equal(deal.productId, product.id);
  assert.match(deal.affiliateUrl, /tag=zkbs-20/);
});

test('parseBackupJson accepts valid backup payload and rejects junk', () => {
  assert.equal(parseBackupJson('not json').valid, false);
  assert.equal(parseBackupJson('{"foo":"bar"}').valid, false);
  const ok = parseBackupJson(JSON.stringify({ version: 1, products: [] }));
  assert.equal(ok.valid, true);
});
