// A returning player has all six learning orbs, but has not yet broken
// any of the new seals. Use play-isolated.cjs, never a real player's save.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(url,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const folder=path.resolve('reports/2026-12-30/free-court','replies-'+Date.now());
fs.mkdirSync(folder,{recursive:true});console.log(folder);
const ids=['balance','shadow','sift','water','fire','strata'],key='mumuplanet.journey.v2';
const source=JSON.stringify({version:1,inside:false,door:null,coast:{landed:true,kit:true,arrived:true,
  met:true,sent:true,open:true,fixed:true,glacier:false,stirred:ids,erased:ids.slice(0,5),
  sheets:[true,true,true],stamped:true,replied:true,cleared:[false,false,true],crowned:true},
 expedition:{version:1,savedAt:Date.now(),progress:{mode:'planet',inShrine:false,
   position:[0,60,0],heading:[0,0,-1],cleared:ids,lab:{version:1,dials:[0,0,0]},
   forage:{version:1},map:{version:1},notebook:{version:1},kitchen:{version:1}}}});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const errors=[],result={};
 let p;
 const shot=id=>p.screenshot({path:path.join(folder,id+'.jpg'),scale:'css',quality:89});
 try{
   p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
   p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(0,320))});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.addInitScript(([key,source])=>{
     if(localStorage.getItem(key))return;
     localStorage.setItem(key,source);localStorage.setItem('mumuplanet.progress.v1','original');
     sessionStorage.setItem('mumuplanet.v2.trail.preview.1','preserve');
   },[key,source]);
   const coast=()=>p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.temple&&!preview.film&&!preview.flight);
   const progress=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
   await p.addInitScript({path:require.resolve('./arena-pilot.cjs')});
   await p.goto(url+'/?audit',{waitUntil:'domcontentloaded'});await coast();
   assert.deepEqual(await p.evaluate(()=>preview.book.cleared),ids);
   const chosen=ids.filter(id=>!process.argv.slice(2).length||process.argv.slice(2).includes(id));
   const expected=[];
   for(const id of chosen){
     await coast();
     await p.evaluate(id=>preview.visit(id),id);
     await p.waitForFunction(id=>preview.temple?.inside===id&&!preview.flight,id);
     if(!await p.evaluate(()=>!!preview.temple.battle)){
       await p.keyboard.press('n');await p.locator('#note').waitFor({timeout:6500});
       assert.match(await p.locator('#retry').textContent(),/여신 정화하기/);
       await p.locator('#retry').click();
     }
     await p.waitForFunction(()=>preview.temple?.battle,null,{timeout:7500});
     const detail=await p.evaluate(()=>{
       const room=preview.temple,scene=room.scene,opening=[],hits=[];
       let rig;
       scene.traverse(o=>{if(o.material?.uniforms?.jointWorld)rig=o.material.uniforms.jointWorld.value});
       if(!rig?.length)throw Error('No articulated keeper in combat');
       let i=0,last=-1;
       while(i++<5100&&room.battle){
         const s=room.battle;
         const n=scene.getObjectsByProperty('name','OpenClasp').length;
         const intended=s.hits-(s.phase==='strike'&&!s.landed?1:0);
         if(n!==intended||!room.battleHud.goal.includes(n+' / 3'))throw Error(s.id+' '+s.phase+' '+n+' expected '+intended);
         if(n!==last){opening.push(n);hits.push(s.phase);last=n}
         room.step(1/60,window.arenaPilot(s));
       }
       return {opening,hits,ticks:i,ended:!room.battle,bones:rig.length};
     });
     assert.deepEqual(detail.opening,[0,1,2,3]);assert.ok(detail.ended);
     expected.push(id);
     const saved=await progress();assert.deepEqual(saved.coast.purified,expected);
     assert.deepEqual(saved.expedition.progress.cleared,ids);
     result[id]=detail;console.log('PASS',id,detail.opening.join(' → '));
     if(await p.evaluate(()=>!!preview.temple))await p.evaluate(()=>preview.temple.leave());
   }
   await coast();await p.reload({waitUntil:'domcontentloaded'});await coast();
   assert.deepEqual((await progress()).coast.purified,expected);
   assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('mumuplanet.progress.v1'),sessionStorage.getItem('mumuplanet.v2.trail.preview.1')]),['original','preserve']);
   await p.keyboard.press('n');await p.locator('#note').waitFor({timeout:5500});
   assert.ok((await p.locator('#note').textContent()).includes('여신의 답장 '+expected.length+' / 6'));
   await shot('notebook');await p.keyboard.press('Escape');await p.locator('#note').waitFor({state:'hidden',timeout:4500});
   await p.evaluate(()=>{Object.assign(preview.p,{x:-4,y:2,z:83,grounded:true,vy:0,face:Math.PI});preview.look(0)});
   await p.waitForTimeout(1200);await shot('gate');
   result.chimes=await p.evaluate(()=>preview.scene.getObjectsByProperty('name','답장이 도착한 풍경').filter(o=>o.visible).map(o=>o.parent.name));
   assert.equal(result.chimes.length,expected.filter(id=>id!=='strata').length);
   assert.deepEqual(errors,[]);
   console.log('PASS reloaded, both originals preserved, exterior chimes',result.chimes.length);
 }catch(e){
   if(p)await shot('failed').catch(()=>{});throw e;
 }finally{
   fs.writeFileSync(path.join(folder,'proof.json'),JSON.stringify({result,errors},null,2));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
