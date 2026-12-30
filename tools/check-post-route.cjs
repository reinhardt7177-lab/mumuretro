// Local Chrome only. Synthetic progress lives in an anonymous profile owned by play-isolated.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const origin=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(origin,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const args=process.argv.slice(2),want=key=>!args.length||args.includes(key);
const key='mumuplanet.journey.v2',classic='mumuplanet.progress.v1',trail='mumuplanet.v2.trail.preview.1';
const out=path.resolve('reports/2026-12-29/starlit-post','route-'+Date.now());
fs.mkdirSync(out);console.log(out);
const wide={width:1280,height:720};
const views=[[1280,720],[1024,768],[768,1024],[390,844],[844,390],[640,360],[512,384],[384,512],[195,422],[422,195]];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 let p;const errors=[],results=[];
 try{
   const wait=(fn,a,timeout=11000)=>p.waitForFunction(fn,a,{timeout});
   const answer=label=>p.locator('#answers button').filter({hasText:label}).first().click({timeout:5000});
   const snap=id=>p.screenshot({path:path.join(out,id+'.jpg'),quality:90,scale:'css'});
   const started=async(loc,seed,touch=false)=>{
     if(p)await p.context().close();
     p=await browser.newPage({viewport:wide,serviceWorkers:'block',hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
     p.setDefaultTimeout(110000);
     p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
     p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(-300))});
     await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
     if(seed)await p.addInitScript(({seed,key,classic,trail})=>{
       if(localStorage.getItem(key))return;
       localStorage.setItem(key,JSON.stringify({version:1,coast:seed,inside:false,door:null}));
       localStorage.setItem(classic,'preserve me');sessionStorage.setItem(trail,'keep me');
     },{seed,key,classic,trail});
     await p.goto(origin+'/?audit'+loc,{waitUntil:'domcontentloaded'});
     await wait(()=>window.preview&&document.querySelector('#load').hidden,null,110000);
   };
   const verifyLegacy=async()=>assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
   const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast,key);
   async function fits(id){
     for(const [width,height] of views){
       await p.setViewportSize({width,height});
       const report=await p.evaluate(async()=>{
         await new Promise(requestAnimationFrame);
         const d=document.querySelector('#chat'),rect=d.getBoundingClientRect(),words=d.querySelector('#words');
         const ok=rect.left>=-1&&rect.right<=innerWidth+1&&rect.top>=-1&&rect.bottom<=innerHeight+1&&d.scrollWidth<=d.clientWidth+1;
         const buttons=[];
         for(const b of d.querySelectorAll('button:not([hidden])')){
           b.scrollIntoView({block:'nearest',behavior:'instant'});const r=b.getBoundingClientRect();
           const a=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5);
           buttons.push({w:Math.round(r.width),h:Math.round(r.height),access:!!a&&b.contains(a),overflow:b.scrollWidth>b.clientWidth+1});
         }
         d.scrollTop=0;words.scrollTop=0;d.querySelector('#answers').scrollTop=0;
         return {ok,buttons,wrap:words.scrollWidth<=words.clientWidth+1};
       });
       results.push({id,width,height,...report});
       if(process.env.POST_ALL_VIEWS||width===390||width===422||width===1280)await snap(id+'-'+width);
     }
     await p.setViewportSize(wide);
   }
   if(want('lake')){
     await started('',{landed:true,kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:false,posts:[false,false,false]},true);
     const around=async i=>{
       await p.evaluate(i=>{
         const [x,y,z]=[[-9.87,1.04,14.54],[-21.66,2.08,24.71],[14.92,.16,22.37]][i];
         if(i===2&&!preview.thaw.raised())preview.thaw.cast({x:14.5,y:.14,z:19.6,grounded:true,face:0});
         Object.assign(preview.p,{x,y,z,vx:0,vz:0,vy:0,grounded:true,swim:false,face:Math.PI});preview.look(-.24);
       },i);
     };
     const use=async name=>{
       await wait(name=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes(name),name);
       await p.locator('#use').tap();await p.locator('#chat').waitFor({timeout:7000});
     };
     for(const spring of [false,true]){
       const label=spring?'spring':'winter';
       if(spring){
         await p.evaluate(k=>{
           const s=JSON.parse(localStorage.getItem(k));Object.assign(s.coast,{stamped:true,replied:true,crowned:true,cleared:[false,false,true],sheets:[true,true,true]});
           localStorage.setItem(k,JSON.stringify(s));
         },key);
         await p.reload({waitUntil:'domcontentloaded'});await wait(()=>window.preview&&document.querySelector('#load').hidden,null,125000);
       }
       for(let i=0;i<3;i++){
         await around(i);
         if(!spring){
           await use('우체통 열기');await answer('품에 넣기');if(i===2)await answer('편지를 접어');
         }
         await use(spring?'물속':'얼음 밑');
         await wait(()=>preview.scene.getObjectByName('물살을 가르는 꼬리'),null,25000);
         await p.waitForTimeout(250);
         if(!i)await snap(label+'-before');
         await answer(spring?'꽃잎 한 장':'성에 닦기');await p.waitForTimeout(1750);
         assert.match(await p.locator('#words').innerText(),/송사리/);
         assert.equal((await state()).pool,(1<<(i+(spring?4:1)))-1);
         if(!i)await fits(label);else await snap(label+'-'+i);
         await answer('돌아가기');await verifyLegacy();
       }
     }
     await p.locator('#journal').tap();assert.match(await p.locator('#story').textContent(),/두 계절/);
     console.log('PASS lake · three letters · six observations · seasonal reload and both original keys');
   }
   if(want('ship')){
     await started('&chapter=0');await p.locator('#signalStart button').click();
     await wait(()=>preview.temple.voyage.t>.8);await p.keyboard.press('e');
     await wait(()=>preview.temple.shortcut);await p.keyboard.press('e');
     await wait(()=>preview.temple?.film?.id==='haul'&&preview.temple.film.t>.8);
     await snap('winch');await wait(()=>preview.film?.id==='dawn');
     assert.equal(await p.evaluate(()=>preview.film.rescued),true);
     await p.locator('#skip').click();await wait(()=>!preview.film&&!preview.flight);
     assert.equal(await p.evaluate(()=>preview.book.coast.signal),true);
     await p.locator('#journal').click();
     assert.match(await p.locator('#story').textContent(),/붉은 매듭/);
     assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
     console.log('PASS shortcut · signal in log · isolated');
   }
   if(want('deck')){
     await started('&chapter=0');await p.locator('#signalStart button').click();
     await wait(()=>preview.temple.voyage.t>.9);await p.keyboard.press('e');await wait(()=>preview.temple.shortcut);
     await p.keyboard.down('w');await wait(()=>preview.temple.actor.position.z<4.6);await p.keyboard.up('w');
     await p.keyboard.down('d');await wait(()=>preview.temple.actor.position.x>=3.1);await p.keyboard.up('d');
     await wait(()=>preview.temple.prompt?.includes('손잡이 돌리기'));
     for(let i=0;i<10&&await p.evaluate(()=>preview.temple.prompt?.includes('손잡이 돌리기'));i++){
       await p.keyboard.press('e');await p.waitForTimeout(150);
     }
     await wait(()=>preview.temple.lifted>=.99);
     await p.keyboard.down('a');await wait(()=>preview.temple.actor.position.x<.8);await p.keyboard.up('a');
     await p.keyboard.down('w');await wait(()=>preview.temple.prompt?.includes('소포 열기'));await p.keyboard.up('w');
     await p.keyboard.press('e');await p.locator('#chat').waitFor({timeout:6500});
     assert.match(await p.locator('#words').innerText(),/고리가 둘/);await snap('opened');
     for(let i=0;i<4;i++)await p.locator('#answers button').first().click({timeout:4500});
     await p.locator('#journal').click();await p.locator('#note').waitFor();
     assert.ok(await p.evaluate(()=>preview.temple.state.read));assert.match(await p.locator('#title').innerText(),/물음 여섯/);
     await p.keyboard.press('Escape');await p.waitForSelector('#note[open]',{state:'detached'});
     await p.evaluate(()=>{const t=preview.temple;t.actor.setAt(3.61,-.166,0);t.actor.camYaw=-Math.PI/2});
     await wait(()=>preview.temple.prompt?.includes('유리병'));
     await p.keyboard.press('e');await p.waitForSelector('#chat[open]');
     assert.match(await p.locator('#words').innerText(),/여섯 바람.*답장/);
     await snap('early-wind');await p.keyboard.press('Escape');
     await wait(()=>!document.querySelector('#chat').open);
     assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
     console.log('PASS manual winch · four pages · six questions · shelf before landing');
   }
   if(want('photo')){
     await started('&chapter=6');
     await wait(()=>!preview.film&&!preview.flight);
     for(const key of ['pier','mill','arch']){
       const align=async margin=>p.evaluate(async([id,d])=>{
         const {vistas}=await import('./src/v2/postcards.js'),{ground}=await import('./src/v2/ground.js');
         const s=vistas.find(v=>v.id===id),x=s.x+.55,z=s.z+d;
         Object.assign(preview.p,{x,z,y:ground(x,z),grounded:true,vy:0,vx:0,vz:0,swim:false,face:Math.PI-s.bearing});
         preview.look(s.bearing);
       },[key,margin]);
       await align(2.79);await p.waitForTimeout(910);await snap(key+'-first');
       await align(1.12);
       await wait(()=>document.querySelector('#use:not([hidden])')?.textContent.includes('관측경'));
       await p.keyboard.press('e');await p.waitForSelector('#scope[open]');
       await p.keyboard.press('f');await p.waitForSelector('#scope.aligned');
       await p.waitForTimeout(390);await p.keyboard.press('e');
       await wait(()=>document.querySelector('#proof[open] #negative')?.naturalWidth);
       await snap(key+'-proof');await p.keyboard.press('e');
       await wait(()=>!document.querySelector('dialog[open]'));
       await align(2.79);await p.waitForTimeout(650);await snap(key+'-after');
     }
     await p.evaluate(()=>{
       const l=preview.last;
       l.write('wheel','물레를 돌린 물은 어디까지 흘러갈까?');
       l.write('ridge','바람을 만질 수 있을까?');
       l.write('hill','눈 아래 누가 앉아 있었을까?');
       if(!l.bind())throw Error('no book');
       for(let i=0;i<3;i++){
         const g=l.gust();l.blow({...g,y:g.top-1,grounded:false},1/60);
       }
       const point={x:0,y:58,z:89};
       if(!l.release({...point,grounded:false}))throw Error('no gust');
       preview.launchParcel(point);
     });
     await wait(()=>preview.film?.page?.print?.id==='mill',null,8500);
     await wait(()=>preview.faraway,null,48000);
     await p.evaluate(()=>{preview.film.t=13.82});await wait(()=>preview.film.far&&preview.film.t>14.1);
     for(const [width,height] of [[1280,720],[390,844],[844,390]]){
       await p.setViewportSize({width,height});await p.evaluate(()=>{preview.film.t=25.55});
       await wait(()=>preview.film.t>25.72);await snap('album-'+width);
       await p.evaluate(()=>{preview.film.t=27.45});await wait(()=>preview.film.t>27.65);await snap('ink-'+width);
       assert.equal(await p.evaluate(()=>preview.faraway.scene.getObjectByName('내가 남긴 첫 물음').userData.postcard),'mill');
     }
     const saved=await p.evaluate(k=>[preview.last.save().pages,localStorage.getItem(k)],key);
     assert.equal(saved[1],null);
     assert.deepEqual(Object.keys(saved[0][0]).sort(),['at','text']);
     console.log('PASS three sights, photo matches first question, no copy in journal JSON');
   }
   if(want('field')){
     await started('',{landed:true,kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:false,field:{here:true}});
     await wait(()=>preview.wild&&!preview.flight&&!preview.film,null,55000);
     const survey=async(id,x,z,yaw=0)=>{
       await p.evaluate(async([x,z,yaw])=>{
         const {land}=await import('./src/v2/field.js');
         Object.assign(preview.p,{x,y:land(x,z)+.11,z,vx:0,vz:0,vy:0,face:Math.PI-yaw,grounded:true,swim:false});preview.look(yaw);
       },[x,z,yaw]);await p.waitForTimeout(1150);await snap(id);
     };
     await survey('trail',.5,41);await survey('tree',3.7,22);await survey('bell',-4.06,18.56);
     await survey('fire',8.23,19.38,.36);
     const sites=await p.evaluate(()=>preview.field.sites.filter(s=>['icebloom','starstone','nightmoss'].includes(s.kind)).map(({kind,x,z})=>({kind,x,z})));
     for(const s of sites)await survey(s.kind,s.x,s.z+2.63);
     const exists=id=>p.evaluate(id=>{
       const o=preview.scene.getObjectByName(id);if(!o)return false;
       for(let z=o;z;z=z.parent)if(!z.visible)return false;
       return true;
     },id);
     assert.equal(await p.evaluate(()=>preview.field.open()),false);
     assert.equal(await exists('TornMap'),false);
     const models={icebloom:'RimeAnemone',starstone:'VesperCore',nightmoss:'NightCarpet'};
     for(const id of Object.values(models))assert.equal(await exists(id),false,id+' should be locked');
     await p.evaluate(async()=>{
       const {feathers}=await import('./src/v2/field.js');
       for(const q of feathers)preview.field.step({...q,y:q.y-1},.01);
     });
     await survey('waiting',-3.48,17.74,-.5);
     assert.equal(await exists('SongQuill'),false);
     await wait(()=>document.querySelector('#use:not([hidden])')?.textContent.includes('바람종'));
     await p.keyboard.press('e');await wait(()=>preview.field.song);
     await p.waitForTimeout(450);await snap('song');
     assert.ok(await exists('SongQuill'));
     await survey('singing',2.4,18.8,.1);await survey('map',3.23,15.34,.07);
     await wait(()=>document.querySelector('#use:not([hidden])')?.textContent.includes('지도 읽기'));
     await p.keyboard.press('e');await p.waitForSelector('#chat[open]');
     await fits('nest');await answer('돌려놓기');
     assert.equal((await state()).field.news,true);
     await verifyLegacy();
     // Load an old, all-orb expedition with the coast record we just wrote.
     await p.evaluate(key=>{
       const s=JSON.parse(localStorage.getItem(key));
       const cleared=['balance','shadow','sift','water','fire','strata'];
       s.coast.stirred=cleared;s.coast.field.here=true;
       s.expedition={version:1,savedAt:Date.now(),progress:{mode:'planet',inShrine:false,
         position:[0,60,0],heading:[0,0,-1],cleared,lab:{version:1,dials:[0,0,0]},
         forage:{version:1},map:{version:1},notebook:{version:1},kitchen:{version:1}}};
       localStorage.setItem(key,JSON.stringify(s));
     },key);
     await p.reload({waitUntil:'domcontentloaded'});
     await wait(()=>window.preview&&preview.wild&&!preview.flight&&!preview.film,null,115000);
     assert.ok(await p.evaluate(()=>preview.field.news&&preview.field.open()));
     await survey('returned',3.22,15.23,.11);
     assert.ok(await exists('TornMap'));
     for(const s of sites){
       await survey(s.kind+'-open',s.x+.92,s.z+2.55,.3);
       assert.ok(await exists(models[s.kind]),s.kind);
       await survey(s.kind+'-near',s.x+.68,s.z+.87,.56);
       await wait(()=>document.querySelector('#use:not([hidden])')?.textContent.includes('가져가기'));
       await p.keyboard.press('e');await wait(k=>preview.field.found.has(k),s.kind);
       // Keydown commits the inventory immediately. The next scene draw
       // synchronizes the pickup mesh, independently of the automation client.
       await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
       assert.equal(await exists(models[s.kind]),false,s.kind+' still visible after pickup');
       assert.ok(await exists('풍경 · '+s.kind));
     }
     await verifyLegacy();console.log('PASS field, bell, nest, saved note and',sites.length,'rare sites after six orbs');
   }
   if(want('rubbing')){
     await started('',{landed:true,kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:true,bread:2,
       cleared:[false,false,true],sheets:[true,true,true],stamped:true,replied:true,crowned:true,hill:{string:2,seen:['blue','white','red','violet']}},true);
     const at=async(x,y,z)=>{
       await p.evaluate(([x,y,z])=>{Object.assign(preview.p,{x,y,z,vx:0,vy:0,vz:0,grounded:true,face:Math.PI,swim:false});preview.look(0)},[x,y,z]);
     };
     const leaf=async(done=false)=>{
       await wait(()=>preview.hill.up&&!preview.flight&&!preview.film);
       await at(-4.85,1.5,-11.13);
       await wait(already=>document.querySelector('#use:not([hidden])')?.textContent.includes(already?'두 발자국':'종이 펼치기'),done);
       if(!done){await p.waitForTimeout(410);await snap('paper-in-snow')}
       await p.locator('#use').tap();await p.locator('#chat[data-scene=rubbing]').waitFor();
       await wait(()=>preview.scene.getObjectByName('TracingLeaf')?.visible);
     };
     await wait(()=>preview.hill.up&&!preview.flight&&!preview.film);
     await at(-4.81,2.45,-12.51);await p.waitForTimeout(350);
     assert.equal(await p.evaluate(()=>preview.hill.paperReady),false);
     await at(-3.25,2.45,-12.79);
     await wait(()=>document.querySelector('#use').textContent.includes('앉기'));
     await p.locator('#use').tap();await p.waitForTimeout(730);
     await at(-4.81,2.45,-12.51);
     await wait(()=>preview.hill.paperReady);
     await leaf();await fits('unread');
     await answer('문지르기');
     await p.waitForTimeout(756);await snap('graphite');await p.waitForTimeout(1600);
     await fits('rubbing');
     await answer('그대로 접어');
     assert.equal((await state()).hill.imprint,false);
     await p.reload({waitUntil:'domcontentloaded'});await wait(()=>window.preview&&document.querySelector('#load').hidden,null,110000);
     await leaf();
     await p.emulateMedia({reducedMotion:'reduce'});
     await p.getByRole('button',{name:/문지르기/}).tap();
     await wait(()=>preview.scene.getObjectByName('RubbedHeel').visible);
     assert.equal(await p.evaluate(()=>{const g=preview.scene.getObjectByName('RubbedHeel').geometry;return g.drawRange.count===g.index.count}),true);
     await p.getByRole('button',{name:/내 발도/}).tap();
     await wait(()=>preview.hill.imprint);await fits('stamped');await answer('접어');
     assert.equal((await state()).hill.imprint,true);await verifyLegacy();
     await p.reload({waitUntil:'domcontentloaded'});await wait(()=>window.preview&&document.querySelector('#load').hidden,null,110000);
     await leaf(true);await fits('footnote');
     assert.equal(await p.evaluate(()=>preview.scene.getObjectByName('NewHeel').visible),true);
     await answer('접어');await p.locator('#journal').tap();
     assert.match(await p.locator('#story').textContent(),/서로 다른 날에 와도/);await verifyLegacy();
     console.log('PASS two boots · night · charcoal · close early · actual touch · reduced motion · reload · 40 views');
   }
   if(want('snow')){
     await started('',{landed:true,kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:true,bread:2,
       cleared:[false,false,true],sheets:[true,true,true],stamped:true,replied:true,crowned:true,hill:{string:0,seen:[]}},true);
     async function faceBank(){
       await wait(()=>preview.hill.up&&!preview.flight&&!preview.film);
       await p.evaluate(()=>{
         Object.assign(preview.p,{x:4.75,y:1.5,z:-11.16,vx:0,vz:0,vy:0,swim:false,grounded:true,face:Math.PI});
         preview.look(0);
       });
       await wait(()=>document.querySelector('#frost').textContent.includes('녹이기')&&!document.querySelector('#frost').hidden);
     }
     await faceBank();await p.locator('#frost').tap({timeout:5500});
     await wait(()=>preview.hill.columns[13].n===1);
     const existing=await state();
     assert.equal(existing.hill.levels[13],1);
     await p.waitForTimeout(650);await snap('bank1');await verifyLegacy();
     await p.reload({waitUntil:'domcontentloaded'});
     await wait(()=>window.preview&&document.querySelector('#load').hidden,null,110000);
     await faceBank();
     assert.deepEqual(await p.evaluate(()=>preview.hill.save().levels),existing.hill.levels);
     await p.waitForTimeout(580);await snap('bank-reload');await verifyLegacy();
     await p.locator('#frost').tap();await wait(()=>preview.hill.columns[13].n===0);
     assert.equal((await state()).hill.levels[13],0);
     console.log('PASS melt · touch · restore exact height · melt again · previous keys');
   }
   if(want('late')){
     await started('',{landed:true,signal:true,kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:true,bread:1,
       posts:[true,true,true],cleared:[false,false,true],sheets:[true,true,true],stamped:true,replied:true,crowned:true},true);
     const at=async()=>{await p.evaluate(()=>Object.assign(preview.p,{x:-4.1,y:1.5,z:-.28,vx:0,vz:0,vy:0,grounded:true}));await wait(()=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes('흰솔'))};
     await at();assert.match(await p.locator('#goal').innerText(),/밤빵/);
     await p.locator('#use').tap();await p.locator('#chat').waitFor();await fits('late');
     await answer('밤빵 건네기');assert.equal((await state()).bread,2);
     assert.doesNotMatch(await p.locator('#words').innerText(),/우체통에 넣어|날아갔/);
     await answer('마치기');await p.locator('#use').tap();await answer('세 통 읽어');
     assert.notEqual((await state()).echo,'wind');
     await answer('귀 기울이기');assert.equal((await state()).echo,'wind');
     await snap('answer');await answer('마지막 장');await verifyLegacy();
     await p.reload({waitUntil:'domcontentloaded'});await wait(()=>window.preview&&document.querySelector('#load').hidden,null,110000);
     await at();await p.locator('#use').tap();await p.locator('#chat').waitFor();
     assert.doesNotMatch(await p.locator('#answers').innerText(),/세 통 읽어|밤빵 건네기/);
     await p.locator('#leave').tap();await p.locator('#journal').tap();
     assert.match(await p.locator('#story').textContent(),/바람에 실어 세 통/);await verifyLegacy();
     console.log('PASS late bread and letters · touch · reload · previous saves');
   }
   assert.deepEqual(errors,[]);
   const bad=results.filter(row=>!row.ok||!row.wrap||row.buttons.some(b=>!b.access||b.overflow||b.w<44||b.h<44));
   if(bad.length)console.error(JSON.stringify(bad.slice(0,3)));
   assert.equal(bad.length,0,'dialogue layout');
 }catch(e){
   if(p)console.error(await p.evaluate(()=>({
     active:document.visibilityState,film:window.preview?.film?.id,t:preview?.film?.t,
     cabin:preview?.temple?.film?.id,deckTime:preview?.temple?.film?.t,tip:preview?.temple?.prompt,
     hand:preview?.temple?.state?.crank,position:preview?.temple?.actor?.position?.toArray?.(),
     line:document.querySelector('#words')?.innerText?.slice(-100),
     actions:[...document.querySelectorAll('#answers button')].map(b=>b.innerText)
   })).catch(()=>null));
   if(p)await p.screenshot({path:path.join(out,'failed.jpg'),timeout:4000,scale:'css'}).catch(()=>{});
   throw e;
 }finally{
   fs.writeFileSync(path.join(out,'layout.json'),JSON.stringify({results,errors},null,2));
   await require('./end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
