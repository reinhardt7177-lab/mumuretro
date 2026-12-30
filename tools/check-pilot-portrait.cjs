// Exercise the actual paused game and its GLB. Start with play-isolated.cjs.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {virtualPad}=require('./pad-fixture.cjs');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const out=path.resolve(__dirname,'../tmp/portrait-'+Date.now());
const flags=new Set(process.argv.slice(2)),old=flags.has('--v03'),phone=flags.has('--touch');
const candidate=process.argv.find(x=>x.startsWith('--model='))?.slice(8);
const arms=process.argv.find(x=>x.startsWith('--arms='))?.slice(7);
const outfit=process.argv.find(x=>x.startsWith('--coat='))?.slice(7);
const poses=flags.has('--poses'),expressions=flags.has('--expressions');
const direct=flags.has('--portrait'),assets=[];
if(outfit)assert.ok(['navy','frost','swallow','moth'].includes(outfit));
const sizes=[[1280,720],[1024,768],[768,1024],[390,844],[844,390],
 [640,360],[512,384],[384,512],[195,422],[422,195]];
const matrix=flags.has('--quick')?sizes.slice(0,1):sizes;
const tests=[],errors=[];
async function run(){
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 let p;
 try{
   const ctx=await b.newContext({viewport:{width:1280,height:720},hasTouch:phone,
     deviceScaleFactor:Number(process.env.DPR??1),acceptDownloads:true,serviceWorkers:'block',
     reducedMotion:flags.has('--reduce')?'reduce':'no-preference'});
   p=await ctx.newPage();p.setDefaultTimeout(70000);
   await p.route('**/counter.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
   // Custom raw fixtures must also bypass the compressed version.
   if(arms||old||candidate)await p.addInitScript(()=>{window.DecompressionStream=undefined});
   if(arms){
     assert.ok(arms.endsWith('.glb'));
     await p.route('**/armory.glb',route=>route.fulfill({
       path:path.resolve(arms),contentType:'model/gltf-binary'
     }));
   }
   if(candidate){
     assert.ok(!old&&candidate.endsWith('.glb'));
     await p.route(/\/navigator-v0[234]\.glb$/,route=>route.fulfill({
       path:path.resolve(candidate),contentType:'model/gltf-binary'
     }));
   }
   p.on('request',req=>{
     const match=req.url().match(/\/(navigator-v0[234]\.(?:glb|bin))$/);
     if(match)assets.push(match[1]);
   });
   if(old)await p.route('**/navigator-v04.glb',route=>route.fulfill({status:404,body:''}));
   p.on('console',m=>{
     if(old&&m.location().url.endsWith('/navigator-v04.glb')&&m.text().includes('404'))return;
     if(m.type()==='error'||/shader error|compile failed/i.test(m.text()))errors.push(m.text().slice(0,1200));
   });
   p.on('pageerror',e=>errors.push(e.stack||e.message));
   await p.addInitScript(()=>{
     const keys=['mumuplanet.journey.v2','mumuplanet.progress.v1','mumuplanet.progress.v2'];
     const sample=k=>JSON.stringify({untouched:k});
     keys.forEach(k=>localStorage.setItem(k,sample(k)));
     window.untouched=()=>keys.every(k=>localStorage.getItem(k)===sample(k));
   });
   const pad=flags.has('--pad')&&await virtualPad(p);
   const click=async s=>{const button=p.locator(s);return phone?button.tap():button.click()};
   const shot=tag=>p.screenshot({path:path.join(out,tag+'.jpg'),quality:95,scale:'css'});
   const calm=()=>p.evaluate(()=>new Promise(r=>{let n=0,start=performance.now();
     const loop=t=>++n>4&&t-start>510?r():requestAnimationFrame(loop);
     requestAnimationFrame(loop);
   }));
   await p.goto(base+'/?spar='+(outfit||'wind')+'&audit'+(direct?'&portrait=1':''));
   await p.waitForFunction(()=>window.preview&&document.getElementById('load').hidden);
   await p.waitForFunction(()=>!preview.film&&preview.scene.getObjectByName('Navigator_body'));
   const version=await p.evaluate(()=>!!preview.scene.getObjectByName('MarinerFace'));
   assert.equal(version,!old);
   if(!candidate)assert.deepEqual(assets,old?['navigator-v04.glb','navigator-v03.glb']:[arms?'navigator-v04.glb':'navigator-v04.bin']);
   if(!direct)await shot('game');
   const state=()=>p.evaluate(()=>{
     const root=preview.scene.getObjectByName('하늘의 항해사');
     const hand=root.userData.navigator.bones.RightHand;
     return [preview.p.x,preview.p.y,preview.p.z,preview.combat.hp,preview.closet.worn.id,
       ...hand.position.toArray(),...hand.quaternion.toArray(),preview.combat.arm.rounds,
       preview.combat.arm.age,preview.combat.cast,preview.combat.swing,
       ...Array.from(root.userData.sockets?.motion?.joints??[])];
   });
   if(direct)await p.waitForSelector('#portrait[open]');
   else await click('#journal');
   // A direct portrait keeps the journal open but covered until the photo closes.
   await p.waitForSelector('#note[open]',{state:direct?'attached':'visible'});
   if(!direct)await p.locator('#seePilot').scrollIntoViewIfNeeded();
   const before=await state();
   assert.equal(before[4],outfit||'navy');
   if(!direct){await shot('journal');await click('#seePilot')}
   await p.waitForSelector('#portrait[open]');await calm();
   const started=await p.evaluate(()=>({
     webgl:document.querySelectorAll('canvas#view').length,character:!!preview.portrait,
     paused:document.querySelector('#note').open,style:document.querySelector('#pilotCoat').textContent,
     pilot:preview.scene.getObjectByName('하늘의 항해사')!==preview.portrait.actor,
     camera:preview.portrait.lens.isPerspectiveCamera
   }));
   assert.ok(started.character&&started.paused&&started.pilot&&started.camera&&started.webgl===1);
   async function inspect(w,h,mode,stance='travel'){
     await calm();
     const result=await p.evaluate(()=>{
       const {actor,lens}=preview.portrait,root=document.getElementById('portrait');
       const rect=o=>{const {x,y,width:w,height:h}=o.getBoundingClientRect();return {x,y,w,h}};
       const buttons=[...root.querySelectorAll('button')].filter(o=>!o.hidden);
       const misses=[],pairs=[];
       for(const b of buttons){
         const {x,y,w,h}=rect(b);
         if(w<43.9||h<43.9||x<-.6||y<-.6||x+w>innerWidth+.6||y+h>innerHeight+.6||
           !b.contains(document.elementFromPoint(x+w/2,y+h/2))||b.scrollWidth>b.clientWidth+1)
            misses.push({id:b.id||b.dataset.shot,...rect(b),scroll:b.scrollWidth,client:b.clientWidth});
         for(let i=buttons.indexOf(b)+1;i<buttons.length;i++){
           const a=rect(buttons[i]);
           if(Math.min(a.x+a.w,x+w)>Math.max(a.x,x)+.1&&Math.min(a.y+a.h,y+h)>Math.max(a.y,y)+.1)
             pairs.push([b.id||b.dataset.shot,buttons[i].id||buttons[i].dataset.shot]);
         }
       }
       const project=(object,y)=>{const v=object.position.clone();object.getWorldPosition(v);
         v.y+=y;v.project(lens);return [(v.x+1)*.5*innerWidth,(1-v.y)*.5*innerHeight]};
       const {bones}=actor.userData.navigator;
       const face=actor.getObjectByName('MarinerFace'),mood={};
       if(face)for(const [name,index]of Object.entries(face.morphTargetDictionary)){
         mood[name]=face.morphTargetInfluences[index];
       }
       const live=preview.scene.getObjectByName('하늘의 항해사');
       const first=actor.userData.sockets?.motion,second=live.userData.sockets?.motion;
       const weapon=['달빛검 · 여울','해오름 별총','여섯잎 별꽃'].map((id,i)=>{
         const item=actor.getObjectByName(id);
         if(!item?.visible)return null;
          const pt=item.position.clone(),x=innerWidth/2,y=innerHeight/2;
          pt.set(i===0?.124:0,i===1?.125:0,i===0?1.53:i===1?.65:0);
          item.localToWorld(pt).project(lens);
          const p=[(1+pt.x)*x,(1-pt.y)*y];
          const bounds=[innerWidth,innerHeight,0,0],under=new Set();
          const areas=[...buttons,root.querySelector('.portraitCaption'),document.getElementById('turnPilot')]
            .map(el=>({name:el.id||el.dataset.shot||'caption',...rect(el)}));
          item.traverseVisible(child=>{
            if(!child.isMesh)return;
            const pos=child.geometry.attributes.position;
            for(let j=0;j<pos.count;j++){
              pt.fromBufferAttribute(pos,j).applyMatrix4(child.matrixWorld).project(lens);
              const u=(1+pt.x)*x,v=(1-pt.y)*y;
              bounds[0]=Math.min(bounds[0],u);bounds[1]=Math.min(bounds[1],v);
              bounds[2]=Math.max(bounds[2],u);bounds[3]=Math.max(bounds[3],v);
              for(const a of areas)if(u>a.x&&u<a.x+a.w&&v>a.y&&v<a.y+a.h)under.add(a.name);
            }
          });
          return {id,p,bounds,under:[...under],petals:i===2?item.children.length:null};
       }).filter(Boolean);
       return {misses,pairs,model:actor.rotation.y,head:project(bones.Head,.13),
         top:project(bones.Head,.33),shoelace:project(bones.LeftFoot,0),
         weapon,mood,separate:!first||!second||first.joints.buffer!==second.joints.buffer,
         stance:document.querySelector('#posePilot').dataset.pose,
         outfit:document.querySelector('#pilotCoat').textContent,
         aria:buttons.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.shot),
         markup:root.scrollWidth-root.clientWidth};
     });
     tests.push({w,h,mode,...result});
     assert.equal(result.stance,stance);
     const label=({sword:'달빛검 · 여울',gun:'해오름 별총',spell:'여섯잎 별꽃'})[stance];
     assert.deepEqual(result.weapon.map(o=>o.id),label?[label]:[]);
     if(stance==='spell')assert.equal(result.weapon[0].petals,6);
     if(!old){
       assert.ok(stance==='travel'?result.mood.Smile>.63&&result.mood.Engage<.19:
         result.mood.Smile<.2&&result.mood.Engage>.51,'expression did not follow '+stance+' '+JSON.stringify(result.mood));
     }
     assert.ok(result.separate,'camera changed the live hands');
     assert.deepEqual(result.aria,[mode]);
     if(!flags.has('--no-images'))await shot((stance==='travel'?'':stance+'-')+mode+'-'+w);
   }
   for(const [width,height] of matrix){
     await p.setViewportSize({width,height});
     for(const mode of ['face','body','back']){
       await click('[data-shot="'+mode+'"]');
       await inspect(width,height,mode);
     }
     if(poses){
       for(const [i,stance]of ['sword','gun','spell','travel'].entries()){
         if(pad)await pad.tap('i');
         else if(phone||i===3)await click('#posePilot');
         else await p.keyboard.press(['j','g','i'][i]);
         if(stance==='travel')break;
         for(const mode of ['body','face']){
           await click('[data-shot="'+mode+'"]');
           await inspect(width,height,mode,stance);
         }
       }
       await p.waitForSelector('#posePilot[data-pose="travel"]');
       assert.deepEqual(await state(),before,'stance leaked to the expedition');
     }
   }
   if(expressions&&!old)await require('./pilot-views.cjs').closeups(p,out);
   if(flags.has('--details'))await require('./pilot-views.cjs').details(p,out,calm);
   await p.setViewportSize({width:1024,height:678});
   await click('[data-shot="face"]');await calm();
   const rotation=()=>p.evaluate(()=>preview.portrait.actor.rotation.y);
   const origin=await rotation();
   if(phone){
     const cd=await ctx.newCDPSession(p);
     const finger=(type,x)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:270,id:1}]:[]});
     await finger('touchStart',395);await finger('touchMove',578);await finger('touchEnd');
   }else{
     await p.mouse.move(395,270);await p.mouse.down();
     await p.mouse.move(578,270,{steps:12});await p.mouse.up();
   }
   await calm();
   assert.ok(Math.abs((await rotation())-origin)>.85,'drag did not rotate');
   await shot('gesture');
   await p.keyboard.press('Home');await calm();
   assert.ok(Math.abs((await rotation())-origin)<.04);
   const lens=()=>p.evaluate(()=>preview.portrait.lens.position.z);
   const startZ=await lens();
   if(phone){
     const touch=await ctx.newCDPSession(p);
     const pinch=(type,gap)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:gap?
       [{x:512-gap,y:270,id:11},{x:512+gap,y:270,id:12}]:[]});
     await pinch('touchStart',55);await pinch('touchMove',97);await pinch('touchEnd');
     await touch.detach();
   }else await p.mouse.wheel(0,-220);
   await calm();
   assert.ok((await lens())<.90*startZ,'pinch or wheel did not change focal distance');
   await p.keyboard.press('Home');await calm();
   assert.ok(Math.abs(await lens()-startZ)<.04);
   const size=()=>p.evaluate(()=>{
     const canvas=preview.renderer.domElement;
     return [canvas.width,canvas.height,preview.renderer.getPixelRatio()];
   });
   const drawingBuffer=await size();
   const download=p.waitForEvent('download');
   await click('#printPilot');
   const file=await download;
   await file.saveAs(path.join(out,'memory.png'));
   const bytes=fs.readFileSync(path.join(out,'memory.png'));
   assert.ok(bytes.length>6000&&bytes.subarray(1,4).toString()==='PNG');
   const photo=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
   assert.ok(photo[0]>=1920&&photo[1]>=1271,'souvenir should be sharp '+photo);
   assert.deepEqual(await size(),drawingBuffer,'restore the play resolution immediately after exposure');
   assert.deepEqual(await state(),before,'opening the journal changed player state');
   await p.keyboard.press('Escape');await p.waitForSelector('#portrait',{state:'hidden'});
   await p.waitForFunction(()=>!document.body.classList.contains('portraitOpen'));
   await p.waitForSelector('#note[open]');
   assert.equal(await p.evaluate(()=>document.activeElement.id),'seePilot');
   await shot('restored');
   await click('#seePilot');await p.waitForSelector('#portrait[open]');
   if(pad)await pad.tap('k');
   else await click('#foldPortrait');
   await p.waitForSelector('#portrait',{state:'hidden'});
   if(pad&&!flags.has('--mixed'))await pad.tap('n');
   else await click('#resume');
   await p.waitForFunction(()=>!document.querySelector('#note').open);
   // A sparring lesson intentionally locks movement until the first E.
   if(pad)await pad.tap('e');
   else await p.keyboard.press('e');
   await p.waitForFunction(()=>!!preview.combat.foe,null,{timeout:15000});
   await (pad||p.keyboard).down('w');
   await p.waitForFunction(([x,,z])=>Math.hypot(preview.p.x-x,preview.p.z-z)>.42,before,{timeout:15000});
   await (pad||p.keyboard).up('w');
   assert.ok(await p.evaluate(()=>window.untouched()));
   await shot('return');
   const bad=tests.filter(r=>r.misses.length||r.pairs.length||r.markup>1||
     r.head[0]<0||r.head[0]>r.w||r.head[1]<0||r.head[1]>r.h||
     r.mode==='body'&&r.shoelace[1]>r.h-10);
   assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
   const cut=tests.filter(({weapon,mode,w,h})=>mode==='body'&&weapon.some(o=>{
      const [l,t,r,b]=o.bounds;
      return l<2||t<2||r>w-2||b>h-2||o.under.length;
   })).map(({w,h,weapon})=>({w,h,weapon}));
   assert.deepEqual(cut,[],'a weapon is outside the full-length portrait or behind a button');
   console.log('PASS',tests.length,'frames · resize, drag, download, pause, return, walk, saves',out);
 }catch(e){
   if(p)await p.screenshot({path:path.join(out,'error.png'),timeout:4000}).catch(()=>{});
   console.warn(errors.slice(0,3));throw e;
 }finally{
   try{fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify({tests,errors},null,2))}
   finally{await require('./end-play.cjs')(b)}
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
