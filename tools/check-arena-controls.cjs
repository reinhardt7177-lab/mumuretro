const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {origin}=require('./journey-fixture.cjs');
const out=path.resolve('tmp','arena-'+Date.now());
fs.mkdirSync(out,{recursive:true});console.log(out);
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const touch=process.argv.includes('--touch');
 const p=await b.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1280,height:720},serviceWorkers:'block'});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon')){errors.push(e.text().slice(-760));if(errors.length<4)console.error(errors.at(-1))}});
 const snap=name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:93});
 try{
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   if(process.argv.includes('--links')){
     const key='mumuplanet.journey.v2';
     await p.addInitScript(key=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,'{"practiceTest":true}')},key);
     for(const [id,move] of Object.entries({balance:'저울추',shadow:'월식',sift:'수정 소나기',water:'너울',fire:'추적 불씨',strata:'되감기'})){
       await p.goto(origin+'/?chapter=4&court='+id,{waitUntil:'domcontentloaded'});
       await p.waitForFunction(move=>document.getElementById('load').hidden&&
         document.getElementById('monster').textContent===move&&document.getElementById('gun').getBoundingClientRect().width>0,move,{timeout:80000});
       assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),'{"practiceTest":true}');
       console.log('PASS isolated rehearsal',id);
     }
     assert.deepEqual(errors,[]);return;
   }
   await p.goto(origin+'/?audit&chapter=4&court=sift',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.preview?.temple?.battle&&!preview.flight&&!preview.film&&document.getElementById('load').hidden,null,{timeout:80000});
   await p.waitForTimeout(550);await snap('start');
   console.log(await p.evaluate(()=>[preview.temple.battle?.phase,preview.camera.fov,...['strike','spell','dodge','gun'].map(id=>{
     const el=document.getElementById(id),r=el.getBoundingClientRect();
     return [id,r.x,r.y,r.width,r.height,el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];
   })]));
   const tap=async(id,key)=>touch?p.locator('#'+id).tap({timeout:2500}):p.keyboard.press(key);
   await tap('gun','g');await p.waitForFunction(()=>preview.temple.battle.marks>0,null,{timeout:3000});
   await tap('spell','i');await p.waitForFunction(()=>preview.temple.battle.spellWait>0,null,{timeout:3000});
   await snap('magic');
   if(!touch){await p.keyboard.down('w');await p.keyboard.down('d')}
   await tap('dodge','k');
   await p.waitForFunction(()=>preview.temple.battle.cool>0,null,{timeout:2500});
   if(!touch){
     await p.keyboard.up('d');await p.keyboard.up('w');
     assert(await p.evaluate(()=>{const s=preview.temple.battle;return s.x>.01&&s.z<4.14}));
   }
   await p.waitForTimeout(310);
   await tap('strike','j');await p.waitForFunction(()=>preview.temple.battle.combo===1,null,{timeout:3000});
   await snap('sword');
   await p.waitForTimeout(1100);await snap('cast');
   assert.deepEqual(errors,[]);
   console.log('PASS actual controls',touch?'touch':'keyboard');
 }catch(e){await snap('failed');throw e}finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
