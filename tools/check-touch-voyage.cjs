// Standalone Chrome touch emulation. Run through tools/play-isolated.cjs.
// The audit API selects rooms and reads state. All movement, dodges, counters
// and dialogue controls use browser touch input with the real game clock.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=(process.env.AUDIT_URL||'http://127.0.0.1:5512').replace(/\/$/,'');
const out=path.resolve('tmp','touch-voyage-'+Date.now());fs.mkdirSync(out,{recursive:true});console.log(out);
const args=process.argv.slice(2),want=id=>!args.length||args.includes(id);
const rooms=['balance','shadow','sift','water','fire','strata'].filter(want);
const portrait={width:390,height:844},landscape={width:844,height:390};
const start=process.env.HORIZONTAL?landscape:portrait;
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 let p;const errors=[],summary={};
 const hostDelays=[];
 let host=Date.now();
 const timer=setInterval(()=>{const now=Date.now();if(now-host>95)hostDelays.push({at:host,gap:now-host});host=now},40);
 timer.unref();
 try{
   p=await b.newPage({viewport:start,hasTouch:true,isMobile:true,deviceScaleFactor:3,serviceWorkers:'block'});
   const client=await p.context().newCDPSession(p);
   if(process.env.CPU_RATE)await client.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU_RATE)});
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
   p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon')){errors.push(e.text().slice(0,300));console.error(errors.at(-1))}});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.addInitScript({path:require.resolve('./arena-pilot.cjs')});
   await p.addInitScript(()=>{
     const raf=window.requestAnimationFrame.bind(window);
     const samples=window.samples={};let last,links=0,buffers=0;
     const input=window.touchAudit=[];
     for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
       window.addEventListener(type,e=>{
         const a=window.preview?.temple?.battle;
         if(!a)return;
         input.push({at:Date.now(),time:performance.now(),event:type,id:e.pointerId,target:e.target.id,x:e.clientX,y:e.clientY,phase:a.phase,player:[a.x,a.z],remaining:a.left});
       },true);
     }
     const proto=WebGL2RenderingContext.prototype,link=proto.linkProgram,create=proto.createBuffer;
     proto.createBuffer=function(){buffers++;return create.call(this)};
     proto.linkProgram=function(...args){links++;return link.apply(this,args)};
     window.requestAnimationFrame=fn=>fn.name!=='tick'?raf(fn):raf(t=>{
       const start=performance.now();links=buffers=0;
       try{return fn(t)}finally{
         const g=window.preview,a=g?.temple,s=a?.battle;
         if(g&&a&&!g.flight&&!document.querySelector('#note').open){
           const key=s?.id||(a.ship?(a.flying?'flight':a.film?'film':'deck'):a.inside+'-room');
           const {calls,triangles}=g.renderer.info.render;
           const made=links?g.renderer.info.programs.slice(-links).map(p=>[p.name,p.cacheKey.slice(0,72)]):undefined;
           const rig=s&&a.actor.body;
           const pose=rig&&(!samples[key]||samples[key].length<25)?[rig.position.toArray(),rig.matrixWorld.elements.slice(12,15),rig.userData.head?.matrixWorld.elements.slice(12,15)]:undefined;
           (samples[key]??=[]).push({t:start,gap:last?start-last:0,cpu:performance.now()-start,links,buffers,made,pose,calls,triangles,
             phase:s?.phase,x:s?.x??a.actor.position.x,z:s?.z??a.actor.position.z,width:g.renderer.domElement.width,ratio:g.renderer.domElement.width/innerWidth});
         }
         last=start;
       }
     });
   });
   // GPU readback for screenshots can stall a browser. Collect an independent
   // performance run without screenshots; keep every gap in both runs.
   const shot=async name=>{
     if(!process.env.NO_SHOTS)await p.screenshot({path:path.join(out,name+'.jpg'),quality:91,scale:'css'});
   };
   async function checkFit(){
     const result=await p.evaluate(()=>{
       const boxes=['stick','use','journal'].map(id=>document.getElementById(id).getBoundingClientRect());
       return {w:innerWidth,h:innerHeight,ok:boxes.every(r=>r.x>=0&&r.y>=0&&r.width>=44&&r.height>=44&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5)
         &&boxes[0].right<boxes[1].left&&document.documentElement.scrollWidth<=innerWidth,boxes:boxes.map(b=>b.toJSON())};
     });
     assert.ok(result.ok,JSON.stringify(result));
   }
   const open=async chapter=>{
     await p.goto(base+'/?chapter='+chapter+'&audit',{waitUntil:'domcontentloaded'});
     await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.flight&&!preview.film);
   };
   const wait=(fn,a,timeout=7000)=>p.waitForFunction(fn,a,{timeout});
   const tap=async id=>{
     const el=p.locator('#'+id);await el.waitFor({state:'visible',timeout:5500});
     await el.scrollIntoViewIfNeeded({timeout:3500});
     const r=await el.boundingBox();assert.ok(r&&r.width>=40&&r.height>=40,id+' '+JSON.stringify(r));
     await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
   };
   const send=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
   const release=()=>send('touchEnd',[]);
   async function steer(dx,dy,until,a,observed){
     const r=observed||await p.locator('#stick').boundingBox();assert.ok(r,'joystick');
     if(observed)assert.ok(observed.active&&r.width>=44&&r.height>=44,'stick covered');
     const origin=observed?{id:1,x:r.x,y:r.y}:{id:1,x:r.x+r.width/2,y:r.y+r.height/2};
     await send('touchStart',[origin]);
     try{
       await send('touchMove',[{...origin,x:origin.x+dx*r.width*.36,y:origin.y+dy*r.height*.36}]);
       await wait(until,a,3800);
     }finally{await release()}
   }
   const measure=async key=>{
     const rows=await p.evaluate(k=>samples[k],key);assert.ok(rows?.length>5,key);
     fs.writeFileSync(path.join(out,key+'.json'),JSON.stringify(rows));
     const stats=k=>{const v=rows.slice(1).map(f=>f[k]).sort((a,b)=>a-b);return [.5,.95,1].map(q=>+v[Math.ceil(q*v.length)-1].toFixed(2))};
     summary[key]={n:rows.length-1,firstCpu:+rows[0].cpu.toFixed(1),gap:stats('gap'),cpu:stats('cpu'),draw:stats('calls'),tri:stats('triangles'),
       slow:rows.slice(1).filter(r=>r.gap>33.4).length,links:rows.reduce((n,r)=>n+r.links,0),
       buffers:rows.reduce((n,r)=>n+r.buffers,0),ratio:stats('ratio')};
     console.log(key,JSON.stringify(summary[key]));
     assert.ok(summary[key].ratio[0]>=1.6,'unexpected loss of detail '+key);
     if(rooms.includes(key)){
       assert.ok(rows.slice(0,20).every(f=>f.pose&&Math.hypot(f.pose[1][0]-f.x,f.pose[1][2]-f.z)<.055&&f.pose[2]?.[1]>.8),'traveller outside arena position '+key);
     }
     if(rooms.includes(key))assert.equal(summary[key].links,0,'cold combat shader '+key);
     if(rooms.includes(key))assert.equal(summary[key].buffers,0,'cold combat buffer '+key);
   };
   if(want('ship')){
     await open(0);
     await p.locator('#signalStart button').tap();
     await wait(()=>preview.temple?.voyage?.intro);
     await steer(1,0,()=>preview.temple.voyage.x>2);
     await shot('flight');await tap('use');
     await wait(()=>!preview.temple&&preview.film?.id==='dawn',null,45000);
     await shot('landing');await measure('flight');
     assert.ok(await p.evaluate(()=>preview.book.coast.landed));
     if(process.env.CONTINUOUS){
       await tap('skip');await wait(()=>!preview.film&&!preview.flight);
       const at=await p.evaluate(()=>[preview.p.x,preview.p.z]);
       await steer(0,-1,([x,z])=>Math.hypot(preview.p.x-x,preview.p.z-z)>.5,at);
       await shot('harbour');
     }
     console.log('PASS steer, skip, land');
   }
   if(rooms.length&&!(want('ship')&&process.env.CONTINUOUS))await open(4);
   for(const [n,id] of rooms.entries()){
     await p.waitForFunction(()=>!preview.temple&&!preview.flight&&!preview.film);
     if(!process.env.FIXED)await p.setViewportSize(n%2?(start===portrait?landscape:portrait):start);
     const arrival=Date.now();
     await p.evaluate(key=>preview.visit(key),id);
     await p.waitForFunction(key=>preview.temple?.inside===key&&!preview.flight,id);
     const resident=await p.evaluate(()=>preview.streaming.rooms);
     console.log('Entered',id,Date.now()-arrival,'resident',resident);
     assert.deepEqual(resident,[id],'inactive room still resident on touch');
     const position=await p.evaluate(()=>preview.temple.actor.position.toArray());
     await tap('journal');await wait(()=>document.querySelector('#note').open);
     await tap('retry');await wait(()=>preview.temple?.battle);
     assert.ok(await p.evaluate(key=>!!preview.temple.scene.getObjectByName('Seal_'+key),id));
     if(process.env.CHECK_LAYOUT&&n===0){
       // The retry action stays visible without pausing or editing the clock.
       const initial=p.viewportSize();
       await wait(()=>preview.temple.battle.phase==='lost',null,36000);
       for(const [width,height] of [[1280,720],[1024,768],[768,1024],[390,844],[844,390],
         [640,360],[512,384],[384,512],[195,422],[422,195]]){
         await p.setViewportSize({width,height});await p.waitForTimeout(180);
         await shot('fit-'+width);await checkFit();
       }
       await p.setViewportSize(initial);await p.waitForTimeout(250);
       await tap('use');await wait(()=>preview.temple.battle.hearts===5);
       console.log('PASS ten touch viewports and retry');
     }
     await wait(()=>document.querySelector('#gun').getBoundingClientRect().width>=44);
     const begun=Date.now();
     let dodges=0,hits=0,health=5,down=false,held=null,framed=false,rotated=false;
     const used=new Set();
     // Two simultaneous real touch pointers. Keep the movement thumb down
     // while the other holds a spell or taps the blade.
     try{
       while(Date.now()-begun<70000){
         const s=await p.evaluate(()=>{
           const s=preview.temple?.battle;if(!s)return;
           const input=window.arenaPilot(s);
           const button=['dodge','strike','spell','gun'].find(k=>input[k]);
           const rect=id=>{
             const el=document.getElementById(id),box=el.getBoundingClientRect();
             const x=box.x+box.width/2,y=box.y+box.height/2;
             return {x,y,w:box.width,h:box.height,ok:box.left>=0&&box.right<=innerWidth+.5&&box.bottom<=innerHeight+.5&&box.top>=0&&el.contains(document.elementFromPoint(x,y))};
           };
           return {input,hearts:s.hearts,hits:s.hits,phase:s.phase,art:s.contact,charging:s.charging,
             stick:rect('stick'),button,key:button&&rect(button)};
         });
         if(!s)break;
         if(s.art)used.add(s.art);
         health=Math.min(health,s.hearts);hits=Math.max(hits,s.hits);
         assert.notEqual(s.phase,'lost','lost '+id);
         if(s.phase==='free'||s.phase==='strike'){
           if(down){await release();held=null;down=false}
           if(s.hits===1&&!rotated&&process.env.ROTATE){
             rotated=true;await p.setViewportSize(p.viewportSize().width===390?landscape:portrait);
           }
           await p.waitForTimeout(68);continue;
         }
         if(!framed){await shot(id);framed=true}
         const {x,y,w,ok}=s.stick;
         assert(ok&&w>=44,'stick covered');
         const m=Math.max(1,Math.hypot(s.input.x,s.input.y));
         const left={id:1,x:x-s.input.x*w*.31/m,y:y-s.input.y*w*.31/m};
         if(!down){await send('touchStart',[left]);down=true}
         if(held&&(!s.charging||s.button==='dodge')){
           await send('touchEnd',[held]);held=null;
         }
         await send('touchMove',held?[left,held]:[left]);
         if(s.button&&!held){
           assert(s.key.ok&&s.key.w>=44&&s.key.h>=44,s.button+' '+JSON.stringify(s.key));
           held={id:2,x:s.key.x,y:s.key.y};
           await send('touchStart',[left,held]);
           if(s.button==='dodge')dodges++;
           if(s.button!=='spell'){await send('touchEnd',[held]);held=null}
         }
         await p.waitForTimeout(34);
       }
     }finally{if(down)await release()}
     await measure(id);
     assert.equal(hits,3,id);
     assert(health>0);assert.equal(used.size,3,'hit with each weapon');
     assert.ok(dodges>0);
     assert.deepEqual(await p.evaluate(()=>[!preview.temple.battle,preview.temple.actor.position.toArray()]),[true,position]);
     console.log('PASS',id,'dodges',dodges,'hits',hits,'hearts',health);
     await tap('journal');await tap('start');
   }
   assert.deepEqual(errors,[]);
 }catch(e){
   if(p)await p.evaluate(()=>({input:window.touchAudit,frames:window.samples})).then(report=>fs.writeFileSync(path.join(out,'failure-frames.json'),JSON.stringify(report))).catch(()=>{});
   if(p)console.log('At failure',await p.evaluate(()=>({battle:window.preview?.temple?.battle,action:document.querySelector('#use')?.textContent})).catch(()=>null));
   if(p)await p.screenshot({path:path.join(out,'failed.jpg'),scale:'css',timeout:4000}).catch(()=>{});
   throw e;
 }finally{
   fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify({
     summary,errors,hostDelays,captures:!process.env.NO_SHOTS,continuous:!!process.env.CONTINUOUS,
     rotate:!!process.env.ROTATE,cpuRate:Number(process.env.CPU_RATE)||1
   },null,2));
   clearInterval(timer);
   await require('./end-play.cjs')(b);
 }
})().catch(error=>{console.error(error);process.exitCode=1});
