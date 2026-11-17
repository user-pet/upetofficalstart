import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestAlias, validAlias, addressOn, resolveSubdomain } from '../server/subdomains.js';

test('names that can\'t be an address get a hyphen version', () => {
  assert.equal(suggestAlias('lamp'), '', 'lamp already works as lamp.user.pet');
  assert.equal(suggestAlias('x_x'), 'x-x');
  assert.equal(suggestAlias('mika.art'), 'mika-art');
  assert.equal(suggestAlias('a__b..c'), 'a-b-c');
  assert.equal(validAlias('x-x'), true);
  for (const bad of ['www', 'help', 'x_x', 'ab', '-abc', 'a'.repeat(21), '']) assert.equal(validAlias(bad), false, bad);
});

test('an owner can switch their address off', () => {
  assert.equal(addressOn({ published: { redesign: { domain: { subdomain: false } } } }), false);
  assert.equal(addressOn({ published: { redesign: {} } }), true, 'on unless switched off');
});

// A tiny stand-in for Firestore.
const fakeDb = (docs) => ({ collection: (c) => ({ doc: (id) => ({ get: async () => ({ exists: Boolean(docs[`${c}/${id}`]), data: () => docs[`${c}/${id}`] }) }) }) });

test('x-x.user.pet finds the account that turned it on, and only that one', async () => {
  const db = fakeDb({ 'usernames/x-x': { uid: 'U1', username: 'x_x', alias: true }, 'profiles/x_x': { ownerUid: 'U1' }, 'profiles/lamp': { ownerUid: 'U2' }, 'usernames/stale': { uid: 'U9', username: 'x_x', alias: true } });
  assert.equal((await resolveSubdomain(db, 'lamp')).username, 'lamp');
  assert.equal((await resolveSubdomain(db, 'x-x')).username, 'x_x');
  assert.equal(await resolveSubdomain(db, 'stale'), null, 'a claim by someone else is ignored');
  assert.equal(await resolveSubdomain(db, 'nobody'), null);
});
