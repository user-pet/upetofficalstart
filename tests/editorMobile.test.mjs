import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('the phone preview button moves above the unsaved-changes bar', () => {
  const css = read('../src/redesign/pages/dashboard/workspace.css');
  const preview = read('../src/redesign/pages/dashboard/editor/EditorPreview.jsx');
  assert.match(preview, /className="ws-preview-pill /, 'the button uses the class the CSS lifts');
  assert.match(css, /body:has\(\.ws-unsaved\) \.ws-preview-pill \{/, 'lifted while the bar shows');
});

test('a page address keeps a "-" while typing and is tidied after', () => {
  const tab = read('../src/redesign/pages/dashboard/editor/PagesTab.jsx');
  const typing = tab.match(/const typingSlug = (\(value\) => [^;]+);/);
  assert.ok(typing, 'typingSlug exists');
  // eslint-disable-next-line no-new-func
  const typingSlug = new Function(`return ${typing[1]}`)();
  assert.equal(typingSlug('about-'), 'about-', 'a trailing dash survives typing');
  assert.equal(typingSlug('About Me'), 'about-me');
  assert.equal(typingSlug('-x'), 'x');
  assert.match(tab, /data-testid="page-slug"/);
  assert.match(tab, /onChange=\{\(e\) => onChange\(\{ slug: typingSlug\(e\.target\.value\) \}\)\} onBlur=\{\(e\) => onChange\(\{ slug: slugify\(/, 'typing keeps it, leaving the field tidies it');
});
