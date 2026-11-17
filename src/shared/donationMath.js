// Fee maths for donations. Every amount is whole pence (GBP).
//
// Donations are not live. This powers the staff preview in Modview and is the
// starting point for the real thing, which will run on Stripe Connect with
// destination charges: the visitor pays through Stripe Checkout, Stripe moves
// the money to the member's connected account, and user.pet keeps an
// application fee that also covers Stripe's card fee (Stripe takes that fee
// from the platform on destination charges).

// Stripe's published UK card rates, checked 17 Nov 2026 (stripe.com/gb/pricing).
// Cards that need a currency conversion cost 2% more; we only take GBP.
export const CARD_RATES = {
  uk: { label: "UK card", percent: 1.5, fixed: 20 },
  eea: { label: "European card", percent: 2.5, fixed: 20 },
  international: { label: "Card from elsewhere", percent: 3.15, fixed: 20 },
};

// Stripe Connect costs when the platform sets the pricing (stripe.com/gb/connect/pricing):
// £2 for each member paid out in a month, plus 0.25% + 10p for each payout.
export const CONNECT_COSTS = { activeAccountMonthly: 200, payoutPercent: 0.25, payoutFixed: 10 };

// Stripe's fee for each dispute (chargeback) received.
export const DISPUTE_FEE = 2000;

// Suggested limits: a floor makes card testing pointless, a ceiling limits fraud exposure.
export const DONATION_LIMITS = { min: 200, max: 50000 };

const pence = (value, name) => {
  if (!Number.isInteger(value) || value < 0) throw new TypeError(`${name} must be a whole number of pence.`);
  return value;
};
const rateFor = (region) => CARD_RATES[region] || CARD_RATES.uk;

// Stripe's card fee for one charge.
export function cardFee(charge, region = "uk") {
  pence(charge, "Charge");
  const rate = rateFor(region);
  return Math.round((charge * rate.percent) / 100) + rate.fixed;
}

// What user.pet keeps from one charge, before Connect's monthly and payout costs.
export function platformCut(charge, percent) {
  pence(charge, "Charge");
  if (!(percent >= 0 && percent <= 20)) throw new RangeError("The platform cut must be between 0% and 20%.");
  return Math.round((charge * percent) / 100);
}

// One donation, start to finish. With coverFees the visitor pays a little more
// so the member receives the full amount they chose.
export function donationBreakdown({ amount, region = "uk", platformPercent = 5, coverFees = false }) {
  pence(amount, "Amount");
  const costs = (charge) => cardFee(charge, region) + platformCut(charge, platformPercent);
  let charge = amount;
  if (coverFees) {
    const rate = rateFor(region);
    charge = Math.max(amount, Math.ceil((amount + rate.fixed) / (1 - (rate.percent + platformPercent) / 100)));
    while (charge - costs(charge) < amount) charge += 1;
    while (charge - 1 >= amount && charge - 1 - costs(charge - 1) >= amount) charge -= 1;
  }
  const stripeFee = cardFee(charge, region);
  const ours = platformCut(charge, platformPercent);
  return {
    charge,
    stripeFee,
    platformCut: ours,
    // What the Checkout Session sends as payment_intent_data.application_fee_amount.
    applicationFee: stripeFee + ours,
    memberGets: charge - stripeFee - ours,
  };
}

// Connect's cost for one payout to a member's bank.
export function payoutCost(payout) {
  pence(payout, "Payout");
  return Math.round((payout * CONNECT_COSTS.payoutPercent) / 100) + CONNECT_COSTS.payoutFixed;
}

export function formatPounds(value) {
  const sign = value < 0 ? "−" : "";
  const abs = Math.abs(Math.round(value));
  return `${sign}£${Math.floor(abs / 100).toLocaleString("en-GB")}.${String(abs % 100).padStart(2, "0")}`;
}
