const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {origin,session,spring,key,classic,trail,ids}=require('../../../tools/journey-fixture.cjs');
const solve=require('../../../tools/check-shrine-solves.cjs');
const routes=Object.fromEntries(ids.map(id=>[id,solve.relay(id)]));
assert.ok(Object.values(routes).every(f=>typeof f==='function'));
if(process.argv.includes('--compile'))console.log('PASS · compiled route for all six shrines');
else play().catch(error=>{console.error(error);process.exitCode=1});

// A single save from the end of winter, played continuously until the sixth
// return. Only the long walks to the entrances and captain are staged.
// No room, reward, destination, ship or film flags are assigned by the test.
async function play(){
 const {chromium}=require('playwright');
 const {gates}=await import('../../../src/core/Journey.js');
 const {atGate}=await import('../../../src/v2/ground.js');
 const out=fs.mkdtempSync(path.resolve('tmp','awakening-relay-'));
 console.log(out);
 const report={errors:[],sequence:[],scenes:[],requests:[],views:[],reloads:0},visits=[];
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 let p;
 try{
   p=await session(browser,{seed:{...spring,cleared:[true,true,true],rest:'ridge',stirred:[]},errors:report.errors,visits,prepare:async page=>{
     await page.route('**/src/shrine/Room.js',async route=>{
       const r=await route.fetch();
       await route.fulfill({response:r,body:(await r.text()).replace('seed = Math.floor(Math.random() * 4294967296)','seed = 20261022')});
     });
     await page.addInitScript({path:require.resolve('../../../tools/arena-pilot.cjs')});
     page.on('request',r=>{if(r.url().includes('awaken-'))report.requests.push(r.url().split('/').at(-1))});
   }});
   const wait=(fn,arg=null,timeout=75000)=>p.waitForFunction(fn,arg,{timeout});
   const read=()=>p.evaluate(k=>{
     const book=JSON.parse(localStorage.getItem(k)),{coast}=book;
     return {cleared:book.expedition?.progress?.cleared??[],purified:coast.purified??[],shore:coast.stirred??[],
       near:[preview.p.x,preview.p.z],ice:preview.ice,seen:coast.clockSeen,hill:preview.hill.opened,
       saved:coast.interrupted?.id,leg:preview.itinerary.leg.key,leads:coast.side?.recent};
   },key);
   const restored=async()=>{
     const old=await read();
     await p.reload({waitUntil:'domcontentloaded'});report.reloads++;
     await wait(()=>window.preview&&!preview.flight&&document.getElementById('load').hidden,null,130000);
     const newer=await read();
     for(const field of ['cleared','purified','shore','ice','seen','hill','leg','leads'])assert.deepEqual(newer[field],old[field],'reload · '+field);
     assert.equal(await p.evaluate(()=>!preview.film&&!preview.temple),true,'no repeat cut');
   };
   const shot=async title=>{
     await p.screenshot({path:path.join(out,title+'.jpg'),quality:90,scale:'css'});report.views.push(title);
   };
   const spot=async pos=>{
     await p.evaluate(({x,y,z,yaw=0})=>{
       Object.assign(preview.p,{x,y,z,face:Math.PI-yaw,grounded:true,swim:false,gliding:false,vx:0,vy:0,vz:0});
       preview.look(yaw);
     },pos);
     await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   };
   const show=async(id,site,stamp)=>{
     await wait(([id,site])=>preview.film?.id===id&&(!site||preview.film.site===site),[id,site]);
     const state=await read();
     assert.equal(state.saved,id);report.scenes.push({film:id,site});
     if(site){
       assert.equal(await p.evaluate(()=>preview.film.freed),stamp);
       assert.equal(state.shore.length,report.sequence.length+1);
     }
     await wait(([id,t])=>preview.film?.id===id&&preview.film.t>=t,[id,id==='hours'?.85:2.14]);
     await shot(site||id);
     await wait(id=>preview.film?.id!==id,id);
   };
   const sail=async()=>{
     assert.equal((await read()).leg,'outbound');
     await spot({x:3,z:2.3,y:1.5});
     await wait(()=>document.getElementById('use').innerText.includes('선장'));
     await p.keyboard.press('e');await p.locator('#answers').getByText('쌍봉 빙하로 승선',{exact:true}).click();
     await wait(()=>preview.ship.aboard);
     await p.keyboard.down('w');
     try{
       await wait(()=>preview.ship.s>.15||preview.ship.arrived);
       await shot('mail-ship');
       await wait(()=>preview.ship.arrived);
     }finally{await p.keyboard.up('w')}
     await p.keyboard.press('e');await wait(()=>preview.ice&&!preview.ship.aboard&&!preview.flight);
     assert.equal((await read()).leg,'strata');report.crossed=true;
   };
   assert.deepEqual((await read()).cleared,[]);
   const answered=[];
   for(const [i,id] of ids.entries()){
     report.doing=id;
     const g=gates.find(g=>g.id===id);
     if(g.ice)await sail();
     assert.ok(!(await read()).cleared.includes(id));
     await spot({...atGate(g),yaw:id==='water'?-Math.PI/2:0});
     await wait(()=>!document.getElementById('use').hidden&&document.getElementById('use').innerText.includes('사당'));
     await p.keyboard.press('e');
     await wait(id=>preview.temple?.inside===id&&!preview.flight,id,120000);
     const later=['shadow','water','fire'].includes(id);
     const done=await routes[id](p,later,report.errors,out);
     if(!later)answered.push(id);
     if(g.ice)await show('heave');
     else{
       await show('stir',id,!later);
       if(i===4)await show('hours');
     }
     await wait(id=>!preview.flight&&!preview.film&&preview.scene.getObjectByName(id+'_Blossom')?.visible,id);
     const state=await read();
     assert.deepEqual(state.cleared,ids.slice(0,i+1));
     assert.deepEqual(state.purified.slice().sort(),answered.slice().sort());
     assert.deepEqual(state.shore,ids.slice(0,Math.min(i+1,5)));
     assert.equal(state.hill,g.ice);assert.equal(state.seen,g.ice);
     assert.ok(!state.saved);
     if(!g.ice){
       await p.keyboard.press('n');await p.waitForSelector('#note[open]');
       const head=p.locator('#leads [data-lead]').first();
       assert.equal(await head.getAttribute('data-lead'),id);
       if(i===2){
         assert.match(await p.locator('#leads').innerText(),/세 번째 구슬/);
         await shot('third-journal');
       }
       await p.keyboard.press('n');await wait(()=>!document.getElementById('note').open);
     }
     report.sequence.push({id,later,state,...done});
     assert.deepEqual(report.errors,[]);
     console.log('PASS relay',id,state.cleared.length,state.purified.length,state.leg);
     if(i===2||g.ice)await restored();
   }
   assert.deepEqual(report.scenes.map(c=>c.film),['stir','stir','stir','stir','stir','hours','heave']);
   assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
   assert.deepEqual(report.errors,[]);
   // Unload WebGL while keeping the same origin. The save fixture also
   // runs in the closing document and must still have access to storage.
   const empty=origin+'/__end-shrine-play__.html';
   await p.route(empty,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Done</title>'}),{times:1});
   await p.goto(empty,{waitUntil:'load',timeout:30000});
   assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
   assert.deepEqual(report.errors,[]);
   report.complete=true;console.log('PASS · one continuous journey, six entrances by E, seven real cuts, partial purification, two reloads');
 }catch(e){
   if(p){
     report.at=await p.evaluate(()=>({id:window.preview?.temple?.inside,cut:window.preview?.film?.id,
      face:window.preview?.p?.face,v:[preview.p?.x,preview.p?.y,preview.p?.z],
      use:document.getElementById('use')?.innerText,choices:document.querySelector('#answers')?.innerText})).catch(()=>null);
     await p.screenshot({path:path.join(out,'fail.jpg'),quality:90,timeout:12000}).catch(()=>{});
   }
   console.log('At',report.doing,report.at,report.errors);throw e;
 }finally{
   try{
     fs.writeFileSync(path.join(out,'relay.json'),JSON.stringify(report,null,2)+'\n');
   }finally{
     await require('../../../tools/end-play.cjs')(browser);
   }
 }
}
