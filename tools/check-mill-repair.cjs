// Local Chrome only. Synthetic progress lives in an anonymous profile owned by play-isolated.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const origin=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(origin,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const args=process.argv.slice(2),want=key=>!args.length||args.includes(key);
const key='mumuplanet.journey.v2',classic='mumuplanet.progress.v1',trail='mumuplanet.v2.trail.preview.1';
const out=path.resolve('reports/2026-12-29/starlit-post','waterworks-'+Date.now());
fs.mkdirSync(out);console.log(out);
const wide={width:1280,height:720};
const warnings=[],loads=[];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 let p;const errors=[],results=[];
 try{
   const wait=(fn,a,timeout=11000)=>p.waitForFunction(fn,a,{timeout});
   const snap=id=>p.screenshot({path:path.join(out,id+'.jpg'),quality:90,scale:'css'});
   const started=async(seed,touch=false,naked=false)=>{
     if(p)await p.context().close();
     p=await browser.newPage({viewport:wide,serviceWorkers:'block',hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
     p.setDefaultTimeout(110000);
     p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
     p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon')&&!m.text().includes('net::ERR_FAILED'))errors.push(m.text().slice(-300))});
     const timed=/waterworks\.(bin|glb)$/;
     p.on('request',r=>{if(timed.test(r.url()))loads.push(['start',r.url(),Date.now()])});
     p.on('requestfinished',r=>{if(timed.test(r.url()))loads.push(['done',r.url(),Date.now()])});
     p.on('requestfailed',r=>{if(timed.test(r.url()))loads.push(['error',r.url(),Date.now(),r.failure()])});
     if(naked)await p.route(timed,r=>r.abort());
     p.on('console',m=>{if(m.type()==='warning'&&m.text().includes('우편 소품'))warnings.push(m.text())});
     await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
     if(seed)await p.addInitScript(({seed,key,classic,trail})=>{
       if(localStorage.getItem(key))return;
       localStorage.setItem(key,JSON.stringify({version:1,coast:seed,inside:false,door:null}));
       localStorage.setItem(classic,'preserve me');sessionStorage.setItem(trail,'keep me');
     },{seed,key,classic,trail});
     await p.goto(origin+'/?audit',{waitUntil:'domcontentloaded'});
     await wait(()=>window.preview&&document.querySelector('#load').hidden,null,110000);
   };
   const verifyLegacy=async()=>assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
   const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast,key);
   const high={landed:true,kit:true,arrived:true,met:true,open:false,up:true};
   const at=async(x,z,angle=0)=>{
     await p.evaluate(([x,z,angle])=>{
       Object.assign(preview.p,{x,y:preview.up?12.06:1.5,z,vx:0,vz:0,vy:0,swim:false,face:Math.PI+angle,grounded:true});
       preview.look(angle);
     },[x,z,angle]);
   };
   const tap=async(label,id,touch=false)=>{
     await wait(label=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes(label),label);
     if(touch)await p.locator('#use').tap();else await p.keyboard.press('e');
     if(id)await wait(id=>preview.film?.id===id,id);
   };
   const done=async()=>{
     await wait(()=>!preview.film,null,26000);
     await verifyLegacy();
   };
   const kit=async()=>wait(()=>preview.scene.getObjectByName('TroughLeaf')?.visible,null,23000);
   const read=async(name)=>{
     const sample=await p.evaluate(fast=>{
       const {scene,mill,up,film,camera,wheel}=preview;
       const nodes={};
       for(const id of ['빠진 홈통','먼 홈통','먼 수문','TroughLeaf','LatchTongue','LatchPost','FrostGantry','RimeFringe','LiftEnamel','PacketBell','BellTongue','여울의 무지개','첫 출항 신호기']){
         const part=scene.getObjectByName(id);
         if(!part)continue;
         let on=true;
         for(let o=part;o;o=o.parent)if(!o.visible)on=false;
         const center=part.position.clone().set(0,0,0).applyMatrix4(part.matrixWorld).project(camera);
         nodes[id]={on,x:part.rotation.x,z:part.rotation.z,alpha:part.material?.opacity,at:center.toArray()};
       }
       // Do not queue a compositor screenshot between two shots of one
       // short cut. Read the current camera before the next simulation tick.
       let image;
       if(fast){
         const r=preview.renderer;
         r.render(scene,camera);
         image=r.domElement.toDataURL('image/jpeg',.91);
       }
       return {nodes,up,mill,angle:wheel.rotation.z,id:film?.id,t:film?.t,line:document.querySelector('#line').textContent,image};
     },['gate','lifted','haul'].includes(name));
     const image=sample.image;delete sample.image;
     results.push({name,...sample});
     if(image)fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(image.split(',')[1],'base64'));
     else await snap(name);
     return sample;
   };
   if(want('repair')){
     await started({landed:true,kit:true,arrived:true});
     await at(6.5,2.09);await kit();
     await tap('여울','meet');await done();
     await at(3.65,-6.25);await tap('수로로','ride');
     await wait(()=>preview.film?.t>.91);await read('ride');await done();
     await at(4.2,-15.45,-1.54);await p.waitForTimeout(320);
     const before=await read('frozen');
     assert.ok(before.up&&before.nodes.FrostGantry.on&&before.nodes.RimeFringe.on&&!before.nodes['먼 수문'].on);
     assert.equal(before.nodes['여울의 무지개'].on,false);
     await tap('녹이기','leak');
     await wait(()=>preview.film?.t>.138);await read('gate');
     await wait(()=>preview.film?.t>1.96);await read('broken');await done();
     await at(4.2,-10.6,-1.57);await tap('홈통 살펴보기','wet');
     await wait(()=>preview.film?.t>.227);
     const wet=await read('wet');
     assert.ok(!wet.nodes.RimeFringe.on&&wet.nodes.LatchTongue.x>1&&!wet.mill.fixed&&wet.mill.leaked);
     await done();
     await at(4.2,-15.45);await tap('얼리기','freeze');
     await wait(()=>preview.film?.t>.8);await read('freeze');await done();
     await at(4.2,-10.6,-1.54);await tap('홈통 끼우기','fit');
     await wait(()=>preview.film?.t>.193);await read('lifted');
     await wait(()=>preview.film?.t>.83);
     const fit=await read('clasp');
     assert.equal(fit.nodes.LatchTongue.x,0);
     assert.equal(Math.abs(fit.nodes['빠진 홈통'].x),0);assert.ok(!fit.nodes['먼 홈통'].on&&fit.nodes.TroughLeaf.on);
     await done();
     const saved=await state();assert.ok(saved.fixed&&!saved.open&&saved.up&&!saved.sent);
     await p.reload({waitUntil:'domcontentloaded'});
     await wait(()=>window.preview&&document.querySelector('#load').hidden,null,110000);await kit();
     assert.ok(await p.evaluate(()=>preview.up&&preview.mill.fixed&&preview.scene.getObjectByName('LatchTongue').rotation.x===0));
     await at(4.2,-15.45);await tap('녹이기','flow');
     await wait(()=>preview.film?.t>1.18);
     assert.match((await read('race')).line,/아까 그 틈/);
     await wait(()=>preview.film?.t>3.19);
     const flow=await read('rainbow');
     assert.ok(flow.nodes['여울의 무지개'].on&&flow.nodes['여울의 무지개'].alpha>.18);
     await done();await at(3.65,-6.25);await tap('선착장','ride');await done();
     await at(6,3.92,-.186);await p.waitForTimeout(460);await read('dock');
     await at(4.54,3.02);await tap('모래','sail');
     await wait(()=>preview.film?.t>5.73,null,15500);await read('haul');
     await wait(()=>preview.film?.t>7.14);
     assert.equal((await state()).sent,false);
     const strike=await p.evaluate(()=>new Promise(resolve=>{
       const frame=()=>{
         const t=preview.film?.t,bell=preview.scene.getObjectByName('PacketBell'),tongue=preview.scene.getObjectByName('BellTongue');
         if(!t||t>8.4)return resolve({missed:true,t});
         if(t<8.135)return requestAnimationFrame(frame);
         resolve({t,bell:bell.rotation.z,hammer:tongue.rotation.z});
       };
       requestAnimationFrame(frame);
     }));
     results.push({strike});assert.ok(Math.abs(strike.bell)>.22&&Math.abs(strike.hammer-strike.bell)>.08);
     const ringing=await read('ring');
     assert.ok(ringing.nodes.PacketBell.on&&ringing.nodes['첫 출항 신호기'].on);
     await done();assert.equal((await state()).sent,true);await read('afloat');
     console.log('PASS | meet, lift, leak, wet, freeze, fit, reload, flow, bell, departure');
   }
   for(const mode of ['direct','fallback'])if(want(mode)){
     const absent=mode==='fallback';
     await started(high,true,absent);
     await p.setViewportSize(absent?{width:844,height:390}:{width:390,height:844});
     await at(4.2,-10.6,-1.57);
     if(!absent)await kit();
     await tap('홈통 끼우기','fit',true);
     await wait(()=>preview.film?.t>.82);
     const fit=await read(mode+'-latch');
     assert.equal(fit.nodes['먼 홈통'].on,absent);assert.equal(fit.nodes['먼 수문'].on,absent);
     assert.ok(!fit.mill.leaked&&fit.mill.fixed);
     await done();
     await at(4.2,-15.45);await tap('녹이기','flow',true);
     await wait(()=>preview.film?.t>3.04);
     assert.match((await read(mode+'-wheel')).line,/홈통부터/);await done();
     const saved=await state();assert.ok(saved.fixed&&saved.open&&!saved.leaked&&!saved.sent);
     if(absent)assert.ok(warnings.some(m=>m.includes('waterworks')));
     console.log('PASS | '+mode+' one thaw with touch');
   }
   if(want('snow')){
     await started({...high,up:false,open:true,fixed:true,sent:true,glacier:true});
     await at(-6,1.2);
     await p.keyboard.down('w');
     try{await wait(()=>preview.scene.getObjectByName('눈길의 발자국').count>=5)}
     finally{await p.keyboard.up('w')}
     const frame=await p.evaluate(async()=>{
       const T=await import('three'),{renderer,scene}=preview;
       const feet=scene.getObjectByName('눈길의 발자국');
       const m=new T.Matrix4();
       const pos=[];
       for(let i=0;i<feet.count;i++){feet.getMatrixAt(i,m);pos.push(m.elements.slice(12,15))}
       const [x,y,z]=pos[1];
       const c=new T.PerspectiveCamera(31,renderer.domElement.width/renderer.domElement.height,.1,50);
       c.position.set(x,y+2.05,z+.153);c.lookAt(x,y,z);
       renderer.render(scene,c);
       const frame=renderer.domElement.toDataURL('image/jpeg',.96);
       return {frame,pos,visible:feet.visible,capacity:feet.instanceMatrix.count};
     });
     fs.writeFileSync(path.join(out,'heel.jpg'),Buffer.from(frame.frame.split(',')[1],'base64'));
     delete frame.frame;results.push(frame);
     assert.ok(frame.visible&&frame.capacity===32&&frame.pos.length>=5);
     for(const p of frame.pos)assert.ok(Math.abs(p[1]-1.511)<.001);
     assert.ok((frame.pos[0][0]-frame.pos[1][0])*(frame.pos[1][0]-frame.pos[2][0])<0);
     await verifyLegacy();await snap('walk');
     console.log('PASS | star on snow, alternating stride',frame.pos.length);
   }
   assert.deepEqual(errors,[]);
 }catch(error){
   if(p){
     console.error(await p.evaluate(()=>[!!window.preview,document.querySelector('#use')?.textContent,preview?.p?.x,preview?.p?.z,preview?.film?.id,preview?.film?.t,preview?.mill,document.querySelector('#chat')?.open]).catch(()=>null));
     await p.screenshot({path:path.join(out,'error.jpg'),quality:90,timeout:7500}).catch(()=>{});
   }
   throw error;
 }finally{
   fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({errors,warnings,loads,results},null,2));
   await require('./end-play.cjs')(browser);
 }
})().catch(error=>{console.error(error);process.exitCode=1});
