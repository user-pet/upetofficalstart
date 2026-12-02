import { createHash, randomBytes } from 'node:crypto';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { database } from '../server/visitorStore.js';
import { bearerToken, verifyFirebaseIdentity } from '../server/firebaseAuth.js';
import { RateLimitError, checkAccountWriteBurst, checkDonateBurst, checkPublicReadBurst } from '../server/rateLimit.js';
import { PaypalError, captureGift, connectUrl, connectedAccount, createGiftOrder, paypalClientId, paypalConfigured, paypalEnv, readState, safeBack, signState } from '../server/paypal.js';
import { cleanSupporterMessage, cleanSupporterName, cleanSupporters, sanitizeDonate, validGift } from '../src/shared/donate.js';
import { USERNAME_PATTERN } from '../src/shared/username.js';

// Donations, all in one place:
//   GET  ?action=page&username=x   public summary for donate.user.pet/x
//   GET  ?action=status            (signed in) your PayPal link, totals, supporters
//   POST ?action=connect           (signed in) start "Connect PayPal"
//   POST ?action=disconnect        (signed in)
//   POST ?action=order             { username, amount } → PayPal order id
//   POST ?action=capture           { orderId, username, name, message, hideAmount }
//   POST ?action=handoff           (signed in) one-time code to sign in on donate.user.pet
//   POST ?action=redeem            { code } from donate.user.pet → sign-in token
//   GET  /api/paypal-callback      where PayPal sends people back (see paypal-callback.js)

const fail = (response, status, error) => response.status(status).json({ error });
const body = (request) => (typeof request.body === 'object' && request.body ? request.body : JSON.parse(request.body || '{}'));
const hash = (value) => createHash('sha256').update(String(value)).digest('hex');
const host = (request) => String(request.headers['x-forwarded-host'] || request.headers.host || '').split(',')[0].trim().toLowerCase();
export const callbackUri = (request) => `https://${host(request)}/api/paypal-callback`;

async function pageOf(db, username) {
  const name = String(username || '').toLowerCase();
  if (!USERNAME_PATTERN.test(name)) return null;
  const snapshot = await db.collection('profiles').doc(name).get();
  const data = snapshot.data();
  if (!data || data.status !== 'published') return null;
  return { username: name, uid: String(data.ownerUid || data.uid || ''), donate: sanitizeDonate(data.published?.redesign?.donate) };
}

async function connectionOf(db, uid) {
  if (!uid) return null;
  const data = (await db.collection('paypalConnections').doc(uid).get()).data();
  return data && data.env === paypalEnv() && (data.payerId || data.email) ? data : null;
}

async function signedIn(request) {
  try { return await verifyFirebaseIdentity(bearerToken(request)); }
  catch { return null; }
}

export async function finishConnect(request, response) {
  const state = readState(request.query?.state);
  const back = state?.back || '/';
  const go = (result) => response.redirect(302, `${back}${back.includes('?') ? '&' : '?'}paypal=${result}`);
  if (!state || !paypalConfigured()) return go('error');
  if (request.query?.error || !request.query?.code) return go('cancelled');
  try {
    const account = await connectedAccount({ code: String(request.query.code), redirectUri: callbackUri(request) });
    await database().collection('paypalConnections').doc(state.uid).set({ ...account, env: paypalEnv(), connectedAt: FieldValue.serverTimestamp() });
    return go('connected');
  } catch (error) {
    console.error('PayPal connect failed', error?.message);
    return go('error');
  }
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const action = String(request.query?.action || '');
  const db = database();
  try {
    if (request.method === 'GET' && action === 'page') {
      checkPublicReadBurst(request);
      const page = await pageOf(db, request.query?.username);
      if (!page) return fail(response, 404, 'Not found.');
      const [connection, totals] = await Promise.all([connectionOf(db, page.uid), db.collection('donationTotals').doc(page.uid || '-').get()]);
      const sums = totals.data() || {};
      response.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
      return response.status(200).json({
        connected: Boolean(connection && paypalConfigured()),
        clientId: connection && paypalConfigured() ? paypalClientId() : '',
        env: paypalEnv(),
        raised: Number(sums.totals?.[page.donate.currency] || 0),
        count: Number(sums.count || 0),
        supporters: page.donate.showSupporters ? cleanSupporters(sums.recent) : [],
      });
    }

    if (request.method === 'POST' && action === 'order') {
      checkDonateBurst(request);
      if (!paypalConfigured()) return fail(response, 503, 'PayPal isn’t set up here yet.');
      const { username, amount } = body(request);
      const page = await pageOf(db, username);
      if (!page || !page.donate.enabled) return fail(response, 404, 'This page isn’t taking donations.');
      if (!validGift(amount)) return fail(response, 400, 'Pick an amount between 1 and 10,000.');
      const connection = await connectionOf(db, page.uid);
      if (!connection) return fail(response, 409, 'This page hasn’t connected PayPal yet.');
      const id = await createGiftOrder({ connection, amount: Number(amount), currency: page.donate.currency, username: page.username });
      return response.status(200).json({ id });
    }

    if (request.method === 'POST' && action === 'capture') {
      checkDonateBurst(request);
      if (!paypalConfigured()) return fail(response, 503, 'PayPal isn’t set up here yet.');
      const input = body(request);
      const page = await pageOf(db, input.username);
      if (!page) return fail(response, 404, 'Not found.');
      const connection = await connectionOf(db, page.uid);
      if (!connection) return fail(response, 409, 'This page hasn’t connected PayPal yet.');
      const orderId = String(input.orderId || '');
      const gift = await captureGift({ orderId, connection });
      const supporter = {
        name: cleanSupporterName(input.name),
        message: page.donate.askMessage ? cleanSupporterMessage(input.message) : '',
        hideAmount: Boolean(input.hideAmount),
        amount: gift.amount,
        currency: gift.currency,
        at: Date.now(),
      };
      // One record per PayPal order, so a retried capture is never counted twice.
      await db.runTransaction(async (tx) => {
        const giftRef = db.collection('donations').doc(`paypal_${orderId}`);
        const totalsRef = db.collection('donationTotals').doc(page.uid);
        const [existing, totals] = await Promise.all([tx.get(giftRef), tx.get(totalsRef)]);
        if (existing.exists) return;
        const current = totals.data() || {};
        const sums = { ...(current.totals || {}) };
        sums[gift.currency] = Math.round(((Number(sums[gift.currency]) || 0) + gift.amount) * 100) / 100;
        tx.set(giftRef, { pageUid: page.uid, username: page.username, provider: 'paypal', env: paypalEnv(), status: gift.status, ...supporter, createdAt: FieldValue.serverTimestamp() });
        tx.set(totalsRef, { username: page.username, totals: sums, count: (Number(current.count) || 0) + 1, recent: [supporter, ...(current.recent || [])].slice(0, 20), updatedAt: FieldValue.serverTimestamp() });
      });
      return response.status(200).json({ ok: true, status: gift.status });
    }

    if (request.method === 'POST' && action === 'redeem') {
      checkDonateBurst(request);
      if (String(request.headers.origin || '') !== 'https://donate.user.pet') return fail(response, 403, 'Not allowed.');
      const code = String(body(request).code || '');
      if (!/^[A-Za-z0-9_-]{32}$/.test(code)) return fail(response, 400, 'That sign-in link has expired.');
      const ref = db.collection('authHandoffs').doc(hash(code));
      const uid = await db.runTransaction(async (tx) => {
        const snapshot = await tx.get(ref);
        if (!snapshot.exists) return '';
        tx.delete(ref);
        const data = snapshot.data();
        return data.expiresAt?.toMillis?.() > Date.now() ? String(data.uid || '') : '';
      });
      if (!uid) return fail(response, 400, 'That sign-in link has expired. Open Donations from your dashboard again.');
      return response.status(200).json({ token: await getAuth().createCustomToken(uid) });
    }

    // Everything below is for the signed-in owner.
    const identity = await signedIn(request);
    if (!identity) return fail(response, 401, 'Sign in first.');

    if (request.method === 'GET' && action === 'status') {
      const [connection, totals] = await Promise.all([connectionOf(db, identity.uid), db.collection('donationTotals').doc(identity.uid).get()]);
      const sums = totals.data() || {};
      return response.status(200).json({
        configured: paypalConfigured(),
        env: paypalEnv(),
        connected: connection ? { email: connection.email, name: connection.name || '', verified: Boolean(connection.verified) } : null,
        totals: sums.totals || {},
        count: Number(sums.count || 0),
        supporters: (sums.recent || []).slice(0, 20).map((entry) => ({ ...cleanSupporters([{ ...entry, hideAmount: false }])[0], hidden: Boolean(entry.hideAmount) })),
      });
    }

    checkAccountWriteBurst(request);
    if (request.method === 'POST' && action === 'connect') {
      if (!paypalConfigured()) return fail(response, 503, 'PayPal connect isn’t switched on yet.');
      const state = signState({ uid: identity.uid, back: safeBack(body(request).back) });
      return response.status(200).json({ url: connectUrl({ state, redirectUri: callbackUri(request) }) });
    }
    if (request.method === 'POST' && action === 'disconnect') {
      await db.collection('paypalConnections').doc(identity.uid).delete();
      return response.status(200).json({ ok: true });
    }
    if (request.method === 'POST' && action === 'handoff') {
      const code = randomBytes(24).toString('base64url');
      await db.collection('authHandoffs').doc(hash(code)).set({ uid: identity.uid, expiresAt: Timestamp.fromMillis(Date.now() + 60_000) });
      return response.status(200).json({ code });
    }
    return fail(response, 404, 'Not found.');
  } catch (error) {
    if (error instanceof RateLimitError) {
      response.setHeader('Retry-After', String(error.retryAfterSeconds));
      return fail(response, 429, error.message);
    }
    if (error instanceof PaypalError) return fail(response, 502, error.message);
    if (error instanceof SyntaxError) return fail(response, 400, 'Bad request.');
    console.error('Donate request failed', action, error?.message);
    return fail(response, 500, 'Something went wrong. Try again.');
  }
}
