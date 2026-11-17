import { RESERVED_USERNAMES, USERNAME_PATTERN } from './username.js';

// name.user.pet shows the same page as user.pet/name. Sign-in and the
// dashboard stay on the main domain; a subdomain only ever renders a profile.
const ROOTS = ['user.pet', 'localhost'];

export function profileFromHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  const root = ROOTS.find((candidate) => host.endsWith(`.${candidate}`));
  if (!root) return '';
  const name = host.slice(0, -root.length - 1);
  // Hostnames cannot carry dots or underscores, so those names stay on user.pet/name.
  if (!/^[a-z0-9-]+$/.test(name) || !USERNAME_PATTERN.test(name) || RESERVED_USERNAMES.has(name)) return '';
  return name;
}

// The main site's address, for links that leave a profile subdomain.
export function mainSiteUrl(path = '/', location = typeof window !== 'undefined' ? window.location : null) {
  if (!location || !profileFromHost(location.hostname)) return path;
  const root = ROOTS.find((candidate) => location.hostname.endsWith(`.${candidate}`));
  return `${location.protocol}//${root}${location.port ? `:${location.port}` : ''}${path}`;
}

// The Help Centre's report form, prefilled for one page.
export function reportUrl(username, location = typeof window !== 'undefined' ? window.location : null) {
  const query = `?category=${encodeURIComponent('Safety/Abuse')}&about=${encodeURIComponent(username)}`;
  const host = location?.hostname || '';
  if (host === 'user.pet' || host.endsWith('.user.pet')) return `https://help.user.pet/tickets/new${query}`;
  return `/help-preview/tickets/new${query}`;
}

export function profileAddress(username, page = '') {
  return `user.pet/${username}${page ? `/${page}` : ''}`;
}
