import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanDiscordCode, discordCodeFromProfile } from '../src/shared/discordDomain.js';
import { profileFromHost } from '../src/shared/profileHost.js';
import { sanitizeRedesignProfile } from '../src/redesign/lib/profileModel.js';

const CODE = 'dh=738f521e222bbe9866050a8df1064abfff373317';

test('Discord codes: with or without dh=, nothing else', () => {
  assert.equal(cleanDiscordCode(CODE), CODE);
  assert.equal(cleanDiscordCode(`  ${CODE.slice(3)}  `), CODE, 'the bare code gets dh=');
  assert.equal(cleanDiscordCode(`"${CODE}"`), CODE, 'stray quotes from a copy are dropped');
  assert.equal(cleanDiscordCode('DH=738f521e222bbe9866050a8df1064abfff373317'), CODE);
  for (const bad of ['', 'dh=', 'dh=1234', 'dh=<script>alert(1)</script>', `${CODE}\nmore`, 'google-site-verification=abc', 'dh=' + 'g'.repeat(40)]) {
    assert.equal(cleanDiscordCode(bad), '', `rejects ${JSON.stringify(bad)}`);
  }
});

test('only a published page carries a code', () => {
  const published = { status: 'published', published: { redesign: { domain: { discord: CODE } } } };
  assert.equal(discordCodeFromProfile(published), CODE);
  assert.equal(discordCodeFromProfile({ status: 'draft', redesign: { domain: { discord: CODE } } }), '', 'a draft never counts');
  assert.equal(discordCodeFromProfile({ status: 'published', published: { redesign: { domain: { discord: 'dh=nope' } } } }), '');
  assert.equal(discordCodeFromProfile(null), '');
});

test('a code is only ever looked up for that person\'s own address', () => {
  assert.equal(profileFromHost('lamp.user.pet'), 'lamp');
  assert.equal(profileFromHost('LAMP.user.pet.'), 'lamp');
  for (const host of ['user.pet', 'www.user.pet', 'help.user.pet', 'shop.user.pet', 'donations.user.pet', 'user-abc-userpet.vercel.app', 'evil.com', 'lamp.user.pet.evil.com', 'a.b.user.pet']) {
    assert.equal(profileFromHost(host), '', `${host} is not a profile address`);
  }
});

test('the well-known file is routed before the app catches everything', () => {
  const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const wellKnown = rewrites.findIndex((rule) => rule.source === '/.well-known/discord');
  const catchAll = rewrites.findIndex((rule) => rule.source === '/(.*)');
  assert.ok(wellKnown >= 0 && wellKnown < catchAll);
  assert.equal(rewrites[wellKnown].destination, '/api/discord-domain');
  assert.equal(rewrites[wellKnown].has, undefined, 'Discord checks without special headers');
});

test('saved profiles keep only a valid code', () => {
  assert.equal(sanitizeRedesignProfile({ domain: { discord: CODE.slice(3) } }, 'lamp').domain.discord, CODE);
  assert.equal(sanitizeRedesignProfile({ domain: { discord: 'hello' } }, 'lamp').domain.discord, '');
  assert.deepEqual(sanitizeRedesignProfile({}, 'lamp').domain, { discord: '', subdomain: true });
});
