import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHANGES, SECTIONS, SUMMARY, TERMS_UPDATED, TERMS_VERSION } from '../src/shared/terms.js';
import { RATE_LIMITS } from '../src/shared/rateLimits.js';

test('the Terms carry a dated version and a matching change note', () => {
  assert.match(TERMS_VERSION, /^\d{4}-\d{2}-\d{2}$/);
  const [year, month, day] = TERMS_VERSION.split('-').map(Number);
  const spelled = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  assert.equal(TERMS_UPDATED, spelled, 'TERMS_UPDATED spells out TERMS_VERSION');
  assert.equal(CHANGES[0][0], TERMS_UPDATED, 'the newest change note is for this version');
  assert.ok(SUMMARY.length >= 3);
});

test('every Terms section has a unique id, a title and some text', () => {
  const ids = SECTIONS.map((section) => section.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const section of SECTIONS) {
    assert.match(section.id, /^[a-z-]+$/);
    assert.ok(section.title && section.body.length, section.id);
  }
});

test('sign-up needs the current Terms version, checked before anything is created', async () => {
  const { default: register } = await import('../api/register.js');
  const run = async (body) => {
    const result = { status: 0, json: null };
    const response = { setHeader() {}, status(code) { result.status = code; return this; }, json(value) { result.json = value; return this; } };
    await register({ method: 'POST', headers: {}, body }, response);
    return result;
  };
  for (const terms of [undefined, '', '2000-01-01']) {
    const result = await run({ email: 'someone@example.com', password: 'longenough123', terms });
    assert.equal(result.status, 400, `terms=${terms}`);
    assert.match(result.json.error, /Terms of Service/);
  }
});

test('Terms acceptances are only ever written by the server', () => {
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.ok(!/termsAcceptances/.test(rules) || /match \/termsAcceptances\/\{[^}]+\}\s*\{\s*allow read, write: if false;/.test(rules), 'no client rule opens termsAcceptances');
});

test('new limits live with the others', () => {
  for (const name of ['termsBurst', 'mediaPreviewBurst']) {
    assert.ok(RATE_LIMITS[name]?.max > 0 && RATE_LIMITS[name]?.windowMs > 0, name);
  }
});

test('dashboard and sign-in pages cannot be framed by other sites', () => {
  const { headers } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const framed = headers.filter((rule) => rule.headers.some((h) => h.key === 'Content-Security-Policy' && /frame-ancestors 'self'/.test(h.value)));
  const sources = framed.map((rule) => rule.source).join(' ');
  for (const page of ['dashboard', 'login', 'auth', 'claim']) assert.ok(sources.includes(page), page);
  const all = headers.find((rule) => rule.source === '/(.*)');
  assert.ok(all.headers.some((h) => h.key === 'X-Content-Type-Options' && h.value === 'nosniff'));
});

test('new name claims reserve the same names as the app', async () => {
  const { RESERVED_USERNAMES } = await import('../src/shared/username.js');
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  const list = rules.match(/function claimableUsername\(username\) \{[\s\S]*?!\(username in \[([^\]]+)\]\)/);
  assert.ok(list, 'claimableUsername has the full reserved list');
  assert.match(rules, /match \/usernames\/\{username\}[\s\S]*?allow create: if siteMember\(\)\s*&& claimableUsername\(username\)/, 'new claims use it');
  const inRules = new Set([...list[1].matchAll(/'([^']+)'/g)].map((match) => match[1]));
  assert.deepEqual([...inRules].sort(), [...RESERVED_USERNAMES].sort());
});

test('directory rows can only carry official badges a grant backs', async () => {
  const { BADGE_ORDER } = await import('../src/redesign/lib/profileGrants.js');
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  const directory = rules.slice(rules.indexOf('match /directoryProfiles/{username}'), rules.indexOf('allow delete', rules.indexOf('match /directoryProfiles/{username}')));
  assert.match(directory, /directoryBadgesAllowed\(username\)/);
  const official = rules.match(/let official = \[([^\]]+)\]/)[1];
  for (const id of BADGE_ORDER) assert.ok(official.includes(`'${id}'`), id);
  assert.match(rules, /match \/helpFeedback\/\{feedbackId\} \{[^}]*allow create: if false;/);
});
