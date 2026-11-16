import test from 'node:test';
import assert from 'node:assert/strict';
import { inviteIsActive, normalizeInviteEmail, passwordProblem } from '../server/inviteSignup.js';

test('invite emails are trimmed and lowercased to match the invite key', () => {
  assert.equal(normalizeInviteEmail('  Onion@OnionMail.org '), 'onion@onionmail.org');
  assert.equal(normalizeInviteEmail('not-an-email'), '');
});

test('only active member invites allow sign-up', () => {
  assert.equal(inviteIsActive({ active: true, role: 'member' }), true);
  assert.equal(inviteIsActive({ active: false, role: 'member' }), false);
  assert.equal(inviteIsActive({ active: true, role: 'staff' }), false);
  assert.equal(inviteIsActive(undefined), false);
});

test('passwords need at least eight characters', () => {
  assert.match(passwordProblem('short'), /at least 8/);
  assert.equal(passwordProblem('long enough'), '');
});
