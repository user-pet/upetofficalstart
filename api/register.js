import { getAuth } from 'firebase-admin/auth';
import { database } from '../server/visitorStore.js';
import { RateLimitError, checkInviteSignupBurst, consumeInviteSignupQuota } from '../server/rateLimit.js';
import { inviteIsActive, normalizeInviteEmail, passwordProblem } from '../server/inviteSignup.js';
import { recordTermsAcceptance } from '../server/termsRecord.js';
import { TERMS_VERSION } from '../src/shared/terms.js';

// Creates a password account only for an email with an active member invite.
// The invite is checked here with the Admin SDK before any account exists.
const fail = (response, status, error) => response.status(status).json({ error });

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') return fail(response, 405, 'Method not allowed.');
  const body = typeof request.body === 'string' ? (() => { try { return JSON.parse(request.body); } catch { return {}; } })() : request.body || {};
  const email = normalizeInviteEmail(body.email);
  if (!email) return fail(response, 400, 'Enter a valid email address.');
  const problem = passwordProblem(body.password);
  if (problem) return fail(response, 400, problem);
  // Accepting the current Terms is part of signing up, not just a box in the browser.
  if (body.terms !== TERMS_VERSION) return fail(response, 400, 'Please accept the Terms of Service to create your account. If you just did, reload the page: they were updated.');
  try {
    checkInviteSignupBurst(request);
    await consumeInviteSignupQuota(email);
    const invite = await database().collection('accessInvites').doc(email).get();
    if (!invite.exists || !inviteIsActive(invite.data())) {
      return fail(response, 403, "This email doesn't have an active invite. Ask a founder to grant member access to exactly this address.");
    }
    let created;
    try {
      created = await getAuth().createUser({ email, password: String(body.password) });
    } catch (error) {
      if (error?.code === 'auth/email-already-exists') {
        return fail(response, 409, 'An account already exists for this email. Log in, or use "Forgot password?" to set a new password.');
      }
      throw error;
    }
    await recordTermsAcceptance(database(), created.uid, email).catch((error) => console.error('Terms record failed', error?.message));
    return response.status(201).json({ ok: true });
  } catch (error) {
    if (error instanceof RateLimitError) {
      response.setHeader('Retry-After', String(error.retryAfterSeconds));
      return fail(response, 429, error.message);
    }
    console.error('Invite sign-up failed', error?.code || error?.message);
    return fail(response, 500, 'Your account could not be created. Try again in a moment.');
  }
}
