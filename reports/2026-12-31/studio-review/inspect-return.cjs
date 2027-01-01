// Design evidence for a return to the shore. No overrides to the renderer,
// scenes or quest rules. Seed an interrupted return to the marked gate.
const {chromium}=require('playwright');
const {session,spring,classic,trail}=require('../../../tools/journey-fixture.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=fs.mkdtempSync(path.resolve('tmp','moon-shore-'));
console.log(out);
(async()=>{
 const {gates}=await import('../../../src/core/Journey.js');
 const {atGate}=await import('../../../src/v2/ground.js');
 const anchor={...atGate(gates.find(g=>g.id==='shadow')),yaw:0};
 const cleared=['balance','shadow'],purified=['balance'],stirred=['balance'];
 const errors=[],visits=[],shots=[];
 const record={cleared,purified,stirred,anchor,shots,errors};
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
   const p=await session(browser,{seed:{...spring,anchor,stirred,purified},cleared,errors,visits});
   try{
     const read=()=>p.evaluate(()=>{
       const {p,film,places,itinerary:i}=preview;
       const text=id=>document.getElementById(id)?.innerText?.trim();
       return {scene:film?.id,site:film?.site,time:film?.t,line:film&&text('line'),
         at:[p.x,p.y,p.z],near:preview.paths.near(p,preview.ice)?.id,
         awake:Array.from(places.woken),papers:Array.from(places.found),
         main:i.main.key,goal:i.goal.key,leg:i.leg.key,manual:!!i.manual,
         compass:text('goal'),place:text('place'),use:!document.getElementById('use').hidden&&text('use'),
         hint:text('hint')};
     });
     const photo=async id=>{
       const state=await read();
       shots.push({id,...state});
       await p.screenshot({path:path.join(out,id+'.jpg'),quality:95});
       console.log(id,state.scene||'-',state.line||state.compass,state.use||'-',state.main,state.near,state.at.map(v=>v.toFixed(2)));
       return state;
     };
     await p.waitForFunction(()=>preview.film?.site==='shadow'&&preview.film.t>.9,null,{timeout:17000});
     const ridge=await photo('return-ridge');
     await p.waitForFunction(()=>preview.film?.site==='shadow'&&preview.film.t>4.4,null,{timeout:15000});
     const lake=await photo('return-lake');
     await p.waitForFunction(()=>!preview.film&&!preview.flight&&document.getElementById('journal').offsetWidth>0,null,{timeout:30000});
     await p.waitForTimeout(700);
     const gate=await photo('return-gate');
     await p.keyboard.down('ArrowLeft');
     try{
       await p.waitForFunction(()=>!preview.paths.near(preview.p,preview.ice),null,{timeout:3300});
     }finally{await p.keyboard.up('ArrowLeft')}
     await p.waitForTimeout(600);
     const away=await photo('return-step');
     await p.keyboard.press('n');
     await p.waitForFunction(()=>document.getElementById('note').open);
     await p.waitForTimeout(500);
     record.log=await p.evaluate(()=>['courseName','taskBrief','story'].map(k=>document.getElementById(k).innerText.trim().slice(0,300)));
     await photo('return-notes');
     assert.equal(ridge.scene,'stir');assert.equal(lake.scene,'stir');
     assert.match(ridge.line,/고갯마루/);assert.match(lake.line,/호수/);
     assert.equal(gate.near,'shadow');
     assert.ok(gate.awake.includes('shadow')&&!gate.papers.includes('shadow'));
     assert.equal(gate.main,'sift');assert.equal(away.leg,'sift');
     assert.equal(away.manual,false);assert.match(away.compass,/체의 사당/);
     assert.deepEqual(await p.evaluate(([a,b])=>[localStorage.getItem(a),sessionStorage.getItem(b)],[classic,trail]),['preserve me','keep me']);
     assert.deepEqual(errors,[]);
     record.passed=true;console.log('PASS actual return sequence, compass at the threshold and after walking, journal');
   }catch(e){
     console.log('State',await p.evaluate(()=>[preview.film?.id,preview.film?.t,preview.p.x,preview.p.z,preview.itinerary.main.key]));
     await p.screenshot({path:path.join(out,'diagnostic.jpg'),quality:93}).catch(()=>{});
     throw e;
   }finally{await p.context().close()}
 }finally{
   record.counterMocked=visits.length>0;
   fs.writeFileSync(path.join(out,'return.json'),JSON.stringify(record,null,2)+'\n');
   await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
