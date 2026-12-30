// A synthetic chapter-six save. Never open a personal browser profile.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {session,story,ids,key,classic,trail}=require('./journey-fixture.cjs');
(async()=>{
 const {restorePower,solution}=await import('../src/v2/engine.js');
 const generator=restorePower({set:[1,0,1,0,1]});
 Object.assign(generator,solution(generator.set));generator.lit.fill(true);
 generator.lit[2]=false;generator.angle=40;
 const seed={...story,aboard:true,deck:{set:generator.set},generator,
   last:{...story.last,sent:false,powering:true}};
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const errors=[];
 try{
   const p=await session(browser,{seed,errors,cleared:ids});
   try{
     const read=()=>p.evaluate(()=>[preview.temple?.powering,preview.temple?.state.angle,preview.last.sent]);
     assert.deepEqual(await read(),[true,40,false]);
     await p.evaluate(()=>preview.temple.actor.setAt(-2.02,-.25,-1));
     await p.waitForFunction(()=>preview.temple.prompt?.includes('각 키우기'));
     await p.locator('#use').click();
     await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).coast.generator.angle===50,key);
     await p.reload({waitUntil:'domcontentloaded'});
     await p.waitForFunction(()=>window.preview?.temple?.powering&&document.querySelector('#load').hidden);
     assert.deepEqual(await read(),[true,50,false]);
     await require('./solve-return-engine.cjs')(p);
     await p.waitForFunction(()=>preview.last.sent&&preview.film?.id==='send');
     const [coast,v1,old]=await p.evaluate(([k,c,t])=>[JSON.parse(localStorage.getItem(k)).coast,localStorage.getItem(c),sessionStorage.getItem(t)],[key,classic,trail]);
     assert(coast.last.sent&&!coast.aboard&&!coast.generator);
     assert.equal(v1,'preserve me');assert.equal(old,'keep me');
     assert.deepEqual(errors,[]);
     console.log('PASS return engine restored, angle changed, reloaded, ignition sent once, legacy keys preserved');
   }finally{await p.context().close()}
 }finally{await require('./end-play.cjs')(browser)}
})().catch(e=>{console.error(e);process.exitCode=1});
