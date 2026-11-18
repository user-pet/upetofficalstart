import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAYOUTS, STAGE_LAYOUTS } from '../src/redesign/lib/effectRegistry.js';
import { defaultProfile, sanitizeRedesignProfile } from '../src/redesign/lib/profileModel.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('the five stage layouts are registered, first, and survive saving', () => {
  assert.deepEqual(STAGE_LAYOUTS, ['duo', 'float', 'inline', 'pane', 'whisper']);
  assert.deepEqual(LAYOUTS.slice(0, 5).map((layout) => layout.id), STAGE_LAYOUTS);
  for (const id of STAGE_LAYOUTS) assert.equal(sanitizeRedesignProfile({ card: { layout: id } }, 'someone').card.layout, id);
});

test('new pages start on Duo; saved pages keep their own layout', () => {
  assert.equal(defaultProfile('someone').card.layout, 'duo');
  assert.equal(sanitizeRedesignProfile({ card: { layout: 'minimal' } }, 'someone').card.layout, 'minimal');
  assert.equal(sanitizeRedesignProfile({ card: { layout: 'banner' } }, 'someone').card.layout, 'banner');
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
