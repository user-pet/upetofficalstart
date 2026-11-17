import { topProfiles } from '../server/topProfiles.js';
import { remember } from '../server/memo.js';
import { RateLimitError, checkPublicReadBurst } from '../server/rateLimit.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  try {
    checkPublicReadBurst(req);
    const profiles = await remember('top-profiles', 'all', 60_000, topProfiles);
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=60');
    return res.status(200).json({ profiles });
  } catch (error) {
    res.setHeader('Cache-Control', 'no-store');
    if (error instanceof RateLimitError) {
      res.setHeader('Retry-After', String(error.retryAfterSeconds));
      return res.status(429).json({ error: error.message });
    }
    console.error('Top profiles request failed:', error);
    return res.status(503).json({ error: 'Top profiles are temporarily unavailable.' });
  }
}
