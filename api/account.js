import { database } from '../server/visitorStore.js';
import { bearerToken, verifyFirebaseIdentity } from '../server/firebaseAuth.js';
import { isFounderIdentity } from '../server/modviewPolicy.js';
import { RateLimitError, checkAccountLookupBurst } from '../server/rateLimit.js';

// Finds the signed-in member's account when their users/{uid} document is
// missing. One indexed query on the server replaces a client-side scan of the
// public directory. Founder status comes from signed token claims only.
const fail = (response, status, error) => response.status(status).json({ error });

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET') return fail(response, 405, 'Method not allowed.');
  let actor;
  try {
    actor = await verifyFirebaseIdentity(bearerToken(request));
  } catch {
    return fail(response, 401, 'Sign in required.');
  }
  try {
    checkAccountLookupBurst(request);
    const db = database();
    const email = String(actor.email || '').trim().toLowerCase();
    const founder = isFounderIdentity(actor);
    if (!founder) {
      const invite = email ? await db.collection('accessInvites').doc(email).get() : null;
      if (!invite?.exists || invite.data()?.active !== true || invite.data()?.role !== 'member') {
        return fail(response, 403, 'No active member invitation for this account.');
      }
    }
    const role = founder ? 'founder' : 'member';
    const account = await db.collection('users').doc(actor.uid).get();
    if (account.exists) {
      const data = account.data();
      return response.status(200).json({ account: { uid: actor.uid, username: data.username || '', email, role, createdAt: data.createdAt || null, usernameChangedAt: data.usernameChangedAt || 0 } });
    }
    const directory = await db.collection('directoryProfiles').where('ownerUid', '==', actor.uid).limit(1).get();
    if (!directory.empty) {
      const entry = directory.docs[0];
      return response.status(200).json({ account: { uid: actor.uid, username: entry.data().username || entry.id, email, role, createdAt: entry.data().updatedAt || null, usernameChangedAt: 0 } });
    }
    return response.status(200).json({ account: { uid: actor.uid, username: '', email, role } });
  } catch (error) {
    if (error instanceof RateLimitError) {
      response.setHeader('Retry-After', String(error.retryAfterSeconds));
      return fail(response, 429, error.message);
    }
    console.error('Account lookup failed', error?.code || error?.message);
    return fail(response, 500, 'Could not load account.');
  }
}
