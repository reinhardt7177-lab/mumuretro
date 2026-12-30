// Reusable visual stations, photographed in the running renderer. Use play-isolated.cjs.
// POST_RUN is a new evidence directory, POST_SECTIONS restricts the route for art iteration.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=process.env.AUDIT_URL||'http://127.0.0.1:5512',label=process.env.POST_RUN||String(Date.now());
assert.match(label,/^[a-z0-9_-]+$/i);
assert.match(origin,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const out=path.resolve('reports/2026-12-29/starlit-post',label);
fs.mkdirSync(out);console.log(out);
const target=process.env.POST_SECTIONS?.split(','),doSection=k=>!target||target.includes(k);
const mobile=!!process.env.POST_MOBILE,wide=mobile?{width:844,height:390}:{width:1280,height:720};
const report={wide,mobile,errors:[],samples:{},frames:{}};
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 let p;
 try{
   p=await b.newPage({viewport:wide,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,serviceWorkers:'block'});
   p.setDefaultTimeout(85000);
   p.on('pageerror',e=>{report.errors.push(e.message);console.error(e.stack)});
   p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon')){report.errors.push(m.text().slice(-250));console.error(report.errors.at(-1))}});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   const wait=(fn,a)=>p.waitForFunction(fn,a);
   const open=async key=>{
     await p.goto(origin+'/?chapter='+key+'&audit',{waitUntil:'domcontentloaded'});
     await wait(()=>window.preview&&document.querySelector('#load').hidden);
     if(key===0||key==='6&echo')await p.locator('#signalStart button').click();
     else await wait(()=>!preview.flight&&!preview.film);
   };
   const shot=async id=>{
     report.frames[id]=await p.evaluate(()=>{
       const g=preview,r=g.renderer.info;
       return {scene:g.temple?.inside||g.film?.id||g.temple?.film?.id||g.temple?.name||'coast',
        t:g.film?.t??g.temple?.film?.t??g.temple?.voyage?.t,position:g.camera.position.toArray(),draws:r.render.calls,tris:r.render.triangles,...r.memory};
     });
     await p.screenshot({path:path.join(out,id+'.jpg'),quality:89,scale:'css'});console.log('shot',id);
   };
   const sample=async(id,n=110)=>{
     const stats=await p.evaluate(n=>new Promise(resolve=>{
       const rows=[];let last=0;
       function frame(){
         const r=preview.renderer.info,t=performance.now();
         if(last)rows.push([t-last,r.render.calls,r.render.triangles]);
         last=t;
         if(rows.length<n)return requestAnimationFrame(frame);
         const counts=k=>{const sorted=rows.map(a=>a[k]).sort((a,b)=>a-b);return [.5,.95,1].map(q=>+sorted[Math.ceil(n*q)-1].toFixed(2))};
         resolve({n,gap:counts(0),over33:rows.filter(a=>a[0]>33.4).length,calls:counts(1),triangles:counts(2)});
       }requestAnimationFrame(frame);
     }),n);report.samples[id]=stats;console.log(id,stats.gap,stats.calls[0],stats.triangles[0]);
   };
   const stand=async(x,y,z,yaw=0)=>{
     await p.evaluate(([x,y,z,yaw])=>{
       Object.assign(preview.p,{x,y,z,vy:0,grounded:true,swim:false,face:Math.PI-yaw});preview.look(yaw);
     },[x,y,z,yaw]);await p.waitForTimeout(900);
   };
   if(doSection('ship')){
     await open(0);
     for(const [id,t] of [['omen',1.3],['rings',4.3],['oracle',6.15],['light',8.35]]){
       await wait(t=>preview.temple?.voyage?.t>=t,t);await shot(id);
     }
     await wait(()=>preview.temple?.film?.id==='wake'&&preview.temple.film.t>=5.35);await shot('red');
     await wait(()=>preview.temple?.film?.id==='wake'&&preview.temple.film.t>=7.62);await shot('watch');
     await wait(()=>preview.temple?.shortcut);await shot('deck');await sample('deck');
     await p.keyboard.down('w');await wait(()=>preview.temple.actor.position.z<6.2);await p.keyboard.up('w');
     await shot('crew');await sample('crew');
     await p.keyboard.down('s');await wait(()=>preview.temple.actor.position.z>9.55);await p.keyboard.up('s');
     await wait(()=>preview.temple.shortcut);await p.keyboard.press('e');
     await wait(()=>preview.temple?.film?.id==='haul'&&preview.temple.film.t>=.68);await shot('haul');
     await wait(()=>preview.film?.id==='dawn'&&preview.film.t>3);await shot('land');
     await p.locator('#skip').click();await wait(()=>!preview.flight&&!preview.film);
     await shot('quay');await sample('quay');
   }
   if(doSection('station')){
     await open(4);
     await p.waitForFunction(()=>preview.scene.getObjectByName('ChestnutCart'),null,{timeout:12500});
     await stand(-4.02,1.5,1.36,-.29);await shot('bakery');
     await p.keyboard.press('e');await p.locator('#chat').waitFor({timeout:3500});await p.waitForTimeout(300);
     await shot('answerRack');await p.keyboard.press('Escape');
     await p.locator('#chat').waitFor({state:'hidden',timeout:3500});
     await p.evaluate(()=>{preview.lettersState.bread=0;preview.lettersState.replied=false});
     await p.waitForTimeout(440);await shot('bread');
     await p.keyboard.press('e');await p.locator('#chat').waitFor({timeout:3500});await p.waitForTimeout(300);
     await shot('forSol');await p.keyboard.press('Escape');
     await p.locator('#chat').waitFor({state:'hidden',timeout:3500});
     await stand(-9.87,1,14.54,-.3);await shot('wet');
     await p.keyboard.press('e');
     await p.waitForFunction(()=>preview.thaw.found[0],null,{timeout:6500});
     await p.waitForTimeout(640);await shot('received');
     await p.locator('#answers button').first().click({timeout:5200});await p.waitForTimeout(380);
     assert.ok(await p.evaluate(()=>{
       const wet=preview.scene.getObjectByName('DampEdge'),flag=preview.scene.getObjectByName('LakePennant');
       return !wet.visible&&flag.rotation.x>1.5;
     }));
     await shot('dry');
   }
   if(doSection('seat')){
     await open(5);
     await wait(()=>preview.hill.up&&!preview.film);
     await p.waitForFunction(()=>preview.scene.getObjectByName('SnowShelf')?.visible,null,{timeout:12000});
     await stand(.8,1.5,-8.55);await shot('layers');await sample('layers',90);
     await stand(6.25,2.45,-12.5,1.39);await shot('boot');
     const can=await p.evaluate(()=>{
       const h=preview.hill;
       for(const z of [-11.18,-12.7]){
         for(const y of [4.35,3.4,2.45])h.cast({x:-3.25,y,z,grounded:true,face:Math.PI});
       }
       return h.bare;
     });
     assert.ok(can,'the blue layer should be exposed');
     const height=await p.evaluate(()=>preview.hill.knotY);
     await stand(1.85,height,-12.4);await shot('knot');
     await p.keyboard.press('e');await p.waitForFunction(()=>preview.hill.string===1,null,{timeout:5000});
     await stand(-3.25,2.45,-12.76);await shot('stool');
     await p.keyboard.press('e');await p.waitForFunction(()=>preview.film?.id==='seat',null,{timeout:5500});
     for(const [id,t] of [['snowface',2.55],['memory',5.7],['source',8.67],['seatlast',12.42],['trail',16]]){
       await wait(t=>preview.film?.t>=t,t);await shot(id);
     }
     assert.ok(await p.evaluate(()=>preview.hill.done&&!!preview.scene.getObjectByName('시간의 여신 · 잔상')));
     await wait(()=>!preview.film);
     await stand(-3.25,2.45,-12.91);
     await wait(()=>document.querySelector('#use').textContent.includes('앉기'));
     await p.keyboard.press('e');
     await wait(()=>preview.scene.getObjectByName('달빛에 떠오른 자국')?.visible,null,6500);
     await p.waitForTimeout(1250);await shot('sitting');
     await stand(-1.69,2.45,-11.26,.18);await shot('moonprints');
     const traces=await p.evaluate(()=>preview.hill.traces(true));
     assert.ok(traces.length>0);
     for(const q of traces){
       await stand(q.x,2.45,q.z);
       await wait(era=>preview.hill.seen.has(era),q.era);
     }
     assert.equal(await p.evaluate(()=>preview.hill.seen.size),5);
     console.log('PASS moon prints',traces.map(q=>q.era));
   }
   if(doSection('town')||doSection('rooms')){
     await open(4);
     if(doSection('town')){
       await shot('village');await sample('village');
       await stand(-3,1.5,2.93,-.18);await shot('baker');await sample('baker');
       await stand(6,1.5,3.92,.14);await shot('wheel');
       await stand(-9,1.75,16);await shot('post');
       await stand(0,14.5,51,Math.PI);await shot('ridge');await sample('ridge');
     }
     if(doSection('rooms')){
       for(const key of ['balance','shadow','sift','water','fire','strata']){
         await wait(()=>!preview.temple&&!preview.flight&&!preview.film);
         const t=Date.now();await p.evaluate(id=>preview.visit(id),key);
         await wait(id=>preview.temple?.inside===id&&!preview.flight,key);
         const enter=Date.now()-t;await p.waitForTimeout(500);await shot(key);await sample(key,60);
         report.samples[key].enter=enter;
         await p.locator('#journal').click();await p.locator('#start').click();
       }
     }
   }
   if(doSection('ice')){
     await open(2);await shot('twins');await sample('twins');
     await stand(-4,1.5,.53,-.25);await shot('keeper');
     await open(5);await wait(()=>!preview.film);await stand(3,1.5,-15.92);await shot('box');
     await stand(.8,1.5,-8.55);await shot('hill');await sample('hill');
   }
   if(doSection('end')){
     await open('6&echo');
     for(const [id,t] of [['throw',1.5],['ray',5.5],['answer',10.2],['other',16],['white',21.2],['readingChild',24.34],['question',26.34],['firefly',30.5]]){
       await wait(t=>preview.film?.id==='send'&&preview.film.t>=t,t);await shot(id);
     }
   }
   assert.deepEqual(report.errors,[]);
 }catch(e){
   if(p)await p.screenshot({path:path.join(out,'failed.jpg'),timeout:4500,scale:'css'}).catch(()=>{});
   throw e;
 }finally{
   fs.writeFileSync(path.join(out,'scene.json'),JSON.stringify(report,null,2));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
