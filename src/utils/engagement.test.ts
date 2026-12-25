import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCountdown,
  isValidEmail,
  isValidUsPhone,
  normalizeUsPhone,
  validateCustomerProfile,
  validateVoucherForm,
} from './engagement.ts';

test('formatCountdown shows HH:MM:SS under 24 hours and days when longer', () => {
  const base = Date.parse('2026-12-25T12:00:00Z');
  const short = formatCountdown('2026-12-25T14:05:09Z', base);
  assert.equal(short.expired, false);
  assert.equal(short.label, '02:05:09');

  const multi = formatCountdown('2026-12-27T15:00:00Z', base);
  assert.equal(multi.days, 2);
  assert.equal(multi.hours, 3);
  assert.equal(multi.label, '2d 03:00:00');
});

test('formatCountdown marks expired timestamps safely', () => {
  const base = Date.parse('2026-12-25T12:00:00Z');
  assert.equal(formatCountdown('2026-12-25T11:59:59Z', base).expired, true);
  assert.equal(formatCountdown('not-a-date', base).expired, true);
});

test('normalizeUsPhone and isValidUsPhone handle standard US numbers', () => {
  assert.equal(normalizeUsPhone('4155550199'), '+1 (415) 555-0199');
  assert.equal(normalizeUsPhone('+1-415-555-0199'), '+1 (415) 555-0199');
  assert.equal(isValidUsPhone('(415) 555-0199'), true);
  assert.equal(isValidUsPhone('14155550199'), true);
  assert.equal(isValidUsPhone('12345'), false);
  assert.equal(isValidUsPhone('0155550199'), false);
});

test('isValidEmail and validateCustomerProfile catch invalid inputs', () => {
  assert.equal(isValidEmail('buyer@zkbs.example'), true);
  assert.equal(isValidEmail('bad-email'), false);

  const bad = validateCustomerProfile({
    name: '',
    email: 'invalid',
    phone: '999',
    bio: 'ok',
    gender: 'Prefer not to say',
    birthday: '',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.phone);

  const good = validateCustomerProfile({
    name: 'Alex Morgan',
    email: 'alex@example.com',
    phone: '(212) 555-0144',
    bio: 'Desk setup enthusiast in NYC.',
    gender: 'Female',
    birthday: '1994-05-12',
  });
  assert.equal(good.valid, true);
});

test('validateVoucherForm enforces clean uppercase-friendly codes and duration bounds', () => {
  const invalid = validateVoucherForm({
    code: 'a!',
    title: '',
    discountLabel: '',
    minSpend: 'Orders $50+',
    hoursValid: '0',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.code);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.discountLabel);
  assert.ok(invalid.errors.hoursValid);

  const valid = validateVoucherForm({
    code: 'winter25',
    title: 'Winter Bonus',
    discountLabel: '$25 Off',
    minSpend: 'Orders $100+',
    hoursValid: '48',
  });
  assert.equal(valid.valid, true);
});
