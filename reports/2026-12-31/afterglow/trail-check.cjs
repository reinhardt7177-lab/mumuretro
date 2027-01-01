// A real return and optional route from a saved spring. No changes to positions or quest state.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {session,spring,key,classic,trail}=require('../../../tools/journey-fixture.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-trail-'));console.log(out);
(async()=>{
 const {gates}=await import('../../../src/core/Journey.js'),{atGate}=await import('../../../src/v2/ground.js');
 const anchor={...atGate(gates[1]),yaw:0};
 const cleared=['balance','fire','shadow'],errors=[],visits=[],record={errors,views:[]};
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{
   const p=await session(browser,{seed:{...spring,anchor,stirred:cleared.slice(0,2),erased:['balance']},cleared,errors,visits,dest:'water',touch:true});
   try{
     const ready=()=>p.waitForFunction(()=>window.preview&&!preview.film&&!preview.flight&&document.querySelector('#load').hidden&&document.querySelector('#journal').offsetWidth>0);
     const photo=async name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:92});
     const state=()=>p.evaluate(key=>{
       const {p,itinerary,walk}=preview,data=JSON.parse(localStorage.getItem(key));
       return {pin:data.waypoint,side:data.coast.side,leg:itinerary.leg.key,
         hint:document.querySelector('#hint').innerText,at:[p.x,p.y,p.z],yaw:preview.yaw,aim:walk.aim,eye:preview.camera.position.toArray(),count:walk.count};
     },key);
     await ready();await p.waitForTimeout(350);record.gate=await state();
     await photo('shadow-gate');assert.equal(record.gate.pin,'water');
     assert.match(record.gate.hint,/연필/);
     await p.keyboard.press('n');await p.waitForSelector('#note[open]');
     assert.match(await p.locator('#leads').innerText(),/연필/);
     assert.equal(await p.locator('#leads [data-lead]').count(),2);
     assert.equal(await p.locator('#leads [data-lead]').first().getAttribute('data-lead'),'shadow');
     for(const [width,height] of [[1280,720],[1024,768],[768,1024],[844,390],[640,360],[390,844]]){
       await p.setViewportSize({width,height});
       await p.evaluate(()=>document.getElementById('leads').scrollIntoView({block:'center',behavior:'instant'}));
       await p.waitForTimeout(220);
       await photo('notes-'+width);
       const view=await p.evaluate(()=>{
         const q=document.querySelector('#leads');
         return {width:innerWidth,height:innerHeight,overflow:q.scrollWidth-q.clientWidth,action:q.querySelector('button').clientHeight};
       });record.views.push(view);
       assert.equal(view.overflow,0);assert.ok(view.action>=44);
     }
     await p.locator('[data-lead="shadow"]').tap();
     await p.waitForFunction(()=>!document.querySelector('#note').open&&preview.itinerary.leg.key==='detour-shadow');
     await p.waitForTimeout(800);record.selected=await state();await photo('tracked');
     assert.equal(record.selected.pin,'water');assert.equal(record.selected.side.key,'shadow');
     await p.reload();await ready();await p.waitForTimeout(650);
     record.restored=await state();assert.equal(record.restored.leg,'detour-shadow');await photo('restored');
     await p.keyboard.down('ArrowUp');
     try{await p.waitForFunction(()=>{const {p,itinerary}=preview;return Math.hypot(p.x-itinerary.leg.x,p.z-itinerary.leg.z)<2.4},null,{timeout:11000})}
     finally{await p.keyboard.up('ArrowUp');record.movement=await state()}
     await p.waitForTimeout(900);
     record.walked=await state();await photo('walked');
     assert.equal(await p.evaluate(()=>preview.places.state.marks[0].lit),false,'a player can stop to read the stone first');
     await p.keyboard.press('n');await p.waitForSelector('#note[open]');
     await p.locator('#guideAction').tap();
     await p.waitForFunction(()=>preview.itinerary.leg.key==='water');
     record.restoredPin=await state();assert.equal(record.restoredPin.pin,'water');assert.equal(record.restoredPin.side.key,null);
     assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
     assert.deepEqual(errors,[]);console.log('PASS return, third orb, six viewports, touch, walk, reload, cancel, pin and source saves');
   }finally{await p.context().close()}
 }finally{
   fs.writeFileSync(path.join(out,'trail.json'),JSON.stringify(record,null,2)+'\n');
   await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
