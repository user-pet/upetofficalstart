// Reads the public links from a Linktree page. Only linktr.ee is ever
// fetched, so this cannot be pointed at other hosts.
const NAME = /^[a-z0-9._-]{1,40}$/i;

export function linktreeName(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (NAME.test(raw.replace(/^@/, ''))) return raw.replace(/^@/, '').toLowerCase();
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!['linktr.ee', 'www.linktr.ee'].includes(url.hostname.toLowerCase())) return '';
    const name = url.pathname.split('/').filter(Boolean)[0] || '';
    return NAME.test(name) ? name.toLowerCase() : '';
  } catch {
    return '';
  }
}

const cleanUrl = (value) => {
  try {
    const url = new URL(String(value || ''));
    return ['https:', 'http:'].includes(url.protocol) ? url.toString().slice(0, 2048) : '';
  } catch {
    return '';
  }
};

// Pulls links out of the page's embedded data. Returns at most 40.
export function parseLinktree(html) {
  const match = String(html || '').match(/<script id="__NEXT_DATA__" type="application\/json"[^>]*>([\s\S]*?)<\/script>/);
  if (!match) return { links: [], avatar: '', bio: '' };
  let data;
  try { data = JSON.parse(match[1]); } catch { return { links: [], avatar: '', bio: '' }; }
  const props = data?.props?.pageProps || {};
  const account = props.account || {};
  const raw = Array.isArray(props.links) ? props.links : Array.isArray(account.links) ? account.links : [];
  const seen = new Set();
  const links = [];
  for (const item of raw) {
    const url = cleanUrl(item?.url);
    if (!url || seen.has(url) || item?.locked === true) continue;
    seen.add(url);
    links.push({ label: String(item?.title || '').replace(/[\u0000-\u001f]/g, '').slice(0, 80), url });
    if (links.length >= 40) break;
  }
  return {
    links,
    avatar: cleanUrl(account.profilePictureUrl),
    bio: String(account.description || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, 500),
  };
}

export async function fetchLinktree(name, { timeoutMs = 8000, maxBytes = 2_000_000 } = {}) {
  const response = await fetch(`https://linktr.ee/${encodeURIComponent(name)}`, {
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'user.pet link import', Accept: 'text/html' },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Linktree answered ${response.status}`);
  const text = await response.text();
  return parseLinktree(text.slice(0, maxBytes));
}
