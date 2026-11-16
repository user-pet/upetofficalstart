// Check or grant the founder claim on a real Firebase account.
//   node scripts/founder-claim.mjs <email>          shows the account's claims
//   node scripts/founder-claim.mjs <email> --grant   adds founder: true (keeps other claims)
// Needs FIREBASE_SERVICE_ACCOUNT_JSON in the environment. The person must sign
// out and in again (or wait up to an hour) for a new claim to reach their browser.
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const [email, flag] = process.argv.slice(2);
if (!email || !email.includes('@')) {
  console.error('Usage: node scripts/founder-claim.mjs <email> [--grant]');
  process.exit(1);
}
const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if (!raw) {
  console.error('FIREBASE_SERVICE_ACCOUNT_JSON is not set.');
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(raw)) });
const auth = getAuth();
try {
  const user = await auth.getUserByEmail(email.trim().toLowerCase());
  const claims = user.customClaims || {};
  console.log(`account ${user.uid}  verified=${user.emailVerified}  claims=${JSON.stringify(claims)}`);
  if (flag === '--grant') {
    if (claims.founder === true) console.log('Already a founder. Nothing changed.');
    else {
      await auth.setCustomUserClaims(user.uid, { ...claims, founder: true });
      console.log('Founder claim added.');
    }
  }
} catch (error) {
  console.error(error?.code === 'auth/user-not-found' ? 'No account with that email yet. Run this again after they sign up.' : error?.message);
  process.exit(1);
}
