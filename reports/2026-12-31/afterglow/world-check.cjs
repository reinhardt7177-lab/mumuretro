// Film contact sheet. Supply synthetic spring history, then hold the actual
// return camera at the requested film time. Do not alter models or puzzle state.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {session,spring,stamped,ids,key,classic,trail}=require('../../../tools/journey-fixture.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-world-'));console.log(out);
const options=process.argv.slice(2);
const selected=options.filter(s=>!s.startsWith('--'));
const letters=options.includes('--letters'),calm=options.includes('--calm'),low=options.includes('--low');
const extra=options.includes('--all-views'),restore=options.includes('--reload'),quick=options.includes('--quick');
(async()=>{
 const {gates}=await import('../../../src/core/Journey.js'),{atGate}=await import('../../../src/v2/ground.js');
 const {parts}=await import('../../../src/v2/afterglow.js');
 const errors=[],visits=[],report={errors};
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{
  for(const item of selected.length?selected:ids){
   const id=['early','thaw'].includes(item)?'strata':item;
   const gate=gates.find(g=>g.id===id);assert.ok(gate);
   const step=ids.indexOf(id),prior=ids.slice(0,step);
   const anchor={...atGate(gate),yaw:id==='water'?-Math.PI/2:0};
   const seed={...item==='early'?stamped:spring,glacier:gate.ice,anchor,stirred:prior,
     clockSeen:item==='thaw',purified:letters?[...prior,id]:prior};
   const row=report[item]={photos:[],requests:[]};
   const p=await session(browser,{seed,cleared:[...prior,id],errors,visits,prepare:async p=>{
     p.on('request',r=>{if(/awaken-.*\.(bin|glb)/.test(r.url()))row.requests.push(r.url().split('/').at(-1))});
     if(calm)await p.emulateMedia({reducedMotion:'reduce'});
     p.setDefaultTimeout(105000);
     await p.addInitScript(()=>{
       window.holdTime=0;
       function hold(){
         if(window.holdTime!=null&&window.preview?.film)preview.film.t=window.holdTime;
         requestAnimationFrame(hold);
       }
       requestAnimationFrame(hold);
     });
   }});
   const shot=async(title,t)=>{
     if(t!=null)await p.evaluate(t=>{window.holdTime=t},t);
     await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))));
     const pic=item+title;
     const data=await p.evaluate(()=>{
       const v=preview,f=v.film;
       return {width:innerWidth,height:innerHeight,film:f?.id,site:f?.site,time:f?.t,
          camera:v.camera.position.toArray(),line:document.querySelector('#line').textContent,
          calls:v.renderer.info.render.calls,triangles:v.renderer.info.render.triangles,
          art:v.artLevel.value,pressure:v.artBudget.pressure};
     });
     await p.screenshot({path:path.join(out,pic+'.jpg'),quality:94});
     row.photos.push({pic,...data});
   };
   try{
     p.setDefaultTimeout(60000);
     await p.waitForFunction(id=>preview.film?.id===id,gate.ice?(item==='early'?'orbits':'heave'):'stir');
     if(low)await p.evaluate(()=>{preview.artLevel.value=3});
     if(!quick)await shot('-before',0);
     if(item==='thaw')assert.equal(await p.evaluate(()=>preview.film.remembered),true);
     await p.waitForFunction(name=>!!preview.scene.getObjectByName(name),id+'_'+parts[id][0]);
     await p.waitForFunction(name=>!!preview.scene.getObjectByName(name),id+'_Blossom');
     const expected=parts[id].filter(k=>k!=='Courier').map(k=>id+'_'+k);
     row.models=await p.evaluate(names=>names.filter(k=>preview.scene.getObjectByName(k)),expected);
     assert.deepEqual(row.models,expected);
     if(id==='water'){
       await p.waitForFunction(()=>!!preview.scene.getObjectByName('shadow_Lake'));
       row.acrossLake=await p.evaluate(()=>preview.scene.getObjectByName('shadow_Sail')?.visible);
       assert.equal(row.acrossLake,true);
     }
     await shot('',2.14);
     if(!quick)await shot('-second',4.85);
     const viewports=extra?[[390,844],[844,390],[1024,768],[768,1024],[640,360]]:[[390,844]];
     if(!quick)for(const [width,height] of viewports){
       await p.setViewportSize({width,height});await p.waitForTimeout(135);
       await shot('-'+width,2.14);
       if(['shadow','water','strata'].includes(id))await shot('-second-'+width,4.85);
     }
     await p.setViewportSize({width:1280,height:720});
     await p.evaluate(()=>window.holdTime=null);
     await p.keyboard.press('e');
     if(id==='fire'){
       await p.waitForFunction(()=>preview.film?.id==='hours'||!preview.film);
       if(await p.evaluate(()=>!!preview.film))await p.keyboard.press('e');
     }
     await p.waitForFunction(()=>!preview.film&&!preview.flight);
     await p.waitForTimeout(360);await shot('-return');
     assert.equal(await p.evaluate(()=>preview.hill.opened),item==='strata'||item==='thaw');
     row.sprouts=await p.evaluate(id=>{const m=preview.scene.getObjectByName(id+'_Blossom');return [m?.count,m?.visible]},id);
     assert.ok(row.sprouts[0]>=8&&row.sprouts[1],JSON.stringify(row.sprouts));
     if(restore){
       await p.reload({waitUntil:'domcontentloaded'});
       await p.waitForFunction(()=>window.preview&&!preview.flight&&document.querySelector('#load').hidden,null,{timeout:110000});
       assert.equal(await p.evaluate(()=>preview.film?.id??null),null);
       await p.waitForFunction(name=>!!preview.scene.getObjectByName(name),id+'_'+parts[id][0]);
       await p.waitForFunction(name=>preview.scene.getObjectByName(name)?.visible,id+'_Blossom');
       await shot('-reload');
       const data=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast,key);
       if(gate.ice)assert.ok(data.clockSeen);
       else assert.ok(data.stirred.includes(id));
     }
     assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
     assert.deepEqual(errors,[]);
     console.log('PASS',item,row.models.length,'pivot groups,',row.photos.length,'views',restore?'reload':'');
   }catch(e){
     await shot('-failure').catch(()=>{});
     console.error(item,errors.slice(0,2),row.photos.at(-1),row.requests);
     throw e;
   }finally{await p.context().close()}
  }
 }finally{
  fs.writeFileSync(path.join(out,'world.json'),JSON.stringify(report,null,2)+'\n');
  await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
