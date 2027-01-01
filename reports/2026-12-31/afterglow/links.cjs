// Return-view links. With no live counters and pre-existing sentinel records,
// visit the actual page at game speed. Never position the avatar or freeze time.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {origin,key,classic,trail,ids}=require('../../../tools/journey-fixture.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-links-'));console.log(out);
const args=process.argv.slice(2),low=args.includes('--low'),items=args.filter(a=>ids.includes(a));
const revisit=args.includes('--enter');
const errors=[],record={low,errors,runs:[]};
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--ignore-gpu-blocklist','--use-angle=d3d11','--mute-audio']});
 try{
   const p=await browser.newPage({viewport:low?{width:390,height:844}:{width:1280,height:720},hasTouch:low,isMobile:low,
     serviceWorkers:'block',reducedMotion:low?'reduce':'no-preference'});
   try{
     await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
     p.on('pageerror',err=>errors.push(err.message));
     p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(0,320))});
     p.setDefaultTimeout(125000);
     await p.addInitScript(([k,c,s])=>{
       if(!localStorage.getItem(k)){
         localStorage.setItem(k,'test journey');localStorage.setItem(c,'test classic');sessionStorage.setItem(s,'test trail');
       }
     },[key,classic,trail]);
     const credentials=()=>p.evaluate(([k,c,s])=>[localStorage.getItem(k),localStorage.getItem(c),sessionStorage.getItem(s)],[key,classic,trail]);
     for(const id of items.length?items:ids){
       const index=ids.indexOf(id);
       const start='/?chapter=4&after='+id;
       const shot=name=>p.screenshot({path:path.join(out,id+'-'+name+'.jpg'),quality:94});
       await p.goto(origin+start+'&audit'+(low?'&art=3':''),{waitUntil:'domcontentloaded'});
       await p.waitForFunction(id=>window.preview&&document.querySelector('#load').hidden&&preview.film?.id===(id==='strata'?'heave':'stir')&&preview.film.t>=2.05,id);
       await shot('arrival');
       await p.waitForFunction(()=>!preview.film&&!preview.flight);
       const data=await p.evaluate(id=>({
         after:id,cleared:preview.book.cleared,coast:[...preview.places.woken],ice:preview.ice,opened:preview.hill.opened,
         pos:[preview.p.x,preview.p.z],sprouted:preview.scene.getObjectByName(id+'_Blossom')?.visible,
         pressure:preview.artBudget.pressure,detail:preview.artLevel.value,leg:preview.itinerary.leg.key
       }),id);
       data.url=start;record.runs.push(data);
       assert.deepEqual(data.cleared,ids.slice(0,index+1));
       assert.deepEqual(data.coast,data.cleared.filter(k=>k!=='strata'));
       assert.equal(data.ice,id==='strata');assert.equal(data.opened,id==='strata');
       assert.equal(data.sprouted,true);assert.equal(data.detail,low?3:10);
       await p.waitForTimeout(420);await shot('control');
       if(revisit){
         await p.keyboard.press('e');
         await p.waitForFunction(id=>preview.temple?.inside===id&&!preview.flight,id,{timeout:65000});
         const direct=id==='balance'||id==='fire';
         assert.equal(await p.evaluate(()=>!!preview.temple.battle),direct);
         assert.equal(await p.evaluate(()=>preview.temple.cleared),true);
         if(!direct){
           await p.keyboard.press('n');await p.waitForSelector('#note[open]');
           assert.match(await p.locator('#retry').innerText(),/여신 정화하기/);
           await p.locator('#retry').click();
           await p.waitForFunction(()=>!!preview.temple.battle,null,{timeout:22000});
         }
         await shot('battle');
       }else if(id!=='strata'){
         await p.keyboard.press('n');await p.waitForSelector('#note[open]');
         assert.equal(await p.locator('#leads [data-lead]').first().getAttribute('data-lead'),id);
         await p.locator('#leads [data-lead]').first().click();
         await p.waitForFunction(k=>!document.querySelector('#note').open&&preview.itinerary.leg.key==='detour-'+k,id,{timeout:12000});
         await p.keyboard.down('s');await p.waitForTimeout(400);await p.keyboard.up('s');
       }
       assert.deepEqual(await credentials(),['test journey','test classic','test trail']);
       assert.deepEqual(errors,[]);
       console.log('PASS',id,low?'stage 3 · reduced · 390':'stage 10',data.leg,'saves isolated');
     }
   }catch(e){
     await p.screenshot({path:path.join(out,'fail.jpg'),quality:93,timeout:6500}).catch(()=>{});
     console.error(record.runs.at(-1),errors.slice(0,3));throw e;
   }finally{await p.context().close()}
 }finally{
   fs.writeFileSync(path.join(out,'links.json'),JSON.stringify(record,null,2)+'\n');await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
