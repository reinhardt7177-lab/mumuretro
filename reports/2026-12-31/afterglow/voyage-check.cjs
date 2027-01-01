// The second, independent chapter-six fixture receives only the saved engine.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {session,spring,story,ids,key,classic,trail}=require('../../../tools/journey-fixture.cjs');
const solve=require('../../../tools/solve-return-engine.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-voyage-'));console.log(out);
(async()=>{
 const errors=[],visits=[],set=[1,0,1,0,1],report={errors};
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 const photo=async(p,name)=>p.screenshot({path:path.join(out,name+'.jpg'),quality:94});
 const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast,key);
 const seeded=async(seed,cleared,run)=>{
   const p=await session(browser,{seed,cleared,errors,visits,touch:true});
   try{
     await run(p);
     assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
   }finally{await p.context().close()}
 };
 try{
   let progress;
   await seeded({...spring,deck:{set},aboard:true},ids.slice(0,5),async p=>{
     assert.deepEqual(await p.evaluate(()=>[preview.temple.maintenance,preview.temple.powering,...preview.temple.state.lit]),[true,false,false,false,false,false,false]);
     await photo(p,'arrival');
     await p.locator('#journal').tap();await p.waitForSelector('#note[open]');
     assert.match(await p.locator('#title').innerText(),/갑판 정비 0/);
     await photo(p,'service-log');await p.locator('#resume').tap();
     await p.waitForSelector('#note:not([open])',{state:'attached'});
     await solve(p,2);
     report.first=(await read(p)).generator;
     assert.deepEqual(report.first.lit,[true,true,false,false,false]);
     await p.evaluate(()=>preview.temple.actor.setAt(-2.02,-.25,-1));await p.waitForFunction(()=>preview.temple.prompt?.includes('각 키우기'));
     await p.locator('#use').tap();await p.waitForFunction(()=>preview.temple.state.angle===40);
     await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.preview?.temple?.maintenance&&document.querySelector('#load').hidden);
     assert.deepEqual(await p.evaluate(()=>[preview.temple.state.angle,preview.temple.state.lit]),[40,report.first.lit]);
     console.log('PASS two relays, unfinished rope angle, reload and original chart');
     await p.setViewportSize({width:844,height:390});await p.waitForTimeout(300);
     await solve(p,4);
     await p.waitForTimeout(350);await photo(p,'seal');
     progress=(await read(p)).generator;report.before=progress;
     assert.deepEqual(progress.lit,[true,true,true,true,false]);
     await p.evaluate(()=>preview.temple.actor.setAt(0,-4.55,-1));await p.waitForFunction(()=>preview.temple.prompt?.includes('마지막 항로'));
     await p.keyboard.press('e');await p.waitForTimeout(230);
     assert.deepEqual(await p.evaluate(()=>preview.temple.state.rings),progress.rings);
     assert.ok(await p.locator('#use').isHidden());await photo(p,'course-locked');
     await p.evaluate(()=>preview.temple.actor.setAt(3.35,-4.55,-1));
     await p.waitForFunction(()=>preview.temple.prompt?.includes('엔진 점화'));
     await p.locator('#use').tap();await p.waitForFunction(()=>preview.temple.film?.id==='ignite');
     await p.keyboard.press('e');await p.waitForFunction(()=>preview.temple.flying);await photo(p,'fly');
     await p.waitForFunction(()=>preview.temple?.voyage?.t>1.15);
     await p.keyboard.press('e');await p.waitForFunction(()=>preview.film?.id==='touch');
     await p.keyboard.press('e');await p.waitForFunction(()=>!preview.film&&!preview.flight);
     const coast=await read(p);assert.deepEqual(coast.generator.lit,progress.lit);assert.ok(!coast.last.sent);
     await p.locator('#journal').tap();await p.waitForSelector('#service');
     await p.locator('#service').scrollIntoViewIfNeeded();
     assert.match(await p.locator('#service').innerText(),/정비 4 \/ 4/);await photo(p,'shore-log');
     await p.locator('#service').tap();await p.waitForFunction(()=>preview.itinerary.leg.key==='service');
     console.log('PASS four lights, protected dial, normal flight, shore and service guide');
   });
   await seeded({...story,deck:{set},generator:progress,aboard:true,last:{...story.last,sent:false,powering:true}},ids,async p=>{
     assert.deepEqual(await p.evaluate(()=>[preview.temple.powering,preview.temple.maintenance,...preview.temple.state.lit]),[true,false,true,true,true,true,false]);
     await photo(p,'last-leg');
     await solve(p);
     await p.waitForFunction(()=>preview.last.sent&&preview.film?.id==='send');
     const coast=await read(p);
     assert.ok(coast.last.sent&&!coast.aboard&&!coast.generator);
     report.sent=coast.last.sent;await photo(p,'dispatch');
     console.log('PASS final dial, handle, one parcel and old saves preserved');
   });
   assert.deepEqual(errors,[]);
 }finally{
   fs.writeFileSync(path.join(out,'voyage.json'),JSON.stringify(report,null,2)+'\n');
   await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
