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
