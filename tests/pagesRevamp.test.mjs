import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanQuery, mapSteamResults, searchGames } from '../server/gameSearch.js';
import { checkGameSearchBurst, RateLimitError } from '../server/rateLimit.js';
import { RATE_LIMITS } from '../src/shared/rateLimits.js';
import { sanitizeRedesignProfile } from '../src/redesign/lib/profileModel.js';
import { PAGE_STYLE_DEFAULTS } from '../src/redesign/lib/effectRegistry.js';
import { isAnimated, prepareImage } from '../src/data/imagePrep.js';

const steamAnswer = {
  total: 4,
  items: [
    { type: 'app', id: 1245620, name: 'ELDEN RING', tiny_image: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/capsule_231x87.jpg' },
    { type: 'sub', id: 99, name: 'A bundle' },
    { type: 'app', id: 7, name: '  ', tiny_image: '' },
    { type: 'app', id: 367520, name: 'Hollow Knight', tiny_image: 'https://evil.example.com/x.jpg' },
  ],
};

test('game search keeps games only, with covers on Steam\'s own servers', () => {
  const games = mapSteamResults(steamAnswer);
  assert.deepEqual(games.map((game) => game.title), ['ELDEN RING', 'Hollow Knight']);
  assert.equal(games[0].id, 'steam-1245620');
  assert.equal(games[0].src, 'https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/library_600x900.jpg');
  assert.equal(games[0].wide, 'https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/header.jpg');
  assert.match(games[0].thumb, /^https:\/\/shared\.akamai\.steamstatic\.com\//);
  assert.equal(games[1].thumb, '', 'a capsule from anywhere but Steam is dropped');
  assert.equal(games[0].url, 'https://store.steampowered.com/app/1245620');
  assert.deepEqual(mapSteamResults(null), []);
  assert.equal(mapSteamResults({ items: Array.from({ length: 30 }, (_, i) => ({ type: 'app', id: i + 1, name: `Game ${i}` })) }).length, 12);
});

test('game search cleans the question and asks Steam once', async () => {
  assert.equal(cleanQuery('  elden \n\u0000 ring  '), 'elden ring');
  assert.equal(cleanQuery('x'.repeat(100)).length, 60);
  let calls = 0;
  assert.deepEqual(await searchGames('e', async () => { calls += 1; }), [], 'one letter never reaches Steam');
  assert.equal(calls, 0);
  let asked = '';
  const games = await searchGames('elden ring', async (url) => { asked = url; return { ok: true, json: async () => steamAnswer }; });
  assert.match(asked, /storesearch\/\?term=elden%20ring&l=english&cc=GB$/);
  assert.equal(games.length, 2);
  await assert.rejects(searchGames('elden', async () => ({ ok: false, status: 503 })), /503/);
});

test('game search is rate limited per visitor', () => {
  const request = { headers: { 'x-forwarded-for': '203.0.113.77' } };
  const at = 1_000_000;
  for (let i = 0; i < RATE_LIMITS.gameSearchBurst.max; i += 1) checkGameSearchBurst(request, at);
  assert.throws(() => checkGameSearchBurst(request, at), (error) => error instanceof RateLimitError && error.retryAfterSeconds > 0);
  assert.doesNotThrow(() => checkGameSearchBurst({ headers: { 'x-forwarded-for': '203.0.113.78' } }, at), 'another visitor is not affected');
  assert.doesNotThrow(() => checkGameSearchBurst(request, at + RATE_LIMITS.gameSearchBurst.windowMs + 1), 'the window resets');
});

test('pages keep the items that make sense for their kind', () => {
  const profile = sanitizeRedesignProfile({
    pages: [
      { id: 'g', type: 'games', title: 'Games', style: 'wall', platforms: ['pc', 'pc', 'playstation', 'n64'], hidePast: true, rows: [{ label: 'CPU', value: '' }],
        items: [{ id: 'steam-1', title: 'ELDEN RING', src: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1/library_600x900.jpg', note: 'x'.repeat(90) }, { id: 'm1', title: '' }, ...Array.from({ length: 30 }, (_, i) => ({ id: `m${i + 2}`, title: `Game ${i}` }))] },
      { id: 'd', type: 'dates', title: 'Calendar', hidePast: true, platforms: ['pc'],
        items: [{ id: 'd1', title: 'Show', date: '2026-12-01T20:00:00.000Z', place: 'London' }, { id: 'd2', title: 'No day' }, { id: 'd3', title: '', date: '2026-12-02T20:00:00Z' }, { id: 'd4', title: 'Bad day', date: 'soon' }] },
      { id: 'p', type: 'projects', title: 'Projects', style: 'nonsense', items: [{ id: 'j1', title: 'tinybird', body: 'A bot', tags: 'Node', url: 'javascript:alert(1)' }, { id: 'j2', title: '' }] },
      { id: 'a', type: 'gallery', title: 'Gallery', items: [{ id: 'a1', src: 'https://example.com/a.jpg' }, { id: 'a2', title: 'no picture' }] },
    ],
  }, 'mika');
  const [games, dates, projects, gallery] = profile.pages;
  assert.equal(games.style, 'wall');
  assert.deepEqual(games.platforms, ['pc', 'playstation'], 'known platforms, once each');
  assert.equal(games.hidePast, false, 'hiding past dates only applies to dates');
  assert.equal(games.items.length, 24, 'games stop at 24');
  assert.equal(games.items[0].note.length, 60);
  assert.equal(games.items.every((item) => item.title), true, 'a game needs a name');
  assert.deepEqual(games.rows, [{ label: 'CPU', value: '' }], 'labelled setup rows are kept to fill in later');
  assert.deepEqual(dates.items.map((item) => item.id), ['d1'], 'a date needs a name and a real day');
  assert.equal(dates.items[0].date, '2026-12-01T20:00:00.000Z');
  assert.equal(dates.hidePast, true);
  assert.deepEqual(dates.platforms, []);
  assert.equal(projects.style, '', 'an unknown style follows the page style');
  assert.deepEqual(projects.items.map((item) => item.title), ['tinybird']);
  assert.equal(projects.items[0].url, '', 'only web links are kept');
  assert.deepEqual(gallery.items.map((item) => item.id), ['a1'], 'a gallery item needs a picture');
});

test('page style: defaults, limits, and older profiles unchanged', () => {
  const fresh = sanitizeRedesignProfile({}, 'mika');
  assert.deepEqual(fresh.pageStyle, { ...PAGE_STYLE_DEFAULTS });
  const odd = sanitizeRedesignProfile({ pageStyle: { style: 'galaxy', panel: 'sometimes', headingSize: 400, headingGlow: -2, headingColor: 'red', glowColor: '#ff3d8b', headingEffect: 'explode', counter: false } }, 'mika').pageStyle;
  assert.equal(odd.style, 'classic');
  assert.equal(odd.panel, 'auto');
  assert.equal(odd.headingSize, 130);
  assert.equal(odd.headingGlow, 0);
  assert.equal(odd.headingColor, '', 'only #rrggbb colours');
  assert.equal(odd.glowColor, '#ff3d8b');
  assert.equal(odd.headingEffect, 'none');
  assert.equal(odd.counter, false);
  // A page saved before styles existed comes back the same, plus empty new fields.
  const [old] = sanitizeRedesignProfile({ pages: [{ id: 'o', type: 'specs', slug: 'setup', title: 'Setup', heading: 'My desk', rows: [{ label: 'CPU', value: 'Ryzen' }] }] }, 'mika').pages;
  assert.equal(old.style, '');
  assert.equal(old.slug, 'setup');
  assert.deepEqual(old.rows, [{ label: 'CPU', value: 'Ryzen' }]);
  assert.deepEqual(old.items, []);
});

test('uploads: animated pictures are spotted and left alone', async () => {
  const png = (chunk) => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 8, ...Array.from(chunk, (c) => c.charCodeAt(0)), 0, 0, 0, 0])], 'a.png', { type: 'image/png' });
  assert.equal(await isAnimated(png('acTL')), true);
  assert.equal(await isAnimated(png('IDAT')), false);
  const webp = new File([new TextEncoder().encode('RIFF\u0000\u0000\u0000\u0000WEBPVP8X\u0000\u0000\u0000\u0000ANIM')], 'a.webp', { type: 'image/webp' });
  assert.equal(await isAnimated(webp), true);
  assert.equal(await isAnimated(new File(['x'], 'a.jpg', { type: 'image/jpeg' })), false);
  // Outside a browser nothing is changed.
  const file = new File(['x'], 'a.png', { type: 'image/png' });
  assert.equal(await prepareImage(file, 'banner'), file);
});

test('text pages keep their paragraphs', () => {
  const [page] = sanitizeRedesignProfile({ pages: [{ id: 't', type: 'text', title: 'About', body: 'One.\r\n\nTwo.\u0007\tEnd' }] }, 'mika').pages;
  assert.equal(page.body, 'One.\n\nTwo.\tEnd');
});
