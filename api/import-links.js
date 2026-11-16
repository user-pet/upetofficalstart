import { bearerToken, verifyFirebaseIdentity } from '../server/firebaseAuth.js';
import { RateLimitError, checkLinkImportBurst } from '../server/rateLimit.js';
import { fetchLinktree, linktreeName } from '../server/linkImport.js';

// Signed-in members paste their Linktree address and get its links back.
// Nothing is saved here; the editor adds them to the draft.
const fail = (response, status, error) => response.status(status).json({ error });

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') return fail(response, 405, 'Method not allowed.');
  try {
    await verifyFirebaseIdentity(bearerToken(request));
  } catch {
    return fail(response, 401, 'Sign in to import links.');
  }
  const body = typeof request.body === 'string' ? (() => { try { return JSON.parse(request.body); } catch { return {}; } })() : request.body || {};
  const name = linktreeName(body.url);
  if (!name) return fail(response, 400, 'Paste a Linktree address, like linktr.ee/yourname.');
  try {
    checkLinkImportBurst(request);
    const page = await fetchLinktree(name);
    if (!page) return fail(response, 404, `There's no Linktree page at linktr.ee/${name}.`);
    if (!page.links.length) return fail(response, 422, "That page has no public links we can read.");
    return response.status(200).json({ name, ...page });
  } catch (error) {
    if (error instanceof RateLimitError) {
      response.setHeader('Retry-After', String(error.retryAfterSeconds));
      return fail(response, 429, error.message);
    }
    console.error('Link import failed', error?.message);
    return fail(response, 502, "Linktree didn't answer. Try again in a minute.");
  }
}
