import test from 'node:test';
import assert from 'node:assert/strict';
import { linktreeName, parseLinktree } from '../server/linkImport.js';

test('only linktr.ee addresses and bare names are accepted', () => {
  assert.equal(linktreeName('https://linktr.ee/Mika_px'), 'mika_px');
  assert.equal(linktreeName('linktr.ee/mika'), 'mika');
  assert.equal(linktreeName('@mika'), 'mika');
  assert.equal(linktreeName('https://evil.example/linktr.ee/mika'), '');
  assert.equal(linktreeName('https://linktr.ee.evil.example/mika'), '');
  assert.equal(linktreeName('http://169.254.169.254/'), '');
});

test('links come from the embedded page data, cleaned and de-duplicated', () => {
  const data = { props: { pageProps: { account: { profilePictureUrl: 'https://x.test/a.png', description: 'hi' }, links: [
    { title: 'YouTube', url: 'https://youtube.com/@m' },
    { title: 'Again', url: 'https://youtube.com/@m' },
    { title: 'Bad', url: 'javascript:alert(1)' },
    { title: 'Locked', url: 'https://secret.test', locked: true },
  ] } } };
  const html = `<html><script id="__NEXT_DATA__" type="application/json">${JSON.stringify(data)}</script></html>`;
  const page = parseLinktree(html);
  assert.deepEqual(page.links, [{ label: 'YouTube', url: 'https://youtube.com/@m' }]);
  assert.equal(page.avatar, 'https://x.test/a.png');
  assert.deepEqual(parseLinktree('<html></html>').links, []);
});
