import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { customCursorCss, pointerCss } from '../src/redesign/lib/pointers.js';
import { cursorSize } from '../server/mediaPreview.js';
import { sanitizeRedesignProfile } from '../src/redesign/lib/profileModel.js';

const BLOB = 'https://abc.public.blob.vercel-storage.com/profiles/u1/cursor-x.png';

test('uploaded cursors are served sized, with the click point inside the picture', () => {
  const css = customCursorCss(BLOB, { size: 48, hotspot: 'center' });
  assert.match(css, /^url\("\/api\/media-preview\?url=https%3A%2F%2Fabc\.public\.blob\.vercel-storage\.com%2Fprofiles%2Fu1%2Fcursor-x\.png&cursor=48"\) 24 24, /);
  assert.match(css, /url\("https:\/\/abc\.public\.blob[^"]+"\) 24 24, auto$/, 'the original is the fallback');
  assert.match(customCursorCss(BLOB, { size: 32, hotspot: 'tip' }), /&cursor=32"\) 1 1, url\("[^"]+"\) 0 0, auto$/);
  assert.match(customCursorCss(BLOB, { size: 999 }), /&cursor=32"\) 16 16/, 'unknown sizes fall back to 32');
  assert.equal(customCursorCss('/local.png'), 'url("/local.png") 16 16, auto', 'same-site files skip the resizer');
  assert.ok(!customCursorCss('https://x.com/a").evil{').includes('")'.repeat(2)), 'quotes and brackets are stripped');
  assert.equal(pointerCss('heart', '#ff0000', BLOB, { size: 24 }).startsWith('url("/api/media-preview'), true, 'an upload beats a shape');
});

test('saved profiles keep cursor size and click point within the allowed choices', () => {
  const fx = (effects) => sanitizeRedesignProfile({ effects }, 'someone').effects;
  assert.equal(fx({}).cursorSize, 32);
  assert.equal(fx({}).cursorHotspot, 'center');
  assert.equal(fx({ cursorSize: 64, cursorHotspot: 'tip' }).cursorSize, 64);
  assert.equal(fx({ cursorSize: 500, cursorHotspot: 'nope' }).cursorSize, 32);
  assert.equal(fx({ cursorSize: 500, cursorHotspot: 'nope' }).cursorHotspot, 'center');
});

test('the resizer turns any picture into an exact-size PNG cursor', async () => {
  assert.equal(cursorSize({ cursor: '48' }), 48);
  assert.equal(cursorSize({ cursor: '200' }), 0);
  const { default: handler } = await import('../api/media-preview.js');
  const big = await sharp({ create: { width: 512, height: 300, channels: 4, background: { r: 255, g: 61, b: 139, alpha: 1 } } }).png().toBuffer();
  const tiny = await sharp({ create: { width: 10, height: 10, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).png().toBuffer();
  const realFetch = globalThis.fetch;
  try {
    for (const [source, size] of [[big, 32], [tiny, 64]]) {
      globalThis.fetch = async () => new Response(source, { headers: { 'content-type': 'image/png', 'content-length': String(source.length) } });
      const out = { status: 0, headers: {}, body: null };
      const response = { setHeader(k, v) { out.headers[k] = v; }, status(code) { out.status = code; return this; }, send(body) { out.body = body; return this; }, json(body) { out.body = body; return this; } };
      await handler({ method: 'GET', headers: { 'x-forwarded-for': `10.0.0.${size}` }, query: { url: BLOB, cursor: String(size) } }, response);
      assert.equal(out.status, 200, JSON.stringify(out.body));
      assert.equal(out.headers['Content-Type'], 'image/png');
      const meta = await sharp(out.body).metadata();
      assert.deepEqual([meta.width, meta.height, meta.hasAlpha], [size, size, true]);
    }
  } finally {
    globalThis.fetch = realFetch;
  }
});
