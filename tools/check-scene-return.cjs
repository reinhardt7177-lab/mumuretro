// Run with play-isolated.cjs. Only long approaches and repeated closings
// are staged. Button presses, memory records and reloads run in the game.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {session,story,spring,stamped,sunny,ids,key,classic,trail}=require('./journey-fixture.cjs');
const parts=process.argv.slice(2),test=name=>!parts.length||parts.includes(name);
const out=fs.mkdtempSync(path.resolve('tmp','awakening-story-'));
console.log(out);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 let p;
 const errors=[],warnings=[],visits=[],beats=[];
 try{
   const wait=(fn,arg,timeout=15000)=>p.waitForFunction(fn,arg,{timeout});
   const seed=async(data,cleared=[],touch=false)=>{
     if(p)await p.context().close();
     p=await session(browser,{seed:data,cleared,touch,errors,warnings,visits,dest:data?'story':null});
   };
   const coast=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.coast,key);
   const shot=file=>p.screenshot({path:path.join(out,file+'.jpg'),quality:89,scale:'css'});
   const closeAndReturn=async()=>{
     await p.reload({waitUntil:'domcontentloaded'});
     await wait(()=>window.preview&&!preview.flight&&document.querySelector('#load').hidden,null,130000);
     if(await p.evaluate(k=>localStorage.getItem(k)==='preserve me',classic))assert.equal(await p.evaluate(k=>sessionStorage.getItem(k),trail),'keep me');
   };
   const scene=async(id,site)=>{
     await wait(a=>preview.film?.id===a.id&&(!a.site||preview.film.site===a.site),{id,site});
     const state=await coast();
     assert.equal(state.interrupted?.id,id);
     if(site)assert.equal(state.interrupted.site,site);
     beats.push({id,site,sent:state.sent,bound:state.last?.tied,delivered:state.last?.sent});
   };
   const end=async()=>{
     await p.locator('#skip').click({timeout:8000});
     await wait(()=>!preview.film);
     assert.equal((await coast()).interrupted,null);
   };
   const use=async word=>{
     await wait(word=>!document.querySelector('#use').hidden&&document.getElementById('use').innerText.includes(word),word);
     await p.locator('#use').click({timeout:6500});
   };
   const stand=async(x,z,y=1.5)=>{
     await p.evaluate(pos=>{Object.assign(preview.p,pos,{vx:0,vy:0,vz:0,face:Math.PI,grounded:true,gliding:false,swim:false});preview.look(0)},{x,z,y});
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   };
   const skipCard=async()=>{
     await p.locator('#skip').click();await wait(()=>!document.querySelector('#card').hidden);
     assert.equal(await p.locator('#left li').count(),3);
     assert.ok((await p.locator('#left').textContent()).includes(story.last.pages[0].text));
     await p.locator('#stay').click();await wait(()=>!preview.film);
   };
   if(test('ship')){
     await seed(null);await p.locator('#signalStart button').click();await p.evaluate(()=>preview.temple.leave());
     await scene('dawn');await closeAndReturn();await scene('dawn');await end();
     assert.equal((await coast()).landed,true);
     await closeAndReturn();
     assert.ok(await p.evaluate(()=>!preview.temple&&!preview.film&&preview.p.z>85));
     console.log('PASS | first landing, reload during cut, skip, reload after landing');
   }
   if(test('mill')){
     await seed({...sunny,sent:false});
     await stand(3,2.3);await use('출항');
     await scene('sail');assert.equal((await coast()).sent,false);
     await closeAndReturn();await scene('sail');await end();
     assert.equal((await coast()).sent,true);
     await closeAndReturn();assert.equal(await p.evaluate(()=>preview.film),null);
     await stand(3,2.3);await use('선장');
     await p.locator('#answers').getByText('첫 출항 다시 보기',{exact:true}).click();
     await wait(()=>preview.film?.id==='sail');
     assert.equal((await coast()).interrupted,null);await end();
     console.log('PASS | departure completes once, replay is optional');
   }
   if(test('winter')){
     await seed({...sunny,glacier:true,cleared:[true,true,true],sheets:[true,true,true]});
     await stand(3,-16.9);await use('우체통');
     await p.locator('#answers').getByText('눈꽃 도장 찍기',{exact:true}).click();
     await scene('lee');await closeAndReturn();await scene('lee');await end();
     assert.equal((await coast()).stamped,true);assert.equal((await coast()).replied,false);
     await seed({...stamped,glacier:true,crowned:true,posts:[true,true,true],interrupted:{id:'wake'}});
     await scene('wake');await closeAndReturn();await scene('wake');await end();
     assert.equal((await coast()).echo,'wake');
     assert.equal((await coast()).replied,false);
     console.log('PASS | stamp, respect the sealed letter, three wet letters relayed once');
   }
   if(test('doors')){
     await seed({...spring,stirred:[]},ids.slice(0,5));
     for(const id of ids.slice(0,5)){
       await scene('stir',id);
       if(id==='sift'){await closeAndReturn();await scene('stir',id)}
       await p.locator('#skip').click();
     }
     await scene('hours');await closeAndReturn();await scene('hours');await end();
     await seed({...spring,stirred:[]},ids);
     for(const id of ids.slice(0,5)){await scene('stir',id);await p.locator('#skip').click()}
     await wait(()=>!preview.film);
     assert.equal((await coast()).interrupted,null);
     console.log('PASS | coastal scene queue, opening the time gate, no duplicate announcement');
   }
   if(test('clock')){
     await seed({...stamped,stirred:ids.slice(0,5),glacier:true},ids);
     await scene('orbits');
     assert.ok(!(await coast()).hill);
     await closeAndReturn();await scene('orbits');await end();
     await closeAndReturn();
     assert.ok(await p.evaluate(()=>!preview.hill.opened&&!preview.film));
     assert.equal((await coast()).clockSeen,true);
     await seed({...spring,stirred:ids.slice(0,5),clockSeen:true,glacier:true},ids);
     await scene('heave');assert.equal((await coast()).interrupted.remembered,true);
     await closeAndReturn();await scene('heave');assert.ok(await p.evaluate(()=>preview.film.remembered&&preview.hill.opened));
     await end();
     console.log('PASS | winter clock, interrupted sky, no early hill, spring after visible clock');
   }
   if(test('seat')){
     await seed({...spring,stirred:ids.slice(0,5),glacier:true},ids);
     await scene('heave');await closeAndReturn();await scene('heave');await end();
     const y=await p.evaluate(()=>{
       const h=preview.hill;
       for(const z of [-11.18,-12.7])for(const y of [4.35,3.4,2.45])h.cast({x:-3.25,y,z,grounded:true,face:Math.PI});
       return h.knotY;
     });
     await stand(1.85,-12.4,y);await use('끈 줍기');
     await stand(-3.25,-12.76,2.45);await use('끈 내려놓기');
     await scene('seat');await closeAndReturn();await scene('seat');
     await wait(()=>preview.film?.t>2.7);await shot('voice');await end();
     await closeAndReturn();assert.ok(await p.evaluate(()=>!preview.film&&preview.hill.done));
     console.log('PASS | layers rise, return the actual knot, interrupted confession and resumed notebook');
   }
   if(test('send')){
     await seed({...story,rest:'ridge',last:{pages:story.last.pages}},ids);
     await use('루미라');await scene('bind');assert.equal((await coast()).last.tied,false);
     await closeAndReturn();await scene('bind');await end();assert.equal((await coast()).last.tied,true);
     // Stage the vertical ascent to the top of each gust, let the actual
     // integration detect each crown and only then press the release key.
     await p.evaluate(()=>{
       const {last,p}=preview;
       for(let i=0;i<4;i++){
         const g=last.gust();
         Object.assign(p,{x:g.x,y:g.top-.3,z:g.z,grounded:false,swim:false,gliding:true,vx:0,vy:0,vz:0});
         last.blow(p,.025);
       }
       if(!last.ready(p))throw Error('Missing final gust');
     });
     await p.keyboard.press('e');
     await wait(()=>preview.temple?.powering&&!preview.flight,null,65000);
     assert.equal((await coast()).last.sent,false,'cannot dispatch a dark deck');
     await require('./solve-return-engine.cjs')(p);
     await scene('send');
     assert.equal((await coast()).last.sent,true);
     await closeAndReturn();
     const enter=p.locator('#signalStart button');
     assert.match(await enter.innerText(),/종장 이어 보기/);
     await shot('sealed');await enter.click();await scene('send');
     await wait(()=>preview.film?.t>3.85);await shot('beam');await skipCard();
     assert.equal((await coast()).interrupted,null);
     await closeAndReturn();
     assert.ok(await p.evaluate(()=>!preview.film&&preview.last.sent&&preview.p.z>85));
     console.log('PASS | binding, real release, closing on the beam, resumed send, card, coast');
   }
   if(test('encore')){
     await seed({...story,letterRead:true,purified:ids},ids,true);
     await p.setViewportSize({width:844,height:390});
     await stand(3,2.3);await use('선장');
     const before=await coast(),position=await p.evaluate(()=>[preview.p.x,preview.p.z]);
     await p.locator('#answers').getByText('소포 띄우던 밤 다시 보기',{exact:true}).tap();
     await wait(()=>preview.film?.id==='send');
     assert.deepEqual((await coast()).last,before.last);
     assert.ok(!(await coast()).interrupted);
     await skipCard();
     const after=await coast(),to=await p.evaluate(()=>[preview.p.x,preview.p.z]);
     assert.deepEqual(to,position);
     for(const field of ['rest','purified','letterRead','last','hill','sheets','signal','echo','berth','posts'])assert.deepEqual(after[field],before[field],field);
     await shot('encore');console.log('PASS | captain replay keeps position, six purifications, letter and original questions');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS | bookmarks',beats.length);
 }catch(e){
   if(p){
     console.error(await p.evaluate(()=>[window.preview?.film?.id,window.preview?.p?.x,window.preview?.p?.z,document.querySelector('#use')?.innerText,document.querySelector('#words')?.innerText,document.querySelector('#answers')?.innerText,document.querySelector('#signalStart')?.innerText]).catch(()=>null));
     await p.screenshot({path:path.join(out,'error.jpg'),quality:85,timeout:6000}).catch(()=>{});
   }
   throw e;
 }finally{
   fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({errors,visits,warnings,beats},null,2));
   await require('./end-play.cjs')(browser);
 }
})().catch(error=>{console.error(error);process.exitCode=1});
