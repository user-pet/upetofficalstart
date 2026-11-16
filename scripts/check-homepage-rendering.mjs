// Actual shaders, with no network calls or production data.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UPET_PREVIEW_URL||'http://127.0.0.1:5176';
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:800,height:600},deviceScaleFactor:2,reducedMotion:'reduce'});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.route('**/src/main.jsx*',route=>route.fulfill({contentType:'text/javascript',body:`
import React from '/node_modules/.vite/deps/react.js';
import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';
import {BackgroundFx} from '/src/redesign/components/EffectRenderer.jsx';
const root=ReactDOM.createRoot(document.getElementById('root'));
document.body.style.margin='0';
Object.assign(document.getElementById('root').style,{position:'relative',width:'600px',height:'360px',background:'#090c10'});
window.renderEffect=kind=>root.render(React.createElement(BackgroundFx,{kind,amount:80,preview:true}));
window.renderEffect('spotlight');`}));
try {
 await page.goto(origin);
 await page.addStyleTag({content:'.absolute{position:absolute}.inset-0{inset:0}'});
 await page.waitForFunction(()=>!!window.renderEffect);
 for(const kind of ['spotlight','stars','rain','snow','topography','matrix']) {
  await page.evaluate(kind=>window.renderEffect(kind),kind);
  await page.waitForFunction(kind=>{
   const canvas=document.querySelector(`[data-effect-background="${kind}"] canvas`);
   return canvas?.width===1200&&canvas?.height===720;
  },kind,{timeout:15000});
  assert.deepEqual(errors,[]);
  console.log(`PASS ${kind}: 600×360 preview rendered at 1200×720`);
 }
} finally { await browser.close(); }
