// Discord domain verification for name.user.pet.
// Discord's HTTPS check fetches https://<domain>/.well-known/discord and expects
// one line, "dh=" and a hex code, which Discord shows when you add the domain.
// Only the code saved on that person's own published page is ever served there.

const CODE = /^dh=[0-9a-f]{32,128}$/i;

// Accepts the code with or without "dh=" (people paste either); anything else is ''.
export function cleanDiscordCode(value) {
  const raw = String(value ?? '').trim().replace(/^["']|["']$/g, '');
  if (!raw) return '';
  const code = raw.toLowerCase().startsWith('dh=') ? `dh=${raw.slice(3)}` : `dh=${raw}`;
  return CODE.test(code) ? code : '';
}

// The code a published profile document carries, or '' (drafts never count).
export function discordCodeFromProfile(data) {
  if (!data || (data.status === 'draft' && !data.published)) return '';
  const published = data.published || data;
  const page = published.redesign || published;
  return cleanDiscordCode(page?.domain?.discord);
}
