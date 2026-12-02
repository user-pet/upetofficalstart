// Donations: a page at donate.user.pet/name, plus a button on the profile.
// Money goes from the visitor straight to the owner's PayPal (PayPal.me).
// user.pet never sees card details and never holds money.

export const DONATE_CURRENCIES = Object.freeze({ GBP: '£', USD: '$', EUR: '€', CAD: 'CA$', AUD: 'A$' });
export const DONATE_LAYOUTS = ['card', 'banner', 'split', 'minimal'];
export const DONATE_ICONS = ['heart', 'coffee', 'gift', 'sparkles', 'none'];
export const DONATE_BUTTON_STYLES = ['solid', 'soft', 'outline'];
export const DONATE_BUTTON_SIZES = ['sm', 'md', 'lg'];
export const DONATE_PLACEMENTS = ['card', 'corner'];
export const MAX_AMOUNT = 10000;

export const DONATE_DEFAULTS = Object.freeze({
  enabled: false,
  paypal: '',
  currency: 'GBP',
  amounts: [3, 5, 10],
  customAmount: true,
  title: 'Support me',
  story: '',
  thanks: 'Thank you! It means a lot.',
  payLabel: 'Donate with PayPal',
  showAvatar: true,
  showProfileLink: true,
  goal: { enabled: false, label: '', target: 100, raised: 0 },
  look: {
    layout: 'card', background: 'profile', bgColor: '#111014', bgImage: '', cover: '',
    accent: '', textColor: '#ffffff', cardColor: '#141218', cardAlpha: 0.85, radius: 20, font: '',
  },
  button: {
    show: true, label: 'Support me', icon: 'heart', style: 'solid', size: 'md',
    placement: 'card', color: '', textColor: '', radius: 12, fullWidth: false,
  },
});

const clamp = (value, min, max, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};
const text = (value, max) => String(value ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').slice(0, max);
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

const amount = (value) => Math.round(clamp(value, 0, MAX_AMOUNT, 0) * 100) / 100;

export function sanitizeDonate(source) {
  const d = source && typeof source === 'object' && !Array.isArray(source) ? source : {};
  const f = DONATE_DEFAULTS;
  const look = d.look && typeof d.look === 'object' ? d.look : {};
  const button = d.button && typeof d.button === 'object' ? d.button : {};
  const goal = d.goal && typeof d.goal === 'object' ? d.goal : {};
  const amounts = (Array.isArray(d.amounts) ? d.amounts : f.amounts).map(amount).filter((n) => n >= 1);
  return {
    enabled: Boolean(d.enabled),
    paypal: cleanPaypalName(d.paypal),
    currency: oneOf(d.currency, Object.keys(DONATE_CURRENCIES), f.currency),
    amounts: [...new Set(amounts)].slice(0, 4),
    customAmount: d.customAmount !== false,
    title: line(d.title ?? f.title, 60),
    story: text(d.story, 1000),
    thanks: line(d.thanks ?? f.thanks, 200),
    payLabel: line(d.payLabel, 32).trim() || f.payLabel,
    showAvatar: d.showAvatar !== false,
    showProfileLink: d.showProfileLink !== false,
    goal: {
      enabled: Boolean(goal.enabled),
      label: line(goal.label, 60),
      target: amount(goal.target) || f.goal.target,
      raised: amount(goal.raised),
    },
    look: {
      layout: oneOf(look.layout, DONATE_LAYOUTS, f.look.layout),
      background: oneOf(look.background, ['profile', 'own'], f.look.background),
      bgColor: hex(look.bgColor, f.look.bgColor),
      bgImage: imageUrl(look.bgImage),
      cover: imageUrl(look.cover),
      accent: hex(look.accent, ''),
      textColor: hex(look.textColor, f.look.textColor),
      cardColor: hex(look.cardColor, f.look.cardColor),
      cardAlpha: clamp(look.cardAlpha, 0, 1, f.look.cardAlpha),
      radius: clamp(look.radius, 0, 40, f.look.radius),
      font: line(look.font, 32),
    },
    button: {
      show: button.show !== false,
      label: line(button.label, 32).trim() || f.button.label,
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

// Whether visitors can donate: switched on and a PayPal name set.
export const donationsOpen = (donate) => Boolean(donate?.enabled && cleanPaypalName(donate.paypal));

// The PayPal.me address for one gift. PayPal asks the visitor to sign in
// (or pay as a guest) and sends the money to the owner directly.
export function paypalLink(name, value, currency = 'GBP') {
  const clean = cleanPaypalName(name);
  if (!clean) return '';
  const n = amount(value);
  const code = DONATE_CURRENCIES[currency] ? currency : 'GBP';
  return `https://paypal.me/${clean}${n >= 1 ? `/${n}${code}` : ''}`;
}

export function formatAmount(value, currency = 'GBP') {
  const n = amount(value);
  const symbol = DONATE_CURRENCIES[currency] || '';
  return `${symbol}${Number.isInteger(n) ? n : n.toFixed(2)}`;
}

// donate.user.pet (and donate.localhost while developing).
export function isDonateHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  return host === 'donate.user.pet' || host === 'donate.localhost';
}

// Where a profile's donate button goes. On the real site that's
// donate.user.pet/name; anywhere else (previews, localhost) it's /name/donate.
export function donatePageUrl(username, location = typeof window !== 'undefined' ? window.location : null) {
  const name = encodeURIComponent(String(username || '').toLowerCase());
  const host = String(location?.hostname || '').toLowerCase();
  if (host === 'user.pet' || host.endsWith('.user.pet')) return `https://donate.user.pet/${name}`;
  return `/${name}/donate`;
}

export function donateAddress(username) {
  return `donate.user.pet/${String(username || '').toLowerCase()}`;
}
