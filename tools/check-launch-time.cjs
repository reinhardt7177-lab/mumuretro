// Run with play-isolated. Test a clean first voyage and the same coast save.
const {chromium}=require('playwright'),{origin,key}=require('./journey-fixture.cjs'),assert=require('node:assert/strict'),fs=require('fs');
const out='reports/2026-12-30/launch',label=process.argv[2]||String(Date.now());
const published=process.env.PUBLIC_LAUNCH==='1',base=published?'https://mumuretro.vercel.app':origin;
assert.match(label,/^[a-z0-9_-]+$/i);
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const data=[],errors=[];
 try{
  const count=process.env.DIAG_GPU||process.env.QUICK_LAUNCH?1:3;
  for(const coast of process.env.QUICK_LAUNCH?[false]:[false,true]){
   const p=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   try{
    p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
    p.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text())){console.log(m.text());errors.push(m.text().slice(-200))}});
    await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
    if(process.env.LAUNCH_BASE)await p.route('**/src/v2/play.js',r=>r.fulfill({path:process.env.LAUNCH_BASE,contentType:'application/javascript'}));
    if(coast)await p.addInitScript(k=>localStorage.setItem(k,JSON.stringify({version:1,coast:{landed:true,signal:true},waypoint:'story',inside:false,door:null})),key);
    if(process.env.DIAG_GPU)await p.addInitScript(()=>{
      const gl=WebGL2RenderingContext.prototype;
      const attrs=new WeakMap(),sources=new WeakMap(),shader=gl.shaderSource,attach=gl.attachShader;
      gl.shaderSource=function(o,source){sources.set(o,source);return shader.apply(this,arguments)};
      gl.attachShader=function(p,s){const src=sources.get(s)||'';if(src.includes('gl_Position'))attrs.set(p,[src.match(/#define SHADER_NAME (.*)/)?.[1],...Array.from(src.matchAll(/#define (USE_\w+)\b/g),m=>m[1])].join('.'));return attach.apply(this,arguments)};
      const raw=performance.mark.bind(performance);let calls={};
      performance.mark=(name,...args)=>{
        if(name.startsWith('mumu-')){console.info('gpu',name,JSON.stringify(Object.entries(calls).sort((a,b)=>b[1][0]-a[1][0]).slice(0,5)));calls={}}
        return raw(name,...args);
      };
      for(const key of ['texImage2D','texSubImage2D','bufferData','generateMipmap','texStorage2D','getProgramParameter','getUniformLocation','linkProgram','getShaderParameter','getProgramInfoLog','drawElementsInstanced','drawElements','drawArrays','getActiveUniform','getActiveAttrib','getAttribLocation','checkFramebufferStatus']){
        const orig=gl[key];gl[key]=function(...args){
          const t=performance.now(),res=orig.apply(this,args),dt=performance.now()-t,a=calls[key]??=[0,0,0];
          if(dt>45)console.log('gpu slow',key,Math.round(performance.now()),Math.round(dt),attrs.get(args[0]),dt>180?new Error().stack:'');
          a[0]+=dt;a[1]++;a[2]=Math.max(dt,a[2]);return res;
        }
      }
    });
    p.on('console',e=>{if(e.text().startsWith('gpu '))console.log(e.text())});
    for(let i=0;i<count;i++){
     await p.goto(base+'/',{waitUntil:'domcontentloaded',timeout:90000});
     await p.waitForFunction(()=>performance.getEntriesByName('mumu-playable').length,null,{timeout:90000});
     if(!coast)await p.locator('#signalStart button').click();
     else await p.waitForFunction(()=>document.getElementById('goal').innerText.includes('바람고개'));
     const row=await p.evaluate(()=>({marks:Object.fromEntries(performance.getEntriesByType('mark').filter(x=>x.name.startsWith('mumu-')).map(x=>[x.name,Math.round(x.startTime)])),ship:document.body.classList.contains('starship'),gl:document.getElementById('view').getContext('webgl2').getError(),requests:performance.getEntriesByType('resource').length}));
     console.log(JSON.stringify(row));data.push(row);assert.equal(row.ship,!coast);assert.equal(row.gl,0);
     if(i===0)await p.screenshot({path:out+'/'+label+(coast?'-coast':'-ship')+'.jpg',quality:86});
     if(!coast&&i===count-1){
       await p.evaluate(()=>{
         const times=window.sailing={};let start=performance.now();
         window.longFrames=[];
         function next(){
           const now=performance.now(),step=document.body.classList.contains('starship')?'flight':'dawn';
           if(now-start>100)window.longFrames.push([step,Math.round(now),Math.round(now-start)]);
           times[step]=Math.max(times[step]||0,Math.round(now-start));start=now;
           if(step!=='dawn'||(window.arrival??=now)+8500>now)requestAnimationFrame(next);
         }
         next();
       });
       await p.waitForFunction(()=>!document.body.classList.contains('starship')&&document.body.classList.contains('filming'),null,{timeout:60000});
       await p.waitForTimeout(3300);
       if(process.env.DIAG_GPU)await p.evaluate(()=>performance.mark('mumu-dawn'));
       row.sailing=await p.evaluate(()=>({...window.sailing,longFrames:window.longFrames,marks:Object.fromEntries(performance.getEntriesByType('mark').filter(x=>x.name.startsWith('mumu-')).map(x=>[x.name,Math.round(x.startTime)])),prepared:Math.round(performance.getEntriesByName('mumu-shore-warm')[0]?.startTime||0)}));
       console.log('max frame (ms)',row.sailing);
     }
    }
   }finally{await p.context().close()}
  }
  assert.deepEqual(errors,[]);
 }finally{fs.writeFileSync(out+'/'+label+'.json',JSON.stringify({data,errors},null,2));await require('./end-play.cjs')(browser)}
})().catch(e=>{console.error(e);process.exitCode=1});
