// Run through play-isolated.cjs. Capture the first input, rather than
// sampling the settled deck. Optional DIAG_GPU counts cold GPU uploads.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const out=path.resolve('tmp','first-input-'+Date.now());fs.mkdirSync(out,{recursive:true});console.log(out);
(async()=>{
 const host=[];
 let lastHost=performance.timeOrigin+performance.now(),heartbeat;
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'}),errors=[];
 p.setDefaultTimeout(120000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon')){errors.push(e.text().slice(-220));console.log(errors.at(-1))}});
 await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
 if(process.env.POST_TRACE){
   const source=require('./post-trace.cjs')();
   await p.route('**/src/v2/play.js*',r=>r.fulfill({body:source,contentType:'application/javascript'}));
 }
 await p.addInitScript(({diag,inventory,trace})=>{
   window.byMode={};
   let pending=null;
   function collect(renderer,camera){
     const draw=renderer.renderBufferDirect;
     renderer.renderBufferDirect=function(view,scene,geo,mat,ob,group){
       if(!pending)return draw.call(this,view,scene,geo,mat,ob,group);
       const info=this.info.render,c=info.calls,t=info.triangles;
       draw.call(this,view,scene,geo,mat,ob,group);
       if(info.calls===c)return;
       const path=[];
       for(let p=ob;p&&p!==scene;p=p.parent)path.unshift(p.name||p.type+'#'+p.id);
       pending.push({name:path.join('/'),tris:info.triangles-t,view:camera===view?'main':'shadow',mat:mat.id,id:ob.id,geo:geo.id});
     };
   }
   window.series=[];window.keys=[];window.slowFrames=[];
   if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
     new PerformanceObserver(entries=>{
       for(const row of entries.getEntries())if(window.preview&&row.duration>=48)
         slowFrames.push(row.toJSON());
     }).observe({type:'long-animation-frame'});
   }
   const gl=WebGL2RenderingContext.prototype;
   let gpu={},writes=0,mark=0;
   if(trace)window.mumuWatch=name=>{
     const now=performance.now();
     if(name!=='begin'&&now-mark>8)(gpu.phases??=[]).push([name,+(now-mark).toFixed(1)]);
     mark=now;
   };
   if(diag)new MutationObserver(changes=>{writes+=changes.length}).observe(document,{subtree:true,attributes:true,childList:true});
   if(diag)for(const k of ['linkProgram','texImage2D','texSubImage2D','bufferData','getProgramParameter','drawElements','drawArrays']){
     const fn=gl[k];
     gl[k]=function(...args){
       const a=performance.now(),v=fn.apply(this,args),ms=performance.now()-a;
       gpu[k]=(gpu[k]||0)+1;if(ms>4)(gpu.stalls??=[]).push([k,Math.round(ms)]);
       return v;
     }
   }
   let last=0,start=0;
   addEventListener('keydown',e=>keys.push([e.code,performance.now()]));
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>raf(function(t){
     if(fn.name!=='tick')return fn(t);
     const current=performance.now();gpu={writes};writes=0;
     const g=window.preview;
     if(inventory&&g?.temple){
       if(!window.collecting){collect(g.renderer,g.camera);window.collecting=true}
       const phase=g.temple.flying?'flight':'deck';
       if(!byMode[phase]&&(phase==='deck'||g.temple.voyage?.t>1))pending=byMode[phase]=[];
     }
     try{return fn(t)}finally{
       pending=null;
       const g=window.preview,b=g?.temple;
       if(g&&(b||g.film?.id==='dawn'||g.book.coast.landed)){
         const r=g.renderer.info.render;
         series.push({mode:!b?'coast':b.battle?'fight':b.flying?'flight':b.film?'film':'deck',t,wall:current,dt:t-last,gap:start?current-start:0,cpu:performance.now()-current,tris:r.triangles,draws:r.calls,programs:g.renderer.info.programs.length,x:b?.voyage?.x??b?.actor.position.x??g.p.x,z:b?.actor.position.z??g.p.z,gt:b?.voyage?.t??1,gpu});
       }
       last=t;start=current;
     }
   });
 },{diag:!!process.env.DIAG_GPU,inventory:!!process.env.POST_LIST,trace:!!process.env.POST_TRACE});
 lastHost=performance.timeOrigin+performance.now();
 heartbeat=setInterval(()=>{
   const now=performance.timeOrigin+performance.now();
   if(now-lastHost>85)host.push([now,now-lastHost]);
   lastHost=now;
 },20);
 await p.goto((process.env.AUDIT_URL||'http://127.0.0.1:5512')+'/?chapter=0&audit',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.preview?.temple?.voyage?.intro);
 await p.locator('#signalStart button').click();
 await p.keyboard.down('d');
 await p.waitForFunction(()=>preview.temple?.voyage?.x>3);
 await p.keyboard.up('d');await p.keyboard.down('a');
 await p.waitForFunction(()=>preview.temple?.voyage?.t>1.6);
 await p.keyboard.up('a');
 await p.waitForFunction(()=>preview.temple?.voyage?.t>4.5);
 await p.keyboard.press('e');
 await p.waitForFunction(()=>!preview.temple&&preview.film?.id==='dawn');
 await p.keyboard.press('e');
 await p.waitForFunction(()=>!preview.film&&!preview.flight);
 const pos0=await p.evaluate(()=>[preview.p.x,preview.p.z]);
 await p.keyboard.down('w');
 await p.waitForFunction(([x,z])=>Math.hypot(preview.p.x-x,preview.p.z-z)>.55,pos0);
 await p.keyboard.up('w');
 await p.waitForTimeout(1200);
 const data=await p.evaluate(()=>({series,keys,slowFrames,byMode,origin:performance.timeOrigin}));
 clearInterval(heartbeat);
 data.host=host.map(([end,dt])=>[end-data.origin,dt]);
 const e=data.keys.find(([key])=>key==='KeyE')?.[1];
 const pos=data.series.findIndex(r=>r.mode==='coast');
 const after=data.series[pos],before=data.series[pos-1];
 if(after&&before)console.log('flight → coast',JSON.stringify({
   gap:+after.gap.toFixed(1),cpu:+after.cpu.toFixed(1),
   beforeInput:+(e-before.wall).toFixed(1),afterInput:+(after.wall-e).toFixed(1),
   worstHostDelay:Math.round(Math.max(0,...data.host.map(([,dt])=>dt)))
 }));
 fs.writeFileSync(path.join(out,'measure.json'),JSON.stringify(data));
 for(const mode of ['flight','coast']){
   const frames=data.series.filter(r=>r.mode===mode&&(mode==='coast'||r.gt>0));
   const get=k=>{const vals=frames.map(f=>f[k]).sort((a,b)=>a-b);return [.5,.95,1].map(x=>+vals[Math.ceil(x*vals.length)-1]?.toFixed(1))};
   console.log(mode,frames.length,'gap',get('gap'),'cpu',get('cpu'),'tris',get('tris'),'draws',get('draws'),'programs',get('programs'));
   console.log('links',frames.reduce((sum,f)=>sum+(f.gpu.linkProgram||0),0));
   console.log('over 33.4ms',frames.filter(f=>f.gap>33.4).length,'of',frames.length);
   if(process.env.DIAG_GPU)console.log('DOM changes per frame',(frames.reduce((n,f)=>n+f.gpu.writes,0)/frames.length).toFixed(2));
   assert.ok(frames.length>5);
 }
 if(process.env.POST_TRACE)for(const frame of data.series.filter(f=>f.cpu>95).slice(0,10))console.log('over 95ms',frame.mode,Math.round(frame.wall),Math.round(frame.cpu),frame.gpu.phases||[]);
 for(const row of data.slowFrames.sort((a,b)=>b.duration-a.duration).slice(0,6))console.log('Long',Math.round(row.duration),row.scripts.map(s=>[s.sourceURL.split('/').at(-1),s.sourceFunctionName,s.invoker,Math.round(s.duration)]));
 assert.deepEqual(errors,[]);
 }finally{clearInterval(heartbeat);await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
