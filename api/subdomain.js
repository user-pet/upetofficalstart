import { FieldValue } from 'firebase-admin/firestore';
import { database } from '../server/visitorStore.js';
import { bearerToken, verifyFirebaseIdentity } from '../server/firebaseAuth.js';
import { resolveSubdomain, suggestAlias, validAlias } from '../server/subdomains.js';
import { remember } from '../server/memo.js';
import { RateLimitError, checkAccountWriteBurst, checkPublicReadBurst } from '../server/rateLimit.js';

const fail = (response, status, error) => response.status(status).json({ error });

// GET ?name=x-x            → which account x-x.user.pet belongs to (public)
// GET ?mine=1  (signed in) → your address and the suggestion for it
// POST { alias }           → turn on your own address (names with . or _)
// DELETE                   → turn it off again
export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const db = database();
  try {
    if (request.method === 'GET' && request.query?.name) {
      const name = String(request.query.name).toLowerCase();
      if (!validAlias(name)) return fail(response, 404, 'Not found.');
      checkPublicReadBurst(request);
      const username = await remember('subdomain', name, 60_000, async () => (await resolveSubdomain(db, name))?.username || '');
      if (!username) return fail(response, 404, 'Not found.');
      response.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      return response.status(200).json({ username });
    }
    let identity;
    try { identity = await verifyFirebaseIdentity(bearerToken(request)); }
    catch { return fail(response, 401, 'Sign in first.'); }
    const account = await db.collection('users').doc(identity.uid).get();
    const username = String(account.data()?.username || '');
    if (!username) return fail(response, 400, 'Claim a username first.');
    const mine = await db.collection('usernames').where('uid', '==', identity.uid).where('alias', '==', true).get();
    const current = mine.docs.map((entry) => entry.id)[0] || '';
    if (request.method === 'GET') return response.status(200).json({ username, alias: current, suggestion: suggestAlias(username) });
    checkAccountWriteBurst(request);
    if (request.method === 'DELETE') {
      const batch = db.batch();
      mine.docs.forEach((entry) => batch.delete(entry.ref));
      await batch.commit();
      return response.status(200).json({ alias: '' });
    }
    if (request.method !== 'POST') return fail(response, 405, 'Method not allowed.');
    if (!suggestAlias(username)) return fail(response, 400, `Your name already works as ${username}.user.pet.`);
    const body = typeof request.body === 'object' && request.body ? request.body : JSON.parse(request.body || '{}');
    const alias = String(body.alias || '').trim().toLowerCase();
    if (!validAlias(alias)) return fail(response, 400, 'Use 3–20 letters, numbers or hyphens, starting with a letter or number.');
    if (alias === current) return response.status(200).json({ alias });
    await db.runTransaction(async (transaction) => {
      const claimRef = db.collection('usernames').doc(alias);
      const [claim, profile] = await Promise.all([transaction.get(claimRef), transaction.get(db.collection('profiles').doc(alias))]);
      if (claim.exists || profile.exists) throw Object.assign(new Error(`${alias}.user.pet is taken. Try another.`), { status: 409 });
      mine.docs.forEach((entry) => transaction.delete(entry.ref));
      transaction.set(claimRef, { uid: identity.uid, username, alias: true, createdAt: FieldValue.serverTimestamp() });
    });
    return response.status(200).json({ alias });
  } catch (error) {
    if (error instanceof RateLimitError) {
      response.setHeader('Retry-After', String(error.retryAfterSeconds));
      return fail(response, 429, error.message);
    }
    if (error?.status === 409) return fail(response, 409, error.message);
    console.error('Subdomain request failed', error?.message);
    return fail(response, 500, 'Could not update your address. Try again.');
  }
}
