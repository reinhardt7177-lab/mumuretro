// node tools/play-isolated.cjs tools/check-sky-play.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {session,key,classic,trail}=require('./journey-fixture.cjs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11']});
 const errors=[],out=path.resolve('tmp','bell-flight-'+Date.now());
 fs.mkdirSync(out,{recursive:true});console.log(out);
 try{
   const touch=process.argv.includes('--touch');
   const page=await session(b,{touch,seed:{kit:true,rest:'ridge',signal:true,landed:true},errors});
   if(touch)await page.setViewportSize({width:390,height:844});
   const ready=()=>page.waitForFunction(()=>window.preview&&preview.scene.getObjectByName('SkyCurrent')&&document.querySelector('#load').hidden,null,{timeout:40000});
   const snap=id=>page.screenshot({path:path.join(out,id+'.jpg'),quality:91});
   await ready();
   if(!touch){
     // From the ridge, walk to the cliff with ordinary movement input.
     const walk=async(key,until)=>{
       await page.keyboard.down(key);
       try{await page.waitForFunction(until,null,{timeout:6500})}
       catch(err){console.error(await page.evaluate(()=>preview.p));await snap('path');throw err}
       finally{await page.keyboard.up(key)}
     };
     await walk('w',()=>preview.p.z<45.55);
     await walk('d',()=>preview.p.x>6.78);
   }
   const order=touch?['cape','grove','falls']:['falls','grove','cape'];
   for(const [i,id] of order.entries()){
     if(touch||i)await page.evaluate(async id=>{
       const {sites}=await import('/src/v2/bellTrail.js'),{ground}=await import('/src/v2/ground.js');
       const {x,z}=sites.find(b=>b.id===id),{p}=preview;
       Object.assign(p,{x,z:z+1.7,y:ground(x,z+1.7),vx:0,vy:0,vz:0,grounded:true,face:Math.PI});
       preview.look(0);
     },id);
     await page.waitForTimeout(1100);
     await snap(id);
     console.log(id,await page.evaluate(()=>[preview.p.x,preview.p.z,preview.combat.foe?.id,document.querySelector('#use').textContent]));
     await page.waitForFunction(()=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes('바람종'),null,{timeout:4800});
     if(touch)await page.locator('#use').tap();
     else await page.keyboard.press('e');
     await page.waitForFunction(([key,n])=>JSON.parse(localStorage.getItem(key)).coast?.windBells?.length===n,[key,i+1],{timeout:3800});
   }
   let cd;
   if(touch){
     cd=await page.context().newCDPSession(page);
     const box=await page.locator('#leap').boundingBox();
     await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
   }else await page.keyboard.down('Space');
   await page.waitForFunction(()=>preview.p.gliding&&preview.p.lift>0&&preview.p.y>(preview.p.z>67?13:18),null,{timeout:12000});
   await snap('soar');
   if(touch)await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else await page.keyboard.up('Space');
   await page.reload({waitUntil:'domcontentloaded'});await ready();
   assert.deepEqual(await page.evaluate(()=>preview.book.coast.windBells),order);
   assert.deepEqual(await page.evaluate(([a,b])=>[localStorage.getItem(a),sessionStorage.getItem(b)],[classic,trail]),['preserve me','keep me']);
   assert.deepEqual(errors,[]);
   console.log('PASS optional discovery, three bells, lift, save restoration, original keys preserved');
   await page.context().close();
 }catch(e){console.error(errors);throw e}finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
