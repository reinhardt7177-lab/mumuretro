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
   await p.addInitScript(()=>{
     const raf=window.requestAnimationFrame.bind(window);
     const samples=window.samples={};let last,links=0,buffers=0;
     const input=window.touchAudit=[];
     for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
       window.addEventListener(type,e=>{
         const a=window.preview?.temple?.battle;
         if(!a)return;
         input.push({at:Date.now(),time:performance.now(),event:type,id:e.pointerId,target:e.target.id,x:e.clientX,y:e.clientY,phase:a.phase,lane:a.lane,safe:a.safe,remaining:a.left});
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
             phase:s?.phase,x:s?.lane??a.actor.position.x,z:a.actor.position.z,width:g.renderer.domElement.width,ratio:g.renderer.domElement.width/innerWidth});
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
   async function twoThumbs({stick,use}){
     const left={id:1,x:stick.x,y:stick.y},right={id:2,x:use.x,y:use.y};
     await send('touchStart',[left]);
     try{
       await send('touchStart',[left,right]);
       await p.waitForTimeout(80);
     }finally{await release()}
   }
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
       assert.ok(rows.slice(0,20).every(f=>f.pose&&Math.abs(f.pose[1][2]-4)<.01&&f.pose[2]?.[1]>.8),'traveller off the platform '+key);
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
     await wait(()=>preview.temple?.shortcut);
     await steer(0,-1,()=>preview.temple.actor.position.z<6.2);
     await shot('walk');
     await steer(0,1,()=>preview.temple.actor.position.z>9.55);
     await wait(()=>preview.temple.shortcut);
     await tap('use');await wait(()=>!preview.temple&&preview.film?.id==='dawn');
     await measure('flight');await measure('deck');
     assert.ok(await p.evaluate(()=>preview.book.coast.landed));
     if(process.env.CONTINUOUS){
       await tap('skip');await wait(()=>!preview.film&&!preview.flight);
       const at=await p.evaluate(()=>[preview.p.x,preview.p.z]);
       await steer(0,-1,([x,z])=>Math.hypot(preview.p.x-x,preview.p.z-z)>.5,at);
       await shot('harbour');
     }
     console.log('PASS steer, walk, return, land');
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
       await tap('use');await wait(()=>preview.temple.battle.hearts===3);
       console.log('PASS ten touch viewports and retry');
     }
     const begun=Date.now();
     let dodges=0,hits=0,health=3,framed=false,actionShot=false;
     while(Date.now()-begun<55000){
       // Observe direction, visible targets and their actual hit boxes in
       // one frame. A round trip per selector is slow enough to miss the
       // counter window on a busy host, even when the page runs at 60 Hz.
       const state=await p.evaluate(()=>{
         const s=preview.temple?.battle;
         if(!s)return;
         const target=id=>{
           const el=document.getElementById(id),a=el.getBoundingClientRect();
           const x=a.x+a.width*.5,y=a.y+a.height*.5;
           return {x,y,width:a.width,height:a.height,left:a.left,right:a.right,top:a.top,bottom:a.bottom,active:el.contains(document.elementFromPoint(x,y))};
         };
         const aim=s.phase==='open',stick=aim||s.phase==='warn'&&!s.safe.includes(s.lane)?target('stick'):null;
         const use=aim?target('use'):null,ok=!aim||[stick,use,target('journal')].every(a=>
           a.width>=44&&a.height>=44&&a.left>=0&&a.top>=0&&a.right<=innerWidth+.5&&a.bottom<=innerHeight+.5&&a.active)
           &&stick.right<use.left&&document.documentElement.scrollWidth<=innerWidth;
         return {phase:s.phase,hits:s.hits,hearts:s.hearts,lane:s.lane,safe:s.safe,left:s.left,stick,use,ok};
       });
       if(!state)break;
       health=Math.min(health,state.hearts);hits=Math.max(hits,state.hits);
       assert.notEqual(state.phase,'lost','lost '+id);
       if(state.phase==='warn'&&!state.safe.includes(state.lane)){
         const lane=state.safe.reduce((a,b)=>Math.abs(a-state.lane)<=Math.abs(b-state.lane)?a:b);
         await steer(Math.sign(lane-state.lane),0,x=>preview.temple.battle.lane===x,lane,state.stick);
         dodges++;
       }else if(state.phase==='open'){
         assert.ok(state.ok,'combat controls '+JSON.stringify(state));
         if(!actionShot){await shot(id+'-counter');actionShot=true}
         if(state.hits===1)await twoThumbs(state);else await p.touchscreen.tap(state.use.x,state.use.y);
         await wait(h=>preview.temple.battle.hits>h,state.hits,1750);
         if(state.hits===0&&process.env.ROTATE){
           await p.setViewportSize(p.viewportSize().width===390?landscape:portrait);
         }
       }else if(!framed&&state.phase==='warn'){
         await shot(id);framed=true;
       }else await p.waitForTimeout(70);
     }
     await measure(id);
     assert.equal(hits,3,id);
     assert.equal(health,3,'touch input missed a dodge '+id);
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
