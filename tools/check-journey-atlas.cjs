// Local Chrome only. Synthetic progress lives in an anonymous profile owned by play-isolated.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const {wide,ids,story,stamped,session,key,classic,trail}=require('./journey-fixture.cjs');
const args=process.argv.slice(2),want=key=>!args.length||args.includes(key);
const out=path.resolve('reports/2026-12-29/starlit-post','roads-'+Date.now());
fs.mkdirSync(out);console.log(out);
const warnings=[],visits=[];
const views=[[1280,720],[1024,768],[768,1024],[390,844],[844,390],[640,360],[512,384],[384,512],[195,422],[422,195]];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 let p;const errors=[],results=[];
 try{
   const wait=(fn,a,timeout=11000)=>p.waitForFunction(fn,a,{timeout});
   const answer=label=>p.locator('#answers button').filter({hasText:label}).first().click({timeout:10000});
   const snap=id=>p.screenshot({path:path.join(out,id+'.jpg'),quality:90,scale:'css'});
   const started=async(seed,touch=false,cleared=[],dest=null)=>{
     if(p)await p.context().close();
     p=await session(browser,{seed,touch,cleared,dest,errors,warnings,visits});
   };
   const verifyLegacy=async()=>assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
   const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast,key);
   const menu=async key=>{
     await p.keyboard.press(key||'n');
     await p.locator('#note').waitFor({timeout:12000});
     await p.locator('#note').evaluate(el=>Promise.allSettled(el.getAnimations().filter(a=>Number.isFinite(a.effect?.getTiming().iterations)).map(a=>a.finished)));
   };
   const close=async()=>{await p.locator('#close').click();await wait(()=>!document.querySelector('#note').open)};
   const leg=async name=>{
     await wait(name=>!preview.film&&!preview.flight&&preview.itinerary.leg.key===name,name);
     return p.evaluate(()=>preview.itinerary);
   };
   const pressGuide=async(touch=false)=>{
     if(touch)await p.locator('#guideAction').tap();else await p.locator('#guideAction').click();
     await wait(()=>!document.querySelector('#note').open);
   };
   const walkReady=()=>wait(()=>!preview.walk.pending&&preview.walk.aim&&preview.walk.count>2);
   const checkViews=async id=>{
     for(const [width,height] of views){
       await p.setViewportSize({width,height});
       const row=await p.evaluate(async()=>{
         await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
         const note=document.getElementById('note'),step=document.getElementById('guideStep'),b=document.getElementById('guideAction');
         step.scrollIntoView({block:'center',behavior:'instant'});
         const miss=[];
         for(const el of [note,step,b,document.querySelector('#record'),document.querySelector('#pages'),document.querySelector('#leaves')]){
           const a=el.getBoundingClientRect();
           if(a.left<-.75||a.right>innerWidth+.75||el.scrollWidth>el.clientWidth+1)miss.push(el.id+':width');
         }
         const inspect=node=>{
           const box=node.getBoundingClientRect();
           const top=document.elementFromPoint(box.x+box.width*.5,box.y+box.height*.5);
           // Allow only the floating point error of a DOMRect measured while scrolling.
           if(box.width<44-1e-4||box.height<44-1e-4||!node.contains(top))miss.push([node.id||node.textContent,box.x,box.y,box.width,box.height,top?.id]);
         };
         inspect(b);
         for(const el of note.querySelectorAll('#destinations button,#close,#resume')){
           el.scrollIntoView({block:'center',behavior:'instant'});inspect(el);
         }
         step.scrollIntoView({block:'center',behavior:'instant'});
         return {miss,action:b.innerText,title:document.querySelector('#title').textContent,step:step.innerText};
       });
       results.push({id,width,height,...row});
       if(row.miss.length||[1280,390,844,195,422].includes(width))await snap(id+'-'+width);
     }
     await p.setViewportSize(wide);
     await verifyLegacy();
   };
   const pin=async id=>{await p.locator('#ink [data-gate="'+id+'"]').click();await wait(()=>!document.querySelector('#note').open)};
   const move=async(x,z,y=1.5)=>{
     await p.evaluate(({x,z,y})=>{
       Object.assign(preview.p,{x,y,z,face:Math.PI,vx:0,vz:0,vy:0,grounded:true,swim:false});preview.look(0);
     },{x,z,y});
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   };
   const use=async label=>{
     await wait(label=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes(label),label);
     await p.locator('#use').click();
   };
   const loadAgain=async()=>{
     await p.reload({waitUntil:'domcontentloaded'});
     await wait(()=>window.preview&&!preview.flight&&document.querySelector('#load').hidden,null,120000);
     await verifyLegacy();
   };
   const stop=async label=>{
     await wait(label=>document.querySelector('#goal').textContent.includes(label),label);
   };
   const walk=async (until,timeout=33000)=>{
     await p.keyboard.down('f');
     await p.keyboard.down('w');
     try{await wait(until,null,timeout)}
     finally{await p.keyboard.up('w');await p.keyboard.up('f')}
   };
   if(want('first')){
     await started({landed:true,signal:true},false,[],'story');await leg('ridgeUp');await walkReady();
     const fights=[],legs=[],begun=Date.now();let previous='';
     await p.keyboard.down('f');await p.keyboard.down('w');
     try{
       while(Date.now()-begun<88000){
         const at=await p.evaluate(()=>{
           const {combat,p,itinerary,walk}=preview;
           return {x:p.x,z:p.z,y:p.y,goal:itinerary.leg.key,foe:combat.foe?.name,life:combat.hp,kit:p.kit,arrived:preview.arrived,
             use:document.querySelector('#use').hidden?'':document.querySelector('#use').innerText,swim:p.swim,film:preview.film?.id,aim:!!walk.aim};
         });
         if(at.goal!==previous){
           legs.push(at.goal);previous=at.goal;console.log('at',previous,Math.round(at.x),Math.round(at.z));
         }
         if(!at.life)throw Error('The player fell');
         assert.ok(!at.swim,'Stay on the road unless the player chooses to go into the water');
         if(at.foe){
           if(!fights.includes(at.foe))fights.push(at.foe);
           await p.keyboard.up('w');await p.keyboard.press('l');await p.keyboard.press('j');
           await p.waitForTimeout(195);
           continue;
         }
         if(at.use.includes('여울'))break;
         await p.keyboard.down('w');await p.waitForTimeout(120);
       }
     }finally{await p.keyboard.up('w');await p.keyboard.up('f')}
     await leg('yeoul');
     await snap('yeoul');await use('여울');
     await wait(()=>preview.film?.id==='meet');await p.locator('#skip').click();
     await leg('liftUp');await walkReady();
     await walk(()=>!document.querySelector('#use').hidden&&document.getElementById('use').innerText.includes('수로'));
     await use('수로');await wait(()=>preview.film?.id==='ride');await p.locator('#skip').click();
     await leg('channel');
     await snap('walkway');assert.ok((await state()).up);await verifyLegacy();
     console.log('PASS | pier to mill with movement and combat controls',legs,fights);
   }
   if(want('start')){
     await started({landed:true,signal:true,kit:true,arrived:false});
     await leg('village');
     await menu();await checkViews('guide');
     assert.doesNotMatch(await p.locator('#errand').innerText(),/소담|밤빵|눈꽃/);
     await pressGuide();await walkReady();
     assert.ok(await p.evaluate(()=>preview.book.guiding));
     await snap('ridge-road');
     await menu('m');await snap('ridge-map');
     const stroke=await p.evaluate(()=>{
       const ink=document.getElementById('ink'),m=ink.getBoundingClientRect(),line=ink.querySelector('polyline');
       if(!line)return [preview.walk,ink.querySelector('.way-pin')?.outerHTML];
       const b=line.getBoundingClientRect(),svg=line.parentNode;
       return {map:m.toJSON(),bounds:b.toJSON(),stroke:getComputedStyle(line).stroke,opacity:getComputedStyle(svg).opacity,points:line.points.length,
        visible:b.width>25&&b.height>24&&b.x>m.x&&b.y>m.y&&b.right<m.right&&b.bottom<m.bottom};
     });
     console.log('map line',stroke);assert.ok(stroke.visible,'The trail follows the long bridge on the map');
     await close();
     await loadAgain();await walkReady();
     assert.equal(await p.evaluate(()=>preview.book.guiding),true);
     await menu('m');await pin('strata');
     await leg('balance');await stop('균형의 사당');
     await menu('n');await snap('locked-map');
     assert.match(await p.locator('#record').innerText(),/구슬/);await pressGuide();
     assert.ok(await p.evaluate(()=>!preview.book.guiding&&!preview.book.waypoint));
     await verifyLegacy();console.log('PASS | bridge, guide, pin on closed door, reload');
   }
   if(want('courier')){
     await started({...stamped,crowned:true,glacier:true,replied:false},true,[],'story');
     await leg('home');await stop('귀환선');await menu();await checkViews('early');await close();
     await use('귀환선 타기');await answer('물돌마을로 승선');
     await wait(()=>preview.ship.aboard);
     await use('자동 운항');
     await wait(()=>preview.ship.s<15&&preview.ship.s>0,null,19000);
     await snap('return-boat');
     await wait(()=>preview.ship.arrived,null,52000);await use('내리기');
     await leg('reply');await stop('소담');await walkReady();
     await snap('coast-after-ice');
     await walk(()=>document.querySelector('#use').textContent.includes('소담')&&!document.querySelector('#use').hidden);
     await use('소담');await answer('안부 전하기');await answer('이야기 마치기');
     await leg('balance');await walkReady();
     assert.equal((await state()).replied,true);await snap('baker-road');
     await loadAgain();
     await leg('balance');await menu('m');await pin('water');await leg('water');
     await wait(()=>preview.book.waypoint?.id==='water');
     await menu();await snap('direct-map');await close();
     await verifyLegacy();console.log('PASS | early awakening, ferry, F and W from pier to baker, saved delivery, new route');
   }
   if(want('after')){
     await started({...story,purified:ids,berth:'ice'},true,ids,'story');
     await leg('outbound');await stop('빙하행');await walkReady();
     await menu();await checkViews('letter');await snap('letter-map');await close();
     assert.match((await p.evaluate(()=>preview.itinerary.reason)),/쌍봉 빙하/);
     await verifyLegacy();
     await started({...story,purified:ids,berth:'field'},true,ids,'story');
     await leg('field');await menu();await snap('harbour-map');await close();
     await move(2.7,93.42,1.76);await use('별들판');
     await wait(()=>preview.wild&&!preview.flight&&!preview.film,null,75000);
     await leg('letter');await stop('답장');
     await menu();await snap('field-map');await close();
     await move(16.15,62.1,2.05);await use('범선');
     await wait(()=>preview.temple?.ship&&!preview.flight,null,70000);
     await snap('deck');await verifyLegacy();
     console.log('PASS | letter at ice and field berths, entering the ship by field');
   }
   if(want('reset')){
     await started({...story,purified:ids,berth:'dock'},false,ids,'story');
     await leg('letter');await menu();
     assert.match(await p.locator('#volume').innerText(),/후일담/);
     await p.locator('#start').click();
     await wait(()=>preview.p.z>85);
     assert.equal(await p.evaluate(()=>preview.arrived),true,'returning to the pier does not forget the village');
     await loadAgain();
     assert.ok(await p.evaluate(()=>preview.arrived&&!preview.film&&preview.p.z>85));
     await leg('letter');await walkReady();
     await walk(()=>document.querySelector('#use').textContent.includes('우주 범선에 오르기')&&!document.querySelector('#use').hidden);
     await use('범선');await wait(()=>preview.temple?.ship&&!preview.flight,null,75000);
     assert.equal((await state()).aboard,true);await verifyLegacy();
     console.log('PASS | return to pier, reload and walk to own ship');
   }
   if(want('rest')){
     await started({...story,purified:ids,letterRead:true,berth:'dock'},false,ids,'story');
     await leg('free');await stop('자유 탐험');await menu();await snap('free');
     assert.ok(await p.locator('#guideStep').isHidden());
     assert.match(await p.locator('#title').innerText(),/먼저 걷는 이/);
     assert.doesNotMatch(await p.locator('#record').innerText(),/빙하행|가져가자|선장에게/);
     await verifyLegacy();console.log('PASS | read letter, free travel');
   }
   assert.deepEqual(errors,[]);
   assert.ok(visits.length,'counter stub in anonymous local run');
   assert.deepEqual(results.filter(x=>x.miss.length),[],'unreachable journal controls');
   console.log('PASS | '+results.length+' story screens');
 }catch(error){
   if(p){
     console.error(await p.evaluate(()=>[!!window.preview,document.querySelector('#use')?.textContent,document.querySelector('#goal')?.textContent,
       window.preview?.itinerary?.leg,window.preview?.walk,window.preview?.p?.x,window.preview?.p?.z,window.preview?.film?.id,window.preview?.temple?.ship,document.querySelector('#chat')?.open]).catch(()=>null));
     await p.screenshot({path:path.join(out,'error.jpg'),quality:90,timeout:8000}).catch(()=>{});
   }
   throw error;
 }finally{
   fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({errors,warnings,visits,results},null,2));
   await require('./end-play.cjs')(browser);
 }
})().catch(error=>{console.error(error);process.exitCode=1});
