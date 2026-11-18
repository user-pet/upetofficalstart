import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeRedesignProfile, defaultProfile } from '../src/redesign/lib/profileModel.js';
import { profileFromHost } from '../src/shared/profileHost.js';
import { pointerCss } from '../src/redesign/lib/pointers.js';
import { PROFILE_FONTS, profileFontFamily } from '../src/redesign/lib/profileFonts.js';

test('profiles without the new fields keep their original look', () => {
  // The old Centre layout was retired: its pages move to Pane, the closest shape.
  const profile = sanitizeRedesignProfile({ card: { layout: 'minimal', entrance: 'rise' } }, 'old');
  assert.equal(profile.card.layout, 'pane');
  assert.equal(profile.card.font, '');
  assert.equal(profile.card.nameFont, '');
  assert.equal(profile.card.nameSize, '');
  assert.equal(profile.card.frame, 'none');
  assert.deepEqual(profile.tiles, []);
  assert.deepEqual(profile.pages, []);
  assert.equal(profile.effects.cursorPreset, 'default');
});

test('names from the earlier editor map onto current options', () => {
  const profile = sanitizeRedesignProfile({ card: { layout: 'stereo', entrance: 'lock', font: 'syne' }, effects: { cursor: 'splash' } }, 'mapped');
  assert.equal(profile.card.layout, 'duo', 'stereo was side-by-side, which became Duo');
  assert.equal(profile.card.entrance, 'rise');
  assert.equal(profile.card.frame, 'corners');
  assert.equal(profile.card.font, 'syne');
  assert.equal(profile.effects.cursor, 'ripple');
});

test('tiles are checked: unknown types and dangling links are dropped', () => {
  const profile = sanitizeRedesignProfile({
    links: [{ id: 'a', url: 'https://example.com', label: 'Site' }],
    tiles: [
      { type: 'link', ref: 'a', size: 'full' },
      { type: 'link', ref: 'missing' },
      { type: 'script', text: 'x' },
      { type: 'clock', timezone: 'Not/AZone' },
      { type: 'image', src: 'javascript:alert(1)' },
    ],
  }, 'tiles');
  assert.equal(profile.tiles.length, 3);
  assert.equal(profile.tiles[0].size, 'wide');
  assert.equal(profile.tiles[1].timezone, '');
  assert.equal(profile.tiles[2].src, '');
});

test('page addresses are unique and never collide with retired routes', () => {
  const profile = sanitizeRedesignProfile({ pages: [{ title: 'Shop' }, { title: 'My Setup' }, { title: 'my setup' }] }, 'pages');
  const slugs = profile.pages.map((page) => page.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.ok(!slugs.includes('shop'));
  assert.equal(slugs[1], 'my-setup');
});

test('custom fonts accept only font data or https links', () => {
  const ok = sanitizeRedesignProfile({ card: { font: 'custom', customFontUrl: 'data:font/woff2;base64,AAAA' } }, 'f');
  assert.equal(ok.card.font, 'custom');
  const bad = sanitizeRedesignProfile({ card: { font: 'custom', customFontUrl: 'data:text/html;base64,PHNjcmlwdD4=' } }, 'f');
  assert.equal(bad.card.customFontUrl, '');
  assert.equal(bad.card.font, '');
});

test('every font has a family and the original font adds none', () => {
  assert.equal(profileFontFamily(''), '');
  for (const font of PROFILE_FONTS.filter((item) => item.id)) assert.match(profileFontFamily(font.id), /^'/);
});

test('subdomains resolve to profiles, reserved names never do', () => {
  assert.equal(profileFromHost('mika.user.pet'), 'mika');
  assert.equal(profileFromHost('MIKA.user.pet:443'), 'mika');
  assert.equal(profileFromHost('user.pet'), '');
  assert.equal(profileFromHost('www.user.pet'), '');
  assert.equal(profileFromHost('api.user.pet'), '');
  assert.equal(profileFromHost('a.b.user.pet'), '');
  assert.equal(profileFromHost('mika.evil.com'), '');
});

test('pointer CSS escapes uploaded cursor URLs', () => {
  assert.equal(pointerCss('default', '#ffffff'), '');
  // Two pictures (the sized one, then the original), each with exactly one pair of quotes.
  const custom = pointerCss('star', '#ff00ff', 'https://x.test/a").b(');
  assert.equal(custom.match(/"/g).length, 4);
  assert.ok(!custom.includes('").b('), 'quotes and brackets from the address are stripped');
  assert.match(pointerCss('star', 'not-a-colour'), /^url\("data:image\/svg\+xml/);
});

test('defaults include the new fields', () => {
  const profile = defaultProfile('x');
  assert.deepEqual(profile.tiles, []);
  assert.equal(profile.card.board, 'wall');
});

import { readFileSync } from 'node:fs';
test('manual reset links are staff-only and audited, and founders are owners', () => {
  const source = readFileSync(new URL('../api/modview.js', import.meta.url), 'utf8');
  assert.match(source, /action === 'resetLink'/);
  assert.match(source, /password_reset_link_made/);
  assert.match(source, /isFounderIdentity\(actor\) \? 'owner'/);
  assert.doesNotMatch(source, /updateUser\(/, 'never sets a password directly');
});

import { execFileSync } from 'node:child_process';
test('firebase-admin auth loads without require(esm), as on Vercel', () => {
  const out = execFileSync(process.execPath, ['--no-experimental-require-module', '-e', "require('firebase-admin/auth'); process.stdout.write('ok')"], { cwd: new URL('..', import.meta.url) }).toString();
  assert.equal(out, 'ok');
});
