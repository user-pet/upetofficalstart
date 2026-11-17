// Game search for Games & setup pages, from Steam's public store search (no key).
// Games that aren't on Steam (Valorant, League, Fortnite...) are added by hand
// with the owner's own picture. Covers stay on Steam's image servers.

const STEAM_SEARCH = 'https://store.steampowered.com/api/storesearch/';
const STEAM_CDN = 'https://cdn.cloudflare.steamstatic.com/steam/apps';

export const cleanQuery = (value) => String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);

// Steam's answer, cut down to what a page needs. Covers: the tall library art
// first, then the wide header, then the small capsule Steam returned (newer
// games keep their art under a hashed path that only the capsule URL knows).
export function mapSteamResults(data) {
  const items = Array.isArray(data?.items) ? data.items : [];
  return items
    .filter((item) => item?.type === 'app' && Number.isInteger(item.id) && typeof item.name === 'string' && item.name.trim())
    .slice(0, 12)
    .map((item) => ({
      id: `steam-${item.id}`,
      title: item.name.trim().slice(0, 80),
      src: `${STEAM_CDN}/${item.id}/library_600x900.jpg`,
      wide: `${STEAM_CDN}/${item.id}/header.jpg`,
      thumb: /^https:\/\/[a-z0-9.-]+\.steamstatic\.com\//.test(String(item.tiny_image || '')) ? String(item.tiny_image) : '',
      url: `https://store.steampowered.com/app/${item.id}`,
    }));
}

export async function searchGames(query, fetcher = fetch) {
  const term = cleanQuery(query);
  if (term.length < 2) return [];
  const url = `${STEAM_SEARCH}?term=${encodeURIComponent(term)}&l=english&cc=GB`;
  const response = await fetcher(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error(`Steam answered ${response.status}`);
  return mapSteamResults(await response.json());
}
