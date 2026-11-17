import test from 'node:test';
import assert from 'node:assert/strict';
import { previewFields, previewHtml } from '../server/profileMeta.js';

test('share previews use the published name, bio and picture', () => {
  const fields = previewFields({ published: { redesign: { displayName: 'Mika', bio: 'Pixel artist', media: { avatar: { src: 'https://cdn.test/a.png' } }, card: { accent: '#7cf0c4' } } } }, 'mika');
  assert.deepEqual(fields, { name: 'Mika', bio: 'Pixel artist', avatar: 'https://cdn.test/a.png', color: '#7cf0c4' });
});

test('locked pages and unsafe pictures are left out', () => {
  const locked = previewFields({ published: { redesign: { displayName: 'M', bio: 'secret', entry: { mode: 'password', passwordHash: 'x' }, media: { avatar: { src: 'https://cdn.test/a.png' } } } } }, 'm');
  assert.equal(locked.bio, '');
  assert.equal(locked.avatar, '');
  assert.equal(previewFields({ published: { redesign: { media: { avatar: { src: 'javascript:alert(1)' } } } } }, 'm').avatar, '');
});

test('preview HTML escapes what people typed', () => {
  const html = previewHtml({ username: 'mika', origin: 'https://user.pet', fields: { name: '"><script>x</script>', bio: '<b>', avatar: '', color: '#ffffff' } });
  assert.doesNotMatch(html, /<script>x/);
  assert.match(html, /og:image" content="https:\/\/user\.pet\/og-default\.png"/);
});
