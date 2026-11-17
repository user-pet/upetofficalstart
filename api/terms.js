import { database } from '../server/visitorStore.js';
import { bearerToken, verifyFirebaseIdentity } from '../server/firebaseAuth.js';
import { RateLimitError, checkTermsBurst } from '../server/rateLimit.js';
import { recordTermsAcceptance } from '../server/termsRecord.js';
import { TERMS_VERSION } from '../src/shared/terms.js';

// GET  → the Terms version this account last accepted
// POST → accept the current version (recorded with the time, server-side only)
export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'POST'].includes(request.method)) {
    response.setHeader('Allow', 'GET, POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  }
  let identity;
  try { identity = await verifyFirebaseIdentity(bearerToken(request)); }
  catch { return response.status(401).json({ error: 'Sign in first.' }); }
  try {
    checkTermsBurst(request);
    const db = database();
    if (request.method === 'GET') {
      const snapshot = await db.collection('termsAcceptances').doc(identity.uid).get();
      return response.status(200).json({ accepted: snapshot.exists ? String(snapshot.data()?.version || '') : '', current: TERMS_VERSION });
    }
    let body = request.body;
    if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch { body = {}; } }
    if (body?.version !== TERMS_VERSION) return response.status(409).json({ error: 'These terms have changed. Reload the page to read the latest version.', current: TERMS_VERSION });
    await recordTermsAcceptance(db, identity.uid, identity.email);
    return response.status(200).json({ accepted: TERMS_VERSION });
  } catch (error) {
    if (error instanceof RateLimitError) {
      response.setHeader('Retry-After', String(error.retryAfterSeconds));
      return response.status(429).json({ error: error.message });
    }
    console.error('Terms request failed', error?.message);
    return response.status(500).json({ error: 'Could not save that. Try again.' });
  }
}
