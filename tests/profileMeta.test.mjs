import test from 'node:test';
import assert from 'node:assert/strict';
import { previewFields, previewHtml, previewImage } from '../server/profileMeta.js';

const BLOB = 'https://abc.public.blob.vercel-storage.com/profiles/u';

test('share previews use the published name, bio and picture', () => {
  const fields = previewFields({ published: { redesign: { displayName: 'Mika', bio: 'Pixel artist', media: { avatar: { src: 'https://cdn.test/a.png', type: 'image' } }, card: { accent: '#7cf0c4' } } } }, 'mika');
  assert.equal(fields.name, 'Mika');
  assert.equal(fields.caption, 'Pixel artist');
  assert.equal(fields.searchDescription, 'Pixel artist');
  assert.equal(fields.image, 'https://cdn.test/a.png');
  assert.equal(fields.color, '#7cf0c4');
  assert.equal(fields.searchable, true);
  assert.equal(fields.page, null);
});

test('locked pages and unsafe pictures are left out', () => {
  const locked = previewFields({ published: { redesign: { displayName: 'M', bio: 'secret', entry: { mode: 'password', passwordHash: 'x' }, media: { avatar: { src: 'https://cdn.test/a.png' } }, pages: [{ slug: 'games', title: 'Games' }] } } }, 'm', 'games');
  assert.equal(locked.caption, '');
  assert.equal(locked.searchDescription, '');
  assert.equal(locked.image, '');
  assert.equal(locked.page, null, 'a locked profile does not name its pages');
  assert.equal(previewFields({ published: { redesign: { media: { avatar: { src: 'javascript:alert(1)' } } } } }, 'm').image, '');
  assert.equal(previewFields({ published: { redesign: { media: { avatar: { src: 'https://cdn.test/a.mp4', type: 'video' } } } } }, 'm').image, '', 'a video is never the picture');
});

test('preview HTML escapes what people typed', () => {
  const html = previewHtml({ username: 'mika', origin: 'https://user.pet', fields: { name: '"><script>x</script>', bio: '<b>', avatar: '', color: '#ffffff' } });
  assert.doesNotMatch(html, /<script>x/);
  assert.match(html, /og:image" content="https:\/\/user\.pet\/og-default\.png"/);
});

test('share settings shape the preview: page, picture, blur, colour, text and search listing', () => {
  const doc = { published: { redesign: {
    displayName: 'Mika', bio: 'Bio here',
    media: { avatar: { src: `${BLOB}/a.png`, type: 'image' }, banner: { src: `${BLOB}/b.jpg`, type: 'image' } },
    card: { accent: '#7cf0c4' },
    share: { image: 'banner', blur: true, color: '#123456', caption: 'own', captionText: 'Come say hi', searchable: false, searchDescription: 'Find me here' },
    pages: [{ slug: 'games', title: 'Games' }],
  } } };
  const fields = previewFields(doc, 'mika', 'games');
  const html = previewHtml({ username: 'mika', origin: 'https://user.pet', fields });
  assert.match(html, /<title>Games · Mika \(@mika\) · user\.pet<\/title>/);
  assert.match(html, /og:url" content="https:\/\/user\.pet\/mika\/games"/);
  assert.match(html, /name="robots" content="noindex"/);
  assert.match(html, /theme-color" content="#123456"/);
  assert.match(html, /og:description" content="Come say hi"/);
  assert.match(html, /name="description" content="Find me here"/);
  assert.match(html, /og:image" content="https:\/\/user\.pet\/api\/media-preview\?url=https%3A%2F%2Fabc\.public\.blob\.vercel-storage\.com%2Fprofiles%2Fu%2Fb\.jpg&amp;w=1200&amp;format=jpeg&amp;blur=1"/);
  assert.match(html, /twitter:card" content="summary_large_image"/);
  // An unknown page falls back to the profile.
  assert.equal(previewFields(doc, 'mika', 'nope').page, null);
});

test('no text, no picture, and pictures that can not be blurred', () => {
  const doc = (share) => ({ published: { redesign: { displayName: 'Mika', bio: 'Bio', media: { avatar: { src: 'https://cdn.discordapp.com/a.png', type: 'image' } }, share } } });
  const none = previewHtml({ username: 'mika', origin: 'https://user.pet', fields: previewFields(doc({ image: 'none', caption: 'none' }), 'mika') });
  assert.doesNotMatch(none, /og:image/);
  assert.doesNotMatch(none, /og:description/);
  assert.match(none, /twitter:card" content="summary"/);
  assert.doesNotMatch(none, /name="robots"/, 'listed by default');
  // Pictures stored elsewhere can't be blurred, so they're left out instead of shown sharp.
  assert.equal(previewImage({ image: 'https://cdn.discordapp.com/a.png', blur: true }, 'https://user.pet'), '');
  assert.equal(previewImage({ image: 'https://cdn.discordapp.com/a.png', blur: false }, 'https://user.pet'), 'https://cdn.discordapp.com/a.png');
  assert.equal(previewImage({ image: `${BLOB}/a.png`, blur: false }, 'https://user.pet'), `https://user.pet/api/media-preview?url=${encodeURIComponent(`${BLOB}/a.png`)}&w=1200&format=jpeg`);
});

test('previews on name.user.pet come from the host; elsewhere from the path', async () => {
  const { previewTarget } = await import('../server/profileMeta.js');
  assert.deepEqual(previewTarget({ host: 'lamp.user.pet' }), { origin: 'https://lamp.user.pet', username: 'lamp', pageSlug: '', home: 'https://lamp.user.pet', fromHost: true });
  assert.deepEqual(previewTarget({ host: 'lamp.user.pet', first: 'games' }), { origin: 'https://lamp.user.pet', username: 'lamp', pageSlug: 'games', home: 'https://lamp.user.pet', fromHost: true });
  assert.deepEqual(previewTarget({ host: 'www.user.pet', first: 'lamp', second: 'games' }), { origin: 'https://www.user.pet', username: 'lamp', pageSlug: 'games', home: 'https://www.user.pet/lamp', fromHost: false });
  assert.equal(previewTarget({ host: 'www.user.pet' }).username, '', 'the home page gets the site card');
  assert.equal(previewTarget({ host: 'www.user.pet', first: 'explore' }).username, '', 'site addresses get the site card');
  assert.equal(previewTarget({ host: 'www.user.pet', first: 'lamp', second: 'Bad.Slug' }).pageSlug, '');
  const fields = previewFields({ published: { redesign: { displayName: 'Lamp', pages: [{ slug: 'games', title: 'Games' }] } } }, 'lamp', 'games');
  const html = previewHtml({ username: 'lamp', origin: 'https://lamp.user.pet', home: 'https://lamp.user.pet', fields });
  assert.match(html, /og:url" content="https:\/\/lamp\.user\.pet\/games"/);
});

test('bots are routed by host before the app catches everything', async () => {
  const { readFileSync } = await import('node:fs');
  const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const sources = rewrites.map((rule) => rule.source);
  assert.equal(sources.at(-1), '/(.*)');
  assert.match(readFileSync(new URL('../middleware.js', import.meta.url), 'utf8'), /matcher: '\/'/, 'the root of name.user.pet is handled by middleware');
  for (const rule of rewrites.filter((r) => r.destination.startsWith('/api/profile-meta'))) assert.match(rule.has[0].value, /Discordbot/);
});
