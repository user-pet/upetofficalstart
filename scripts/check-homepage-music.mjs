// Local browser checks use synthetic audio and fixture lyrics; no production reads.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const origin = process.env.UPET_PREVIEW_URL || 'http://127.0.0.1:5176';
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
const wav = Buffer.alloc(44 + 8000 * 15 * 2);
wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8,4); wav.write('WAVEfmt ',8); wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22); wav.writeUInt32LE(8000,24); wav.writeUInt32LE(16000,28); wav.writeUInt16LE(2,32); wav.writeUInt16LE(16,34); wav.write('data',36); wav.writeUInt32LE(wav.length - 44,40);
const mockStore=`import React from '/node_modules/.vite/deps/react.js';const value={user:null,ready:true,needsClaim:false,theme:'dark',toggleTheme:()=>{},session:{accounts:[]},db:{users:{}},recordView:()=>{},refreshDirectory:()=>{}};export const useStore=()=>value;export const fileToDataUrl=async()=>{};export function StoreProvider({children}){return React.createElement(React.Fragment,null,children);}`;
const profiles=`import {defaultProfile} from '/src/redesign/lib/profileModel.js';export async function getPublicRedesign(username){window.__featuredReads??=[];window.__featuredReads.push(username);const p=defaultProfile(username);p.audio={...p.audio,src:'/__fixture_song.wav',title:'Local playback fixture',artist:'Test artist',autoplay:false,expandedEnabled:true,lyrics:{...p.audio.lyrics,enabled:true,display:'left',lines:[{id:'one',time:0,synced:true,text:'First fixture line'},{id:'two',time:1.1,synced:true,text:'Second fixture line'},{id:'three',time:5,synced:true,text:'Third fixture line'}]}};return p;}export const subscribePublicRedesign=()=>()=>{};export const getEditableRedesign=async()=>null;export const saveRedesignProfile=async()=>{};export const listDirectoryProfiles=async()=>[];export const subscribeEditableRedesign=()=>()=>{};`;
const browser=await chromium.launch({headless:true,args:['--disable-webgl','--autoplay-policy=user-gesture-required']});
try {
 for(const width of [1440,390]) {
  const page=await browser.newPage({viewport:{width,height:960},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
   const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();
   if(u.pathname==='/__fixture_song.wav') {
    const range=route.request().headers().range;
    const match=range?.match(/bytes=(\d+)-(\d*)/);
    const start=match ? Number(match[1]) : 0;
    const end=match?.[2] ? Math.min(Number(match[2]),wav.length-1) : wav.length-1;
    return route.fulfill({status:match?206:200,contentType:'audio/wav',headers:{'Accept-Ranges':'bytes','Content-Length':String(end-start+1),...(match?{'Content-Range':`bytes ${start}-${end}/${wav.length}`}:{})},body:wav.subarray(start,end+1)});
   }
   if(u.pathname==='/src/redesign/lib/store.js')return route.fulfill({contentType:'text/javascript',body:mockStore});
   if(u.pathname==='/src/redesign/lib/firebaseStore.js')return route.fulfill({contentType:'text/javascript',body:profiles});
   if(u.pathname==='/src/shared/firebase.js')return route.fulfill({contentType:'text/javascript',body:'export const auth=null;export const firestore=null;export const firebaseConfigured=false;export const persistAuthLocally=()=>Promise.resolve();'});
   if(u.pathname.startsWith('/api/'))return route.fulfill({json:{profiles:[]}});
   return route.continue();
  });
  await page.goto(origin);
  const section=page.getByTestId('live-music-preview');await section.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('[data-testid="live-music-preview"] audio')?.readyState>=2);
  const audio=section.locator('audio');
  assert.equal(await audio.getAttribute('src'),'/__fixture_song.wav');
  if(!await audio.evaluate(el=>el.paused))await section.getByRole('button',{name:'Pause',exact:true}).click();
  assert.ok(await section.getByRole('button',{name:'Play',exact:true}).isVisible(),'A paused player always offers manual playback');
  await section.getByRole('button',{name:'Play',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('[data-testid="live-music-preview"] audio')?.currentTime>1.4);
  assert.equal(await section.locator('[data-active-lyric="true"]').textContent(),'Second fixture line');
  await section.getByRole('button',{name:'Pause',exact:true}).click();
  const paused=await audio.evaluate(el=>el.currentTime);await page.waitForTimeout(350);
  assert.ok(Math.abs(await audio.evaluate(el=>el.currentTime)-paused)<.1,'Pause stops the media clock');
  const seek=section.getByRole('slider',{name:'Seek song'});const bounds=await seek.boundingBox();await page.mouse.click(bounds.x+bounds.width*.6,bounds.y+bounds.height/2);
  await page.waitForFunction(()=>document.querySelector('[data-testid="live-music-preview"] audio')?.currentTime>5);
  await page.waitForFunction(()=>document.querySelector('[data-active-lyric="true"]')?.textContent==='Third fixture line');
  await section.getByRole('button',{name:'Play',exact:true}).click();
  await page.evaluate(()=>{window.__checkedAudio=document.querySelector('[data-testid="live-music-preview"] audio');scrollTo(0,0);});
  await page.waitForFunction(()=>window.__checkedAudio.paused);
  assert.equal(await section.locator('audio').count(),0,'Offscreen player unmounts');
  assert.ok((await page.evaluate(()=>window.__featuredReads)).filter(name=>name==='meow').length===1,'One cached profile request');
  assert.deepEqual(errors,[]);await page.close();
  console.log(`PASS ${width}px: actual player, manual playback, playback clock, lyric sync, pause, seek, offscreen cleanup`);
 }
} finally { await browser.close(); }
