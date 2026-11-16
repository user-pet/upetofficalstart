import test from 'node:test';
import assert from 'node:assert/strict';
import { isFirebaseFounder, readFirebaseClaims } from '../src/shared/firebaseClaims.js';

test('unverified Firebase founders are recognized from their signed token claims', async () => {
  const user = { uid: 'founder', email: 'ordinary@example.test', emailVerified: false, getIdTokenResult: async () => ({ claims: { founder: true } }) };
  assert.equal(isFirebaseFounder(user), false);
  await readFirebaseClaims(user);
  assert.equal(isFirebaseFounder(user), true);
});

test('email allowlists, profile roles and caller-provided claims do not grant founder access', async () => {
  const user = { uid: 'ordinary', email: 'lampjustlamp123@gmail.com', emailVerified: true, role: 'founder', claims: { founder: true }, getIdTokenResult: async () => ({ claims: {} }) };
  await readFirebaseClaims(user);
  assert.equal(isFirebaseFounder(user), false);
});

test('concurrent access checks share a token read and observe later claim revocation', async () => {
  let count = 0;
  let enabled = true;
  const user = { uid: 'shared', getIdTokenResult: async () => { count++; return { claims: { founder: enabled } }; } };
  await Promise.all([readFirebaseClaims(user), readFirebaseClaims(user)]);
  assert.equal(count, 1);
  assert.equal(isFirebaseFounder(user), true);
  enabled = false;
  await readFirebaseClaims(user);
  assert.equal(isFirebaseFounder(user), false);
});

test('failed token reads clear cached privileges and users do not share cached authority', async () => {
  let fail = false;
  const user = { uid: 'same-uid', getIdTokenResult: async () => { if (fail) throw new Error('offline'); return { claims: { role: 'founder' } }; } };
  await readFirebaseClaims(user);
  assert.equal(isFirebaseFounder(user), true);
  assert.equal(isFirebaseFounder({ uid: 'same-uid' }), false);
  fail = true;
  await assert.rejects(readFirebaseClaims(user), /offline/);
  assert.equal(isFirebaseFounder(user), false);
});
