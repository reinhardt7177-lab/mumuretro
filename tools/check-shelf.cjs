// On-board epilogue. Only use the synthetic back-on-deck save below.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(base,/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/);
const key='mumuplanet.journey.v2';
const folder=path.resolve('reports/2026-12-29/starlit-post','shelf-'+Date.now());
fs.mkdirSync(folder);console.log(folder);
const {seed,ids}=require('./post-sail-save.cjs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const errors=[],result=[];
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(0,150))});
   await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
   const snap=id=>p.screenshot({path:path.join(folder,id+'.jpg'),scale:'css',quality:90});
   await p.addInitScript(({key,full})=>{
     if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(full));
     localStorage.setItem('mumuplanet.progress.v1','untouched');sessionStorage.setItem('mumuplanet.v2.trail.preview.1','untouched');
   },{key,full:seed(6,ids,true)});
   await p.goto(base+'/?audit',{waitUntil:'domcontentloaded'});
   async function walk(){
     await p.waitForFunction(()=>window.preview?.temple?.ship&&document.getElementById('load').hidden);
     await p.evaluate(()=>{const t=preview.temple;t.actor.setAt(3.61,-.166,0);t.actor.camYaw=-Math.PI/2});
     await p.waitForFunction(()=>document.querySelector('#use:not([hidden])')?.textContent.includes('유리병'));
     await p.waitForTimeout(450);
     await p.keyboard.press('e');await p.waitForSelector('#chat[open]');
     await p.waitForTimeout(650);
   }
   const say=()=>p.locator('#words').innerText();
   const next=()=>p.locator('#answers button').first().click({timeout:9000});
   await walk();
   const checks=async label=>{
     const v=await p.evaluate(async()=>{
       const T=await import('three');
       const s=preview.temple.scene,c=preview.camera;
       s.updateMatrixWorld(true);c.updateMatrixWorld(true);
       const close=[],orbs=[];
       const box=new T.Box3().setFromCenterAndSize(new T.Vector3(5.23,2,-.15),new T.Vector3(.887,2.6,3.59));
       const near=(a)=>a.toArray().map(x=>Math.round(x*100)/100);
       s.traverseVisible(o=>{
         if(!o.isMesh)return;
         if(o.name.startsWith('구슬 · '))orbs.push([o.name,...near(o.getWorldPosition(new T.Vector3()).project(c))]);
         const b=new T.Box3().setFromObject(o);
         if(box.intersectsBox(b)&&b.getSize(new T.Vector3()).length()<9)close.push([o.name||o.parent.name||o.geometry.type,near(b.min),near(b.max),o.count]);
       });
       return {eye:near(c.position),orbs,w:innerWidth,h:innerHeight,close};
     });
     result.push({label,...v,text:await say()});return v;
   };
   const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).coast.letterRead,key);
   // Watch the restored orbs react to the little boat. Sample on each
   // actual animation frame so the pulses need no external click timing.
   const winds=()=>p.evaluate(()=>{
     const m=[];
     preview.temple.scene.traverseVisible(o=>{if(o.name.startsWith('구슬 · '))m.push(o)});
     return m.map(o=>[o.name,o.scale.x,o.material.emissiveIntensity]);
   });
   const fullText=await say();
   assert.match(fullText,/여섯.*바람/);
   await snap('six-winds');
   assert.match(fullText,/물레는 어째서 다시 돌까/);
   await p.keyboard.press('Escape');await p.waitForSelector('#chat[open]',{state:'detached'});
   assert.ok(!await read());
   const idle=await winds();
   assert.ok(idle.length===6&&idle.every(([,v,a])=>v===1&&a===.51));
   await p.evaluate(()=>{
     const orbs=[];
     preview.temple.scene.traverse(o=>{if(o.name.startsWith('구슬 · '))orbs.push(o)});
     window.chorus={wax:[],done:false,sfx:[]};
     const glass=preview.fx.glass;
     if(typeof glass!=='function')throw Error('no glass tap');
     preview.fx.glass=i=>{chorus.sfx.push(i);return glass(i)};
     const monitor=()=>{
       for(const m of orbs)if(m.scale.x>1.003&&!chorus.wax.includes(m.name))chorus.wax.push(m.name);
       if(chorus.wax.length===6&&orbs.every(m=>m.scale.x===1)){chorus.done=true;return}
       requestAnimationFrame(monitor);
     };
     requestAnimationFrame(monitor);
   });
   await p.waitForFunction(()=>document.querySelector('#use:not([hidden])')?.textContent.includes('종이배'));
   await p.keyboard.press('e');await p.waitForSelector('#chat[open]');await p.waitForTimeout(890);
   await p.waitForFunction(()=>chorus.done,null,{timeout:11000});
   const sequence=await p.evaluate(()=>chorus.wax);result.push({sequence});
   assert.deepEqual(sequence,idle.map(([name])=>name));
   const sfx=await p.evaluate(()=>chorus.sfx);
   assert.deepEqual(sfx,[0,1,2,3,4,5]);result.push({sfx});
   assert.deepEqual(await winds(),idle);
   await p.waitForTimeout(446);
   await snap('first');const initial=await checks('first');console.log(initial.eye,initial.orbs.length);
   for(const [width,height] of [[390,844],[844,390],[1280,720]]){
     await p.setViewportSize({width,height});await p.waitForTimeout(385);
     await checks(width);await snap('look-'+width);
   }
   await next();assert.match(await say(),/스물일곱/);assert.ok(!await read());
   await next();assert.match(await say(),/먼저 걷는 이에게/);assert.equal(await read(),true);
   const views=[[1280,720],[390,844],[844,390],[768,1024],[1024,768],[640,360],[195,422],[422,195],[512,384],[384,512]];
   async function project(w,h,which){
     await p.setViewportSize({width:w,height:h});
     await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&Math.abs(preview.camera.aspect-w/h)<.0001,[w,h]);
     await p.waitForTimeout(217);
     const r=await p.evaluate(async id=>{
       const T=await import('three'),s=preview.temple.scene,c=preview.camera,d=document.getElementById('chat'),rect=d.getBoundingClientRect();
       const letter=s.getObjectByName(id),box=new T.Box3();
       const v=new T.Vector3(),pos=letter.geometry.attributes.position;
       for(let i=0;i<pos.count;i++){
         v.fromBufferAttribute(pos,i).applyMatrix4(letter.matrixWorld).project(c);
         v.set((v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2,0);box.expandByPoint(v);
       }
       const hud=getComputedStyle(document.getElementById('hud')).visibility;
       return {w:innerWidth,h:innerHeight,title:id,left:box.min.x,right:box.max.x,top:box.min.y,bottom:box.max.y,available:rect.left>innerWidth*.48?innerHeight:rect.top,wide:rect.left>innerWidth*.48?rect.left:innerWidth,hud,
         fits:d.scrollWidth<=d.clientWidth+1&&rect.left>=-1&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1};
     },which);
     result.push(r);
     if([1280,390,844,195,422].includes(w))await snap((which.includes('구슬')?'orb':'letter')+'-'+w);
   }
   await p.waitForTimeout(815);
   for(const [w,h] of views)await project(w,h,'먼저 걷는 이에게');
   await p.setViewportSize({width:1280,height:720});await next();
   await p.emulateMedia({reducedMotion:'reduce'});
   await p.reload({waitUntil:'domcontentloaded'});await walk();
   assert.equal(await read(),true);
   assert.match(await say(),/균형은/);
   for(let i=0;i<6;i++){
     const word=await say();
     assert.match(word,/금빛 날개/);
     if(i===0){await snap('whole');for(const [w,h] of views)await project(w,h,'구슬 · balance')}
     if(i===1||i===5){await p.setViewportSize({width:1280,height:720});await p.waitForTimeout(395);await snap('turn-'+i)}
     await next();await p.waitForTimeout(196);
   }
   assert.equal(await say(),fullText);
   assert.deepEqual(await winds(),idle,'no pulse with reduced motion');
   assert.equal(initial.orbs.length,6);
   assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('mumuplanet.progress.v1'),sessionStorage.getItem('mumuplanet.v2.trail.preview.1')]),['untouched','untouched']);
   const bad=result.filter(v=>v.title&&(!v.fits||v.hud!=='hidden'||v.left<0||v.right>v.wide||v.top<0||v.bottom>v.available+1));
   if(bad.length)console.error(bad.slice(0,3));
   assert.equal(bad.length,0,'shelf must clear the text and HUD');
   console.log('PASS six bottles, afterword, early close, seal on last line, restore, 20 layouts');
   assert.deepEqual(errors,[]);
 }finally{
   fs.writeFileSync(path.join(folder,'check.json'),JSON.stringify({result,errors},null,1));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
