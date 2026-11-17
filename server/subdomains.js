// name.user.pet for every account. Names with dots or underscores can't be
// hostnames, so their owners can turn on a hyphen version (x_x → x-x.user.pet).
// That address is claimed in `usernames` like a name (alias: true), so nobody
// can register it, and only the server writes it.
import { profileFromHost } from '../src/shared/profileHost.js';

// The suggested address for a name, or '' when the name already works as one.
export function suggestAlias(username) {
  const name = String(username || '').toLowerCase();
  if (profileFromHost(`${name}.user.pet`) === name) return '';
  return name.replace(/[._]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 20);
}

// A valid address of its own: works as a hostname, isn't reserved.
export const validAlias = (alias) => Boolean(alias) && profileFromHost(`${alias}.user.pet`) === alias;

// The account behind name.user.pet: the name itself, or the account that turned
// the address on. Also says whether the owner switched their address off.
export async function resolveSubdomain(db, name) {
  const profile = await db.collection('profiles').doc(name).get();
  if (profile.exists) return { username: name, profile };
  const claim = await db.collection('usernames').doc(name).get();
  const data = claim.exists ? claim.data() : null;
  if (!data?.alias || !data.username || !data.uid) return null;
  const target = await db.collection('profiles').doc(String(data.username)).get();
  if (!target.exists || (target.data().ownerUid || target.data().uid) !== data.uid) return null;
  return { username: String(data.username), profile: target, alias: name };
}

// Owners can switch their address off; it then answers like an unknown name.
export function addressOn(profileData) {
  const page = (profileData?.published || profileData || {}).redesign || profileData?.published || profileData || {};
  return page?.domain?.subdomain !== false;
}
