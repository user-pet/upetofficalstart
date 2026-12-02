// Keep user-facing and trusted backend limits in one place.
export const RATE_LIMITS = Object.freeze({
  profileSaveDelayMs: 1400,
  profileViewWindowMs: 15 * 60 * 1000,
  pageEventDedupMs: 60 * 1000,
  featureEventDedupMs: 1000,
  usernameChangeWindowMs: 2 * 60 * 60 * 1000,
  imageUploads: { max: 10, windowMs: 10 * 60 * 1000 },
  audioUploads: { max: 3, windowMs: 10 * 60 * 1000 },
  publicAnalytics: { max: 600, windowMs: 60 * 1000 },
  publicProfileEvents: { max: 120, windowMs: 60 * 1000 },
  // Invite sign-up: per IP per server instance, and per email across instances.
  inviteSignupBurst: { max: 10, windowMs: 15 * 60 * 1000 },
  inviteSignupPerEmail: { max: 5, windowMs: 15 * 60 * 1000 },
  // Account lookup fallback: per IP per server instance.
  accountLookupBurst: { max: 30, windowMs: 5 * 60 * 1000 },
  // Linktree import: per IP per server instance.
  linkImportBurst: { max: 6, windowMs: 10 * 60 * 1000 },
  // Founder-made password reset links: per IP per server instance.
  resetLinkBurst: { max: 10, windowMs: 10 * 60 * 1000 },
  // Game search for Games & setup pages: per IP per server instance.
  gameSearchBurst: { max: 40, windowMs: 5 * 60 * 1000 },
  // name.user.pet/.well-known/discord, read when Discord (or the Domain page) checks a code.
  discordDomainBurst: { max: 30, windowMs: 60 * 1000 },
  // Terms checks and accepts: per IP per server instance.
  termsBurst: { max: 30, windowMs: 10 * 60 * 1000 },
  // Picture previews the CDN hasn't cached yet: per IP per server instance.
  mediaPreviewBurst: { max: 60, windowMs: 60 * 1000 },
  // Public reads the CDN didn't answer (link previews, view counts, top pages,
  // name.user.pet lookups): per IP per server instance.
  publicReadBurst: { max: 120, windowMs: 60 * 1000 },
  // Signed-in writes that aren't uploads (saved looks, own address): per IP per server instance.
  accountWriteBurst: { max: 30, windowMs: 10 * 60 * 1000 },
  // Donation checkouts and donate.user.pet sign-ins: per IP per server instance.
  donateBurst: { max: 20, windowMs: 60 * 1000 },
});
