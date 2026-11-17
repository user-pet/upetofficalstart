import { database } from '../server/visitorStore.js';
import { previewFields, previewHtml, previewTarget } from '../server/profileMeta.js';

// Matches the site's own tags in index.html.
const SITE = { name: 'user.pet', bio: 'user.pet is a link-in-bio page you can make entirely your own: your look, your links, your music, your entry screen.', caption: 'A link-in-bio page you can make entirely your own.', image: '', color: '#ff3d8b' };

// Only link-preview bots are routed here (see vercel.json), so each shared
// link shows the person's own name, text and picture, as they set them in
// Share. Cached for 10 minutes at the edge, so a popular link costs one read,
// not one per preview.
export default async function handler(request, response) {
  const target = previewTarget({
    host: request.headers['x-forwarded-host'] || request.headers.host,
    // first/second come from vercel.json; username/page from older links.
    first: request.query?.first ?? request.query?.username,
    second: request.query?.second ?? request.query?.page,
  });
  const { origin, username, pageSlug, home } = target;
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Site addresses (home, explore, dashboard…) get the site's own card.
  if (!username) {
    response.setHeader('Cache-Control', 'public, s-maxage=3600');
    return response.status(200).send(previewHtml({ username: '', origin, fields: SITE }));
  }
  try {
    const snapshot = await database().collection('profiles').doc(username).get();
    const data = snapshot.exists ? snapshot.data() : null;
    if (!data || (data.status === 'draft' && !data.published)) {
      response.setHeader('Cache-Control', 'public, s-maxage=600');
      return response.status(404).send(previewHtml({ username, origin, home, fields: { name: `user.pet/${username}`, bio: 'This name is free. It could be yours.', caption: 'This name is free. It could be yours.', image: '', color: '#ff3d8b' } }));
    }
    response.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    return response.status(200).send(previewHtml({ username, origin, home, fields: previewFields(data, username, pageSlug) }));
  } catch (error) {
    console.error('Profile preview failed', error?.message);
    response.setHeader('Cache-Control', 'no-store');
    return response.status(200).send(previewHtml({ username, origin, home, fields: { name: username, bio: '', caption: '', image: '', color: '#ff3d8b' } }));
  }
}
