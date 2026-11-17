// Builds the small HTML page link-preview bots read for user.pet/name (and
// user.pet/name/page), following the owner's Share settings.
import { isAllowedPreviewSource } from './mediaPreview.js';
import { profileFromHost } from '../src/shared/profileHost.js';
import { RESERVED_USERNAMES, USERNAME_PATTERN } from '../src/shared/username.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const httpsUrl = (value) => {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
};
const hex = (value) => (/^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value) : '');

// Who and what a bot is asking about. On name.user.pet the person comes from the
// host and the first part of the path is one of their pages; elsewhere
// (www.user.pet/name/page) both come from the path. `username` is '' for site
// addresses (explore, dashboard…), which get the site's own card.
export function previewTarget({ host, first = '', second = '' }) {
  const cleanHost = String(host || 'www.user.pet').split(',')[0].trim().toLowerCase();
  const origin = `https://${cleanHost}`;
  const hostUser = profileFromHost(cleanHost);
  const a = String(first || '').toLowerCase();
  const b = String(second || '').toLowerCase();
  const candidate = hostUser || a;
  const valid = USERNAME_PATTERN.test(candidate) && !RESERVED_USERNAMES.has(candidate);
  const page = hostUser ? a : b;
  return {
    origin,
    username: valid ? candidate : '',
    pageSlug: valid && /^[a-z0-9-]{1,24}$/.test(page) ? page : '',
    home: valid ? (hostUser ? origin : `${origin}/${candidate}`) : origin,
    fromHost: Boolean(valid && hostUser),
  };
}

// Reads the public fields from a published profile document, whichever
// shape it was saved in. Locked (password) pages show only the name.
export function previewFields(document = {}, username = '', pageSlug = '') {
  const published = document.published || document;
  const page = published.redesign || published;
  const share = page.share && typeof page.share === 'object' ? page.share : {};
  const locked = page?.entry?.mode === 'password' && Boolean(page?.entry?.passwordHash);
  const name = clean(page.displayName || published.displayName || username, 60) || username;
  const bio = locked ? '' : clean(page.bio || published.bio, 200);
  // Videos can't be a preview picture.
  const still = (slot) => {
    const media = page.media?.[slot];
    return media && media.type !== 'video' ? httpsUrl(media.src) : '';
  };
  const choice = ['avatar', 'banner', 'custom', 'none'].includes(share.image) ? share.image : 'avatar';
  const image = locked || choice === 'none' ? ''
    : choice === 'banner' ? still('banner')
      : choice === 'custom' ? httpsUrl(share.imageUrl)
        : still('avatar') || httpsUrl(published.avatarUrl);
  const caption = locked || share.caption === 'none' ? '' : share.caption === 'own' ? clean(share.captionText, 200) : bio;
  const extra = !locked && pageSlug ? (Array.isArray(page.pages) ? page.pages : []).find((item) => item?.slug === pageSlug) : null;
  return {
    name,
    bio,
    caption,
    searchDescription: locked ? '' : clean(share.searchDescription, 160) || bio,
    image,
    imageChoice: choice,
    blur: Boolean(share.blur),
    color: hex(share.color) || hex(page.card?.accent) || '#ff3d8b',
    searchable: share.searchable !== false,
    page: extra ? { slug: String(extra.slug), title: clean(extra.title, 60) } : null,
  };
}

// Our own uploads go through the resizer as JPEG (some apps can't show WebP),
// blurred when asked. A picture stored elsewhere can't be blurred, so it's
// left out rather than shown sharp.
export function previewImage(fields, origin, publicBaseUrl) {
  if (!fields.image) return '';
  if (isAllowedPreviewSource(fields.image, publicBaseUrl)) {
    return `${origin}/api/media-preview?url=${encodeURIComponent(fields.image)}&w=1200&format=jpeg${fields.blur ? '&blur=1' : ''}`;
  }
  return fields.blur ? '' : fields.image;
}

export function previewHtml({ username, origin, home, fields, publicBaseUrl }) {
  const base = home || (username ? `${origin}/${username}` : origin);
  const url = fields.page ? `${base}/${fields.page.slug}` : base;
  const title = username ? `${fields.page?.title ? `${fields.page.title} · ` : ''}${fields.name} (@${username}) · user.pet` : fields.name;
  const caption = fields.caption ?? fields.bio ?? '';
  const description = fields.searchDescription || fields.bio || `${fields.name}'s page on user.pet.`;
  const own = previewImage({ image: fields.image ?? fields.avatar ?? '', blur: fields.blur }, origin, publicBaseUrl);
  const image = own || (fields.imageChoice === 'none' ? '' : `${origin}/og-default.png`);
  const large = Boolean(image) && (!own || fields.imageChoice === 'banner' || fields.imageChoice === 'custom');
  const lines = [
    '<meta charset="utf-8">',
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    fields.searchable === false ? '<meta name="robots" content="noindex">' : '',
    `<meta name="theme-color" content="${escape(fields.color)}">`,
    `<link rel="canonical" href="${escape(url)}">`,
    '<meta property="og:type" content="profile">',
    '<meta property="og:site_name" content="user.pet">',
    `<meta property="og:url" content="${escape(url)}">`,
    `<meta property="og:title" content="${escape(title)}">`,
    caption ? `<meta property="og:description" content="${escape(caption)}">` : '',
    image ? `<meta property="og:image" content="${escape(image)}">` : '',
    `<meta name="twitter:card" content="${large ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${escape(title)}">`,
    caption ? `<meta name="twitter:description" content="${escape(caption)}">` : '',
    image ? `<meta name="twitter:image" content="${escape(image)}">` : '',
  ].filter(Boolean);
  return `<!doctype html>
<html lang="en"><head>
${lines.join('\n')}
</head><body><a href="${escape(url)}">${escape(title)}</a></body></html>`;
}
