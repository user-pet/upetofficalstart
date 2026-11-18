import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAYOUT_MIGRATION, LAYOUTS, STAGE_LAYOUTS, stageLayout } from '../src/redesign/lib/effectRegistry.js';
import { defaultProfile, sanitizeRedesignProfile } from '../src/redesign/lib/profileModel.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('five layouts, each a different shape, and they survive saving', () => {
  assert.deepEqual(STAGE_LAYOUTS, ['duo', 'pane', 'portrait', 'float', 'inline']);
  assert.deepEqual(LAYOUTS.map((layout) => layout.id), STAGE_LAYOUTS);
  assert.equal(new Set(LAYOUTS.map((layout) => layout.name)).size, LAYOUTS.length, 'no two share a name');
  for (const id of STAGE_LAYOUTS) assert.equal(sanitizeRedesignProfile({ card: { layout: id } }, 'someone').card.layout, id);
});

test('new pages start on Duo; retired layouts move to their closest new one', () => {
  assert.equal(defaultProfile('someone').card.layout, 'duo');
  const moved = { minimal: 'pane', banner: 'pane', crest: 'pane', poster: 'portrait', grid: 'duo', split: 'duo', bento: 'duo', compact: 'duo', slideshow: 'float', whisper: 'float' };
  for (const [old, now] of Object.entries(moved)) {
    assert.equal(sanitizeRedesignProfile({ card: { layout: old } }, 'someone').card.layout, now, old);
    assert.equal(stageLayout(old), now);
  }
  for (const target of Object.values(LAYOUT_MIGRATION)) assert.ok(STAGE_LAYOUTS.includes(target), `${target} exists`);
  assert.equal(stageLayout('nonsense'), 'duo');
});

test('every stage layout has an editor wireframe and a renderer', () => {
  const editor = read('../src/redesign/pages/dashboard/editor/CardTab.jsx');
  const stage = read('../src/redesign/components/ProfileStage.jsx');
  for (const id of STAGE_LAYOUTS) {
    assert.match(editor, new RegExp(`\\["${id}", "`), `${id} has a wireframe`);
    assert.match(stage, new RegExp(`\\b${id}: [A-Z]`), `${id} has a renderer`);
  }
});

test('the stage styles only use the profile\'s own colours', () => {
  const css = read('../src/redesign/styles/profile-stage.css');
  assert.doesNotMatch(css, /var\(--(?:upet|color|background|foreground|primary|line|surface)/, 'no site tokens in the profile renderer');
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.st-stage\[data-still\] \.st-rise/, 'the owner\'s still switch stops the rise-in');
  assert.match(css, /container: st \/ inline-size/, 'layouts respond to their own width (the editor preview too)');
});

test('tiles: thirteen kinds, each with the sizes it can take', async () => {
  const { TILE_TYPES, TILE_SIZES, tileSize } = await import('../src/redesign/lib/effectRegistry.js');
  const ids = TILE_TYPES.map((tile) => tile.id);
  for (const id of ['video', 'weather', 'status', 'stat', 'progress']) assert.ok(ids.includes(id), `${id} is a tile`);
  for (const id of ids) assert.ok(TILE_SIZES[id]?.length, `${id} has sizes`);
  assert.equal(tileSize('music', 'small'), 'wide', 'music is always wide');
  assert.equal(tileSize('stat', 'large'), 'wide', 'too big falls back to the closest size');
  assert.equal(tileSize('note', 'tall'), 'tall');
  const saved = sanitizeRedesignProfile({ tiles: [
    { id: 'w', type: 'weather', size: 'tall', title: 'London', lat: 51.5, lon: -0.12, units: 'f' },
    { id: 's', type: 'status', state: 'nope', text: 'x'.repeat(200) },
    { id: 'n', type: 'stat', value: '18K', title: 'Followers' },
    { id: 'p', type: 'progress', value: 140 },
    { id: 'v', type: 'video', url: 'javascript:alert(1)' },
  ] }, 'someone').tiles;
  const by = Object.fromEntries(saved.map((tile) => [tile.id, tile]));
  assert.deepEqual([by.w.lat, by.w.lon, by.w.units, by.w.size], [51.5, -0.12, 'f', 'tall']);
  assert.equal(by.s.state, 'online');
  assert.equal(by.s.text.length, 80);
  assert.equal(by.p.value, 100);
  assert.equal(by.v.url, '', 'only real web addresses');
});

test('video tiles only embed YouTube and Vimeo', async () => {
  const { videoEmbed } = await import('../src/redesign/lib/videoEmbed.js');
  assert.equal(videoEmbed('https://youtu.be/dQw4w9WgXcQ'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(videoEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(videoEmbed('https://youtube.com/shorts/abcdefghijk'), 'https://www.youtube-nocookie.com/embed/abcdefghijk');
  assert.equal(videoEmbed('https://vimeo.com/76979871'), 'https://player.vimeo.com/video/76979871');
  for (const bad of ['https://evil.com/watch?v=dQw4w9WgXcQ', 'javascript:alert(1)', 'https://youtube.com/watch?v=<script>', '']) assert.equal(videoEmbed(bad), '', bad);
});

test('link settings: smart by default, old values mapped', () => {
  const ls = (mode) => sanitizeRedesignProfile({ linkStyle: { mode } }, 'someone').linkStyle.mode;
  assert.equal(ls(undefined), 'smart');
  assert.equal(ls('list'), 'smart', 'the old default keeps today\'s look');
  assert.equal(ls('icons'), 'icons');
  assert.equal(ls('buttons'), 'buttons');
  const link = (display) => sanitizeRedesignProfile({ links: [{ id: 'a', url: 'https://x.com/a', platform: 'x', display }] }, 'someone').links[0].display;
  assert.equal(link('button'), 'auto');
  assert.equal(link('icon'), 'icon');
  assert.equal(link('row'), 'row');
});
