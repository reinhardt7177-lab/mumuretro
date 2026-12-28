// Run after building, with AUDIT_URL pointed at a static server or production.
// Fresh profile only. Replace analytics before making any requests.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = new URL((process.env.AUDIT_URL || 'http://127.0.0.1:5524').replace(/\/$/,'') + '/');
const out = path.resolve(__dirname, '../tmp', 'release-v2-' + Date.now());
fs.mkdirSync(out, {recursive:true});
console.log('Checking', base.href, out);

(async()=>{
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist']});
  try {
    const context = await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:720}});
    let visits = 0;
    const errors = [], loaded = new Set();
    await context.route('https://mumu-visit-counter.reinhardt7177.workers.dev/**', route => {
      assert(route.request().url().endsWith('/counter.js'));
      visits++;
      return route.fulfill({contentType:'application/javascript',body:''});
    });
    const p = await context.newPage();
    p.setDefaultTimeout(120000);
    p.on('requestfailed',r=>console.log('Request failed',r.url(),r.failure()?.errorText));
    p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,270));});
    async function waitForGame(){
      await p.waitForFunction(()=>document.querySelector('#load')?.hidden ||
        document.querySelector('#recovery')?.hidden===false);
      const state=await p.evaluate(()=>({
        loaded:document.querySelector('#load').hidden,
        status:document.querySelector('#load small').textContent
      }));
      assert(state.loaded,JSON.stringify({state,errors}));
    }
    p.on('pageerror', e => {console.error(e.message);errors.push(e.message);});
    p.on('console', m => {
      if (m.type()==='error' && /shader|WebGL|THREE/i.test(m.text())
          || /기본 지형을 사용합니다|Loading failed/.test(m.text())) errors.push(m.text().slice(0,180));
    });
    p.on('response', r => {
      if (!r.url().startsWith(base.href)) return;
      const file = r.url().slice(base.href.length);
      if (r.status()>=400) errors.push(r.status()+' '+file);
      else loaded.add(file);
    });
    const snap = name => p.screenshot({path:path.join(out,name+'.jpg'),quality:84});
    const open = async suffix => {
      const r=await p.goto(new URL(suffix,base).href, {waitUntil:'domcontentloaded'});
      assert.equal(r.status(),200);
      await waitForGame();
      await p.waitForTimeout(600);
      assert.equal(await p.locator('#view').evaluate(c=>c.width>0 && c.height>0),true);
    };
    await open('');
    assert.match(await p.title(), /무무 행성$/);
    assert.equal(await p.innerText('#place'),'우주 범선');
    await snap('starship');
    // 범선은 check-voyage.cjs가 끝까지 해 본다. 여기서는 바로 내려간다.
    await open('?audit');await p.evaluate(()=>{preview.temple.leave()});await p.locator('#skip').click();await p.waitForFunction(()=>document.querySelector('#place').textContent==='별돛나루',null,{timeout:8000}).catch(()=>{});
    assert.equal(await p.innerText('#place'),'별돛나루');
    await snap('harbour');
    // 한 재료를 반사와 본 화면에서 다른 방식으로 그리면 three가 프레임마다 셰이더 설정을 다시 짠다.
    // 한 프레임에 백 번 넘게 짜면서 달리는 길의 절반이 늦은 프레임이었다.
    const rebuilt=await p.evaluate(async()=>{
      const {Material}=await import('three'),was=Material.prototype.customProgramCacheKey;let n=0,frames=0;
      Material.prototype.customProgramCacheKey=function(){n++;return was.call(this)};
      await new Promise(done=>{const step=()=>++frames<120?requestAnimationFrame(step):done();step()});
      Material.prototype.customProgramCacheKey=was;return n/frames;
    });
    assert(rebuilt<12,'셰이더 설정을 프레임마다 다시 짠다 '+rebuilt.toFixed(1));
    console.log('PASS 프레임당 셰이더 재설정 '+rebuilt.toFixed(1)+'번');
    const first = await p.innerText('#metres');
    await p.keyboard.down('w');
    await p.waitForFunction(before=>document.querySelector('#metres').textContent!==before,first);
    await p.keyboard.up('w');
    await p.locator('#journal').click();
    assert(await p.locator('#note').isVisible());
    assert.equal(await p.locator('#note a[href*=classic]').count(),0,'수첩에서 옛 버전으로 나가는 길은 없앴다');
    for(const [width,height] of [[1024,768],[768,1024],[390,844],[844,390],[640,360]]) {
      await p.setViewportSize({width,height});
      const link=p.locator('#resume');
      await link.scrollIntoViewIfNeeded();
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert(await link.evaluate(a=>{const r=a.getBoundingClientRect();
        return r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight+1;
      }));
      await snap('note-'+width);
    }
    await p.setViewportSize({width:1280,height:720});
    await p.locator('#resume').click();
    await p.keyboard.press('r');
    const key='mumuplanet.journey.v2';
    const saved=await p.evaluate(k=>localStorage.getItem(k),key);
    assert(saved && JSON.parse(saved).coast.kit===false);
    assert.equal(await p.evaluate(()=>localStorage.getItem('mumuplanet.progress.v1')),null);
    await p.locator('#journal').click();
    await p.locator('#practice').click();
    await p.waitForURL(/\?boss$/);
    console.log('Entering practice');
    await waitForGame();
    await p.waitForTimeout(600);
    assert.equal(await p.innerText('#goal'),'루미라 연습전');
    await snap('boss');
    await p.keyboard.press('e');
    await p.waitForFunction(()=>!document.querySelector('#fight').hidden,null,{timeout:15000});
    assert.match(await p.innerText('#monster'),/루미라/);
    await p.keyboard.press('l');
    await p.waitForTimeout(890);
    await snap('battle');
    await p.keyboard.press('k');
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
    // 같은 재료를 나눠 쓰므로, 누가 하나의 색을 바꾸면 상관없는 물건까지 물든다.
    const dyed=await p.evaluate(async()=>{const {shared,look}=await import('./src/v2/tidy.js');
      return {all:shared.length,bad:shared.filter(([m,was])=>look(m)!==was).map(([m,was])=>was+' → '+look(m))}});
    assert(dyed.all>50,'나눠 쓴 재료가 없음 '+dyed.all);
    assert.deepEqual(dyed.bad,[]);
    console.log('PASS 나눠 쓴 재료 '+dyed.all+'개 · 만든 뒤 색이 바뀐 것 없음');
    for(const asset of ['assets/v2/landscape.wasm','assets/v2/horizon.png','assets/v2/meadow.png',
       'assets/v2/navigator.css','assets/characters/sky-navigator/navigator-v04.glb']) {
      assert(loaded.has(asset),asset);
    }
    console.log('PASS 2.0 movement, journal, practice, independent save, assets');
    if(process.argv.includes('--classic')){
      await p.goto(new URL('classic.html',base).href,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.game?.mode==='title'&&document.querySelector('#load')?.style.display==='none');
      await p.locator('#title .go').click();
      await p.waitForFunction(()=>game.mode==='lab');
      await p.waitForTimeout(900);
      await snap('classic');
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
      console.log('PASS classic game entered lab');
    }
    assert.deepEqual(errors,[]);
    // 새 여행, 검사용 주소, 연습전에서 한 번씩 센다.
    assert.equal(visits,process.argv.includes('--classic') ? 4 : 3);
    console.log('PASS one mocked counter per page and no runtime errors');
  }finally{await require('./end-play.cjs')(browser)}
})().catch(e=>{console.error(e);process.exitCode=1;});
