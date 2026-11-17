import { searchGames, cleanQuery } from '../server/gameSearch.js';
import { checkGameSearchBurst, RateLimitError } from '../server/rateLimit.js';

// GET /api/games-search?q=elden — covers for Games & setup pages.
export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed.' });
  }
  const query = cleanQuery(request.query?.q);
  if (query.length < 2) return response.status(400).json({ error: 'Type at least two letters.' });
  try {
    checkGameSearchBurst(request);
    const games = await searchGames(query);
    // The same search gives the same games for a day; edge caches share the answer.
    response.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    return response.status(200).json({ games });
  } catch (error) {
    if (error instanceof RateLimitError) {
      response.setHeader('Retry-After', String(error.retryAfterSeconds));
      return response.status(429).json({ error: 'Too many searches. Wait a moment and try again.' });
    }
    console.error('Game search failed:', error?.message || error);
    return response.status(502).json({ error: "Game search isn't answering right now. You can still add a game yourself." });
  }
}
