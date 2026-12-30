// Capture one actual render list per audit station, including the shadow pass separately.
// Use play-isolated.cjs. Instrumentation is removed before each timing sample.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const root=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(root,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const tag=process.env.POST_RUN||String(Date.now());assert.match(tag,/^[a-z0-9_-]+$/i);
const folder=path.resolve('reports/2026-12-29/starlit-post','cost-'+tag);fs.mkdirSync(folder);console.log(folder);
const sections=process.argv.slice(2),want=k=>!sections.length||sections.includes(k);
// With POST_TRACE only, time the existing stages in a local, intercepted copy.
// Keep a 32 ms system clock on the Node side too: a stall outside Chrome
// cannot be charged to modelling, rendering, or a combat calculation.
const auditPlay=require('./post-trace.cjs');
function list(){
 const {renderer:r,camera,temple,scene}=preview;
 const prior=r.renderBufferDirect,rows=[],fov=1/Math.tan(camera.fov*Math.PI/360);
 const round=v=>Math.round(v*100)/100;
 const center=camera.position.clone(),scale=camera.position.clone();
 r.renderBufferDirect=function(cam,world,geo,mat,ob,group){
    const t=this.info.render.triangles,n=this.info.render.calls;
    prior.call(this,cam,world,geo,mat,ob,group);
    if(this.info.render.calls===n)return;
    const name=[];
    for(let parent=ob;parent&&parent!==world;parent=parent.parent){
      name.push(parent.name||parent.type+'#'+parent.id);
    }
    const sphere=(ob.isInstancedMesh?ob.boundingSphere:null)||geo.boundingSphere;
    const radius=sphere?sphere.radius*ob.matrixWorld.getMaxScaleOnAxis():0;
    if(sphere)center.copy(sphere.center).applyMatrix4(ob.matrixWorld);else center.setFromMatrixPosition(ob.matrixWorld);
    const distance=center.distanceTo(camera.position);
    ob.getWorldScale(scale);
    rows.push({tag:cam===camera?'main':cam.isOrthographicCamera?'shadow':'other',name:name.reverse().join('/'),id:ob.id,
      material:mat.name||mat.type,mid:mat.id,transparent:mat.transparent,depth:mat.depthWrite,side:mat.side,layers:ob.layers.mask,geo:geo.id,category:geo.type,attr:Object.keys(geo.attributes).join(','),
      shadow:ob.castShadow,static:!ob.matrixAutoUpdate,instances:ob.isInstancedMesh?ob.count:1,
      d:round(distance),r:round(radius),percent:round(radius*fov*100/Math.max(1,distance)),at:center.toArray().map(round),
      tris:this.info.render.triangles-t});
 };
 const orig=r.shadowMap.autoUpdate;
 try{
   r.shadowMap.autoUpdate=true;
   if(temple?.room?.occlusion&&!temple.battle)temple.room.occlusion.draw(camera);
   else r.render(temple?.scene??scene,camera);
 }finally{r.renderBufferDirect=prior;r.shadowMap.autoUpdate=orig}
 return rows;
}
async function ab(){
 const {renderer,camera,temple}=preview,scene=temple.room.scene,gl=renderer.getContext();
 const mode=renderer.shadowMap.autoUpdate,frames=[],images=[];
 function snapshot(on){
   window.skipBatch=!on;
   const start=performance.now();
   renderer.render(scene,camera);
   const finish=performance.now();
   const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
   gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   return {on,calls:renderer.info.render.calls,cpu:finish-start,ms:performance.now()-start,pixels};
 }
 try{
   renderer.shadowMap.autoUpdate=true;
   snapshot(false);snapshot(true);
   const a=snapshot(false),b=snapshot(true);
   let minor=0,major=0,ink=0;
   for(let i=0;i<a.pixels.length;i+=4){
     let diff=0;
     for(let k=0;k<3;k++)diff=Math.max(diff,Math.abs(a.pixels[i+k]-b.pixels[i+k]));
     if(diff>4)minor++;
     if(diff>32)major++;
     if(b.pixels[i+1]>10)ink++;
   }
   images.push({width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,minor,major,ink,off:a.calls,on:b.calls});
   for(const on of [false,true,true,false]){
     window.skipBatch=!on;
     await new Promise(resolve=>requestAnimationFrame(resolve));
     await new Promise(resolve=>requestAnimationFrame(resolve));
     for(let i=0;i<18;i++){
       const before=performance.now();
       await new Promise(resolve=>requestAnimationFrame(resolve));
       frames.push({on,gap:performance.now()-before,calls:renderer.info.render.calls});
     }
   }
   const counts=[false,true].map(on=>{
     const subset=frames.filter(x=>x.on===on);
     const sorted=k=>subset.map(a=>a[k]).sort((a,b)=>a-b);
     return {on,calls:sorted('calls')[17],p50:sorted('gap')[17],p95:sorted('gap')[34]};
   });
   return {images,counts};
 }finally{window.skipBatch=false;renderer.shadowMap.autoUpdate=mode}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 let p;const errors=[],stats={};
 try{
   const touch=!!process.env.POST_MOBILE;
   p=await b.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,serviceWorkers:'block'});
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
   p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text().slice(0,300))});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   if(process.env.POST_TRACE){
     const source=auditPlay();
     await p.route('**/src/v2/play.js*',r=>r.fulfill({body:source,contentType:'application/javascript'}));
   }
   if(process.env.POST_COMPARE){
     const body=fs.readFileSync('src/v2/roomBatches.js','utf8').replace('return {begin,end};','return {begin:camera=>{if(!window.skipBatch)begin(camera)},end};');
     assert.ok(body.includes('window.skipBatch'));
     await p.route('**/roomBatches.js*',r=>r.fulfill({body,contentType:'application/javascript'}));
   }
   const calm=()=>p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.flight&&!preview.film&&!preview.temple);
   async function open(k){await p.goto(root+'/?chapter='+k+'&audit',{waitUntil:'domcontentloaded'});await calm()}
   async function station(k,n=96){
     if(process.env.POST_FRAMES)n=Math.max(n,Math.min(1200,Number(process.env.POST_FRAMES)||n));
     await p.waitForTimeout(600);
     const trace=!!process.env.POST_TRACE,hostDelays=[];
     let lastHost=Date.now();
     const heartbeat=trace?setInterval(()=>{
       const now=Date.now();if(now-lastHost>85)hostDelays.push([now,now-lastHost]);
       lastHost=now;
     },32):0;
     if(heartbeat)heartbeat.unref();
     const samples=await p.evaluate(({n,trace})=>new Promise(resolve=>{
       const series=[],long=[],stalls=[],animation=[];let last=0,cpu=0;
       let loaf;
       if(trace){
         let mark=performance.now();
         window.mumuWatch=phase=>{
           const end=performance.now();
           if(end-mark>35)stalls.push([end,phase,end-mark]);
           mark=end;
         };
         if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
           loaf=new PerformanceObserver(list=>{
             for(const a of list.getEntries())animation.push({
               t:a.startTime,ms:a.duration,blocking:a.blockingDuration,
               render:a.renderStart,layout:a.styleAndLayoutStart,scripts:a.scripts.map(s=>
                 [s.sourceFunctionName,s.invoker,s.duration,s.forcedStyleAndLayoutDuration,s.pauseDuration])
             });
           });
           loaf.observe({entryTypes:['long-animation-frame']});
         }
       }
       const renderer=preview.renderer,render=renderer.render;
       renderer.render=function(...args){
         const t=performance.now();try{return render.apply(this,args)}finally{cpu+=performance.now()-t}
       };
       const observer=new PerformanceObserver(set=>{for(const e of set.getEntries())long.push([e.startTime,e.duration])});
       if(PerformanceObserver.supportedEntryTypes.includes('longtask'))observer.observe({entryTypes:['longtask']});
       function tick(){
         const t=performance.now(),r=preview.renderer,info=r.info.render;
         if(last)series.push([t-last,info.calls,info.triangles,r.info.programs.length,Number(r.shadowMap.autoUpdate),cpu,t,document.hidden,performance.memory?.usedJSHeapSize??0]);
         last=t;cpu=0;
         if(series.length>=n){
           const ratio=r.getPixelRatio(),view=[innerWidth,innerHeight],eye=preview.camera.position.toArray(),light=preview.pace.light;
           renderer.render=render;observer.disconnect();loaf?.disconnect();
           if(trace)delete window.mumuWatch;
           return resolve({series,ratio,view,eye,light,long,stalls,animation,origin:performance.timeOrigin});
         }
         requestAnimationFrame(tick);
       }
       requestAnimationFrame(tick);
     }),{n,trace}).finally(()=>clearInterval(heartbeat));
     if(trace){
       samples.host=hostDelays.map(([end,ms])=>[end-samples.origin,ms]);
       if(samples.stalls.length)console.log(k,'delays',samples.stalls.sort((a,b)=>b[2]-a[2]).slice(0,3));
     }
     const data=await p.evaluate(list);
     fs.writeFileSync(path.join(folder,k+'.json'),JSON.stringify({...samples,data}));
     const tally=label=>{
       const sel=data.filter(k=>k.tag===label);
       return [sel.length,sel.reduce((n,k)=>n+k.tris,0)];
     };
     const pct=i=>{
       const a=samples.series.map(r=>r[i]).sort((a,b)=>a-b);
       return [.5,.95,1].map(v=>+a[Math.ceil(a.length*v)-1].toFixed(2));
     };
     stats[k]={gap:pct(0),render:pct(5),calls:pct(1),triangles:pct(2),late:samples.series.filter(a=>a[0]>33.4).length,n,main:tally('main'),shadow:tally('shadow'),light:samples.light,ratio:samples.ratio};
     console.log(k,stats[k].main,stats[k].shadow,stats[k].gap,stats[k].render);
     if(!process.env.NO_COST_SHOTS)await p.screenshot({path:path.join(folder,k+'.jpg'),quality:88,scale:'css'});
   }
   const rooms=['strata','balance','shadow','sift','water','fire'].filter(want);
   if(want('town')||rooms.length)await open(4);
   if(want('town')){
     await station('quay');
     for(const [name,x,y,z,yaw] of [['village',0,1.5,2.6,0],['baker',-3,1.5,2.95,-.2],['ridge',0,14,51,Math.PI],['valley',0,14,51,0]]){
       await p.evaluate(([x,y,z,yaw])=>{Object.assign(preview.p,{x,y,z,vx:0,vz:0,vy:0,grounded:true,face:Math.PI-yaw});preview.look(yaw)},[x,y,z,yaw]);await station(name);
     }
   }
   for(const id of rooms){
     await calm();
     const start=Date.now();await p.evaluate(id=>preview.visit(id),id);
     await p.waitForFunction(id=>preview.temple?.inside===id&&!preview.flight,id);
     const entry=Date.now()-start;await station(id);stats[id].entry=entry;
     if(process.env.POST_COMPARE){
       const compare=await p.evaluate(ab);
       const img=compare.images[0];stats[id].compare=compare;
       console.log('Compare',id,JSON.stringify(compare));
       assert.ok(img.ink>img.width*img.height*.5&&img.off>img.on&&img.major<img.width*img.height*.003);
     }
     if(id==='strata'||process.env.POST_BATTLES){
       await p.evaluate(()=>preview.temple.challenge());
       await p.waitForFunction(()=>preview.temple.battle);
       await station(id+'-battle',40);
     }
     await p.evaluate(()=>preview.temple.leave());
   }
   if(want('ice')){await open(2);await station('glacier')}
   assert.deepEqual(errors,[]);
 }finally{
   fs.writeFileSync(path.join(folder,'summary.json'),JSON.stringify({stats,errors},null,2));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
