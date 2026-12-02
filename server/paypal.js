import { createHmac, timingSafeEqual } from 'node:crypto';

// PayPal REST: "Log in with PayPal" to connect a creator's account, and
// Orders v2 with the creator as payee, so gifts go straight to them. We never
// see card details (PayPal's own buttons and card fields collect them) and
// never hold money (we take no fee, so no partner onboarding is needed).

export const paypalEnv = () => (process.env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox');
export const paypalConfigured = () => Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
export const paypalClientId = () => process.env.PAYPAL_CLIENT_ID || '';
const apiBase = () => (paypalEnv() === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');
const webBase = () => (paypalEnv() === 'live' ? 'https://www.paypal.com' : 'https://www.sandbox.paypal.com');
const basic = () => `Basic ${Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64')}`;

export class PaypalError extends Error {}

async function paypalFetch(path, init = {}) {
  const response = await fetch(`${apiBase()}${path}`, { ...init, signal: AbortSignal.timeout(15_000) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error('PayPal request failed', path.split('?')[0], response.status, body?.name || body?.error || '', String(body?.error_description || body?.message || '').slice(0, 200));
    throw new PaypalError(body?.name === 'UNPROCESSABLE_ENTITY' ? 'PayPal turned that payment down.' : 'PayPal is not answering right now. Try again.');
  }
  return body;
}

let appToken = { value: '', until: 0 };
async function appAccessToken() {
  if (appToken.value && Date.now() < appToken.until) return appToken.value;
  const body = await paypalFetch('/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: basic(), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  appToken = { value: body.access_token, until: Date.now() + Math.max(60, Number(body.expires_in || 0) - 120) * 1000 };
  return appToken.value;
}

// --- Connect (Log in with PayPal) -------------------------------------------

const stateKey = () => `upet-paypal-state:${process.env.PAYPAL_CLIENT_SECRET || ''}`;
const sign = (text) => createHmac('sha256', stateKey()).update(text).digest('base64url');

// A short-lived, signed note of who started connecting and where to return.
export function signState({ uid, back }, at = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ uid, back, exp: at + 10 * 60 * 1000 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function readState(state, at = Date.now()) {
  const [payload, mac] = String(state || '').split('.');
  if (!payload || !mac) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data?.uid || Number(data.exp) < at) return null;
    return { uid: String(data.uid), back: safeBack(data.back) };
  } catch {
    return null;
  }
}

// Only ever return to a path on our own site.
export const safeBack = (value) => {
  const path = String(value || '');
  return /^\/[a-z0-9][a-z0-9._/-]{0,120}$/i.test(path) && !path.includes('//') && !path.includes('..') ? path : '/';
};

export function connectUrl({ state, redirectUri }) {
  const params = new URLSearchParams({
    flowEntry: 'static',
    client_id: process.env.PAYPAL_CLIENT_ID,
    response_type: 'code',
    scope: 'openid email https://uri.paypal.com/services/paypalattributes',
    redirect_uri: redirectUri,
    state,
  });
  return `${webBase()}/connect/?${params}`;
}

// Swap the code PayPal sent back for the account's details.
export async function connectedAccount({ code, redirectUri }) {
  const token = await paypalFetch('/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: basic(), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri }).toString(),
  });
  const ask = (schema) => paypalFetch(`/v1/identity/oauth2/userinfo?schema=${schema}`, {
    headers: { Authorization: `Bearer ${token.access_token}`, Accept: 'application/json' },
  });
  // PayPal's own format first; some apps only answer the plain OpenID one.
  let info;
  try {
    info = await ask('paypalv1.1');
  } catch {
    console.error('PayPal userinfo: retrying with openid; granted scopes:', String(token.scope || '').slice(0, 300));
    info = await ask('openid');
  }
  const email = (info.emails || []).find((entry) => entry.primary)?.value || info.emails?.[0]?.value || info.email || '';
  const payerId = String(info.payer_id || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 20);
  if (!payerId && !email) throw new PaypalError('PayPal did not share your account details. Try again.');
  return { payerId, email: String(email).toLowerCase(), verified: info.verified_account === true || info.verified_account === 'true', name: String(info.name || '').slice(0, 80) };
}

// --- Gifts ------------------------------------------------------------------

const payeeOf = (connection) => (connection.payerId ? { merchant_id: connection.payerId } : { email_address: connection.email });

export async function createGiftOrder({ connection, amount, currency, username }) {
  const token = await appAccessToken();
  const order = await paypalFetch('/v2/checkout/orders', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [{
        amount: { currency_code: currency, value: amount.toFixed(2) },
        payee: payeeOf(connection),
        description: `Gift to @${username} on user.pet`.slice(0, 127),
        custom_id: `upet:${username}`.slice(0, 127),
      }],
      application_context: { brand_name: 'user.pet', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' },
    }),
  });
  return String(order.id || '');
}

const samePayee = (payee = {}, connection) =>
  (connection.payerId && payee.merchant_id === connection.payerId)
  || (connection.email && String(payee.email_address || '').toLowerCase() === connection.email);

// Check the order is a gift to this creator, then take the payment.
export async function captureGift({ orderId, connection }) {
  if (!/^[A-Z0-9]{8,40}$/.test(String(orderId || ''))) throw new PaypalError('That payment could not be found.');
  const token = await appAccessToken();
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const order = await paypalFetch(`/v2/checkout/orders/${orderId}`, { headers });
  const unit = order.purchase_units?.[0] || {};
  if (!samePayee(unit.payee, connection)) throw new PaypalError('That payment was not for this page.');
  const done = order.status === 'COMPLETED' ? order : await paypalFetch(`/v2/checkout/orders/${orderId}/capture`, { method: 'POST', headers, body: '{}' });
  const capture = done.purchase_units?.[0]?.payments?.captures?.[0];
  if (!capture || !['COMPLETED', 'PENDING'].includes(capture.status)) throw new PaypalError('PayPal did not finish that payment.');
  return {
    status: capture.status === 'COMPLETED' ? 'completed' : 'pending',
    amount: Number(capture.amount?.value || 0),
    currency: String(capture.amount?.currency_code || ''),
  };
}
