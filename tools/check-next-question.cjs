// Write an actual Korean question, visit the reader and take the four updrafts.
// No user's progress, persistent browser or visitor endpoint is used.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(origin,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const folder=path.resolve('reports/2026-12-29/starlit-post','writer-'+Date.now());
fs.mkdirSync(folder,{recursive:true});console.log(folder);
const wide={width:1280,height:720},mobile=!!process.env.POST_MOBILE;
const views=[[1280,720],[1024,768],[768,1024],[390,844],[844,390],[640,360],[512,384],[384,512],[195,422],[422,195]];
const words='첫눈이 내리던 밤, 호수의 송사리들은 누구의 발자국을 먼저 들었을까?';
const errors=[],record={views:{},images:{},errors,notices:[]};
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 let p;
 const shot=async name=>{
   record.images[name]=await p.evaluate(()=>[preview.renderer.info.render.calls,preview.renderer.info.render.triangles]);
   await p.screenshot({path:path.join(folder,name+'.jpg'),quality:90,scale:'css'});
 };
 try{
   p=await b.newPage({viewport:wide,serviceWorkers:'block',hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1});
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
   p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(0,420))});
   p.on('console',m=>{if(m.type()==='warning'&&/우편 소품|범선|종장/.test(m.text()))record.notices.push(m.text())});
   p.on('requestfailed',r=>{if(r.url().includes('/assets/'))record.notices.push([r.url(),r.failure()])});
   p.setDefaultTimeout(140000);
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.goto(origin+'/?chapter=6&audit',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.flight&&!preview.film);
   const wait=(fn,a,timeout=12500)=>p.waitForFunction(fn,a,{timeout});
   const pick=label=>p.locator('#answers button').filter({hasText:label}).first().click({timeout:6600});
   const go=async id=>{
     await p.evaluate(id=>{
       const s=preview.last.blanks(false).find(s=>s.id===id);
       Object.assign(preview.p,{x:s.x,z:s.z,y:s.y+.12,vx:0,vz:0,vy:0,grounded:true,swim:false,face:Math.PI});preview.look(0);
     },id);
     await wait(()=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes('새 수첩'));
     await p.locator('#use').click();await p.locator('#chat').waitFor({timeout:6500});
   };
   const fits=async(section,sel)=>{
     const rows=[];
     for(const [width,height] of views){
       await p.setViewportSize({width,height});
       const hit=await p.evaluate(async sel=>{
         await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
         const d=document.querySelector(sel),box=d.getBoundingClientRect();
         const failures=[];
         if(d.scrollWidth>d.clientWidth+1||box.x<-.5||box.right>innerWidth+.5||box.top<-.5||box.bottom>innerHeight+.5)failures.push('clip');
         d.scrollTop=0;
         const compact=sel==='#chat'&&innerHeight<=345;
         const start=compact?d.querySelector('#answers'):d.firstElementChild;
         if(!start?.getClientRects().length||start.getBoundingClientRect().top<box.top-1)failures.push('top');
         if(sel==='#chat'){
           const actions=Array.from(d.querySelectorAll('#answers button'),el=>el.textContent);
           if(actions.join('|')!=='다 적었다|그만두기')failures.push('actions');
           if(!!d.querySelector('#leave').getClientRects().length===compact)failures.push('compact mode');
         }
         for(const node of d.querySelectorAll('textarea,button:not([hidden])')){
           // A short display folds the entire heading, including its X.
           // The two full-sized actions remain mandatory at all sizes.
           if(compact&&node.id==='leave')continue;
           node.scrollIntoView({block:'nearest',behavior:'instant'});
           const a=node.getBoundingClientRect(),b=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);
           if((node!==b&&!node.contains(b))||a.width<44||a.height<44)failures.push(node.id||node.textContent);
         }
         d.scrollTop=0;
         return {failures,height:d.clientHeight,total:d.scrollHeight};
       },sel);
       rows.push([width,height,hit]);
       if([[390,844],[844,390],[1280,720],[195,422],[422,195]].some(([x,y])=>width===x&&height===y))await shot(section+'-'+width);
     }
     record.views[section]=rows;
     assert.deepEqual(rows.filter(r=>r[2].failures.length),[],section+' fits the usable screen');
     await p.setViewportSize(mobile?{width:844,height:390}:wide);
   };
   await go('ridge');await pick('내 말로 적기');
   const input=p.getByRole('textbox',{name:'다음 여행자에게 남길 물음'});
   assert.equal(await p.locator('#line').count(),1,'film subtitles and handwritten drafts have separate IDs');
   await input.fill('  ');await input.press('Enter');assert.ok(await input.isVisible());
   await input.fill(words);
   await input.evaluate(el=>el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',isComposing:true,bubbles:true})));
   assert.ok(await input.isVisible(),'IME composition must not submit');
   await fits('draft','#chat');assert.equal(await input.inputValue(),words);
   await p.setViewportSize({width:422,height:195});await pick('그만두기');
   assert.equal(await p.evaluate(()=>preview.last.pages.length),0,'cancel keeps the blank page');
   await pick('내 말로 적기');await input.fill(words);await pick('다 적었다');
   assert.match(await p.locator('#words').textContent(),/송사리/);
   await pick('지우고 다시 적기');await pick('내 말로 적기');await input.fill(words);
   await input.press('Enter');assert.match(await p.locator('#words').textContent(),/송사리/);await pick('이대로 남기기');
   await p.setViewportSize(mobile?{width:844,height:390}:wide);
   assert.equal(await p.evaluate(()=>preview.last.pages[0].text),words);
   await go('wheel');await pick('위쪽 물을');assert.ok((await p.locator('#words').textContent()).includes('지웠다'));
   await pick('빈 장으로');await pick('차가운 것이');await pick('이대로 남기기');
   await go('balance');await pick('작은 사람도');await pick('이대로 남기기');
   assert.ok(await p.evaluate(()=>preview.last.waiting));
   await p.evaluate(()=>{Object.assign(preview.p,{x:0,z:51,y:14,vx:0,vz:0,vy:0,grounded:true,swim:false});preview.look(0)});
   await wait(()=>document.querySelector('#use').textContent.includes('루미라'));
   await p.locator('#use').click();await wait(()=>preview.film?.id==='bind'&&preview.film.t>3.1);await shot('knot');
   await wait(()=>!preview.film&&preview.last.flying);
   await wait(()=>preview.scene.getObjectByName('Eyrie')&&preview.faraway,null,35000);await shot('launch');
   assert.equal(await p.evaluate(()=>preview.scene.getObjectsByProperty('name','Eyrie').length),6);
   for(let i=0;i<4;i++){
     await p.evaluate(i=>{
       const {p,last}=preview,g=last.gust(),h=last.gust(Math.min(i+1,3));
       Object.assign(p,{x:g.x,z:g.z,y:g.top-6,swim:false,grounded:false,gliding:true,vx:0,vz:0,vy:0,face:0});
       preview.look(i===3?Math.PI:Math.atan2(g.x-h.x,g.z-h.z));
     },i);
     await wait(i=>i===3?preview.last.ready(preview.p):preview.last.step===i+1,i);
     await p.waitForTimeout(180);await shot('wind'+(i+1));
   }
   await wait(()=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes('범선에 올라'));
   await p.locator('#use').click();
   await wait(()=>preview.temple?.powering&&!preview.flight,null,40000);
   await shot('engine');
   assert.equal(await p.evaluate(()=>preview.last.sent),false);
   await require('./solve-return-engine.cjs')(p);
   await shot('ignition');
   await wait(()=>preview.film?.id==='send'&&preview.film.t>=1.6);await shot('throw');
   await wait(()=>preview.film?.t>=5.24);await shot('light');
   await wait(()=>preview.film?.t>=10.4);await shot('ship');
   await wait(()=>preview.film?.t>=21.2,null,38000);await shot('other');
   await wait(t=>document.querySelector('#line').textContent.includes(t),words);await shot('first');
   await wait(()=>preview.film.t>26);
   assert.equal(await p.evaluate(()=>preview.faraway.scene.getObjectByName('내가 남긴 첫 물음').userData.at),'ridge');
   await shot('reading');
   await wait(()=>!document.querySelector('#card').hidden,null,23000);
   await p.waitForTimeout(1680);
   await fits('card','#card');
   assert.equal(await p.locator('#left li').count(),3);
   assert.equal(await p.locator('#left li').first().innerText(),'“'+words+'”');
   await p.locator('#stay').click();await wait(()=>!preview.film);
   assert.ok(await p.evaluate(()=>preview.last.sent&&!localStorage.getItem('mumuplanet.journey.v2')));
   assert.deepEqual(errors,[]);
   console.log('PASS | question by keyboard & IME, answers erased, four updrafts, final shot and 20 viewport checks');
 }catch(e){
   if(p){
     record.state=await p.evaluate(()=>({film:window.preview?.film?.id,ship:!!window.preview?.faraway,eyries:window.preview?.scene.getObjectsByProperty('name','Eyrie').length})).catch(()=>null);
     console.error(record.state,record.notices);
     await shot('failed').catch(()=>{});
   }
   throw e;
 }
 finally{
   fs.writeFileSync(path.join(folder,'report.json'),JSON.stringify(record,null,2));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
