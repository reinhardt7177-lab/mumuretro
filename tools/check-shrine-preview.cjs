// Start from a normal URL in an isolated, non-audit browser. Do not use preview.visit.
const {origin,key,classic,trail}=require('./journey-fixture.cjs');
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const proof=fs.mkdtempSync(path.resolve('tmp','moon-preview-'));
console.log(proof);

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const errors=[];
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   try{
     page.setDefaultTimeout(80000);
     page.on('pageerror',e=>errors.push(e.message));
     page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(-260))});
     await page.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
     const values=[JSON.stringify({version:1,coast:{kit:true},inside:true,door:'balance'}),'old explorer','earlier route'];
     await page.addInitScript(({key,classic,trail,values})=>{
       performance.setResourceTimingBufferSize(3000);
       if(sessionStorage.getItem('fixture'))return;
       localStorage.setItem(key,values[0]);localStorage.setItem(classic,values[1]);
       sessionStorage.setItem(trail,values[2]);sessionStorage.setItem('fixture','1');
     },{key,classic,trail,values});
     const checkSave=async()=>assert.deepEqual(await page.evaluate(({key,classic,trail})=>[
       localStorage.getItem(key),localStorage.getItem(classic),sessionStorage.getItem(trail)
     ],{key,classic,trail}),values);
     const ready=()=>page.waitForFunction(()=>document.body.classList.contains('inside')&&
       document.getElementById('goal').textContent==='기둥 그림자 밟기'&&document.getElementById('load').hidden);
     await page.goto(origin+'/?chapter=4&shrine=shadow',{waitUntil:'domcontentloaded'});
     await ready();
     // Anonymous, cache-disabled Playwright context. Count responses that
     // finished at first input and after a short settling period separately.
     const bytes=()=>page.evaluate(()=>{
       const files=performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource'));
       const count=list=>list.map(({encodedBodySize})=>encodedBodySize||0).reduce((a,b)=>a+b,0);
       const cut=files.filter(e=>new URL(e.name).origin===location.origin&&!e.name.endsWith('/counter.js'));
       const total=count(cut);
       return {time:Math.round(performance.now()),requests:cut.length,bytes:total,
         thirtyCopies:total*30,empty:cut.filter(t=>!t.encodedBodySize).length,
         vista:count(cut.filter(t=>t.name.includes('vista-shadow.bin'))),
         byType:Object.fromEntries([...new Set(cut.map(r=>r.initiatorType))].map(kind=>[kind,count(cut.filter(r=>r.initiatorType===kind))]))};
     });
     const entering=await bytes();
     await page.waitForTimeout(2500);
     const settled=await bytes();
     fs.writeFileSync(path.join(proof,'transfer.json'),JSON.stringify({entering,settled},null,2)+'\n');
     console.log('Local completed response bodies',entering.bytes,settled.bytes,settled.vista);
     await checkSave();
     assert.equal(await page.evaluate(()=>typeof window.preview),'undefined');
     await page.screenshot({path:path.join(proof,'threshold.jpg'),quality:95});
     await page.locator('#quest').click();
     await page.waitForFunction(()=>document.getElementById('hint').textContent.includes('기둥 그림자만'),null,{timeout:6000});
     await page.keyboard.down('ArrowDown');
     try{
       await page.waitForFunction(()=>{const b=document.getElementById('use');return !b.hidden&&b.textContent.includes('사당 밖으로')},null,{timeout:12000});
     }finally{await page.keyboard.up('ArrowDown')}
     await page.keyboard.press('KeyE');
     await page.waitForFunction(()=>!document.body.classList.contains('inside'),null,{timeout:15000});
     await page.waitForTimeout(1100);await checkSave();
     await page.reload({waitUntil:'domcontentloaded'});await ready();await checkSave();
     assert.deepEqual(errors,[]);
     console.log('PASS direct shrine preview, correct room, quest, walk, exit, reload, all three synthetic storage entries untouched');
   }catch(e){
     await page.screenshot({path:path.join(proof,'error.jpg'),quality:92}).catch(()=>{});
     console.log(errors.slice(0,2));throw e;
   }finally{await page.context().close()}
 }finally{await require('./end-play.cjs')(browser)}
})().catch(e=>{console.error(e);process.exitCode=1});
