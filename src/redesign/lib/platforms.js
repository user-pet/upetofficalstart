// Link platforms: the name, a brand colour that reads on dark cards, the web
// addresses we recognise, and where a username goes. Detection matches the
// link's host (so dropbox.com is not X and kickstarter.com is not Kick).
// Existing ids and colours are unchanged, so saved links look the same.

const P = (id, name, color, hosts, prefix = "") => ({ id, name, color, hosts, prefix });

export const PLATFORM_LIST = [
  P("instagram", "Instagram", "E4405F", ["instagram.com", "instagr.am"], "https://instagram.com/"),
  P("tiktok", "TikTok", "25F4EE", ["tiktok.com"], "https://tiktok.com/@"),
  P("youtube", "YouTube", "FF0000", ["youtube.com", "youtu.be"], "https://youtube.com/@"),
  P("x", "X", "FFFFFF", ["x.com", "twitter.com"], "https://x.com/"),
  P("discord", "Discord", "5865F2", ["discord.gg", "discord.com", "discordapp.com"], "https://discord.gg/"),
  P("spotify", "Spotify", "1DB954", ["spotify.com", "spotify.link"], "https://open.spotify.com/user/"),
  P("twitch", "Twitch", "9146FF", ["twitch.tv"], "https://twitch.tv/"),
  P("github", "GitHub", "FFFFFF", ["github.com"], "https://github.com/"),
  P("soundcloud", "SoundCloud", "FF5500", ["soundcloud.com"], "https://soundcloud.com/"),
  P("applemusic", "Apple Music", "FA243C", ["music.apple.com"]),
  P("threads", "Threads", "FFFFFF", ["threads.net", "threads.com"], "https://threads.net/@"),
  P("bluesky", "Bluesky", "1185FE", ["bsky.app"], "https://bsky.app/profile/"),
  P("snapchat", "Snapchat", "FFFC00", ["snapchat.com"], "https://snapchat.com/add/"),
  P("reddit", "Reddit", "FF4500", ["reddit.com", "redd.it"], "https://reddit.com/u/"),
  P("kick", "Kick", "53FC18", ["kick.com"], "https://kick.com/"),
  P("steam", "Steam", "66C0F4", ["steamcommunity.com", "steampowered.com"], "https://steamcommunity.com/id/"),
  P("roblox", "Roblox", "FFFFFF", ["roblox.com"]),
  P("namemc", "NameMC", "39A9DB", ["namemc.com"], "https://namemc.com/profile/"),
  P("osu", "osu!", "FF66AA", ["osu.ppy.sh"]),
  P("telegram", "Telegram", "26A5E4", ["t.me", "telegram.me"], "https://t.me/"),
  P("whatsapp", "WhatsApp", "25D366", ["wa.me", "whatsapp.com"]),
  P("facebook", "Facebook", "0866FF", ["facebook.com", "fb.com", "fb.me"], "https://facebook.com/"),
  P("pinterest", "Pinterest", "E60023", ["pinterest.com", "pin.it"], "https://pinterest.com/"),
  P("tumblr", "Tumblr", "FFFFFF", ["tumblr.com"]),
  P("mastodon", "Mastodon", "6364FF", ["mastodon.social", "mastodon.online", "mstdn.social"]),
  P("letterboxd", "Letterboxd", "FF8000", ["letterboxd.com", "boxd.it"], "https://letterboxd.com/"),
  P("myanimelist", "MyAnimeList", "4F74C8", ["myanimelist.net"], "https://myanimelist.net/profile/"),
  P("anilist", "AniList", "02A9FF", ["anilist.co"], "https://anilist.co/user/"),
  P("vimeo", "Vimeo", "1AB7EA", ["vimeo.com"], "https://vimeo.com/"),
  P("behance", "Behance", "1769FF", ["behance.net"], "https://behance.net/"),
  P("dribbble", "Dribbble", "EA4C89", ["dribbble.com"], "https://dribbble.com/"),
  P("artstation", "ArtStation", "13AFF0", ["artstation.com"], "https://artstation.com/"),
  P("deviantart", "DeviantArt", "05CC47", ["deviantart.com"], "https://deviantart.com/"),
  P("bandcamp", "Bandcamp", "629AA9", ["bandcamp.com"]),
  P("substack", "Substack", "FF6719", ["substack.com"]),
  P("medium", "Medium", "FFFFFF", ["medium.com"], "https://medium.com/@"),
  P("gitlab", "GitLab", "FC6D26", ["gitlab.com"], "https://gitlab.com/"),
  P("patreon", "Patreon", "F96854", ["patreon.com"], "https://patreon.com/"),
  P("kofi", "Ko-fi", "FF5E5B", ["ko-fi.com"], "https://ko-fi.com/"),
  P("cashapp", "Cash App", "00D632", ["cash.app"], "https://cash.app/$"),
  P("paypal", "PayPal", "009CDE", ["paypal.me", "paypal.com"], "https://paypal.me/"),
  P("carrd", "Carrd", "596CAF", ["carrd.co"]),
  P("linktree", "Linktree", "43E55E", ["linktr.ee"], "https://linktr.ee/"),
  P("website", "Website", "6CC4FF", []),
];

const byId = new Map(PLATFORM_LIST.map((platform) => [platform.id, platform]));
const WEBSITE = byId.get("website");

export const platformById = (id) => byId.get(id) || WEBSITE;
export const platformName = (id) => platformById(id).name;
export const platformColor = (id) => `#${platformById(id).color}`;

// A full https address for what someone typed or pasted, or "" if it isn't one.
export function normalizeLink(input) {
  const raw = String(input || "").trim();
  if (!raw || /\s/.test(raw)) return "";
  const withScheme = /^https?:\/\//i.test(raw) ? raw : /^[^/@]+\.[a-z]{2,}(?:[/?#:].*)?$/i.test(raw) ? `https://${raw}` : "";
  if (!withScheme) return "";
  try {
    const url = new URL(withScheme);
    if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".")) return "";
    return url.toString();
  } catch {
    return "";
  }
}

export function hostOf(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

// Which platform a link belongs to, by its host.
export function platformFor(url) {
  const host = hostOf(normalizeLink(url) || url);
  if (!host) return "website";
  const hit = PLATFORM_LIST.find((platform) => platform.hosts.some((h) => host === h || host.endsWith(`.${h}`)));
  return hit ? hit.id : "website";
}

// "@name" or "name" on a platform that has profile addresses.
export function profileLink(platformId, username) {
  const platform = byId.get(platformId);
  const name = String(username || "").trim().replace(/^@/, "").replace(/^\$/, "");
  if (!platform?.prefix || !/^[\w.\-]{1,60}$/.test(name)) return "";
  return `${platform.prefix}${name}`;
}

// A short, human version of an address for lists: host and path, no scheme.
export function displayUrl(url) {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/$/, "");
    return `${parsed.hostname.replace(/^www\./, "")}${path}`;
  } catch {
    return String(url || "");
  }
}
