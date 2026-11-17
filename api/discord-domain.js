import { database } from '../server/visitorStore.js';
import { checkDiscordDomainBurst, RateLimitError } from '../server/rateLimit.js';
import { profileFromHost } from '../src/shared/profileHost.js';
import { discordCodeFromProfile } from '../src/shared/discordDomain.js';
import { addressOn, resolveSubdomain } from '../server/subdomains.js';

// GET https://name.user.pet/.well-known/discord (see vercel.json).
// Answers with the Discord code saved on that person's own published page,
// as plain text. The main site, reserved names, restricted pages and pages
// without a code get 404. There is no way to write a code here: it comes only
// from the owner's saved profile.
export default async function handler(request, response) {
  response.setHeader('Content-Type', 'text/plain; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  // Public text: the Domain page checks it from the main site.
  response.setHeader('Access-Control-Allow-Origin', '*');
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return response.status(405).send('Method not allowed.');
  }
  const host = String(request.headers['x-forwarded-host'] || request.headers.host || '').split(',')[0].trim();
  const username = profileFromHost(host);
  if (!username) return response.status(404).send('Not found.');
  try {
    checkDiscordDomainBurst(request);
    const db = database();
    const found = await resolveSubdomain(db, username);
    if (!found || !addressOn(found.profile.data())) return response.status(404).send('Not found.');
    const moderation = await db.collection('moderationProfiles').doc(found.username).get();
    if (moderation.exists && moderation.data()?.status === 'restricted') return response.status(404).send('Not found.');
    const code = discordCodeFromProfile(found.profile.data());
    if (!code) return response.status(404).send('Not found.');
    return response.status(200).send(code);
  } catch (error) {
    if (error instanceof RateLimitError) {
      response.setHeader('Retry-After', String(error.retryAfterSeconds));
      return response.status(429).send('Too many requests. Try again in a moment.');
    }
    console.error('Discord domain lookup failed', error?.message);
    return response.status(503).send('Try again in a moment.');
  }
}
