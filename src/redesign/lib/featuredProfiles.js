// Only the two approved public profiles. No listeners, directory scans or view events.
export const FEATURED_PROFILE_TTL_MS = 60_000;
export function createFeaturedProfileCache(loader, now = Date.now) {
  const cache = new Map();
  return username => {
    if (!['lamp', 'meow'].includes(username)) return Promise.reject(new Error('Profile is not featured.'));
    const current = cache.get(username);
    if (current && (current.pending || current.expiresAt > now())) return current.promise;
    const entry = { pending: true, expiresAt: 0 };
    entry.promise = Promise.resolve().then(() => loader(username)).then(profile => {
      if (!profile) throw new Error('This page is not available for live preview.');
      if (profile.entry?.mode === 'password') throw new Error('Open this profile on its own page.');
      entry.pending = false;
      entry.expiresAt = now() + FEATURED_PROFILE_TTL_MS;
      return profile;
    }).catch(error => { if (cache.get(username) === entry) cache.delete(username); throw error; });
    cache.set(username, entry);
    return entry.promise;
  };
}
export const getFeaturedProfile = createFeaturedProfileCache(async username => {
  const { getPublicRedesign } = await import('./firebaseStore');
  return getPublicRedesign(username);
});
