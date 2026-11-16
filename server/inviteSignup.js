// Rules for creating an account from a member invite. Pure, so it can be tested.
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export function normalizeInviteEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : '';
}

export function passwordProblem(value) {
  const password = String(value || '');
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  return '';
}

export function inviteIsActive(data) {
  return Boolean(data && data.active === true && data.role === 'member');
}
