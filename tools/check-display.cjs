// Chrome, isolated. No page of an existing traveller or remote counter is used.
const {chromium}=require('playwright'), fs=require('node:fs'), path=require('node:path');
const assert=require('node:assert/strict');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const out=path.resolve(__dirname,'../tmp/display-'+Date.now());
const pref='mumuplanet.display.v2',world='mumuplanet.journey.v2';
const sizes=[[1280,720],[390,844],[844,390],[768,1024],[1024,768],[640,360],[320,480]];
async function run(){
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const p=await b.newPage({viewport:{width:1280,height:720},hasTouch:true,serviceWorkers:'block'});
 try{
   fs.mkdirSync(out,{recursive:true});console.log(out);
   const errors=[];p.setDefaultTimeout(22000);
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,520))});
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.addInitScript(key=>{
     if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,coast:{kit:true,landed:true},waypoint:null,expedition:null,inside:false,door:null}));
   },world);
   const screenshot=async name=>{
     if(process.argv.includes('--images'))await p.screenshot({path:path.join(out,name+'.jpg'),quality:93});
   };
   const ready=()=>p.waitForFunction(()=>window.preview&&document.getElementById('load').hidden&&!preview.temple);
   const read=k=>p.evaluate(k=>localStorage.getItem(k),k);
   const down=async key=>{await p.keyboard.press(key);await p.waitForSelector('#note[open]')};
   const close=async()=>{await p.locator('#resume').tap();await p.waitForSelector('#note[open]',{state:'detached'});await p.waitForTimeout(240)};
   const select=async id=>{
     await p.locator('[data-detail='+id+']').tap();
     assert.deepEqual(await p.locator('[data-detail][aria-pressed=true]').evaluateAll(l=>l.map(e=>e.dataset.detail)),[id]);
   };
   const control=async()=>{await p.locator('#folio [data-page=manual]').tap();await p.waitForTimeout(700)};
   const live=()=>p.evaluate(()=>{
     const c=document.querySelector('#view');
     return {w:c.width,h:c.height,aspect:preview.camera.aspect,mode:preview.pace.mode,z:preview.p.z};
   });
   await p.goto(base+'/?audit&ridge');await ready();
   const source=await read(world);
   for(const [w,h] of sizes){
     await p.setViewportSize({width:w,height:h});await p.waitForTimeout(270);
     await down('m');
     const scroll=()=>p.evaluate(()=>['leaves','pages','chart'].map(id=>document.getElementById(id).scrollTop));
     assert.deepEqual(await scroll(),[0,0,0]);await close();
     await down('n');
     if(w===390||w===320){
       const pos=await p.locator('#title').boundingBox();
       assert(pos.y<h/3,'N should open the journey on narrow layouts '+pos.y);
     }
     await control();
     const rect=await p.locator('#resolution button').first().boundingBox();
     assert(rect.width>=44&&rect.height>=44);
     await select('detail');await screenshot(w+'-detail');await close();
     const d=await live();
     assert.equal(d.mode,'detail');assert.equal(d.w,Math.floor(w*1.5));assert.equal(d.h,Math.floor(h*1.5));
     assert.equal(d.aspect,w/h);assert.equal(d.z,51);
     await screenshot(w+'-play');
     await down('m');await control();await select('speed');await close();
     const s=await live();
     assert.equal(s.mode,'speed');assert(s.w<d.w&&s.h<d.h);
     assert.equal(await read(world),source);assert.equal(await read(pref),null);
     console.log('PASS',w,h,d.w+'×'+d.h,s.w+'×'+s.h);
   }
   await p.setViewportSize({width:1280,height:720});
   await p.goto(base+'/?audit');await ready();
   assert.equal((await live()).mode,'auto');await down('n');await control();await select('detail');await close();
   assert.equal(await read(pref),'detail');
   await p.reload();await ready();
   assert.equal((await live()).mode,'detail');await down('n');await control();await select('auto');await close();
   assert.equal((await live()).w,1280);
   await p.keyboard.down('w');await p.waitForFunction(()=>preview.p.z<50);await p.keyboard.up('w');
   assert.deepEqual(errors,[]);
   console.log('PASS preview isolation, preference reload, movement after resize');
 }catch(e){
   await p.screenshot({path:path.join(out,'failure.jpg')}).catch(()=>{});
   throw e;
 }finally{await require('./end-play.cjs')(b)}
}
run().catch(e=>{console.error(e);process.exitCode=1});
