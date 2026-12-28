// Cold entry checks for the current shared renderer. One fresh Chrome context
// per gate, real interaction, no player profile or public analytics endpoint.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const server=require('../server/app.cjs').createAppServer({allowReview:true});
const out=path.resolve(__dirname,'../tmp/coast-frames-'+Date.now());
const ids=['balance','shadow','water','sift','fire','strata'];
const select=process.argv.slice(2).filter(a=>!a.startsWith('--'));
const chosen=select.length?select:ids;
const sourceOnly=process.argv.includes('--source'),fault=process.argv.includes('--fault');
// Optional cold path timings. Leave rendering and assets unchanged. Install
// before proximity warming so the first material compilation is included.
function profileEntry(){
 const r=preview.renderer,gl=r.getContext(),origin=performance.now();
 const log=window.entryProfile={operations:[],groups:{},phases:[],spans:[],textures:[],programs:[]};
 const tex=new WeakMap(),code=new WeakMap();
 const compile=r.compile.bind(r);
 r.compile=(...args)=>{
   const materials=compile(...args);
   for(const m of materials)for(const field of ['map','normalMap','aoMap','roughnessMap','metalnessMap','emissiveMap','alphaMap']){
     const v=m[field];if(!v?.image||typeof v.image!=='object')continue;
     tex.set(v.image,[m.name,v.name,field,v.flipY,v.colorSpace]);
   }
   return materials;
 };
 const sourceText=new WeakMap(),upload=gl.shaderSource.bind(gl),attach=gl.attachShader.bind(gl);
 gl.shaderSource=(shader,source)=>{
   if(!window.entry?.ready)sourceText.set(shader,[source.match(/#define SHADER_NAME +([^\n]+)/)?.[1]?.slice(0,52),source.length]);
   return upload(shader,source);
 };
 gl.attachShader=(program,shader)=>{
   if(!window.entry?.ready)code.set(program,sourceText.get(shader));
   return attach(program,shader);
 };
 const round=v=>Math.round(v*10)/10;
 for(const key of ['bufferData','bufferSubData','texImage2D','texStorage2D','texSubImage2D','generateMipmap','createProgram','compileShader',
   'linkProgram','getProgramParameter','getActiveUniform','getActiveAttrib','checkFramebufferStatus','getUniformLocation','useProgram',
   'renderbufferStorage','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','createVertexArray','flush']){
   if(!gl[key])continue;
   const invoke=gl[key].bind(gl),group=log.groups[key]={calls:0,ms:0,max:0};
   gl[key]=(...args)=>{
     if(window.entry?.ready)return invoke(...args);
     const start=performance.now(),v=invoke(...args),dt=performance.now()-start;
     group.calls++;group.ms+=dt;group.max=Math.max(group.max,dt);
     if(key==='texSubImage2D'){
       const item=args.at(-1);
       log.textures.push([round(start-origin),round(dt),item?.constructor?.name,item?.width||args[4],item?.height||args[5],tex.get(item)]);
     }
     if(key==='getProgramParameter'&&dt>1)log.programs.push([round(start-origin),round(dt),args[1],code.get(args[0])]);
     if(dt>=1.8)log.operations.push([round(start-origin),key,round(dt),args[1]?.byteLength||0]);
     return v;
   };
 }
 for(const name of ['compile','compileAsync','render','initTexture']){
   const real=r[name].bind(r);
   r[name]=(...args)=>{
     if(window.entry?.ready)return real(...args);
     const at=performance.now(),value=real(...args),dt=performance.now()-at;
     if(dt>7||name.startsWith('compile')||r.getRenderTarget())log.phases.push([round(at-origin),name,round(dt),r.getRenderTarget()?.width??0,r.info.programs.length]);
     if(name==='compileAsync')value.then(()=>log.phases.push([round(at-origin),name+' ready',round(performance.now()-at),r.info.programs.length]));
     return value;
   };
 }
 if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
   new PerformanceObserver(list=>{
     if(window.entry?.ready)return;
     for(const e of list.getEntries())log.spans.push([round(e.startTime-origin),round(e.duration),e.scripts.map(s=>[s.sourceFunctionName,s.sourceURL?.split('/').at(-1),s.sourceCharPosition,round(s.duration)])]);
   }).observe({type:'long-animation-frame'});
 }
}
// The three sizes are tested in WebGL with the real drawing buffer. Return
// to the player's original camera before taking a screenshot.
async function inspectDeity(){
  const detail=preview.temple.room.final.detail;
  if(!detail?.loaded)return {reason:detail?.reason||'LOD missing'};
  const {lod}=detail,cam=preview.camera.clone();
  const center=lod.referenceBox.getCenter(cam.position.clone()).applyMatrix4(lod.matrixWorld);
  const atEntry=lod.screenPixels(preview.camera);
  const levels=lod.pixelLevels.map(({object})=>{
    let triangles=0,diffuse=false;
    object.traverse(o=>{if(o.isMesh){
      triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
      diffuse||=!!o.material?.map?.image;
    }});
    return {triangles,diffuse};
  });
  const samples=[170,40,7].map(distance=>{
    cam.position.copy(center);cam.position.z+=distance;cam.lookAt(center);
    cam.updateMatrixWorld(true);lod.update(cam);
    return {index:lod.getCurrentLevel(),px:Math.round(lod.projectedPixels),visible:lod.pixelLevels.filter(l=>l.object.visible).length};
  });
  lod.update(preview.camera);
  return {atEntry,levels,samples};
}
async function run(){
  if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url=process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port;
  fs.mkdirSync(out,{recursive:true});console.log(out);
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
  try{
    for(const id of chosen){
      assert(ids.includes(id),id);
      const p=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
      p.setDefaultTimeout(70000);
      const errors=[],requests=[];
      let counters=0;
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,390))});
      p.on('request',r=>requests.push(new URL(r.url()).pathname));
      await p.route('**/counter.js',r=>{counters++;return r.fulfill({contentType:'application/javascript',body:''})});
      if(sourceOnly)await p.addInitScript(()=>Object.defineProperty(window,'DecompressionStream',{value:undefined}));
      if(fault)await p.route('**/assets/v2/rooms/*.bin',r=>r.fulfill({contentType:'application/octet-stream',body:'broken'}));
      await p.addInitScript(id=>{
        performance.setResourceTimingBufferSize(2400);
        const coast={landed:true,kit:true,arrived:true,postcards:['pier']};
        const state={version:1,coast,expedition:null,inside:false,door:null,waypoint:null};
        if(id==='strata'){
          const cleared=['balance','shadow','sift','water','fire'];
          Object.assign(coast,{met:true,open:true,fixed:true,sent:true,glacier:true,stirred:cleared,cleared:[true,true,true]});
          const part={version:1};
          state.expedition={version:1,savedAt:1,progress:{mode:'planet',inShrine:false,position:[0,60,0],heading:[0,0,-1],
             cleared,lab:{version:1,dials:[0,0,0]},forage:part,map:part,notebook:part,kitchen:part}};
        }
        localStorage.setItem('mumuplanet.journey.v2',JSON.stringify(state));
      },id);
      try{
        await p.goto(new URL(process.argv.includes('--trace')?'/?audit#trace':'/?audit',url).href);
        await p.waitForFunction(()=>window.preview&&!preview.flight&&!preview.temple&&!preview.film&&document.querySelector('#load').hidden);
        // Optional timing pass with the same shader diagnostics setting
        // as normal play. Always run a separate full validation pass too.
        if(process.argv.includes('--normal'))await p.evaluate(()=>{preview.renderer.debug.checkShaderErrors=false});
        if(process.argv.includes('--profile'))await p.evaluate(profileEntry);
        let profiler;
        if(process.argv.includes('--cpu')){
          profiler=await p.context().newCDPSession(p);
          await profiler.send('Profiler.enable');
          await profiler.send('Profiler.start');
        }
        await p.evaluate(async id=>{
          const {gates}=await import('/src/core/Journey.js'),{atGate}=await import('/src/v2/ground.js');
          const g=gates.find(g=>g.id===id);
          Object.assign(preview.p,atGate(g,1.1),{grounded:true,swim:false,vx:0,vz:0});
        },id);
        await p.waitForFunction(()=>!document.getElementById('use').hidden&&document.getElementById('use').textContent.includes('입장'));
        await p.evaluate(()=>{
          const s=window.entry={start:0,loading:[],frames:[],slow:[]};
          if(location.hash==='#trace'){
            const r=preview.renderer,real=r.render.bind(r);
            r.render=(scene,camera)=>{
              const before=performance.now(),target=r.getRenderTarget();
              const res=real(scene,camera),ms=performance.now()-before;
              if(s.start&&(ms>9||s.ready&&s.frames.length<7))s.slow.push(['draw',target?.width??0,s.frames.length,Math.round(before-s.start),Math.round(ms),r.info.render.calls,r.info.render.triangles]);
              return res;
            };
            new PerformanceObserver(list=>{for(const e of list.getEntries()){
              if(e.startTime>=s.start)s.slow.push(['long',Math.round(e.startTime-s.start),Math.round(e.duration),e.scripts.map(x=>[x.sourceFunctionName,x.duration|0])]);
            }}).observe({type:'long-animation-frame'});
          }
          let previous;
          function sample(t){
            if(!s.start){requestAnimationFrame(sample);return}
            const shown=preview.temple?.room;
            if(shown&&!s.ready){s.ready=Math.round(performance.now()-s.start);s.callbackDelay=Math.round(performance.now()-t);previous=t}
            else if(previous)(shown?s.frames:s.loading).push(+(t-previous).toFixed(1));
            previous=t;
            if(s.frames.length<90)requestAnimationFrame(sample);
          }
          addEventListener('keydown',e=>{if(e.code==='KeyE'&&!s.start)s.start=performance.now()},{capture:true});
          requestAnimationFrame(sample);
        });
        await p.keyboard.press('e');
        await p.waitForFunction(()=>entry.frames.length===90,null,{timeout:35000});
        if(profiler){
          const {profile}=await profiler.send('Profiler.stop');
          await profiler.detach();
          fs.writeFileSync(path.join(out,id+'.cpuprofile'),JSON.stringify(profile));
        }
        const metrics=await p.evaluate(()=>({...entry,profile:window.entryProfile,id:preview.temple.inside,programs:preview.renderer.info.programs.length,diagnostics:preview.renderer.debug.checkShaderErrors,
          marks:preview.temple.scene.getObjectsByProperty('name','Entrance marker '+preview.temple.inside+' 1').length,
          cards:JSON.parse(localStorage.getItem('mumuplanet.journey.v2')).coast.postcards}));
        const sorted=metrics.frames.slice().sort((a,b)=>a-b);
        const packs=requests.filter(x=>x.includes('/assets/v2/rooms/'));
        const bytes=await p.evaluate(()=>performance.getEntriesByType('resource')
          .filter(e=>/\/assets\/(models|v2\/rooms)\/.+\.(glb|bin)$/.test(e.name)&&!e.name.includes('starsail-v04.glb'))
          .reduce((n,e)=>n+e.encodedBodySize,0));
        const report={id,entryMs:metrics.ready,peak:sorted.at(-1),p95:sorted[85],loadPeak:Math.max(...metrics.loading),markers:metrics.marks,packs:packs.length,bytes};
        if(id==='water')report.detail=await p.evaluate(inspectDeity);
        fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify({report,metrics,errors,requests},null,2));
        await p.screenshot({path:path.join(out,id+'.jpg'),quality:90});
        console.log(JSON.stringify(report));
        assert.equal(metrics.id,id);assert.equal(counters,1);assert.deepEqual(metrics.cards,['pier']);
        if(sourceOnly)assert.equal(packs.length,0);
        else{
          assert(packs.length>0,'Missing packs in '+id);
          for(const pack of packs){
            const original='/'+pack.split('/').pop().replace(/\.bin$/,'.glb');
            assert.equal(requests.some(r=>r.endsWith(original)),fault,original+' fallback');
          }
        }
        if(id==='water'){
          const d=report.detail;
          assert(Number.isFinite(d.atEntry)&&d.atEntry>0,JSON.stringify(d));
          assert.deepEqual(d.samples.map(s=>s.index),[2,1,0]);assert(d.samples.every(s=>s.visible===1));
          assert(d.levels.every(l=>l.diffuse)&&d.levels[0].triangles>d.levels[1].triangles&&d.levels[1].triangles>d.levels[2].triangles);
        }
        assert(!requests.some(x=>/\/(weight-exterior|glacier-temple|explorer-notebook)\.glb$/.test(x)));
        if(id!=='balance')assert(!requests.some(x=>x.includes('/balance-temple-v')));
        if(['sift','strata','shadow'].includes(id)){
          assert(requests.some(x=>x.endsWith('/waymarks.glb')));
          assert(metrics.marks>0,'Missing landmark in '+id);
        }else assert(!requests.some(x=>x.endsWith('/waymarks.glb')));
        assert.deepEqual(errors,[]);
        if(process.argv.includes('--check'))assert(report.peak<250,'Long frame after entering '+id);
      }catch(error){
        console.error(id,errors,await p.evaluate(()=>({use:document.querySelector('#use')?.textContent,hint:document.querySelector('#hint')?.textContent,room:window.preview?.temple?.inside})).catch(()=>{}));
        throw error;
      }finally{await p.context().close()}
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
