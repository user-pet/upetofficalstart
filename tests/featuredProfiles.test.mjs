import test from 'node:test';
import assert from 'node:assert/strict';
import { createFeaturedProfileCache, FEATURED_PROFILE_TTL_MS } from '../src/redesign/lib/featuredProfiles.js';
test('featured reads are shared, cached for one minute, and bounded to approved users', async () => {
  let calls=0, time=100;
  const get=createFeaturedProfileCache(async username=>{ calls++; return {username}; },()=>time);
  const [a,b]=await Promise.all([get('lamp'),get('lamp')]);
  assert.equal(calls,1); assert.equal(a,b);
  await get('lamp'); assert.equal(calls,1);
  time+=FEATURED_PROFILE_TTL_MS+1;
  await get('lamp'); assert.equal(calls,2);
  await assert.rejects(get('other'),/not featured/); assert.equal(calls,2);
});
test('failed public reads are retried and protected profiles are not rendered', async () => {
  let calls=0;
  const get=createFeaturedProfileCache(async()=>{ if(++calls===1)throw Error('backend failed'); return {username:'lamp'}; });
  await assert.rejects(get('lamp'),/backend failed/);
  assert.equal((await get('lamp')).username,'lamp'); assert.equal(calls,2);
  const locked=createFeaturedProfileCache(async()=>({entry:{mode:'password'}}));
  await assert.rejects(locked('meow'),/own page/);
});
