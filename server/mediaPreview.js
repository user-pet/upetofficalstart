const blobHost = (hostname) => hostname.endsWith('.blob.vercel-storage.com');

export function allowedPreviewHosts(publicBaseUrl = process.env.R2_PUBLIC_BASE_URL) {
  const hosts = new Set();
  if (publicBaseUrl) {
    try { hosts.add(new URL(publicBaseUrl).hostname); } catch { /* Ignore an invalid optional R2 URL. */ }
  }
  return hosts;
}

export function isAllowedPreviewSource(value, publicBaseUrl) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' && (blobHost(url.hostname) || allowedPreviewHosts(publicBaseUrl).has(url.hostname));
  } catch {
    return false;
  }
}

export function previewWidth(value) {
  const width = Math.round(Number(value) || 640);
  return Math.min(1200, Math.max(160, width));
}

// blur=1 softens the picture; format=jpeg is for link previews.
export function previewOptions(query = {}) {
  const one = (value) => (Array.isArray(value) ? value[0] : value);
  return { blur: one(query.blur) === '1', format: one(query.format) === 'jpeg' ? 'jpeg' : 'webp' };
}

// cursor=N asks for a pointer: an N×N transparent PNG with the picture centred,
// which every browser accepts (they ignore cursor images over 128px).
export const CURSOR_SIZES = [24, 32, 48, 64];
export function cursorSize(query = {}) {
  const value = Number(Array.isArray(query.cursor) ? query.cursor[0] : query.cursor);
  return CURSOR_SIZES.includes(value) ? value : 0;
}
