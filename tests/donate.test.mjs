import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanPaypalName, donatePageUrl, donationsOpen, formatAmount, isDonateHost, paypalLink, sanitizeDonate, DONATE_DEFAULTS } from '../src/shared/donate.js';
import { readState, safeBack, signState } from '../server/paypal.js';
import { sanitizeRedesignProfile } from '../src/redesign/lib/profileModel.js';
import { profileFromHost } from '../src/shared/profileHost.js';

test('PayPal.me names: from a name or a pasted link, nothing else', () => {
  assert.equal(cleanPaypalName('lampy'), 'lampy');
  assert.equal(cleanPaypalName(' @Lampy99 '), 'Lampy99');
  assert.equal(cleanPaypalName('paypal.me/lampy'), 'lampy');
  assert.equal(cleanPaypalName('https://www.paypal.me/lampy/5GBP'), 'lampy');
  assert.equal(cleanPaypalName('https://www.paypal.com/paypalme/lampy?locale=en'), 'lampy');
  for (const bad of ['', 'lamp y', 'a'.repeat(21), 'lamp"><script>', 'javascript:alert(1)', 'https://evil.com/lampy', 'lamp/../x', 'paypal.me/']) {
    assert.equal(cleanPaypalName(bad), '', `rejects ${JSON.stringify(bad)}`);
  }
});

test('gift links go to PayPal.me only, with a sane amount', () => {
  assert.equal(paypalLink('lampy', 5, 'GBP'), 'https://paypal.me/lampy/5GBP');
  assert.equal(paypalLink('lampy', 2.5, 'USD'), 'https://paypal.me/lampy/2.5USD');
  assert.equal(paypalLink('lampy', 0, 'EUR'), 'https://paypal.me/lampy', 'no amount: visitor picks on PayPal');
  assert.equal(paypalLink('lampy', 99999999, 'GBP'), 'https://paypal.me/lampy/10000GBP', 'capped');
  assert.equal(paypalLink('lampy', 5, 'XYZ'), 'https://paypal.me/lampy/5GBP', 'unknown currency falls back');
  assert.equal(paypalLink('bad name', 5), '');
  assert.equal(formatAmount(5, 'GBP'), '£5');
  assert.equal(formatAmount(2.5, 'USD'), '$2.50');
});

test('settings are cleaned and default to off', () => {
  const d = sanitizeDonate(undefined);
  assert.equal(d.enabled, false);
  assert.equal(donationsOpen(d), false);
  assert.deepEqual(d.amounts, DONATE_DEFAULTS.amounts);
  const dirty = sanitizeDonate({
    enabled: true, paypal: 'paypal.me/lampy', currency: 'BTC', amounts: [5, 5, -1, 0, 'x', 20, 30, 40, 50],
    kind: 'shop', setupDone: 'yes', title: 'a'.repeat(200), look: { accent: 'red', cover: 'https://x.test/a.png' },
    button: { placement: 'nowhere', icon: '<svg>', radius: 900, color: '#ABCDEF' }, goal: { enabled: 1, target: -5, raised: 1e9 },
  });
  assert.equal(dirty.paypal, 'lampy');
  assert.equal(dirty.currency, 'GBP');
  assert.deepEqual(dirty.amounts, [5, 20, 30, 40]);
  assert.equal(dirty.title.length, 60);
  assert.equal(dirty.kind, 'support', 'unknown kinds fall back');
  assert.equal(dirty.setupDone, true);
  assert.equal(sanitizeDonate({ look: { cover: 'javascript:alert(1)' } }).look.cover, '');
  assert.equal(dirty.look.accent, '');
  assert.equal(dirty.look.cover, 'https://x.test/a.png');
  assert.equal(dirty.button.placement, 'card');
  assert.equal(dirty.button.icon, 'heart');
  assert.equal(dirty.button.radius, 40);
  assert.equal(dirty.button.color, '#abcdef');
  assert.equal(dirty.goal.target, 100);
  assert.equal(dirty.goal.raised, 10000);
  assert.equal(donationsOpen(dirty), true);
  assert.equal(sanitizeDonate({ kind: 'goal' }).kind, 'goal');
});

test('profiles carry donation settings through a save', () => {
  const profile = sanitizeRedesignProfile({ donate: { enabled: true, paypal: 'lampy', story: 'Saving for a mic' } }, 'lamp');
  assert.equal(profile.donate.paypal, 'lampy');
  assert.equal(profile.donate.story, 'Saving for a mic');
  assert.equal(sanitizeRedesignProfile({}, 'lamp').donate.enabled, false, 'older pages stay off');
});

test('donate.user.pet is its own host and never a profile', () => {
  assert.equal(isDonateHost('donate.user.pet'), true);
  assert.equal(isDonateHost('DONATE.user.pet.'), true);
  assert.equal(isDonateHost('donate.localhost:5173'), true);
  assert.equal(isDonateHost('user.pet'), false);
  assert.equal(isDonateHost('lamp.user.pet'), false);
  assert.equal(profileFromHost('donate.user.pet'), '', 'donate is a reserved name');
  assert.equal(donatePageUrl('Lamp', { hostname: 'user.pet' }), 'https://donate.user.pet/lamp');
  assert.equal(donatePageUrl('lamp', { hostname: 'lamp.user.pet' }), 'https://donate.user.pet/lamp');
  assert.equal(donatePageUrl('lamp', { hostname: 'upet-git-x.vercel.app' }), '/lamp/donate', 'previews stay on their own address');
});

test('nothing here handles money: no Stripe, no card fields', () => {
  for (const file of ['src/shared/donate.js', 'src/redesign/components/DonateView.jsx', 'src/redesign/pages/DonatePage.jsx', 'src/redesign/pages/dashboard/Donations.jsx', 'src/redesign/pages/donations/DonationsApp.jsx', 'src/redesign/pages/donations/DonateSetup.jsx', 'src/redesign/pages/donations/donationsKit.jsx', 'api/donate.js', 'server/paypal.js']) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /stripe|card ?number|cvc|cvv/i, file);
  }
});


test('PayPal connect: signed state, only our own paths back', () => {
  process.env.PAYPAL_CLIENT_SECRET = 'test-secret';
  const state = signState({ uid: 'u1', back: '/lamp/donations/paypal' });
  assert.deepEqual(readState(state), { uid: 'u1', back: '/lamp/donations/paypal' });
  const [payload, mac] = state.split('.');
  assert.equal(readState(payload + '.' + mac.slice(0, -2) + (mac.endsWith('AA') ? 'BB' : 'AA')), null, 'tampered');
  assert.equal(readState('nonsense'), null);
  for (const bad of ['https://evil.test/', '//evil.test', '/a/../b', '/a b', 'lamp', '/x?y=1']) assert.equal(safeBack(bad), '/', bad);
  assert.equal(safeBack('/lamp/donations'), '/lamp/donations');
});
