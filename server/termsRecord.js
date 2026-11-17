import { FieldValue } from 'firebase-admin/firestore';
import { TERMS_VERSION } from '../src/shared/terms.js';

// Records that an account accepted the current Terms (server-side only:
// termsAcceptances is closed to clients). Writes once per version, so repeat
// calls cost one read and never grow the history.
export async function recordTermsAcceptance(db, uid, email = '') {
  const ref = db.collection('termsAcceptances').doc(uid);
  const snapshot = await ref.get();
  if (snapshot.exists && snapshot.data()?.version === TERMS_VERSION) return;
  await ref.set({
    uid,
    email: String(email || '').toLowerCase(),
    version: TERMS_VERSION,
    acceptedAt: FieldValue.serverTimestamp(),
    history: FieldValue.arrayUnion(`${TERMS_VERSION}@${new Date().toISOString()}`),
  }, { merge: true });
}
