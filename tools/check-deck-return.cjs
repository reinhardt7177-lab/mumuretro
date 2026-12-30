// A second trip on the same ship must bring the pilot back on screen.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(base,/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/);
const key='mumuplanet.journey.v2';
const folder=path.resolve('reports/2026-12-29/starlit-post','deck-'+Date.now());
fs.mkdirSync(folder);console.log(folder);
const {seed,ids}=require('./post-sail-save.cjs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const errors=[],result=[];
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(0,150))});
   await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
   const snap=id=>p.screenshot({path:path.join(folder,id+'.jpg'),scale:'css',quality:90});
   await p.addInitScript(({key,full})=>{
     if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(full));
     localStorage.setItem('mumuplanet.progress.v1','untouched');sessionStorage.setItem('mumuplanet.v2.trail.preview.1','untouched');
   },{key,full:seed(6,ids,true)});
   await p.goto(base+'/?audit',{waitUntil:'domcontentloaded'});

   for(let i=0;i<3;i++){
     await p.waitForFunction(()=>window.preview?.temple?.ship&&!preview.flight&&document.querySelector('#load').hidden);
     await p.waitForTimeout(450);
     const stage=await p.evaluate(()=>{
       const {scene,actor}=preview.temple;
       let seen=0,actors=0;
       scene.traverseVisible(o=>{
         if(o===actor.mesh)actors++;
         if(o.isSkinnedMesh){for(let q=o;q;q=q.parent)if(q===actor.mesh)seen++}
       });
       return {actors,seen,z:actor.position.z,body:!!actor.mesh.children.length};
     });
     result.push(stage);
     await snap('arrival-'+i);
     console.log('arrival',i,stage);
     assert.equal(stage.actors,1,'the same pilot is back on deck');
     assert.ok(stage.seen>0&&stage.body,'no visible pilot');
     await p.keyboard.down('w');
     try{await p.waitForFunction(z=>preview.temple.actor.position.z<z-1,stage.z,{timeout:8000})}
     finally{await p.keyboard.up('w')}
     if(i===2)break;
     await p.locator('#journal').click();await p.locator('#start').click();
     await p.waitForFunction(()=>!preview.temple&&!preview.film&&!preview.flight);
     await p.waitForFunction(()=>preview.scene.getObjectByName('우주 범선'));
     await p.evaluate(()=>Object.assign(preview.p,{x:3.6,z:98.2,y:1.76,vx:0,vz:0,vy:0,grounded:true}));
     await p.waitForFunction(()=>document.querySelector('#use:not([hidden])')?.textContent.includes('범선에 오르기'));
     await p.keyboard.press('e');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS same deck 3 times, walking on each visit');
 }finally{
   fs.writeFileSync(path.join(folder,'check.json'),JSON.stringify({errors,result},null,1));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
