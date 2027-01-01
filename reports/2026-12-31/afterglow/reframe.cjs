// Compare lens positions without moving the hero, changing the renderer,
// winning a puzzle or overriding any camera coordinate. All normal exterior
// assets are present at once. For individual gate returns use world-check.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {session,spring,ids}=require('../../../tools/journey-fixture.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-camera-'));console.log(out);
const options=process.argv.slice(2),selected=options.filter(s=>!s.startsWith('--'));
(async()=>{
 const {parts}=await import('../../../src/v2/afterglow.js');
 const {gates}=await import('../../../src/core/Journey.js');
 const {atGate}=await import('../../../src/v2/ground.js');
 const errors=[],visits=[],report={errors,views:[]};
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{
   const seed={...spring,stirred:[],anchor:{...atGate(gates[1]),yaw:0}};
   const p=await session(browser,{seed,cleared:ids.slice(0,5),errors,visits,prepare:async p=>{
     await p.addInitScript(()=>{
       window.frame={next:[],site:'shadow',t:2.14};
       function hold(){
         if(window.frame&&window.preview?.film?.id==='stir')Object.assign(preview.film,window.frame);
         requestAnimationFrame(hold);
       }
       requestAnimationFrame(hold);
     });
   }});
   try{
     p.setDefaultTimeout(24000);
     const pose=async(site,t)=>{
       await p.evaluate(({site,t})=>Object.assign(frame,{site,t}),{site,t});
       await p.waitForFunction(name=>preview.scene.getObjectByName(name),site+'_'+parts[site][0]);
       await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))));
     };
     const subjects=selected.length?selected:ids.slice(0,5);
     for(const site of subjects)await pose(site,2.14);
     const views=options.includes('--low')?[[844,390],[320,568],[1024,768]]:[[1280,720],[390,844]];
     for(const [width,height] of views){
       await p.setViewportSize({width,height});await p.waitForTimeout(340);
       for(const site of subjects){
         for(const t of options.includes('--detail')?[.58,2.11,3.18,3.59,4.82,6.52]:[2.16,5.37]){
           await pose(site,t);
           const pic=site+'-'+width+'-'+Math.round(100*t);
           const state=await p.evaluate(()=>({site:preview.film.site,t:preview.film.t,camera:preview.camera.position.toArray()}));
           assert.equal(state.site,site);
           await p.screenshot({path:path.join(out,pic+'.jpg'),quality:92});
           report.views.push({...state,pic,width,height});
         }
       }
       console.log('PASS',width,subjects.join(' '));
     }
     assert.deepEqual(errors,[]);
   }finally{await p.context().close()}
 }finally{
   fs.writeFileSync(path.join(out,'camera.json'),JSON.stringify(report,null,2)+'\n');
   await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
