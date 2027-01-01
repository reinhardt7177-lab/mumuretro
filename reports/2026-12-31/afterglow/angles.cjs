// Sweep normal sights from the western ice gate. Real camera and collisions.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spring,session,ids}=require('../../../tools/journey-fixture.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-angle-'));console.log(out);
(async()=>{
 const {gates}=await import('../../../src/core/Journey.js'),{atGate}=await import('../../../src/v2/ground.js');
 const anchor={...atGate(gates[5]),yaw:0};
 const errors=[],views=[];
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
   const p=await session(browser,{seed:{...spring,anchor,glacier:true,clockSeen:true,stirred:ids.slice(0,5),hill:{string:2,seen:['blue','white']}},cleared:ids,errors});
   try{
     await p.waitForFunction(()=>!preview.film&&!preview.flight&&preview.scene.getObjectByName('strata_Clock'));
     await p.waitForTimeout(1200);
     for(const [width,height] of [[720,405],[390,844]]){
       await p.setViewportSize({width,height});
       for(const n of [-20,0,16,30,49,65,80,104,119,132,150,164,180,197,220,259,303]){
         await p.evaluate(n=>preview.look(n/100),n);
         await p.waitForTimeout(320);
         const coords=await p.evaluate(()=>({yaw:preview.yaw,at:[preview.p.x,preview.p.z],eye:preview.camera.position.toArray()}));
         views.push({n,width,...coords});await p.screenshot({path:path.join(out,width+'-'+n+'.jpg'),quality:89});
       }
     }
     assert.deepEqual(errors,[]);
     console.log('PASS',views.length,'sight lines');
   }finally{await p.context().close()}
 }finally{fs.writeFileSync(path.join(out,'angles.json'),JSON.stringify({views,errors},null,2));await require('../../../tools/end-play.cjs')(browser)}
})().catch(e=>{console.error(e);process.exitCode=1});
