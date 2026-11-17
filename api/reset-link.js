import { getAuth } from 'firebase-admin/auth';
import { Timestamp } from 'firebase-admin/firestore';
import { database } from '../server/visitorStore.js';
import { bearerToken, verifyFirebaseIdentity } from '../server/firebaseAuth.js';
import { isFounderIdentity } from '../server/modviewPolicy.js';
import { RateLimitError, checkResetLinkBurst } from '../server/rateLimit.js';
import { normalizeInviteEmail } from '../server/inviteSignup.js';

// Founders make a one-time password reset link for someone who can't get the
// email, and pass it on themselves after checking who they are. The link only
// lets the holder choose a new password; it never reveals the old one.
// Every link made is written to moderationAudit.
const fail = (response, status, error) => response.status(status).json({ error });

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') return fail(response, 405, 'Method not allowed.');
  let actor;
  try {
    actor = await verifyFirebaseIdentity(bearerToken(request));
  } catch {
    return fail(response, 401, 'Sign in first.');
  }
  if (!isFounderIdentity(actor)) return fail(response, 403, 'Only founders can do this.');
  const body = typeof request.body === 'string' ? (() => { try { return JSON.parse(request.body); } catch { return {}; } })() : request.body || {};
  const email = normalizeInviteEmail(body.email);
  if (!email) return fail(response, 400, 'Enter a valid email address.');
  try {
    checkResetLinkBurst(request);
    const auth = getAuth();
    try {
      await auth.getUserByEmail(email);
    } catch (error) {
      if (error?.code === 'auth/user-not-found') return fail(response, 404, 'There is no account with that email.');
      throw error;
    }
    const link = await auth.generatePasswordResetLink(email, { url: 'https://user.pet/login?reset=done' });
    await database().collection('moderationAudit').add({ actorUid: actor.uid, actorEmail: actor.email || '', action: 'password_reset_link_made', target: email, detail: {}, at: Timestamp.now() });
    return response.status(200).json({ link });
  } catch (error) {
    if (error instanceof RateLimitError) {
      response.setHeader('Retry-After', String(error.retryAfterSeconds));
      return fail(response, 429, error.message);
    }
    console.error('Reset link failed', error?.code || error?.message);
    return fail(response, 500, 'The link could not be made. Try again.');
  }
}
