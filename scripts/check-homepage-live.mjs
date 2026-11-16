// Runs only against localhost; published profile reads are replaced with bounded fixtures.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UPET_PREVIEW_URL||'http://127.0.0.1:5176';
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
const mockStore=`import React from '/node_modules/.vite/deps/react.js';const value={user:null,ready:true,needsClaim:false,theme:'dark',toggleTheme:()=>{},session:{accounts:[]},db:{users:{}},recordView:()=>{},refreshDirectory:()=>{}};export const useStore=()=>value;export const fileToDataUrl=async()=>{};export function StoreProvider({children}){return React.createElement(React.Fragment,null,children);}`;
const publicProfiles=`import { defaultProfile } from '/src/redesign/lib/profileModel.js';export async function getPublicRedesign(username){window.__featuredReads??=[];window.__featuredReads.push(username);const p=defaultProfile(username);p.displayName=username;p.bio='Local interaction fixture';p.card.layout='banner';p.effects.background=username==='lamp'?'spotlight':'stars';p.media.banner.src='/lamp-banner.jpg';p.media.avatar.src='/lamp-pfp.jpg';p.audio.autoplay=false;return p;}export const subscribePublicRedesign=()=>()=>{};export const getEditableRedesign=async()=>null;export const saveRedesignProfile=async()=>{};export const listDirectoryProfiles=async()=>[];export const subscribeEditableRedesign=()=>()=>{};`;
const browser=await chromium.launch({headless:true,args:['--disable-webgl']});
async function setup(width,motion='no-preference'){
 const page=await browser.newPage({viewport:{width,height:960},reducedMotion:motion});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname==='/src/redesign/lib/store.js')return r.fulfill({contentType:'text/javascript',body:mockStore});if(u.pathname==='/src/redesign/lib/firebaseStore.js')return r.fulfill({contentType:'text/javascript',body:publicProfiles});if(u.pathname==='/src/shared/firebase.js')return r.fulfill({contentType:'text/javascript',body:'export const auth=null;export const firestore=null;export const firebaseConfigured=false;export const persistAuthLocally=()=>Promise.resolve();'});if(u.pathname.startsWith('/api/'))return r.fulfill({json:{profiles:[]}});return r.continue();});
 await page.goto(origin);await page.getByTestId('home-intro').waitFor();return {page,errors};
}
try{
 for(const [width,motion] of [[1440,'no-preference'],[390,'no-preference'],[320,'reduce']]){
  const {page,errors}=await setup(width,motion);
  await page.locator('.home-intro-continue').click();
  const open=page.getByRole('button',{name:'Open menu',exact:true});await open.waitFor();
  await open.click();assert.equal(await page.getByRole('button',{name:'Close menu',exact:true}).getAttribute('aria-expanded'),'true');
  await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.activeElement.closest('#staggered-menu-panel')!==null));
  await page.keyboard.press('Escape');await open.waitFor();assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
  await open.click();await page.getByRole('link',{name:'Your space',exact:true}).click();await open.waitFor();
  await page.locator('[data-live-profile="lamp"] [data-profile-scene]').waitFor();
  assert.equal(await page.locator('[data-profile-scene]').count(),1);
  await page.getByRole('button',{name:'@meow',exact:true}).click();await page.locator('[data-live-profile="meow"] [data-profile-scene]').waitFor();
  await page.getByRole('button',{name:'@lamp',exact:true}).click();await page.locator('[data-live-profile="lamp"] [data-profile-scene]').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.__featuredReads),['lamp','meow']);
  await page.getByTestId('home-effect-playground').scrollIntoViewIfNeeded();await page.waitForTimeout(700);await page.getByRole('button',{name:'Pixel Snow',exact:true}).click();await page.locator('[data-testid="home-effect-playground"] [data-effect-background="snow"]').waitFor();
  await page.getByText('Can I make a page right now?',{exact:true}).click();
  for(let y=0;y<await page.evaluate(()=>document.documentElement.scrollHeight);y+=600){await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(60);}
  await page.waitForTimeout(600);
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1));
  assert.equal(await page.locator('[data-profile-scene]').count(),0,'Offscreen live profile unmounts');
  assert.ok(await page.evaluate(()=>document.fonts.check('20px "Space Grotesk"')&&document.fonts.check('20px "IBM Plex Sans"')));
  assert.deepEqual(errors,[]);
  await page.screenshot({path:`/tmp/upet-live-home-${width}.png`,fullPage:true});
  console.log(`PASS ${width}px ${motion}: real renderer, two shared reads, one scene, menu, native scroll, clean typography, no overflow`);await page.close();
 }
 const {page,errors}=await setup(800);
 await page.waitForTimeout(7400);
 assert.ok(await page.evaluate(()=>scrollY>=innerHeight-10),'Opening advances automatically');
 assert.deepEqual(errors,[]);await page.close();console.log('PASS opening automatic advance');
 const reduced=await setup(390,'reduce');await reduced.page.waitForTimeout(7100);assert.equal(await reduced.page.evaluate(()=>scrollY),0);await reduced.page.close();console.log('PASS no automatic scrolling in reduced-motion mode');
}finally{await browser.close();}
