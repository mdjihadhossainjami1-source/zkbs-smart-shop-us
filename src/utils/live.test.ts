import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateGiftSplit,
  formatCompactCount,
  validateGiftForm,
  validateGoLiveForm,
} from './live.ts';

test('calculateGiftSplit divides coins accurately between owner and creator', () => {
  const split = calculateGiftSplit(100, 30);
  assert.equal(split.totalCoins, 100);
  assert.equal(split.platformCoins, 30);
  assert.equal(split.creatorCoins, 70);
  assert.equal(split.estimatedPlatformUsd, 0.3);
  assert.equal(split.estimatedCreatorUsd, 0.7);
});

test('validateGoLiveForm checks required creator and product fields', () => {
  const bad = validateGoLiveForm({
    hostName: '',
    hostHandle: '!',
    title: 'Hi',
    description: '',
    pinnedProductId: '',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.hostName);
  assert.ok(bad.errors.hostHandle);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.pinnedProductId);

  const good = validateGoLiveForm({
    hostName: 'Samira Carter',
    hostHandle: 'desknotes-us',
    title: 'Live Headphone Check',
    description: 'Testing ANC live',
    pinnedProductId: 'meridian-pro-anc',
  });
  assert.equal(good.valid, true);
});

test('validateGiftForm enforces valid emoji and coin cost range', () => {
  const bad = validateGiftForm({ name: '', emoji: '', coinCost: '0' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.emoji);
  assert.ok(bad.errors.coinCost);

  const good = validateGiftForm({ name: 'Rose', emoji: '🌹', coinCost: '15' });
  assert.equal(good.valid, true);
});

test('formatCompactCount formats thousands and millions cleanly', () => {
  assert.equal(formatCompactCount(42), '42');
  assert.equal(formatCompactCount(1500), '1.5K');
  assert.equal(formatCompactCount(2000), '2K');
  assert.equal(formatCompactCount(1250000), '1.3M');
});
