// Local screenshots and interaction checks. No live accounts or backend requests.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const origin = process.env.UPET_PREVIEW_URL || 'http://127.0.0.1:5176';
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
const mock = `
import React from '/node_modules/.vite/deps/react.js';
const value = {user:null,ready:true,needsClaim:false,theme:'dark',toggleTheme:()=>{},session:{accounts:[]},db:{users:{}},saveState:'saved',recordView:()=>{},refreshDirectory:()=>{},logout:()=>{}};
export const useStore = () => value;
export const fileToDataUrl = async () => { throw new Error('Uploads disabled in test'); };
export function StoreProvider({children}) { return React.createElement(React.Fragment,null,children); }
`;
const browser = await chromium.launch({headless:true,args:['--disable-webgl']});
try {
  for (const [width,motion] of [[1440,'no-preference'],[390,'no-preference'],[320,'reduce']]) {
    const page = await browser.newPage({viewport:{width,height:960},reducedMotion:motion});
    const errors=[];
    const api=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin)return route.abort();
      if(url.pathname==='/src/redesign/lib/store.js')return route.fulfill({contentType:'text/javascript',body:mock});
      if(url.pathname==='/src/shared/firebase.js')return route.fulfill({contentType:'text/javascript',body:'export const auth=null;export const firestore=null;export const firebaseConfigured=false;export const persistAuthLocally=()=>Promise.resolve();'});
      if(url.pathname.startsWith('/api/')) { api.push(url.pathname); return route.fulfill({json:{profiles:[]}}); }
      return route.continue();
    });
    await page.goto(origin);
    await page.getByTestId('home-intro').waitFor();
    assert.equal(await page.getByTestId('header-pill').isVisible(),false);
    await page.locator('.home-intro-continue').click();
    await page.getByTestId('hero-title').waitFor();
    await page.waitForTimeout(200);
    assert.ok(await page.getByTestId('header-pill').isVisible());
    await page.getByRole('button',{name:'@meow',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'@meow',exact:true}).getAttribute('aria-pressed'),'true');
    const meow=page.getByTestId('featured-profile-meow');
    assert.equal(await meow.getAttribute('href'),'/meow');
    assert.ok(await meow.locator('img').evaluate(el=>el.complete&&el.naturalWidth>0));
    await page.getByRole('button',{name:'@lamp',exact:true}).click();
    assert.equal(await page.getByTestId('featured-profile-lamp').getAttribute('href'),'/lamp');
    await page.getByTestId('home-effect-playground').scrollIntoViewIfNeeded();
    await page.waitForTimeout(650);
    await page.getByRole('button',{name:'Pixel Snow',exact:true}).click();
    assert.ok((await page.getByTestId('home-effect-playground').locator('picture img').getAttribute('src')).includes('/snow.webp'));
    await page.getByText('Can I make a page right now?',{exact:true}).click();
    assert.ok(await page.getByText('Page creation is currently limited to invited accounts.',{exact:false}).isVisible());
    for(let y=0;y<await page.evaluate(()=>document.documentElement.scrollHeight);y+=650){await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(motion==='reduce'?20:90);}
    await page.waitForTimeout(650);
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1),'No horizontal overflow');
    assert.deepEqual(errors,[]);
    assert.ok(!api.includes('/api/top-profiles'),'Static showcase needs no profile collection query');
    await page.screenshot({path:`/tmp/upet-homepage-${width}.png`,fullPage:true});
    await page.getByTestId('hero-title').scrollIntoViewIfNeeded();
    await page.screenshot({path:`/tmp/upet-homepage-hero-${width}.png`});
    console.log(`PASS ${width}px ${motion}: intro, profiles, effects, FAQ, images, no overflow or browser errors`);
    await page.close();
  }
} finally { await browser.close(); }
