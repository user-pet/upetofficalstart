import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_RATES, CONNECT_COSTS, DISPUTE_FEE, DONATION_LIMITS, cardFee, platformCut, donationBreakdown, payoutCost, formatPounds } from '../src/shared/donationMath.js';

test('card fees use Stripe UK rates', () => {
  assert.deepEqual(CARD_RATES.uk, { label: 'UK card', percent: 1.5, fixed: 20 });
  assert.equal(cardFee(1000, 'uk'), 35);
  assert.equal(cardFee(1000, 'eea'), 45);
  assert.equal(cardFee(1000, 'international'), 52);
  assert.equal(cardFee(1000, 'somewhere-else'), 35, 'unknown regions fall back to UK rates');
  assert.equal(DISPUTE_FEE, 2000);
});

test('a £10 donation without covering fees', () => {
  assert.deepEqual(donationBreakdown({ amount: 1000, region: 'uk', platformPercent: 5 }), {
    charge: 1000, stripeFee: 35, platformCut: 50, applicationFee: 85, memberGets: 915,
  });
});

test('covering fees gives the member exactly what the visitor chose', () => {
  const result = donationBreakdown({ amount: 1000, region: 'uk', platformPercent: 5, coverFees: true });
  assert.equal(result.charge, 1091);
  assert.equal(result.memberGets, 1000);
  assert.equal(result.applicationFee, result.stripeFee + result.platformCut);
  for (const region of Object.keys(CARD_RATES)) {
    for (const amount of [DONATION_LIMITS.min, 333, 999, 2500, 12345, DONATION_LIMITS.max]) {
      for (const platformPercent of [0, 2.5, 5, 10]) {
        const r = donationBreakdown({ amount, region, platformPercent, coverFees: true });
        assert.ok(r.memberGets >= amount, `${region} ${amount} ${platformPercent}%: member gets ${r.memberGets}`);
        const smaller = donationBreakdown({ amount: r.charge - 1, region, platformPercent });
        assert.ok(r.charge === amount || smaller.memberGets < amount, `${region} ${amount} ${platformPercent}%: ${r.charge} is the smallest charge that works`);
      }
    }
  }
});

test('with no platform cut, user.pet only recovers the card fee', () => {
  const r = donationBreakdown({ amount: 500, region: 'uk', platformPercent: 0 });
  assert.equal(r.platformCut, 0);
  assert.equal(r.applicationFee, r.stripeFee);
});

test('Connect payout costs and limits', () => {
  assert.deepEqual(CONNECT_COSTS, { activeAccountMonthly: 200, payoutPercent: 0.25, payoutFixed: 10 });
  assert.equal(payoutCost(10000), 35);
  assert.deepEqual(DONATION_LIMITS, { min: 200, max: 50000 });
});

test('bad input is refused', () => {
  assert.throws(() => donationBreakdown({ amount: 10.5 }), TypeError);
  assert.throws(() => donationBreakdown({ amount: -1 }), TypeError);
  assert.throws(() => platformCut(1000, 25), RangeError);
});

test('pounds are formatted for people', () => {
  assert.equal(formatPounds(1091), '£10.91');
  assert.equal(formatPounds(5), '£0.05');
  assert.equal(formatPounds(123456), '£1,234.56');
  assert.equal(formatPounds(-35), '−£0.35');
});
