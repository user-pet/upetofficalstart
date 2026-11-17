import test from 'node:test';
import assert from 'node:assert/strict';
import { tabTitleFrames, playTabTitle } from '../src/redesign/lib/tabTitle.js';
import { stacksPages, pageDotsSide } from '../src/redesign/lib/pageNav.js';
import { sanitizeRedesignProfile, defaultProfile, SHARE_DEFAULTS } from '../src/redesign/lib/profileModel.js';

test('tab titles: plain, typed out and scrolling', () => {
  assert.deepEqual(tabTitleFrames([], 'typewriter', 3), []);
  assert.deepEqual(tabTitleFrames(['  ', ''], 'none', 3), [], 'blank titles are skipped');
  assert.deepEqual(tabTitleFrames(['mika'], 'none', 4), [['mika', 4000]]);
  assert.deepEqual(tabTitleFrames(['abc'], 'typewriter', 2), [['a', 120], ['ab', 120], ['abc', 2000]]);
  const scroll = tabTitleFrames(['ab'], 'scroll', 3);
  assert.equal(scroll.length, Array.from('ab   ·   ').length + 1);
  assert.equal(scroll[0][0], 'ab   ·');
  assert.deepEqual(scroll.at(-1), ['ab', 1500]);
  assert.equal(tabTitleFrames(['😺 hi'], 'typewriter', 3)[0][0], '😺', 'emoji are not split in half');
  assert.equal(tabTitleFrames(['1', '2', '3', '4', '5', '6'], 'none', 3).length, 5);
  assert.deepEqual(tabTitleFrames(['x'], 'none', 99)[0], ['x', 10000], 'speed is kept within 1 to 10 seconds');
});

test('tab titles play in turn and stop when asked', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const shown = [];
  const stop = playTabTitle([['one', 1000], ['two', 500]], (text) => shown.push(text));
  assert.deepEqual(shown, ['one']);
  t.mock.timers.tick(1000);
  assert.deepEqual(shown, ['one', 'two']);
  t.mock.timers.tick(500);
  assert.deepEqual(shown, ['one', 'two', 'one']);
  stop();
  t.mock.timers.tick(5000);
  assert.equal(shown.length, 3);
  // A single plain title is shown once and never changed again.
  const single = [];
  playTabTitle([['only', 1000]], (text) => single.push(text));
  t.mock.timers.tick(10000);
  assert.deepEqual(single, ['only']);
});

test('pages: scrolling to them by default, dots kept clear of lyrics', () => {
  const pages = [{ slug: 'games' }];
  assert.equal(stacksPages({ pages: [], card: {} }), false);
  assert.equal(stacksPages({ pages, card: {} }), true, 'scroll is the default');
  assert.equal(stacksPages({ pages, card: {}, pageStyle: { nav: 'single' } }), false);
  assert.equal(stacksPages({ pages, card: { layout: 'slideshow' } }), false);
  assert.equal(pageDotsSide({}), 'left');
  assert.equal(pageDotsSide({ audio: { lyrics: { enabled: true, display: 'left' } } }), 'right', 'automatic dots move away from lyrics on the left');
  assert.equal(pageDotsSide({ audio: { lyrics: { enabled: false, display: 'left' } } }), 'left');
  assert.equal(pageDotsSide({ pageStyle: { dots: 'right' } }), 'right');
  assert.equal(pageDotsSide({ pageStyle: { dots: 'hidden' } }), '');
});

test('lyric placements and page settings are kept within their choices', () => {
  const p = sanitizeRedesignProfile({
    audio: { lyrics: { display: 'bottom', phone: 'card', onPages: 'hide', captionSize: 100, captionBackdrop: false } },
    pageStyle: { nav: 'single', dots: 'right' },
  }, 'mika');
  assert.equal(p.audio.lyrics.display, 'bottom');
  assert.equal(p.audio.lyrics.phone, 'card');
  assert.equal(p.audio.lyrics.onPages, 'hide');
  assert.equal(p.audio.lyrics.captionSize, 48);
  assert.equal(p.audio.lyrics.captionBackdrop, false);
  assert.equal(p.pageStyle.nav, 'single');
  assert.equal(p.pageStyle.dots, 'right');
  const odd = sanitizeRedesignProfile({ audio: { lyrics: { display: 'middle', phone: 'tv', onPages: 'maybe' } }, pageStyle: { nav: 'teleport', dots: 'up' } }, 'mika');
  assert.equal(odd.audio.lyrics.display, 'player');
  assert.equal(odd.audio.lyrics.phone, 'player');
  assert.equal(odd.audio.lyrics.onPages, 'show');
  assert.equal(odd.audio.lyrics.captionBackdrop, true);
  assert.equal(odd.pageStyle.nav, 'scroll');
  assert.equal(odd.pageStyle.dots, 'auto');
});

test('share settings: defaults change nothing, odd values are reset', () => {
  assert.deepEqual(sanitizeRedesignProfile({}, 'mika').share, { ...SHARE_DEFAULTS, tabTitles: [] });
  const a = defaultProfile('a');
  const b = defaultProfile('b');
  a.share.tabTitles.push('mine');
  assert.deepEqual(b.share.tabTitles, [], 'each profile has its own list of titles');
  const share = sanitizeRedesignProfile({ share: {
    tabIcon: 'custom', tabIconUrl: 'javascript:alert(1)', tabTitles: [' hi ', '', 'x'.repeat(80), 'a', 'b', 'c', 'd'],
    tabEffect: 'spin', tabSpeed: 0, searchable: 'no', searchDescription: 'y'.repeat(300),
    image: 'banner', imageUrl: 'https://example.com/p.png', blur: 'yes', color: 'red', caption: 'own', captionText: '  Hey  ',
  } }, 'mika').share;
  assert.equal(share.tabIconUrl, '', 'only web pictures');
  assert.deepEqual(share.tabTitles, ['hi', 'x'.repeat(60), 'a', 'b', 'c']);
  assert.equal(share.tabEffect, 'none');
  assert.equal(share.tabSpeed, 1);
  assert.equal(share.searchable, true, 'only false turns the listing off');
  assert.equal(share.searchDescription.length, 160);
  assert.equal(share.image, 'banner');
  assert.equal(share.blur, true);
  assert.equal(share.color, '');
  assert.equal(share.captionText, 'Hey');
});
