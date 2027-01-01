// Run with play-isolated.cjs. Playwright owns a brand-new disposable Chrome
// profile. Never use an existing browser or a user-selected profile here.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {origin}=require('./journey-fixture.cjs');
assert.match(path.basename(os.tmpdir()),/^mumumetro-play-[a-z0-9]+$/i);
const folder=fs.mkdtempSync(path.resolve('tmp','moon-zoom-'));
console.log(folder);
const errors=[],readings=[];
(async()=>{
 const sizes=[[1280,720],[1550,620],[1024,768],[768,1024],[844,390],[390,844]];
 const context=await chromium.launchPersistentContext('',{channel:'chrome',viewport:{width:1280,height:720},
   serviceWorkers:'block',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
   const page=context.pages()[0];
   const settings=await context.newPage();
   await settings.goto('chrome://settings/appearance');
   const select=settings.locator('select').filter({has:settings.locator('option').filter({hasText:/^\s*200\s*%\s*$/})});
   await settings.waitForTimeout(1700);
   if(await select.count()!==1){
      console.log('Chrome zoom selection:',await settings.locator('select').evaluateAll(els=>els.map(el=>[el.id,el.options?.length,el.innerText.slice(0,170)])));
      throw Error('No visible Chrome zoom menu');
   }
   const opt=await select.evaluate(el=>[...el.options].find(o=>/^\s*200\s*%\s*$/.test(o.innerText)).value);
   await select.selectOption(opt);
   await settings.close();
   await page.bringToFront();
   page.setDefaultTimeout(110000);
   await page.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(-260))});
   await page.goto(origin+'/?chapter=4&shrine=shadow',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.body.classList.contains('inside')&&
       document.getElementById('goal').textContent==='기둥 그림자 밟기'&&document.getElementById('load').hidden);
   await page.waitForTimeout(3000);
   for(const [w,h] of sizes){
     await page.setViewportSize({width:w,height:h});
     await page.waitForTimeout(350);
     await page.locator('#quest').click({timeout:3500});
     await page.waitForTimeout(300);
     const info=await page.evaluate(()=>{
       const boxes={},bad=[],overlap=[];
       for(const id of ['quest','place','goal','journal','hush','hint','stick','leap','use','chapter']){
         const el=document.getElementById(id),r=el.getBoundingClientRect(),cs=getComputedStyle(el);
         if(!r.width||!r.height||cs.visibility==='hidden'||cs.display==='none')continue;
         boxes[id]=[r.x,r.y,r.width,r.height,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight].map(Math.round);
         if(r.x<-.05||r.y<-.05||r.right>innerWidth+.05||r.bottom>innerHeight+.05)bad.push(id);
         if(['hint','goal','place'].includes(id)&&(el.scrollWidth-el.clientWidth>1||el.scrollHeight-el.clientHeight>1))bad.push(id+' content');
       }
       const keys=Object.keys(boxes).filter(k=>!['place','goal'].includes(k));
       for(const [i,key] of keys.entries()){
         const [x,y,width,height]=boxes[key];
         for(const other of keys.slice(i+1)){
           const [x2,y2,w2,h2]=boxes[other];
           if(x+width>x2+1&&x2+w2>x+1&&y+height>y2+1&&y2+h2>y+1)overlap.push([key,other]);
         }
       }
       return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,zoom:visualViewport.scale,
         title:document.getElementById('goal').textContent,hint:document.getElementById('hint').textContent,boxes,bad,overlap};
     });
     const id=w+'x'+h;
     readings.push({id,...info});
     console.log(id,info.width,info.height,info.dpr,info.bad,info.overlap);
     await page.screenshot({path:path.join(folder,id+'.jpg'),quality:93});
     assert.equal(info.width,w/2);assert.equal(info.height,h/2);assert.equal(info.dpr,2);
     assert.equal(info.zoom,1);assert.equal(info.title,'기둥 그림자 밟기');assert.ok(info.hint.includes('기둥 그림자만'));
   }
   assert.deepEqual(errors,[]);
   assert.ok(readings.every(r=>r.bad.length+r.overlap.length===0),'visible controls or text clipped');
 }finally{
   fs.writeFileSync(path.join(folder,'zoom.json'),JSON.stringify({readings,errors},null,2));
   await context.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
