import { rewrite } from '@vercel/functions';
import { profileFromHost } from './src/shared/profileHost.js';

// Link-preview bots asking for name.user.pet/ get that person's card. Static
// files are served before vercel.json rewrites, so the root of a subdomain
// needs this; deeper paths are handled by the rewrites in vercel.json.
export const config = { matcher: '/' };

const BOTS = /Discordbot|Twitterbot|facebookexternalhit|Facebot|Slackbot|TelegramBot|WhatsApp|LinkedInBot|Applebot|redditbot|Embedly|SkypeUriPreview|Pinterestbot|vkShare|bsky|Mastodon/;

export default function middleware(request) {
  if (!BOTS.test(request.headers.get('user-agent') || '')) return undefined;
  if (!profileFromHost(new URL(request.url).hostname)) return undefined;
  return rewrite(new URL('/api/profile-meta', request.url));
}
