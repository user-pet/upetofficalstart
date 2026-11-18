import test from 'node:test';
import assert from 'node:assert/strict';
import { platformFor, normalizeLink, profileLink, displayUrl, PLATFORM_LIST } from '../src/redesign/lib/platforms.js';
import { liveLinks, liveCount, realLinks, isCopy, isSection } from '../src/redesign/lib/links.js';
import { sanitizeRedesignProfile } from '../src/redesign/lib/profileModel.js';
import { requestOrigin } from '../server/discordOAuth.js';

test('platforms are detected by host, not by words in the address', () => {
  assert.equal(platformFor('https://www.dropbox.com/s/abc'), 'website', 'dropbox.com is not X');
  assert.equal(platformFor('https://netflix.com'), 'website');
  assert.equal(platformFor('https://www.kickstarter.com/projects/x'), 'website', 'kickstarter is not Kick');
  assert.equal(platformFor('https://myblog.com/youtube-tips'), 'website', 'a path mentioning youtube is not YouTube');
  assert.equal(platformFor('x.com/mika'), 'x');
  assert.equal(platformFor('https://twitter.com/mika'), 'x');
  assert.equal(platformFor('https://youtu.be/dQw4w9WgXcQ'), 'youtube');
  assert.equal(platformFor('https://music.youtube.com/watch?v=1'), 'youtube');
  assert.equal(platformFor('https://t.me/mika'), 'telegram');
  assert.equal(platformFor('https://cash.app/$mika'), 'cashapp');
  assert.equal(platformFor('https://linktr.ee/mika'), 'linktree');
  assert.equal(platformFor('https://mika.bandcamp.com'), 'bandcamp');
  assert.equal(platformFor('https://music.apple.com/gb/artist/x'), 'applemusic');
  assert.equal(platformFor('https://www.apple.com'), 'website');
  assert.equal(platformFor('https://kick.com/mika'), 'kick');
  assert.equal(platformFor('not a link'), 'website');
});

test('links and usernames turn into full addresses', () => {
  assert.equal(normalizeLink('instagram.com/mika'), 'https://instagram.com/mika');
  assert.equal(normalizeLink('  https://x.com/mika  '), 'https://x.com/mika');
  assert.equal(normalizeLink('mika'), '', 'a bare word is not a link');
  assert.equal(normalizeLink('javascript:alert(1)'), '');
  assert.equal(normalizeLink('ftp://example.com'), '');
  assert.equal(normalizeLink('two words.com'), '');
  assert.equal(profileLink('instagram', '@mika'), 'https://instagram.com/mika');
  assert.equal(profileLink('tiktok', 'mika'), 'https://tiktok.com/@mika');
  assert.equal(profileLink('cashapp', '$mika'), 'https://cash.app/$mika');
  assert.equal(profileLink('applemusic', 'mika'), '', 'no username address for Apple Music');
  assert.equal(profileLink('instagram', 'bad name!'), '');
  assert.equal(displayUrl('https://www.instagram.com/mika/'), 'instagram.com/mika');
  assert.ok(PLATFORM_LIST.every((p) => /^[0-9A-F]{6}$/.test(p.color)), 'every platform has a colour');
});

test('the profile keeps sections, copy links and the new options, and drops junk', () => {
  const p = sanitizeRedesignProfile({ links: [
    { id: 'a', label: 'Socials', kind: 'section' },
    { id: 'b', label: 'Insta', url: 'https://instagram.com/mika', note: 'daily posts', highlight: true, display: 'icon', hidden: false },
    { id: 'c', label: 'Discord', action: 'copy', copy: 'mika.makes', platform: 'discord' },
    { id: 'd', label: 'Empty copy', action: 'copy', copy: '' },
    { id: 'e', kind: 'section', label: '' },
    { id: 'f', label: 'Bad', url: 'javascript:alert(1)' },
    { id: 'g', label: 'Old link', url: 'https://example.com' },
  ] }, 'mika');
  assert.deepEqual(p.links.map((l) => l.id), ['a', 'b', 'c', 'g']);
  const [section, insta, copy, old] = p.links;
  assert.equal(section.kind, 'section');
  assert.equal(insta.note, 'daily posts');
  assert.equal(insta.highlight, true);
  assert.equal(insta.display, 'icon');
  assert.equal(copy.action, 'copy');
  assert.equal(copy.copy, 'mika.makes');
  assert.equal(copy.url, '');
  assert.deepEqual({ kind: old.kind, display: old.display, action: old.action, highlight: old.highlight, hidden: old.hidden, note: old.note, icon: old.icon }, { kind: 'link', display: 'auto', action: 'open', highlight: false, hidden: false, note: '', icon: '' }, 'old links get the defaults (auto: socials as icons, other links as buttons)');
});

test('hidden links leave the page, pinned links rise, sections stay in place', () => {
  const links = [
    { id: 's', kind: 'section', label: 'Music' },
    { id: 'a', url: 'https://a.com' },
    { id: 'h', url: 'https://h.com', hidden: true },
    { id: 'p', url: 'https://p.com', pinned: true },
    { id: 'late', url: 'https://l.com', startAt: '2999-01-01T00:00:00.000Z' },
    { id: 'c', action: 'copy', copy: 'x' },
  ];
  assert.deepEqual(liveLinks(links).map((l) => l.id), ['p', 's', 'a', 'c']);
  assert.equal(liveCount(links), 3, 'sections are not counted as links');
  assert.equal(realLinks(links).length, 5);
  assert.equal(isCopy(links[5]), true);
  assert.equal(isSection(links[0]), true);
});

test('Discord connect returns to our previews, but not to lookalikes', () => {
  const origin = (host) => requestOrigin({ headers: { 'x-forwarded-host': host, 'x-forwarded-proto': 'https' } });
  assert.equal(origin('user-ct43t0t9o-userpet.vercel.app'), 'https://user-ct43t0t9o-userpet.vercel.app');
  assert.equal(origin('user-git-redesign-userpet.vercel.app'), 'https://user-git-redesign-userpet.vercel.app');
  assert.equal(origin('www.user.pet'), 'https://www.user.pet');
  assert.equal(origin('evil-userpet.vercel.app'), 'https://www.user.pet');
  assert.equal(origin('user-abc-notuserpet.vercel.app'), 'https://www.user.pet');
  assert.equal(origin('user.pet.evil.com'), 'https://www.user.pet');
});
