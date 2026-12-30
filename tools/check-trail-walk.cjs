// One continuous walk on the actual island. With --touch the compass and
// joystick are independent fingers. No teleports or personal saves.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const server=require('../server/app.cjs').createAppServer({allowReview:true});
const out=path.resolve(__dirname,'../tmp/trail-walk-'+Date.now()),flags=process.argv.slice(2);
const errors=[];
async function walk(b,base,touch){
 const mode=touch?'touch':'keys';
 const p=await b.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},
   hasTouch:touch,serviceWorkers:'block'});
 if(flags.includes('--deck')){
   p.on('console',m=>{if(m.type()==='warning'&&/돛새|나루의 기본/.test(m.text()))console.log('WARN',m.text())});
   p.on('requestfailed',req=>{if(req.url().includes('.glb'))console.log(req.url().split('/').pop(),req.failure()?.errorText)});
 }
 const session=await p.context().newCDPSession(p);
 p.setDefaultTimeout(flags.includes('--deck')?64000:22000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});
 await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 const click=s=>touch?p.locator(s).tap():p.locator(s).click();
 const act=(s,k)=>touch?click(s):p.keyboard.press(k);
 async function shot(n){
   if(!flags.includes('--images')&&n!=='failure')return;
   await p.screenshot({path:path.join(out,mode+'-'+n+'.jpg'),quality:93,scale:'css'});
 }
 const host=[],stalls=[];let monitor;
 const savePerf=async()=>{
   const result=await p.evaluate(()=>window.combatPace).catch(()=>null);
   if(!result)return;
   fs.writeFileSync(path.join(out,mode+'-performance.json'),JSON.stringify({...result,host,stalls}));
   console.log('test host',JSON.stringify(stalls.slice(0,5)),JSON.stringify(host.filter((v,i)=>i&&v[1]-host[i-1][1]>520)));
   const {frames,draws,slow}=result;
   const delta=frames.slice(1).map((v,i)=>[v[0],v[0]-frames[i][0],v[1]-v[0]]);
   console.log('attack',delta.length,'intervals',JSON.stringify(delta.sort((a,b)=>b[1]-a[1]).slice(0,3)),
     'draw',JSON.stringify(draws.sort((a,b)=>b[1]-a[1]).slice(0,3)),'long',JSON.stringify(slow.sort((a,b)=>b[1]-a[1]).slice(0,3)));
 };
 const dialog=id=>p.waitForSelector('#'+id+'[open]');
 const map=async()=>{await act('#journal','m');await dialog('note')};
 const glow=()=>p.waitForFunction(()=>preview.scene.getObjectByName('걸어서 가는 금빛 길')?.visible);
 const command=(type,touchPoints=[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
 const down=async()=>{
   if(!touch){
     await p.keyboard.down('f');await p.keyboard.down('Shift');await p.keyboard.down('w');return;
   }
   const touches=await p.evaluate(()=>['quest','stick'].map((id,i)=>{
     const r=document.getElementById(id).getBoundingClientRect();
     return {id:i+1,x:r.left+r.width*.5,y:r.top+r.height*(i?.12:.5)};
   }));
   await command('touchStart',touches);
 };
 const up=async()=>{
   if(touch)return command('touchEnd');
   await p.keyboard.up('w');await p.keyboard.up('Shift');await p.keyboard.up('f');
 };
 async function go(name,target){
   await glow();await p.waitForTimeout(300);
   await p.evaluate(()=>{
     window.samples=[];
     function frame(){
       const {camera,p,yaw}=preview;
       const head=camera.position.clone().set(p.x,p.y+1.92,p.z),foot=head.clone();foot.y=p.y;
       const d=camera.position.distanceTo(head);
       window.samples.push({x:p.x,z:p.z,wet:p.swim,dead:!preview.combat.hp,d,yaw,
         height:Math.abs(head.project(camera).y-foot.project(camera).y)/2});
       if(window.sampling)requestAnimationFrame(frame);
     }
     window.sampling=true;frame();
   });
   await down();
   try{
     if(flags.includes('--images')&&name==='arch'){
       await p.waitForFunction(()=>preview.p.x>11.35);await shot('slope');
       await p.waitForFunction(()=>preview.p.z<36);await shot('bridge');
     }
     await p.waitForFunction(text=>{
       const el=document.getElementById('use');return !el.hidden&&el.textContent.includes(text);
     },target);
   }finally{
     await up();
     const data=await p.evaluate(()=>{window.sampling=false;return window.samples});
     fs.writeFileSync(path.join(out,mode+'-'+name+'.json'),JSON.stringify(data));
     const max=Math.max(...data.map(r=>r.height));
     const min=Math.min(...data.map(r=>r.d));
     console.log(mode,name,data.length,'frames, largest actor',Math.round(max*100)+'%, nearest camera',min.toFixed(2)+'m');
     assert(data.every(e=>!e.wet&&!e.dead&&isFinite(e.height)),'Must stay dry on the walking trail');
     if(name==='arch'){
       const hill=data.filter(e=>e.x>7&&e.x<18);
       assert(hill.length>10&&hill.every(e=>e.height<.72&&e.d>2.4),'Camera pushed into the player on the slope');
     }
   }
   await p.waitForTimeout(250);await shot(name);
   assert((await p.locator('#use').innerText()).includes(target));
 }
 try{
    async function dock(){
   const key='mumuplanet.journey.v2';
   if(flags.includes('--late-tern'))await p.route(/\/tern\.(?:bin|glb)$/,async r=>{
     await new Promise(resolve=>setTimeout(resolve,5630));
     await r.continue().catch(()=>{});
   });
   const ready=()=>p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
   const loaded=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast,key);
   const atDeck=()=>p.waitForFunction(()=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes('돛새'));
   const start=async()=>{
     await act('#use','e');await p.waitForFunction(()=>!document.querySelector('#fight').hidden&&preview.combat.fencer.active);
     assert.equal(await p.evaluate(()=>preview.combat.hp),5);
     assert.equal(await p.evaluate(()=>preview.book.waypoint),undefined);
   };
   await p.addInitScript(k=>{
     const coast={landed:true,arrived:false,kit:false,life:2,cleared:[true,false,false],postcards:['mill']};
     if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:1,coast,inside:false,door:null,expedition:null}));
   },key);
   await p.goto(base+'/?audit');await ready();
   if(await p.evaluate(()=>!!preview.film))await act('#skip','e');
   await p.waitForFunction(()=>!preview.film);
   await map();await click('#ink [data-gate=tern]');await glow();
   await map();await p.waitForSelector('#ink svg[viewBox="0 0 100 125"]');await shot('chart');
   await act('#close','m');
   await go('gangway','돛새');
   const files=await p.evaluate(()=>performance.getEntriesByType('resource').filter(e=>/tern\.(?:glb|bin)|duelling-deck/.test(e.name)).map(e=>[
     e.name.split('/').pop(),e.startTime.toFixed(0),e.duration.toFixed(0),e.transferSize,e.responseStatus]));
   console.log('Blender',files);
   assert(await p.evaluate(()=>preview.scene.getObjectByName('TernCoat').geometry.attributes.position.count>250),'Blender coat expected');
   await start();
   await p.waitForFunction(()=>preview.combat.hp===4);assert.equal((await loaded()).life,2);
   await map();await click('#retreat');await atDeck();
   assert.equal(await p.evaluate(()=>preview.combat.hp),2);
   assert(!(await loaded()).ternSeal);
   await start();
   p.setDefaultTimeout(8000);
   await p.evaluate(()=>{
     const a=preview.combat,foe=a.fencer;
     const traces=window.duelTrace=[];
     const {renderer}=preview;
     const report=window.combatPace={draws:[],slow:[],frames:[]};
     const draw=renderer.render.bind(renderer);
     const add=report.draws,frames=report.frames;
     let size=renderer.info.programs.length;
     renderer.render=(scene,camera)=>{
       const t=performance.now(),target=renderer.getRenderTarget()?.width;
       const result=draw(scene,camera);
       const delta=performance.now()-t,next=renderer.info.programs.length;
       if(foe.active&&(delta>14||next!==size))
         add.push([Math.round(t),delta|0,next-size,target,renderer.info.render.calls,renderer.info.render.triangles,a.art,a.combo,foe.mode]);
       size=next;return result;
     };
     if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame'))
       new PerformanceObserver(list=>{for(const s of list.getEntries())
         if(s.duration>=68)report.slow.push([s.startTime|0,s.duration|0,s.renderStart|0,s.styleAndLayoutStart|0,
           s.scripts.map(r=>[r.sourceURL.split('/').at(-1),r.sourceFunctionName,r.duration|0])]);
       }).observe({type:'long-animation-frame'});
     const state=(msg,input)=>[msg,Math.round(performance.now()),foe.hp,foe.mode,Math.round(foe.timer*100),foe.guard,foe.lights,
       a.hp,a.combo,a.art,a.arm.holding,a.arm.rank,Math.round(a.arm.age*100),a.arm.stars,a.shot?.rank,Math.round(a.swing*100),document.querySelector('#tell').textContent,input?Math.round(performance.now()-input.timeStamp):null];
     for(const type of ['pointerdown','pointerup','pointercancel','lostpointercapture','keydown','keyup']){
       addEventListener(type,event=>traces.push(state(type+' '+(event.code||event.target.closest('button')?.id),event)),true);
     }
     let last='';
     function sample(time){
       if(time)frames.push([Math.round(time),Math.round(performance.now()),renderer.info.programs.length,foe.mode,a.art,foe.hp]);
       const data=state('*');
       const id=[foe.guard,foe.hp,data[3],data[11],data[14],a.inTime,a.beat>0,data[16]].join();
       if(id!==last){last=id;traces.push(data)}
       if(foe.active)requestAnimationFrame(sample);
     }sample();
   });
   const origin=await p.evaluate(()=>performance.timeOrigin);
   const mark=label=>host.push([label,Math.round(Date.now()-origin)]);
   let before=Date.now();
   monitor=setInterval(()=>{
     const now=Date.now();
     if(now-before>95)stalls.push([Math.round(now-origin),now-before]);
     before=now;
   },16);
   const press=async(id,key,test)=>{
     mark('down '+key);
     if(touch){
       const at=buttons[id];
       await command('touchStart',[at]);
     }else await p.keyboard.down(key);
     try{await p.waitForFunction(test)}
     finally{mark('up '+key);if(touch)await command('touchEnd');else await p.keyboard.up(key);mark('after '+key)}
   };
   const buttons=await p.evaluate(()=>Object.fromEntries(['strike','dodge','gun','spell'].map((id,i)=>{
     const at=document.getElementById(id).getBoundingClientRect();
     return [['j','k','gun','spell'][i],{id:i+3,x:at.left+at.width/2,y:at.top+at.height/2}];
   })));
   const tap=async k=>{
     mark('down '+k);
     if(!touch){
       await p.keyboard.down(k);
       mark('up '+k);await p.keyboard.up(k);mark('after '+k);return;
     }
     await command('touchStart',[buttons[k]]);mark('up '+k);await command('touchEnd');mark('after '+k);
   };
   const beat=()=>p.waitForFunction(()=>document.querySelector('#fight').classList.contains('accent'),null,{timeout:3400});
   const hp=n=>p.waitForFunction(n=>document.querySelector('#enemy').value<=n,n);
   await press('gun','g',()=>document.querySelector('#fight').classList.contains('marked'));
   await press('spell','i',()=>document.querySelector('#fight').classList.contains('primed'));
   await hp(21);
   await p.waitForFunction(()=>document.querySelector('#tell').textContent.includes('지금')&&document.querySelector('#tell').textContent.includes('받아치기'));
   await tap('j');await beat();await tap('j');await hp(16);await beat();await tap('j');
   await hp(12);
   await p.waitForFunction(()=>document.querySelector('#fight').dataset.timing==='step');
   await tap('k');await tap('j');
   await beat();await tap('j');await hp(6);await beat();await tap('j');
   await atDeck();await shot('seal');
   await savePerf();
   const trace=await p.evaluate(()=>window.duelTrace);
   fs.writeFileSync(path.join(out,mode+'-duel.json'),JSON.stringify(trace));
   p.setDefaultTimeout(64000);
   const saved=await loaded();
   assert(saved.ternSeal);assert.equal(saved.life,2);assert.deepEqual(saved.cleared,[true,false,false]);
   assert.deepEqual(saved.postcards,['mill']);assert.equal(await p.evaluate(()=>preview.combat.hp),2);
   if(flags.includes('--relay')){
     const choose=async (slot,expected)=>{
       await act('#use','e');await dialog('chat');
       await p.waitForSelector('#answers button:nth-child(2)');
       if(expected===36)await shot('challenge');
       await act('#answers button:nth-child('+slot+')',String(slot));
       await p.waitForFunction(expected=>!document.querySelector('#fight').hidden&&document.querySelector('#enemy').value===expected,expected);
     };
     // Choose the ordinary bout, retreat after the first seal is already
     // recorded, then try the special delivery. Both options stay available.
     await choose(1,30);await map();await click('#retreat');await atDeck();
     assert((await loaded()).ternSeal&&!(await loaded()).expressSeal);
     await choose(2,36);
     p.setDefaultTimeout(10400);
     const waitPost=kind=>p.waitForFunction(kind=>document.querySelector('#fight').dataset.post===kind,kind);
     await waitPost('gun');
     await act('#gun','g');await hp(28);
     await waitPost('spell');
     await press('spell','i',()=>document.querySelector('#fight').dataset.post==='caught');await hp(20);
     await waitPost('sword');await tap('j');await hp(12);
     await p.waitForFunction(()=>document.querySelector('#fight').dataset.timing==='step');
     await tap('k');await tap('j');
     await beat();await tap('j');await hp(6);await beat();await tap('j');
     await atDeck();await shot('special');
     assert.deepEqual(await loaded(),{...saved,expressSeal:true});
     assert.equal(await p.evaluate(()=>preview.combat.hp),2);
     p.setDefaultTimeout(64000);
   }
   await p.reload();await ready();
   if(await p.evaluate(()=>!!preview.film))await act('#skip','e');
   await map();await p.waitForFunction(()=>document.querySelector('#coastMap').naturalWidth>0);
   await p.waitForSelector('#errand.wingSeal');await p.waitForTimeout(320);await shot('book');
   await p.waitForSelector('#ink [data-gate=tern].done');
   assert((await p.textContent('#errand')).includes('날개 소인'));
   if(flags.includes('--relay')){
     assert((await p.textContent('#errand')).includes('특급 소인'));
     assert(await p.evaluate(()=>preview.combat.expressSeal&&preview.combat.ternSeal));
     console.log('PASS',mode,'기본 대련과 상급 선택 → 특급 소인 복원');
   }
   assert.equal(await p.evaluate(()=>preview.combat.hp),2);
   assert.deepEqual(errors,[]);
   console.log('PASS',mode,'걸어서 대련 → 피격 → 수첩 기권 → 재도전 → 소인 → 체력과 엽서 복원');
 }
   if(flags.includes('--deck'))return await dock();
   await p.goto(base+'/?audit&ridge');await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
   await map();await click('#ink [data-gate=water]');await glow();
   await map();await p.waitForSelector('#ink svg[viewBox="0 0 100 125"]');await shot('chart');
   await click('#folio [data-page=souvenirs]');await click('#prints [data-lens=arch]');
   await p.waitForFunction(()=>document.querySelector('#goal').textContent.includes('돌다리 관측경'));
   await go('arch','관측경');
   await act('#use','e');await dialog('scope');await act('#focusLens','f');await act('#expose','e');await dialog('proof');
   await act('#putAway','e');await p.waitForFunction(()=>document.querySelector('#goal').textContent==='세 모습의 사당');
   await go('water','세 모습의 사당');
   assert.equal(await p.evaluate(()=>preview.book.waypoint.id),'water');
   await map();await click('#ink [data-gate=water]');
   await p.waitForFunction(()=>!preview.book.waypoint&&!preview.scene.getObjectByName('걸어서 가는 금빛 길').visible);
   assert.equal(await p.evaluate(()=>localStorage.getItem('mumuplanet.journey.v2')),null);
   // Before the doorway turned to face the quay, this was in the middle
   // of the passage. It is now inside the south pillar.
   if(!touch){
     await p.evaluate(()=>{
       const coast={landed:true,arrived:true,kit:true,postcards:['mill'],anchor:{x:15,z:4.5,yaw:0}};
       localStorage.setItem('mumuplanet.journey.v2',JSON.stringify({version:1,coast,door:null,inside:false,waypoint:'water',expedition:null}));
     });
     await p.goto(base+'/?audit');
     await p.waitForFunction(()=>window.preview&&!preview.flight&&!preview.temple&&document.getElementById('use').textContent.includes('세 모습의 사당'));
     const result=await p.evaluate(async()=>{
       const {blocked}=await import('./src/v2/travel.js'),{p,blocks,book}=preview;
       return [blocked(p.x,p.z,p.y,blocks),p.swim,book.coast.postcards,book.waypoint.id];
     });
     assert.deepEqual(result,[false,false,['mill'],'water']);
     await p.keyboard.down('w');await p.waitForFunction(()=>preview.p.x<13.85);await p.keyboard.up('w');
     assert(!(await p.evaluate(()=>preview.p.swim)));
     console.log('PASS old saved location, pass through water gate');
   }
   assert.deepEqual(errors,[]);console.log('PASS',mode,'pinned shrine, detour, picture, return, clear');
 }catch(e){
   await shot('failure');
   await savePerf();
   const trace=await p.evaluate(()=>window.duelTrace).catch(()=>null);
   if(trace){
     fs.writeFileSync(path.join(out,mode+'-duel.json'),JSON.stringify(trace));
     console.log(trace.slice(-23).map(line=>line.join(' ')).join('\n'));
   }
   console.log(await p.evaluate(()=>[window.preview?.p,document.querySelector('dialog[open]')?.id,document.getElementById('goal')?.textContent]));
   console.log(errors);throw e;
 }finally{clearInterval(monitor);await p.context().close()}
}
async function run(){
 if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port;
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{
   if(!flags.includes('--touch'))await walk(b,base,false);
   if(!flags.includes('--keys'))await walk(b,base,true);
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
