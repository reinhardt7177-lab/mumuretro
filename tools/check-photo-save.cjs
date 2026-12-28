// Image encoding, quota failures and tab races. Synthetic data in temporary
// Chrome profiles. No public counter or personal photo album is accessed.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const server=require('../server/app.cjs').createAppServer({allowReview:true});
const world='mumuplanet.journey.v2',db='mumuplanet.postcards.v1';
async function check(base,b,noStore){
 const p=await b.newPage({viewport:{width:844,height:390},serviceWorkers:'block',acceptDownloads:true});
 const errors=[];p.setDefaultTimeout(35000);
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await p.addInitScript(({world,noStore})=>{
   localStorage.setItem(world,JSON.stringify({version:1,coast:{landed:true,kit:true},inside:false,door:null,waypoint:'water'}));
   if(noStore)Object.defineProperty(window,'indexedDB',{get(){throw Error('Quota unavailable')}});
   const original=HTMLCanvasElement.prototype.toBlob;
   let run;
   window.printMode='wait';
   HTMLCanvasElement.prototype.toBlob=function(cb,format,q){
     if(format!=='image/webp'||printMode==='now')return original.call(this,cb,format,q);
     window.printReady=false;
     run=how=>{
       if(how==='null')cb(null);
       else original.call(this,cb,how==='png'?'image/png':format,q);
     };
     window.printReady=true;
   };
   window.deliver=how=>{window.printReady=false;run(how)};
 },{world,noStore});
 await p.goto(base+'/?audit');
 await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.flight&&!preview.film);
 await p.evaluate(async()=>{
   const {vistas}=await import('./src/v2/postcards.js'),{ground}=await import('./src/v2/ground.js');
   const s=vistas[0],x=s.x+.8,z=s.z+1.1;
   Object.assign(preview.p,{x,z,y:ground(x,z),grounded:true,vy:0,vx:0,vz:0,swim:false});
   preview.look(s.bearing);
 });
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),world);
 const begin=async()=>{
   await p.waitForFunction(()=>document.querySelector('#use:not([hidden])')?.textContent.includes('관측경')||document.querySelector('#use:not([hidden])')?.textContent.includes('다시 찍기'));
   await p.keyboard.press('e');await p.waitForSelector('#scope[open]');
   await p.keyboard.press('f');await p.waitForSelector('#scope.aligned');
   await p.keyboard.press('e');await p.waitForFunction(()=>window.printReady);
   assert(await p.locator('#scope').isVisible(),'Controls became active while a photo was being processed');
   assert(await p.locator('#expose').isDisabled());
 };
 const proof=async()=>{
   await p.waitForFunction(()=>document.querySelector('#proof[open] #negative')?.naturalWidth);
   assert.equal(await p.evaluate(()=>preview.camera.zoom),1);
 };
 const finish=async()=>{await p.keyboard.press('e');await p.waitForFunction(()=>!document.querySelector('dialog[open]'))};
 const original=await read();
 await begin();
 if(noStore){
   await p.evaluate(()=>deliver('png'));await proof();
   await p.waitForFunction(()=>document.querySelector('#proof')?.textContent.includes('이번 탐험'));
   assert.deepEqual((await read()).coast.postcards,['pier']);
   const download=p.waitForEvent('download');await p.locator('#keepsake').click();
   assert.match((await download).suggestedFilename(),/\.png$/);
   await finish();
 }else{
   // Cancelling before conversion must not produce a ghost postcard.
   await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('dialog[open]'));
   await p.evaluate(()=>deliver('ok'));await p.waitForTimeout(320);
   assert.deepEqual(await read(),original);
   assert.equal(await p.locator('#proof').isVisible(),false);
   await begin();await p.evaluate(()=>deliver('null'));
   await p.waitForFunction(()=>document.querySelector('#scope[open]')&&!document.querySelector('#expose').disabled);
   assert.deepEqual(await read(),original);
   await p.keyboard.press('Escape');
   // A second tab wrote a newer journey while the camera was busy.
   await begin();
   const other=await p.evaluate(k=>{
     const state=JSON.parse(localStorage.getItem(k));state.waypoint='shadow';
     localStorage.setItem(k,JSON.stringify(state));return state;
   },world);
   await p.evaluate(()=>deliver('ok'));await proof();
   assert.deepEqual(await read(),other);
   assert((await p.locator('#proof').textContent()).includes('이번 탐험'));
   assert.equal(await p.evaluate(async name=>(await indexedDB.databases()).some(d=>d.name===name),db),false);
   await finish();
 }
 assert.deepEqual(errors,[]);await p.context().close();
 console.log('PASS',noStore?'Unavailable storage, download fallback':'Cancel, conversion error and later tab progress');
}
(async()=>{
 if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{await check(base,browser,false);await check(base,browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
