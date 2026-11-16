import { hasTrustedRole } from './authClaims.js';

// Firebase User instances obtain these values from signed ID tokens, never from
// profile documents, email allowlists, localStorage, or a caller's role field.
const claimsByUser = new WeakMap();
const pendingReads = new WeakMap();

export function cachedFirebaseClaims(user) {
  return user?.uid ? claimsByUser.get(user) || {} : {};
}

export function isFirebaseFounder(user) {
  return hasTrustedRole({ uid: user?.uid, claims: cachedFirebaseClaims(user) }, 'founder');
}

export async function readFirebaseClaims(user) {
  if (!user?.uid || typeof user.getIdTokenResult !== 'function') return {};
  if (pendingReads.has(user)) return pendingReads.get(user);
  const request = Promise.resolve().then(() => user.getIdTokenResult()).then((token) => {
    const claims = token.claims || {};
    claimsByUser.set(user, claims);
    return claims;
  }).catch((error) => {
    claimsByUser.delete(user);
    throw error;
  }).finally(() => pendingReads.delete(user));
  pendingReads.set(user, request);
  return request;
}
