// Builds the small HTML page link-preview bots read for user.pet/name.
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const httpsUrl = (value) => {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
};

// Reads the public fields from a published profile document, whichever
// shape it was saved in. Locked (password) pages show only the name.
export function previewFields(document = {}, username = '') {
  const published = document.published || document;
  const page = published.redesign || published;
  const locked = page?.entry?.mode === 'password' && Boolean(page?.entry?.passwordHash);
  const name = String(page.displayName || published.displayName || username).slice(0, 60);
  const bio = locked ? '' : String(page.bio || published.bio || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const avatar = locked ? '' : httpsUrl(page.media?.avatar?.src || published.avatarUrl);
  const color = /^#[0-9a-f]{6}$/i.test(page.card?.accent || '') ? page.card.accent : '#ff3d8b';
  return { name, bio, avatar, color };
}

export function previewHtml({ username, origin, fields }) {
  const url = `${origin}/${username}`;
  const title = `${fields.name} (@${username}) · user.pet`;
  const description = fields.bio || `${fields.name}'s page on user.pet.`;
  const image = fields.avatar || `${origin}/og-default.png`;
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta name="theme-color" content="${escape(fields.color)}">
<link rel="canonical" href="${escape(url)}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="user.pet">
<meta property="og:url" content="${escape(url)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:image" content="${escape(image)}">
<meta name="twitter:card" content="${fields.avatar ? 'summary' : 'summary_large_image'}">
<meta name="twitter:title" content="${escape(title)}">
<meta name="twitter:description" content="${escape(description)}">
<meta name="twitter:image" content="${escape(image)}">
</head><body><a href="${escape(url)}">${escape(title)}</a></body></html>`;
}
