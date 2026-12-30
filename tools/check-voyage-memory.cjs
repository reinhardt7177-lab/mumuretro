// Profile a single initial load in a throwaway local page. Measure actual
// allocations, not compressed file sizes multiplied by the number of actors.
// The hooks record counts and byte sizes only, never the resources themselves.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const origin=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(origin,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const folder=path.resolve('reports/2026-12-29/starlit-post','cargo-'+Date.now());
fs.mkdirSync(folder);console.log(folder);
const mobile=!!process.env.PHONE;
function install(){
 performance.setResourceTimingBufferSize(3200);
 const all={};
 for(const name of ['bufferData','texImage2D','texStorage2D','renderbufferStorage','renderbufferStorageMultisample']){
   const gl=WebGL2RenderingContext.prototype,original=gl[name];
   gl[name]=function(...args){
     const result=original.apply(this,args);
     let w=0,h=0,d=1,n=0;
     if(name==='bufferData')n=typeof args[1]==='number'?args[1]:args[1]?.byteLength||0;
     else if(name==='renderbufferStorageMultisample'){w=args[3];h=args[4];d=args[1]}
     else if(name==='renderbufferStorage'){w=args[2];h=args[3]}
     else if(name==='texImage2D'&&args.length===6){w=args[5]?.width;h=args[5]?.height}
     else {w=args[3];h=args[4]}
     const pack=all[name]??={n:0,bytes:0,largest:[]};
     ++pack.n;
     // Approximate RGBA8 footprint for comparing passes. The format is
     // included for float, multisample and depth targets in the top list.
     const amount=n||w*h*4*d;
     if(Number.isFinite(amount)){
       pack.bytes+=amount;
       if(amount>=256*1024)pack.largest.push([amount,w,h,d,typeof args[2]==='number'?args[2]:0,Math.round(performance.now())]);
     }
     return result;
   };
 }
 const long=[];
 new PerformanceObserver(entries=>{for(const t of entries.getEntries())long.push([t.startTime,t.duration])}).observe({entryTypes:['longtask']});
 window.uploads={all,long};
}
function inventory(){
 const r=preview.renderer,c=preview.camera,seen=new Map(),maps=new Map(),geo=new Map();
 let objects=0,mat=new Set(),calls=0;
 const root=preview.scene;
 function pick(texture,from){
   if(!texture?.isTexture||maps.has(texture.source))return;
   const img=texture.image;
   maps.set(texture.source,{id:texture.name||img?.src?.split('/').at(-1)?.slice(-48)||from,w:img?.width,h:img?.height,
     size:(img?.width||0)*(img?.height||0)*4*(texture.generateMipmaps?1.333:1),from});
 }
 function measure(o){
   objects++;
   const g=o.geometry;
   if(!g)return;
   const id=o.name||o.parent?.name||o.type+'#'+o.id;
   calls++;
   for(const m of [].concat(o.material||[])){
     if(mat.has(m))continue;
     mat.add(m);for(const t of Object.values(m))pick(t,id);for(const u of Object.values(m.uniforms||{}))pick(u.value,id);
   }
   const pack=geo.get(g)||{id,sum:0,retained:0,attributes:[],used:0};
   if(!geo.has(g))geo.set(g,pack);
   pack.used++;
   for(const [name,a] of Object.entries({...g.attributes,index:g.index,instances:o.instanceMatrix,colorInstances:o.instanceColor})){
     const arr=a?.array||a?.data?.array;
     if(!arr||seen.has(arr.buffer))continue;
     seen.set(arr.buffer,true);pack.sum+=arr.byteLength;pack.retained+=arr.buffer.byteLength;
     pack.attributes.push([name,arr.byteLength,arr.buffer.byteLength]);
   }
 }
 root.traverse(measure);if(preview.temple?.scene&&preview.temple.scene!==root)preview.temple.scene.traverse(measure);
 const total=(a,k)=>a.reduce((s,e)=>s+e[k],0);
 const meshes=[...geo.values()].sort((a,b)=>b.retained-a.retained);
 const textures=[...maps.values()].sort((a,b)=>b.size-a.size);
 const downloads=performance.getEntriesByType('resource').map(e=>[e.name.replace(location.origin,'').slice(0,118),e.encodedBodySize,Math.round(e.responseEnd)]).sort((a,b)=>b[1]-a[1]);
 return {when:performance.now(),viewport:[innerWidth,innerHeight],canvas:[r.domElement.width,r.domElement.height],
    objects,meshNodes:calls,materials:mat.size,uniqueBuffers:seen.size,resident:meshes.length,geometryBytes:total(meshes,'retained'),
    textures:maps.size,rgbaEstimate:total(textures,'size'),jsHeap:performance.memory?.usedJSHeapSize,gpu:{...r.info.memory,programs:r.info.programs.length},uploads,
    download:downloads.reduce((n,d)=>n+d[1],0),files:downloads.length,large:downloads.slice(0,45),meshes:meshes.slice(0,35),maps:textures.slice(0,32)};
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const errors=[];
 try{
   const cases=process.argv.slice(2);
   for(const scene of cases.length?cases:['0']){
     assert.match(scene,/^[02456]$/);
     const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,
       hasTouch:mobile,deviceScaleFactor:mobile?3:1,serviceWorkers:'block'});
     try{
       await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
       p.on('pageerror',e=>errors.push(e.message));
       p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text().slice(0,260))});
       await p.addInitScript(install);
       await p.goto(origin+'/?audit&chapter='+scene,{waitUntil:'domcontentloaded',timeout:90000});
       await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.flight,null,{timeout:120000});
       await p.waitForTimeout(1120);
       const report=await p.evaluate(inventory);
       fs.writeFileSync(path.join(folder,scene+'.json'),JSON.stringify(report,null,1));
       const mib=n=>+(n/1048576).toFixed(2);
       console.log(scene,'startup',report.when.toFixed(0),'ms',report.objects,'nodes',mib(report.jsHeap),'heap',mib(report.geometryBytes),'geometry',mib(report.rgbaEstimate),'maps',report.files,'downloads',mib(report.download),'MiB',report.gpu);
       console.log('allocations',Object.fromEntries(Object.entries(report.uploads.all).map(([k,r])=>[k,[r.n,mib(r.bytes)]])));
       console.log('largest',report.meshes.slice(0,5).map(o=>[o.id,mib(o.retained)]),report.maps.slice(0,5).map(o=>[o.id,mib(o.size)]));
       if(scene==='0'&&process.env.CHECK_CLEAN){
         await p.evaluate(()=>{
           window.flightScene=preview.temple.scene;
           const root=preview.temple.scene.getObjectByName('내일의 조난 신호');
           const face=root?.getObjectByName('시간의 여신 · 잔상');
           if(!face)throw Error('Missing original figure');
           const metrics=window.released={model:0,map:0,surface:0,ship:0};
           for(const [name,obj] of [['model',face.geometry],['map',face.material.uniforms.ink.value],['surface',face.material]]){
             obj.addEventListener('dispose',()=>{metrics[name]++});
           }
           const hull=preview.temple.scene.getObjectByName('Ship');
           hull.traverse(obj=>obj.geometry?.addEventListener('dispose',()=>{metrics.ship++}));
         });
         await p.locator('#signalStart button').click();
         await p.waitForFunction(()=>preview.temple.voyage?.t>2.55);
         await p.keyboard.press('e');
         await p.waitForFunction(()=>!preview.temple&&preview.film?.id==='dawn');
         await p.waitForTimeout(500);
         const cleanup=await p.evaluate(()=>({...window.released,root:!!window.flightScene.getObjectByName('내일의 조난 신호')}));
         const deck=await p.evaluate(inventory);
         fs.writeFileSync(path.join(folder,'deck.json'),JSON.stringify({...deck,cleanup},null,1));
         console.log('deck',cleanup,'texture change',mib(deck.rgbaEstimate-report.rgbaEstimate),'geometry change',mib(deck.geometryBytes-report.geometryBytes),deck.gpu);
         assert.deepEqual(cleanup,{model:1,map:1,surface:1,ship:0,root:false});
       }
     }finally{await p.context().close()}
   }
   assert.deepEqual(errors,[]);
 }finally{await require('./end-play.cjs')(browser)}
})().catch(error=>{console.error(error);process.exitCode=1});
