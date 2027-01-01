// Real gamepad polling, optional errands before the mill, and an interrupted
// trip from a tied notebook to the bridge. Every scene gets its own profile.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {session,spring,story,ids,key,classic,trail}=require('../../../tools/journey-fixture.cjs');
const {virtualPad}=require('../../../tools/pad-fixture.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-continuity-'));console.log(out);
const report={errors:[],runs:[]},requested=process.argv.slice(2);
const cases=['pad','bracelet','glide','flight'];
(async()=>{
 const {ground}=await import('../../../src/v2/ground.js');
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 let failed=0;
 try{
   for(const test of requested.length?requested:cases){
     assert.ok(cases.includes(test));
     let p,pad;
     const row={test,steps:[]};report.runs.push(row);
     const wait=(fn,arg=null,timeout=35000)=>p.waitForFunction(fn,arg,{timeout});
     const shot=async label=>{await p.waitForTimeout(190);await p.screenshot({path:path.join(out,test+'-'+label+'.jpg'),quality:92})};
     const ready=()=>wait(()=>window.preview&&!preview.flight&&!preview.film&&document.getElementById('load').hidden&&document.getElementById('journal').offsetWidth,null,140000);
     const restore=async()=>{await p.reload({waitUntil:'domcontentloaded'});await ready()};
     const observe=async(label,leg)=>{
       const step=await p.evaluate(key=>{
         const plan=preview.itinerary,save=JSON.parse(localStorage.getItem(key));
         return {main:plan.main.key,goal:plan.goal.key,leg:plan.leg.key,manual:plan.manual,reason:plan.reason,side:save.coast.side?.key??null,
           pin:save.waypoint,kit:preview.p.kit,met:!!save.coast.met,posted:!!save.coast.last?.sent};
       },key);
       row.steps.push({label,...step});assert.equal(step.leg,leg,test+' '+label+' · '+step.leg+' instead of '+leg);return step;
     };
     const stand=async(x,z,y=ground(x,z))=>{
       await p.evaluate(pos=>{
         Object.assign(preview.p,pos,{vx:0,vy:0,vz:0,face:Math.PI,grounded:true,swim:false,gliding:false});preview.look(0);
         return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))));
       },{x,z,y});
     };
     const use=async word=>{
       await wait(s=>!document.getElementById('use').hidden&&document.getElementById('use').innerText.includes(s),word);
       await p.locator('#use').click();
     };
     const skip=async name=>{
       await wait(name=>preview.film?.id===name,name);await p.locator('#skip').click();await wait(()=>!preview.film);
     };
     const open=async()=>{
       await p.keyboard.press('n');await p.waitForSelector('#note[open]');
       return p.locator('#taskBrief').innerText();
     };
     const close=async()=>{await p.keyboard.press('Escape');await wait(()=>!document.getElementById('note').open)};
     try{
       const active=test==='glide'?'water':test==='bracelet'?'fire':'shadow';
       const cleared=test==='flight'?ids:test==='pad'?['balance','shadow','fire']:[active];
       const side={key:test==='pad'?null:active,recent:[active,...cleared.filter(i=>i!==active&&i!=='strata')]};
       const seed=test==='flight'?{...story,side,rest:'ridge',last:{pages:story.last.pages}}:
         test==='pad'?{...spring,side,stirred:cleared}:
         {landed:true,signal:true,arrived:true,kit:test==='bracelet',met:false,side,stirred:cleared};
       p=await session(browser,{seed,cleared,dest:test==='pad'?'water':'sift',errors:report.errors,
         prepare:test==='pad'?async q=>{pad=await virtualPad(q)}:null});
       await ready();
       if(pad){
         const reach=async selector=>{
           const visited=new Set();
           for(let i=0;i<100;i++){
             const [ok,at]=await p.evaluate(s=>[document.activeElement.matches(s),
               [...document.querySelectorAll('#note *')].indexOf(document.activeElement)],selector);
             if(ok)return;
             if(visited.has(at))break;
             visited.add(at);await pad.tap(13);
           }
           throw Error('Pad focus unreachable '+selector+' · '+[...visited].join(','));
         };
         await pad.tap('n');await p.waitForSelector('#note[open]');
         assert.ok(!await p.locator('#leads [data-lead=balance]').isVisible());
         await reach('#leads summary');await shot('folded');await pad.tap(0);
         await wait(()=>document.querySelector('#leads details').open);
         await reach('#leads [data-lead=balance]');await shot('choice');
         await pad.tap(3);await wait(()=>!document.querySelector('#note').open);
         assert.equal((await observe('choose second','detour-balance')).side,'balance');
         await restore();await observe('reload','detour-balance');
         await pad.tap('n');await p.waitForSelector('#note[open]');
         await reach('#leads [data-lead=balance]');await pad.tap(0);
         await wait(()=>!document.querySelector('#note').open);
         const back=await observe('cancel','water');assert.equal(back.side,null);assert.equal(back.pin,'water');
         row.padEvents=(await pad.read()).events.length;
       }else if(test==='flight'){
         await observe('before binding','detour-shadow');await use('루미라');await skip('bind');
         const flying=await observe('tied','gust');assert.equal(flying.side,'shadow');assert.equal(flying.manual,false);
         await open();assert.match(await p.locator('#beyond').innerText(),/발송.*그림자/);
         assert.ok((await p.locator('#record').innerText()).includes(story.last.pages[0].text));
         assert.ok(await p.locator('#guideAction').isHidden());await shot('note');await close();await restore();
         await observe('tied reload','gust');
         await wait(()=>document.querySelector('#goal').innerText.includes('바람'));await shot('bearing');
         const crowns=await p.evaluate(()=>{
           const {last,p}=preview,legs=[];
           for(let i=0;i<4;i++){
             const {reason}=preview.itinerary;
             if(i<3&&!reason.includes(last.pages[i].text))throw Error('Lost question '+i);
             if(i===3&&!reason.includes('흰 실'))throw Error('Lost thread');
             const g=last.gust();
             Object.assign(p,{x:g.x,y:g.top-.3,z:g.z,grounded:false,swim:false,gliding:true,vx:0,vy:0,vz:0});
             last.blow(p,.025);legs.push(preview.itinerary.leg.name);
           }
           if(!last.ready(p))throw Error('Missing final gust');return legs;
         });
         row.gusts=crowns;assert.match(crowns.at(-1),/범선/);
         await p.keyboard.press('e');await wait(()=>preview.temple?.powering&&!preview.flight,null,90000);
         await require('../../../tools/solve-return-engine.cjs')(p);
         await wait(()=>preview.film?.id==='send',null,70000);
         await p.locator('#skip').click();await wait(()=>!document.getElementById('card').hidden);
         await p.locator('#stay').click();await wait(()=>!preview.film);
         for(const label of ['sent','sent reload']){
           if(label.includes('reload'))await restore();
           const done=await observe(label,'detour-shadow');
           assert.ok(done.posted&&done.side==='shadow'&&done.pin==='sift');
         }
         await open();await shot('resumed');
       }else{
         if(test==='glide'){
           await observe('without glider','ridgeUp');
           assert.match(await open(),/활공막/);await shot('ridge');await close();
           await stand(0,51);await wait(()=>preview.p.kit);
         }
         const stop=await observe('without bracelet','yeoul');
         assert.ok(stop.kit&&!stop.met&&stop.side===active);
         assert.match(await open(),/여울.*팔찌/);await shot('hint');await close();
         await stand(6.7,2.45,1.5);await use('여울');await skip('meet');
         const right=await observe('equipped','detour-'+active);
         assert.ok(right.met&&right.kit&&right.pin==='sift'&&right.side===active);
         await restore();await observe('reload','detour-'+active);
         await open();await shot('resume');
       }
       assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
       console.log('PASS',test,row.steps.map(o=>o.leg).join(' → '));
     }catch(e){
       failed++;row.error=String(e).slice(0,260);console.error(test,e.stack.split('\n').slice(0,6).join('\n'));
       if(p)await shot('error').catch(()=>{});
     }finally{
       if(p)await p.context().close();
       fs.writeFileSync(path.join(out,'continuity.json'),JSON.stringify(report,null,2)+'\n');
     }
   }
 }finally{await require('../../../tools/end-play.cjs')(browser)}
 assert.deepEqual(report.errors,[]);assert.equal(failed,0);
})().catch(e=>{console.error(e);process.exitCode=1});
