// node tools/play-isolated.cjs tools/check-frostmane.cjs [--touch|--raw|--fallback|--outage|--film]
// One anonymous, synthetic save. Capture only this game's own canvas.
const {chromium}=require('playwright'),{spring,session,key}=require('./journey-fixture.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const args=new Set(process.argv.slice(2)),touch=args.has('--touch'),outage=args.has('--outage'),fallback=args.has('--fallback')||outage,raw=args.has('--raw'),film=args.has('--film');
const out=fs.mkdtempSync(path.resolve('tmp','frostmane-'));
console.log('OUTPUT',out);
(async()=>{
 const {ground}=await import('../src/v2/ground.js');
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const errors=[],loaded=[];
 try{
   const page=await session(b,{seed:{...spring,steed:true},touch,errors,prepare:async p=>{
     p.on('response',r=>{if(/\/(frost-mane|reserve)\//.test(r.url()))loaded.push([r.url().split('/').pop(),r.status()])});
     if(fallback||raw)await p.route('**/frost-mane/**',route=>route.request().url().endsWith('.gz')||fallback?route.fulfill({status:200,body:'not glb'}):route.continue());
     if(outage)await p.route('**/reserve/frostmane.bin',route=>route.fulfill({status:200,body:'damaged reserve'}));
     if(fallback)await p.route(/\/(?:sky-navigator\/(?:actions-v01\.glb|motions-v01\.json|action-contract-v01\.json|props-v02\.glb)|voyage\/props-v02\.bin|planet-craft\/\w+\.glb|reserve\/\w+\.pack)$/,
       route=>route.fulfill({status:200,body:'invalid test response'}));
   }});
   const snap=name=>page.screenshot({path:path.join(out,name+'.jpg'),quality:94});
   page.setDefaultTimeout(16000);
   const look=async a=>{await page.evaluate(a=>preview.look(a),a);await page.waitForTimeout(500)};
   const move=async(x,z,angle)=>page.evaluate(({x,y,z,angle})=>{
     Object.assign(preview.p,{x,y,z,face:Math.PI,grounded:true,vx:0,vy:0,vz:0,gliding:false,swim:false});
     preview.look(angle);
   },{x,y:ground(x,z),z,angle});
   const ride=()=>touch?page.locator('#use').tap():page.keyboard.press('e');
   const call=()=>touch?page.locator('#call').tap():page.keyboard.press('h');
   const stopRide=async()=>{await call();await page.waitForFunction(()=>!preview.pony.riding);await page.waitForTimeout(630)};
   const check=async()=>page.waitForFunction(()=>preview.pony.riding&&document.querySelector('#call').textContent.includes('내리기'));
   if(touch)await page.setViewportSize({width:390,height:844});
   await move(30,43.5,Math.PI/2);
   if(outage){
     await page.waitForTimeout(650);
     assert(loaded.some(([file])=>file==='frostmane.bin'));
     assert(await page.evaluate(()=>!preview.pony.riding&&!preview.scene.getObjectByName('SaddleFrame').parent.visible&&
       !document.querySelector('#use').textContent.includes('올라타기')));
     await page.unroute('**/reserve/frostmane.bin');
     await call();
   }
   await page.waitForFunction(()=>preview.scene.getObjectByName('SaddleFrame')?.getObjectByName('Barrel')&&document.querySelector('#use').textContent.includes('올라타기'));
   assert.equal(await page.evaluate(()=>!!preview.scene.getObjectByName('SaddleFrame').parent.userData.reserve),fallback);
   await page.waitForTimeout(620);
   await snap('before');
   if(film)await page.evaluate(()=>{
     const stream=preview.renderer.domElement.captureStream(30);
     const format=['video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp9','video/webm'].find(s=>MediaRecorder.isTypeSupported(s));
     const r=new MediaRecorder(stream,{mimeType:format,videoBitsPerSecond:9000000}),parts=[];
     r.ondataavailable=e=>parts.push(e.data);window.stopMovie=()=>new Promise(resolve=>{
        r.onstop=()=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.readAsDataURL(new Blob(parts,{type:format}));stream.getTracks().forEach(t=>t.stop())};r.stop();
     });r.start();
   });
   await ride();await check();await page.waitForTimeout(170);await snap('mount');await page.waitForTimeout(520);
   await snap('seat');
   assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast.steed,key),true);
   if(fallback){
     for(const f of ['frostmane.bin','actions-v01.bin','motions-v01.bin','action-contract-v01.bin','coast.bin','wild.bin'])
       assert(loaded.some(([id,status])=>id===f&&status===200),f);
     assert(await page.evaluate(()=>!!preview.scene.getObjectByName('Craft/PierLight')));
   }
   await page.evaluate(()=>{
     let actor;preview.scene.traverse(o=>{if(o.userData?.sockets?.ride)actor=o});
     const frame=preview.scene.getObjectByName('SaddleFrame'),rig=actor.userData.navigator;
     const left=frame.getObjectByName('PortRein'),right=frame.getObjectByName('StarboardRein');
     const v=actor.position.clone(),w=v.clone(),grip=v.clone();
     const point=bone=>frame.worldToLocal(rig.bones[bone].getWorldPosition(v));
     function distance(rein,side){
       const attr=rein.geometry.attributes.position;grip.setScalar(0);
       for(let i=attr.count-6;i<attr.count;i++)grip.add(w.fromBufferAttribute(attr,i));
       grip.multiplyScalar(1/6);
       return grip.distanceTo(frame.worldToLocal(rig.gripWorld(side,v)));
     }
     const samples=window.samples=[];
     window.sampling=true;
     const frameSample=now=>{
       if(!window.sampling||!preview.pony.riding)return;
       const {x,y,z}=point('Hips'),l=point('LeftFoot').distanceTo(w.set(.51,1.16,.004)),r=point('RightFoot').distanceTo(w.set(-.51,1.16,.004));
       samples.push({t:now,x,y,z,shoe:Math.max(l,r),grip:Math.max(distance(left,'Left'),distance(right,'Right')),speed:preview.pony.speed,visible:actor.visible&&frame.parent.visible});
       requestAnimationFrame(frameSample)
     };requestAnimationFrame(frameSample);
   });
   const cdp=await page.context().newCDPSession(page);
   const drag=async(type,points=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
   let stick;
   if(touch){
     stick=await page.locator('#stick').boundingBox();assert.ok(stick);
     const x=stick.x+stick.width*.5,y=stick.y+stick.height*.5;
     await drag('touchStart',[{x,y}]);await drag('touchMove',[{x:x+stick.width*.45,y}]);
   }else{
     await page.keyboard.down('d');
     if(film){await page.waitForTimeout(645);await snap('trot')}
     await page.keyboard.down('Shift')
   }
   await page.waitForTimeout(675);await snap('gallop');
   await page.waitForTimeout(525);await snap('gallop2');
   if(touch)await drag('touchEnd');else{await page.keyboard.up('d');await page.keyboard.up('Shift')}
   await page.waitForTimeout(580);
   const rows=await page.evaluate(()=>{window.sampling=false;return window.samples});
   const runs=rows.filter(s=>s.speed>=10),frames=rows.slice(1).map((s,i)=>s.t-rows[i].t).sort((a,b)=>a-b);
   const result={touch,loaded,errors,frames:rows.length,galloping:runs.length,p50:frames[Math.floor(frames.length*.5)],p95:frames[Math.floor(frames.length*.95)],
     hidden:rows.filter(s=>!s.visible).length,seatDrift:Math.max(...rows.map(s=>Math.hypot(s.x,s.z+.104))),
     bootError:Math.max(...rows.map(s=>s.shoe)),handError:Math.max(...rows.map(s=>s.grip))};
   console.log(result);fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify({result,rows},null,2));
   if(touch){
     for(const [width,height] of [[844,390],[768,1024],[1024,768],[640,360],[512,384],[384,512],[422,195],[195,422],[390,844]]){
       await page.setViewportSize({width,height});await page.waitForTimeout(470);await snap('touch-'+width);
       const box=await page.locator('#call').boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,'unreachable button '+width);
     }
   }
   if(film){
     await page.evaluate(()=>{
       let actor;preview.scene.traverse(o=>{if(o.userData?.sockets?.ride)actor=o});
       const head=actor.userData.navigator.bones.Head,v=actor.position.clone();
       window.orbit={frames:0,clipped:0};
       function sample(){
         if(!window.orbit)return;
         head.getWorldPosition(v).project(preview.camera);
         orbit.frames++;
         if(!actor.visible||Math.abs(v.x)>1||Math.abs(v.y)>1||Math.abs(v.z)>1)orbit.clipped++;
         requestAnimationFrame(sample);
       }
       sample();
     });
     await page.keyboard.down('z');await page.waitForTimeout(2560);await page.keyboard.up('z');
     const orbit=await page.evaluate(()=>{const a=window.orbit;window.orbit=null;return a});
     fs.writeFileSync(path.join(out,'orbit.json'),JSON.stringify(orbit));
     console.log('Orbit',orbit);
     assert.ok(orbit.frames>10&&orbit.clipped===0,'head cut off during camera turn');
   }
   await look(Math.PI);await snap('rear');
   await look(-Math.PI*.33);await snap('reverse');
   await look(0);await snap('front');
   await stopRide();await snap('off');
   if(film){
     const url=await page.evaluate(()=>window.stopMovie());fs.writeFileSync(path.join(out,url.startsWith('data:video/mp4')?'ride.mp4':'ride.webm'),Buffer.from(url.split(',')[1],'base64'));
   }
   await page.waitForFunction(()=>document.querySelector('#use').textContent.includes('올라타기'));
   await ride();await check();await page.waitForTimeout(750);
   if(touch)await page.locator('#leap').tap();else await page.keyboard.press('Space');
   await page.waitForFunction(()=>!preview.pony.riding);await page.waitForTimeout(880);
   await snap('landed');
   assert.ok(runs.length>3&&rows.length>10,'missing run samples');
   assert.equal(result.hidden,0);assert.ok(result.seatDrift<.003,'hips slip');
   assert.ok(result.bootError<.015,'stirrup miss');assert.ok(result.handError<.02,'rein miss');
   assert.deepEqual(errors,[]);console.log('PASS live saddle, reins, stirrups, gallop, dismount, remount, jump');
 }finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
