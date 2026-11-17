import { database } from '../server/visitorStore.js';
import { previewFields, previewHtml } from '../server/profileMeta.js';
import { RESERVED_USERNAMES, USERNAME_PATTERN } from '../src/shared/username.js';

// Only link-preview bots are routed here (see vercel.json), so each shared
// link shows the person's own name, bio and picture. Cached for 10 minutes
// at the edge, so a popular link costs one read, not one per preview.
export default async function handler(request, response) {
  const username = String(request.query?.username || '').toLowerCase();
  const origin = `https://${String(request.headers['x-forwarded-host'] || request.headers.host || 'user.pet').split(',')[0].trim()}`;
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (!USERNAME_PATTERN.test(username) || RESERVED_USERNAMES.has(username)) {
    response.setHeader('Cache-Control', 'public, s-maxage=3600');
    return response.status(404).send(previewHtml({ username: '', origin, fields: { name: 'user.pet', bio: 'A link-in-bio page that looks like you.', avatar: '', color: '#ff3d8b' } }));
  }
  try {
    const snapshot = await database().collection('profiles').doc(username).get();
    const data = snapshot.exists ? snapshot.data() : null;
    if (!data || (data.status === 'draft' && !data.published)) {
      response.setHeader('Cache-Control', 'public, s-maxage=600');
      return response.status(404).send(previewHtml({ username, origin, fields: { name: `user.pet/${username}`, bio: 'This name is free. It could be yours.', avatar: '', color: '#ff3d8b' } }));
    }
    response.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    return response.status(200).send(previewHtml({ username, origin, fields: previewFields(data, username) }));
  } catch (error) {
    console.error('Profile preview failed', error?.message);
    response.setHeader('Cache-Control', 'no-store');
    return response.status(200).send(previewHtml({ username, origin, fields: { name: username, bio: '', avatar: '', color: '#ff3d8b' } }));
  }
}
