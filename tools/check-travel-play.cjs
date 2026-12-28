// Playwright and Chrome. Synthetic progress only, with all visitor requests
// intercepted. Walk the flight path, stage only the distant telescope sites.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const server=require('../server/app.cjs').createAppServer({allowReview:true});
const out=path.resolve(__dirname,'../tmp/travel-play-'+Date.now());
const world='mumuplanet.journey.v2',source='mumuplanet.progress.v1',tab='mumuplanet.v2.trail.preview.1';
const storage='mumuplanet.postcards.v1',ids=['pier','mill','arch'];
const errors=[],flags=process.argv.slice(2);
async function test(base,b,touch){
 const shots=touch?'touch':'keys';
 const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,
   serviceWorkers:'block',acceptDownloads:true});
 const cd=await p.context().newCDPSession(p);
 let counters=0;
 p.setDefaultTimeout(35000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});
 await p.route('**/counter.js',r=>{counters++;return r.fulfill({contentType:'application/javascript',body:''})});
 await p.addInitScript(({world,source,tab})=>{
   window.scopeEvents=[];
   for(const name of ['pointerdown','pointerup','pointercancel','lostpointercapture','touchend','click']){
     document.addEventListener(name,e=>{
       if(!e.target.closest?.('#scope'))return;
       window.scopeEvents.push([Math.floor(e.timeStamp),name,e.target.id,e.target.disabled||false,e.pointerId]);
       if(window.scopeEvents.length>14)window.scopeEvents.shift();
     },true);
   }
   if(!localStorage.getItem(world)){
     localStorage.setItem(world,JSON.stringify({version:1,coast:{kit:true,landed:true},expedition:null,waypoint:null,inside:false,door:null}));
     localStorage.setItem(source,'old-save-untouched');
     sessionStorage.setItem(tab,'old-preview-untouched');
   }
 },{world,source,tab});
 const snap=async n=>{
   if(!flags.includes('--images'))return;
   await p.waitForTimeout(240);
   await p.screenshot({path:path.join(out,shots+'-'+n+'.jpg'),quality:93,scale:'css'});
 };
 const ready=()=>p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.flight&&!preview.film&&!preview.temple);
 const read=()=>p.evaluate(world=>localStorage.getItem(world),world);
 const click=s=>touch?p.locator(s).tap():p.locator(s).click();
 const action=(key,el)=>touch?click(el):p.keyboard.press(key);
 const closed=async()=>{await p.waitForFunction(()=>!document.querySelector('dialog[open]'));await p.waitForTimeout(100)};
 const dialog=id=>p.waitForSelector('#'+id+'[open]');
 const note=async()=>{await action('m','#journal');await dialog('note')};
 const place=async i=>{
   const target=await p.evaluate(async i=>{
     const {vistas}=await import('./src/v2/postcards.js'),s=vistas[i];
     const {ground}=await import('./src/v2/ground.js'),x=s.x+(i===1?-.8:.8),z=s.z+1.1;
     Object.assign(preview.p,{x,z,y:ground(x,z),vy:0,vx:0,vz:0,swim:false,grounded:true,gliding:false});
     preview.look(s.bearing);
     return {pan:s.pan,tilt:s.tilt};
   },i);
   await p.waitForFunction(()=>{const el=document.querySelector('#use');return !el.hidden&&/관측경|다시 찍기/.test(el.textContent)});
   await p.waitForTimeout(340);return target;
 };
 const open=async()=>{await action('e','#use');await dialog('scope')};
 const shoot=async()=>{
   await p.waitForSelector('#scope.aligned');
   await action('e','#expose');await dialog('proof');
   await p.waitForFunction(()=>document.querySelector('#negative').naturalWidth>0);
   assert.equal(await p.evaluate(()=>preview.camera.zoom),1);
   const width=await p.evaluate(()=>Math.max(document.querySelector('#negative').naturalWidth,document.querySelector('#negative').naturalHeight));
   assert(width>120&&width<=1080,'Unexpected picture size '+width);
 };
 async function drag(offset){
   const {width:w,height:h}=p.viewportSize(),cx=w*.43,cy=h*.48;
   const units=Math.max(200,Math.min(w,h))/.55;
   const dx=-offset.pan*units,dy=offset.tilt*units;
   if(touch){
     const send=(type,k)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{id:0,x:cx+dx*k,y:cy+dy*k}]});
     await send('touchStart',0);for(let i=1;i<=6;i++)await send('touchMove',i/6);
     await send('touchEnd',1);
   }else{
     await p.mouse.move(cx,cy);await p.mouse.down();
     await p.mouse.move(cx+dx,cy+dy,{steps:7});await p.mouse.up();
   }
 }
 // The preview can be played through the real optics without importing or
 // overwriting any part of another journey or creating a photo database.
 await p.goto(base+'/?audit&ridge');await ready();
 const original=await read();
 assert.deepEqual(await p.evaluate(()=>[preview.p.kit,preview.p.z,preview.arrived]),[true,51,false]);
 await snap('pass');await place(1);await open();await action('f','#focusLens');await shoot();
 await action('e','#putAway');await closed();await note();
 await click('#ink [data-gate=balance]');await closed();
 assert.equal(await read(),original);
 assert(!await p.evaluate(async name=>(await indexedDB.databases()).some(d=>d.name===name),storage));
 await p.goto(base+'/?audit');await ready();
 await note();await p.waitForFunction(()=>document.querySelector('#coastMap').naturalWidth>0);
 await snap('map');await click('#ink [data-gate=shadow]');await closed();
 assert.equal(JSON.parse(await read()).waypoint,'shadow');
 await note();await click('#destinations button[aria-pressed=true]');await closed();
 assert.equal(JSON.parse(await read()).waypoint,null);
 for(const [i,id] of ids.entries()){
   if(touch)await p.setViewportSize(i===1?{width:844,height:390}:{width:390,height:844});
   const target=await place(i);await open();
   assert(await p.locator('#expose').isDisabled(),'The shutter must start locked');
   if(!i){
     if(!touch){await p.keyboard.press('e');assert(await p.locator('#scope').isVisible())}
     await action('Escape','#unfocus');await closed();
     assert.equal(await p.evaluate(()=>preview.camera.zoom),1);
     await open();
   }
   if(i!==1)await drag(target);else await action('f','#focusLens');
   await p.waitForSelector('#scope.aligned');await snap(id+'-focus');
   if(i===1){
     const delta=await p.evaluate(()=>{
       const {scene,camera}=preview;
       const seal=scene.getObjectByName('여섯 꽃잎의 물빛 중심축');
       const center=seal.position.clone().set(0,0,3.45);
       const v=seal.localToWorld(center).project(camera);
       return Math.hypot(v.x*innerWidth,v.y*innerHeight)*.5;
     });
     assert(delta<2.1,'viewfinder misses the brasswork by '+delta.toFixed(1)+'px');
   }
   await shoot();await snap(id);
   if(i===1){
     const file=p.waitForEvent('download');await click('#keepsake');
     const download=await file;assert(download.suggestedFilename().includes('물레'));
     assert((await fs.promises.stat(await download.path())).size>1000);
   }
   await action('e','#putAway');await closed();
   assert.deepEqual(JSON.parse(await read()).coast.postcards,ids.slice(0,i+1));
 }
 await open();await action('f','#focusLens');await shoot();await action('e','#putAway');await closed();
 assert.deepEqual(JSON.parse(await read()).coast.postcards,ids);
 await p.reload();await ready();await note();await click('#folio [data-page=souvenirs]');
 await p.waitForFunction(()=>[...document.querySelectorAll('#prints img')].filter(e=>e.naturalWidth>0).length===3);
 await p.waitForTimeout(540);await snap('album');
 await click('#prints article:first-child button');
 await dialog('proof');await action('e','#putAway');assert(await p.locator('#note').isVisible());
 await click('#resume');await closed();
 if(!touch){
   await p.keyboard.down('w');await p.keyboard.down('Shift');
   await p.waitForFunction(()=>preview.p.z<50.45);await p.keyboard.down('Space');
   await p.waitForFunction(()=>preview.p.gliding&&preview.p.z<35&&preview.p.z>15);
   assert.deepEqual(await p.evaluate(()=>[preview.scene.getObjectByName('바람제비 TernBody').count,preview.scene.getObjectByName('활공막 끝의 바람결')?.visible]),[9,true]);
   await snap('soar');
   await p.waitForFunction(()=>preview.p.z<9);
   await p.keyboard.up('Space');await p.waitForFunction(()=>preview.arrived);await p.keyboard.up('w');await p.keyboard.up('Shift');
   await p.waitForFunction(()=>preview.scene.getObjectByName('발끝의 흙먼지와 물방울')?.visible,null,{timeout:2500});
   await p.waitForFunction(()=>preview.scene.getObjectByName('바람제비 TernBody').count===7);
   await snap('landing');
   await p.waitForFunction(()=>!preview.scene.getObjectByName('발끝의 흙먼지와 물방울').visible);
 }
 const saved=JSON.parse(await read());
 assert.deepEqual(saved.coast.postcards,ids);
 assert.deepEqual(await p.evaluate(({source,tab})=>[localStorage.getItem(source),sessionStorage.getItem(tab)],{source,tab}),['old-save-untouched','old-preview-untouched']);
 assert.equal(counters,3);assert.deepEqual(errors,[]);
 await p.context().close();console.log('PASS',shots,'ridge, chart route, lens, drag, local prints, reload, source saves'+(touch?'':', glide with swallows and land'));
}
async function run(){
 if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port;
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{
   if(!flags.includes('--touch'))await test(base,b,false);
   if(!flags.includes('--keys'))await test(base,b,true);
 }catch(e){
   const p=b.contexts().at(-1)?.pages().at(-1);
   if(p){
     await p.screenshot({path:path.join(out,'failure.jpg')}).catch(()=>{});
     console.log(await p.evaluate(()=>[window.preview?.p,document.querySelector('dialog[open]')?.id,document.querySelector('#hint').textContent,window.scopeEvents]).catch(()=>{}));
   }
   console.log(errors);throw e;
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
