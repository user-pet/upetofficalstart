// Donations: a page at donate.user.pet/name, a button on the profile, and a
// donations dashboard at donate.user.pet/name/donations. Money goes from the
// visitor straight to the owner's PayPal. user.pet never sees card details and
// never holds money.

export const DONATE_CURRENCIES = Object.freeze({ GBP: '£', USD: '$', EUR: '€', CAD: 'CA$', AUD: 'A$' });
export const DONATE_ICONS = ['heart', 'coffee', 'gift', 'sparkles', 'none'];
export const DONATE_BUTTON_STYLES = ['solid', 'soft', 'outline'];
export const DONATE_BUTTON_SIZES = ['sm', 'md', 'lg'];
export const DONATE_PLACEMENTS = ['card', 'corner'];
export const MAX_AMOUNT = 10000;
// What the page is for: support for you and what you make, one thing you're
// saving for (with a goal), or a simple tip jar.
export const DONATE_KINDS = ['support', 'goal', 'tips'];
export const MAX_NAME = 40;
export const MAX_MESSAGE = 280;

export const DONATE_DEFAULTS = Object.freeze({
  enabled: false,
  // Set once the owner finishes the setup steps.
  setupDone: false,
  kind: 'support',
  // A PayPal.me name, used only when no PayPal account is connected.
  paypal: '',
  currency: 'GBP',
  amounts: [3, 5, 10],
  customAmount: true,
  title: 'Support me',
  story: '',
  thanks: 'Thank you! It means a lot.',
  askMessage: true,
  showSupporters: true,
  goal: { enabled: false, label: '', target: 100, raised: 0 },
  // One card, drawn in the profile's own colours, picture and background.
  look: { cover: '', accent: '' },
  button: {
    show: true, label: 'Support me', icon: 'heart', style: 'solid', size: 'md',
    placement: 'card', color: '', textColor: '', radius: 12, fullWidth: false,
  },
});

const clamp = (value, min, max, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};
const text = (value, max) => String(value ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f‪-‮⁦-⁩]/g, '').slice(0, max);
const line = (value, max) => text(value, max).replace(/\n/g, ' ');
const oneOf = (value, options, fallback) => (options.includes(value) ? value : fallback);
const hex = (value, fallback) => (/^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value).toLowerCase() : fallback);
const imageUrl = (value) => {
  const url = String(value || '').trim();
  if (!url) return '';
  if (url.startsWith('/') && !url.startsWith('//')) return url.slice(0, 2048);
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString().slice(0, 2048) : '';
  } catch {
    return '';
  }
};

// A PayPal.me name from whatever was pasted: "name", "@name",
// "paypal.me/name" or "https://www.paypal.com/paypalme/name/5".
export function cleanPaypalName(value) {
  let name = String(value || '').trim();
  const match = name.match(/^(?:https?:\/\/)?(?:www\.)?(?:paypal\.me|paypal\.com\/paypalme)\/([^/?#\s]+)/i);
  if (match) name = match[1];
  name = name.replace(/^@/, '');
  return /^[a-z0-9]{1,20}$/i.test(name) ? name : '';
}

// Money: 1 to 10,000, to the penny.
export const cleanAmount = (value) => Math.round(clamp(value, 0, MAX_AMOUNT, 0) * 100) / 100;
export const validGift = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 1 && n <= MAX_AMOUNT && Math.round(n * 100) === n * 100;
};

// What a supporter types: their name and a note, plain text only.
export const cleanSupporterName = (value) => line(value, MAX_NAME).trim();
export const cleanSupporterMessage = (value) => text(value, MAX_MESSAGE).trim();

export function sanitizeDonate(source) {
  const d = source && typeof source === 'object' && !Array.isArray(source) ? source : {};
  const f = DONATE_DEFAULTS;
  const look = d.look && typeof d.look === 'object' ? d.look : {};
  const button = d.button && typeof d.button === 'object' ? d.button : {};
  const goal = d.goal && typeof d.goal === 'object' ? d.goal : {};
  const amounts = (Array.isArray(d.amounts) ? d.amounts : f.amounts).map(cleanAmount).filter((n) => n >= 1);
  return {
    enabled: Boolean(d.enabled),
    setupDone: Boolean(d.setupDone),
    kind: oneOf(d.kind, DONATE_KINDS, f.kind),
    paypal: cleanPaypalName(d.paypal),
    currency: oneOf(d.currency, Object.keys(DONATE_CURRENCIES), f.currency),
    amounts: [...new Set(amounts)].slice(0, 4),
    customAmount: d.customAmount !== false,
    title: line(d.title ?? f.title, 60),
    story: text(d.story, 1000),
    thanks: line(d.thanks ?? f.thanks, 200),
    askMessage: d.askMessage !== false,
    showSupporters: d.showSupporters !== false,
    goal: {
      enabled: Boolean(goal.enabled),
      label: line(goal.label, 60),
      target: cleanAmount(goal.target) || f.goal.target,
      raised: cleanAmount(goal.raised),
    },
    look: { cover: imageUrl(look.cover), accent: hex(look.accent, '') },
    button: {
      show: button.show !== false,
      // Kept as typed (spaces, even empty) so the box edits normally; the button
      // falls back to the default label when it's blank.
      label: line(button.label ?? f.button.label, 32),
      icon: oneOf(button.icon, DONATE_ICONS, f.button.icon),
      style: oneOf(button.style, DONATE_BUTTON_STYLES, f.button.style),
      size: oneOf(button.size, DONATE_BUTTON_SIZES, f.button.size),
      placement: oneOf(button.placement, DONATE_PLACEMENTS, f.button.placement),
      color: hex(button.color, ''),
      textColor: hex(button.textColor, ''),
      radius: clamp(button.radius, 0, 40, f.button.radius),
      fullWidth: Boolean(button.fullWidth),
    },
  };
}

// Switched on by the owner. Whether gifts can actually go through depends on
// a connected PayPal account (checked on our server) or a PayPal.me name.
export const donationsOpen = (donate) => Boolean(donate?.enabled);

// The PayPal.me address for one gift (the fallback when nothing's connected).
export function paypalLink(name, value, currency = 'GBP') {
  const clean = cleanPaypalName(name);
  if (!clean) return '';
  const n = cleanAmount(value);
  const code = DONATE_CURRENCIES[currency] ? currency : 'GBP';
  return `https://paypal.me/${clean}${n >= 1 ? `/${n}${code}` : ''}`;
}

export function formatAmount(value, currency = 'GBP') {
  const n = cleanAmount(value);
  const symbol = DONATE_CURRENCIES[currency] || '';
  return `${symbol}${Number.isInteger(n) ? n.toLocaleString('en-GB') : n.toFixed(2)}`;
}

// donate.user.pet (and donate.localhost while developing).
export function isDonateHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  return host === 'donate.user.pet' || host === 'donate.localhost';
}

const onUserPet = (location) => {
  const host = String(location?.hostname || '').toLowerCase();
  return host === 'user.pet' || host.endsWith('.user.pet');
};

// Where a profile's donate button goes. On the real site that's
// donate.user.pet/name; anywhere else (previews, localhost) it's /name/donate.
export function donatePageUrl(username, location = typeof window !== 'undefined' ? window.location : null) {
  const name = encodeURIComponent(String(username || '').toLowerCase());
  return onUserPet(location) ? `https://donate.user.pet/${name}` : `/${name}/donate`;
}

// The donations dashboard: donate.user.pet/name/donations, or /name/donations.
export function donationsDashboardPath(username) {
  return `/${encodeURIComponent(String(username || '').toLowerCase())}/donations`;
}

export function donateAddress(username) {
  return `donate.user.pet/${String(username || '').toLowerCase()}`;
}

// The public summary our server keeps for each page.
export function cleanSupporters(list) {
  return (Array.isArray(list) ? list : []).slice(0, 20).map((entry) => ({
    name: cleanSupporterName(entry?.name) || 'Someone',
    message: cleanSupporterMessage(entry?.message),
    amount: entry?.hideAmount ? 0 : cleanAmount(entry?.amount),
    currency: Object.keys(DONATE_CURRENCIES).includes(entry?.currency) ? entry.currency : '',
    at: Number(entry?.at) || 0,
  }));
}
