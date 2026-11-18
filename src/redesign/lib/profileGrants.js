// Referral badges evolve: each tier replaces the one before it, so a profile
// only ever shows the highest tier someone holds. Invites needed for each tier.
export const REFERRAL_BADGES = ['invite1', 'invite2', 'invite3', 'invite4', 'invite5', 'invite6'];
export const REFERRAL_STEPS = [15, 35, 55, 75, 95, 115];
export const BADGE_ORDER = ['founder', 'staff', 'verified', 'premium', 'og', 'booster', ...REFERRAL_BADGES, 'bughunter', 'donor', 'seller'];

export const topReferralOnly = (items = []) => {
  const top = REFERRAL_BADGES.filter((id) => items.includes(id)).pop();
  return top ? items.filter((id) => !REFERRAL_BADGES.includes(id) || id === top) : items;
};
// `owner` is retained only as a legacy identifier so old documents cannot turn
// it into a custom badge. Founder is the single ownership badge.
export const OFFICIAL_BADGES = new Set([...BADGE_ORDER, 'owner']);

export const orderBadges = (items = [], preferred = []) => {
  const values = new Set(items.filter((id) => id !== 'owner'));
  const chosen = [];
  for (const id of preferred) {
    if (values.has(id) && !chosen.includes(id)) chosen.push(id);
  }
  return topReferralOnly([
    ...chosen,
    ...BADGE_ORDER.filter((id) => values.has(id) && !chosen.includes(id)),
    ...[...values].filter((id) => !OFFICIAL_BADGES.has(id) && !chosen.includes(id)),
  ]);
};

export function applyProfileGrants(profile, granted = []) {
  const trusted = (Array.isArray(granted) ? granted : []).filter((id) => BADGE_ORDER.includes(id));
  const badges = orderBadges([...(profile.badges || []), ...trusted], profile.badgeOrder);
  const hasVisibilityPreferences = Array.isArray(profile.hiddenBadges);
  const hiddenBadges = hasVisibilityPreferences
    ? [...new Set(profile.hiddenBadges.filter((id) => badges.includes(id)))]
    : undefined;
  const shownBadges = hasVisibilityPreferences
    ? badges.filter((id) => !hiddenBadges.includes(id))
    : orderBadges([...(profile.shownBadges || []), ...trusted], profile.badgeOrder).filter((id) => badges.includes(id));
  return { ...profile, badges, shownBadges, badgeOrder: badges, ...(hasVisibilityPreferences ? { hiddenBadges } : {}) };
}
