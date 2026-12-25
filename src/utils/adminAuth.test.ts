import assert from 'node:assert/strict';
import test from 'node:test';
import { ADMIN_ROUTE_PATH, isAdminRoutePath, validateAdminPassword } from './adminAuth.ts';

test('isAdminRoutePath matches only the private admin route path', () => {
  assert.equal(isAdminRoutePath(ADMIN_ROUTE_PATH), true);
  assert.equal(isAdminRoutePath(`${ADMIN_ROUTE_PATH}/`), true);
  assert.equal(isAdminRoutePath('/'), false);
  assert.equal(isAdminRoutePath('/admin'), false);
  assert.equal(isAdminRoutePath('/earnings'), false);
});

test('validateAdminPassword requires at least 8 characters', () => {
  assert.equal(validateAdminPassword('short').valid, false);
  assert.equal(validateAdminPassword('   1234567   ').valid, false);
  assert.equal(validateAdminPassword('StrongPass!2026').valid, true);
});
