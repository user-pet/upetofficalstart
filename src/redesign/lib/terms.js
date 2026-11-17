import { auth } from '../../shared/firebase.js';
import { TERMS_VERSION } from '../../shared/terms.js';

// Which Terms version an account accepted: asked of the server, remembered in
// this browser so the popup doesn't flash on every visit.
const key = (uid) => `upet_terms_${uid}`;
const remember = (uid) => { try { localStorage.setItem(key(uid), TERMS_VERSION); } catch { /* private mode */ } };
export const acceptedHere = (uid) => { try { return localStorage.getItem(key(uid)) === TERMS_VERSION; } catch { return false; } };

async function call(method, body) {
  const token = await auth?.currentUser?.getIdToken?.();
  if (!token) return null; // local dev: this browser is the record
  const response = await fetch('/api/terms', { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Could not reach user.pet. Try again.');
  return result;
}

export async function hasAccepted(uid) {
  if (!uid) return true;
  if (acceptedHere(uid)) return true;
  const result = await call('GET');
  if (result?.accepted === TERMS_VERSION) { remember(uid); return true; }
  return false;
}

export async function acceptTerms(uid) {
  await call('POST', { version: TERMS_VERSION });
  remember(uid);
}
