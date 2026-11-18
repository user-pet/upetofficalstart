import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BADGE_ORDER, REFERRAL_BADGES, REFERRAL_STEPS, applyProfileGrants, orderBadges, topReferralOnly } from '../src/redesign/lib/profileGrants.js';
import { sanitizeRedesignProfile } from '../src/redesign/lib/profileModel.js';
import { GRANTABLE_BADGES } from '../server/modviewPolicy.js';

test('six referral tiers: 15 invites, then 20 more each time', () => {
  assert.equal(REFERRAL_BADGES.length, 6);
  assert.deepEqual(REFERRAL_STEPS, [15, 35, 55, 75, 95, 115]);
  for (const id of REFERRAL_BADGES) {
    assert.ok(BADGE_ORDER.includes(id), `${id} is official`);
    assert.ok(GRANTABLE_BADGES.includes(id), `${id} can be granted in Modview`);
  }
});

test('a profile only shows the highest referral tier', () => {
  assert.deepEqual(topReferralOnly(['staff', 'invite1', 'invite3', 'invite2']), ['staff', 'invite3']);
  assert.deepEqual(topReferralOnly(['staff', 'og']), ['staff', 'og']);
  const granted = applyProfileGrants(sanitizeRedesignProfile({}, 'someone'), ['invite2', 'invite5', 'og']);
  assert.deepEqual(granted.badges.filter((id) => REFERRAL_BADGES.includes(id)), ['invite5']);
  assert.ok(granted.shownBadges.includes('invite5') && !granted.shownBadges.includes('invite2'));
  assert.deepEqual(orderBadges(['invite1', 'invite6']), ['invite6']);
});

test('nobody gets referral tiers without a grant, founders included', () => {
  for (const name of ['lamp', 'dome', 'someone']) {
    const profile = sanitizeRedesignProfile({ badges: REFERRAL_BADGES, shownBadges: REFERRAL_BADGES }, name);
    assert.deepEqual(profile.badges.filter((id) => REFERRAL_BADGES.includes(id)), [], name);
  }
});

test('every referral badge has a name, artwork and the right invite count', async () => {
  const catalog = readFileSync(new URL('../src/redesign/lib/catalog.js', import.meta.url), 'utf8');
  const art = readFileSync(new URL('../src/redesign/components/BadgeArt.jsx', import.meta.url), 'utf8');
  REFERRAL_BADGES.forEach((id, index) => {
    const row = catalog.match(new RegExp(`\\{ id: "${id}"[^}]*\\}`));
    assert.ok(row, `${id} is in the catalog`);
    assert.match(row[0], new RegExp(`Invited ${REFERRAL_STEPS[index]} people`), `${id} says ${REFERRAL_STEPS[index]}`);
    assert.match(art, new RegExp(`\\n  ${id}: \\[`), `${id} has a look`);
    assert.match(art, new RegExp(`\\n  ${id}: \\(`), `${id} has a symbol`);
  });
});
