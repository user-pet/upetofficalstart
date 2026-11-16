import test from 'node:test';
import assert from 'node:assert/strict';
import { changedPaths, describePath } from '../src/redesign/lib/profileDiff.js';

test('changedPaths lists leaf settings that differ', () => {
  const saved = { card: { accent: '#fff', radius: 24 }, links: [{ id: 'a' }], bio: 'hi', views: 4 };
  assert.deepEqual(changedPaths(saved, structuredClone(saved)), []);
  const draft = { ...structuredClone(saved), card: { accent: '#000', radius: 24 }, links: [{ id: 'a' }, { id: 'b' }], views: 9 };
  assert.deepEqual(changedPaths(saved, draft), ['card.accent', 'links']);
});

test('changedPaths treats added and removed keys as changes', () => {
  assert.deepEqual(changedPaths({ a: 1 }, { b: 1 }), ['a', 'b']);
});

test('describePath turns paths into readable labels', () => {
  assert.equal(describePath('card.accent'), 'Card · accent');
  assert.equal(describePath('audio.lyrics.lines'), 'Audio · lyrics lines');
  assert.equal(describePath('bio'), 'Bio');
  assert.equal(describePath('effects.backgroundAmount'), 'Effects · background amount');
});
