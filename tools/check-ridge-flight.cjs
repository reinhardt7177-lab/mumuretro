// Production entry point, real input. No camera writes, progress injection or audit flags.
// --record writes a silent real-time sample. Measure frame pacing separately without it.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {short,film,encode}=require('./play-film.cjs');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const flags=new Set(process.argv.slice(2));
const out=path.resolve(__dirname,'../tmp/flight-'+Date.now()),record=flags.has('--record');
const [width,height]=(process.env.VIEWPORT||'1280x720').split('x').map(Number);
const dpr=Number(process.env.DPR||1);
const handheld=flags.has('--touch');
async function run(){
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const p=await b.newPage({viewport:{width,height},hasTouch:handheld,deviceScaleFactor:dpr,serviceWorkers:'block',
   reducedMotion:flags.has('--reduce')?'reduce':'no-preference'});
 const cd=await p.context().newCDPSession(p);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,620))});
 await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
 p.setDefaultTimeout(24000);
 try{
   let release;
   if(flags.has('--late')){
     const gate=new Promise(r=>{release=r});
     await p.route(/\/flight-kit-v01\.(?:bin|glb)$/,async r=>{await gate;await r.continue()});
     await p.addInitScript(()=>{
       const gl=WebGL2RenderingContext.prototype,src=gl.shaderSource,link=gl.linkProgram;
       window.sailCheck={cloth:false,links:0};
       gl.shaderSource=function(shader,code){
         if(code.includes('Twin feather eyes'))sailCheck.cloth=true;
         return src.call(this,shader,code);
       };
       gl.linkProgram=function(program){
         if(document.getElementById('place')?.textContent==='활공 중')sailCheck.links++;
         return link.call(this,program);
       };
     });
   }
   const t0=Date.now();
   await p.goto(base+'/?ridge');
   await p.waitForFunction(()=>document.getElementById('load').hidden);
   const loaded=Date.now()-t0;
   if(release){
     release();
     await p.waitForFunction(()=>sailCheck.cloth);
   }
   if(flags.has('--detail')){
     await p.keyboard.press('n');await p.locator('#folio [data-page=manual]').click();
     await p.waitForTimeout(680);await p.locator('button[data-detail=detail]').click();
     await p.locator('#resume').click();
   }
   await p.waitForTimeout(1600);
   const device=await p.evaluate(()=>{
     const $=id=>document.getElementById(id);
     const screen=$('view'),gl=screen.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
     window.runData={frames:[],events:[],long:[],phase:'wind',keep:true};
     const data=window.runData;
     if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
       new PerformanceObserver(l=>{
         if(!data.keep)return;
         for(const e of l.getEntries())data.long.push({
           start:e.startTime,ms:e.duration,blocking:e.blockingDuration,
           js:e.scripts.map(t=>[t.sourceFunctionName,t.duration,t.forcedStyleAndLayoutDuration])
         });
       }).observe({type:'long-animation-frame'});
     }
     let info;
     function update(t){
       if(!data.keep)return;
       const line=['place','goal','hint','metres'].map(id=>$(id).textContent);
       if(info!==line.join('|')){
         info=line.join('|');data.events.push({t,...Object.fromEntries(['place','goal','hint','m'].map((l,i)=>[l,line[i]]))});
       }
       data.frames.push([t,screen.width,screen.height,data.phase]);
       requestAnimationFrame(update);
     }
     requestAnimationFrame(update);
     return {local:location.pathname+location.search,viewport:[innerWidth,innerHeight,devicePixelRatio],
       gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',samples:gl?.getParameter(gl.SAMPLES),
       renderer:[screen.width,screen.height]};
   });
   console.log(device);
   const stop=record&&await film(cd,out,width,height);
   await p.waitForTimeout(record?1480:700);
   const phase=name=>p.evaluate(name=>{window.runData.phase=name},name);
   const fingers=handheld&&await p.evaluate(()=>['stick','leap'].map((name,i)=>{
     const r=document.getElementById(name).getBoundingClientRect();
     if(!r.width||!r.height)throw Error('Missing touch control '+name);
     return {id:i+1,x:r.left+r.width*.5,y:r.top+r.height*(i?.5:.12)};
   }));
   const touch=n=>cd.send('Input.dispatchTouchEvent',{type:n?'touchStart':'touchEnd',touchPoints:fingers.slice(0,n)});
   const forward=async down=>{
     if(handheld)return touch(+down);
     for(const key of flags.has('--walk')?['w']:['w','Shift'])await p.keyboard[down?'down':'up'](key);
   };
   const jump=down=>handheld?(down?touch(2):null):p.keyboard[down?'down':'up']('Space');
   await phase('run');await forward(true);
   await p.waitForTimeout(176);await jump(true);
   await p.waitForFunction(()=>document.getElementById('place').textContent==='활공 중');
   await phase('glide');
   await p.waitForFunction(()=>parseInt(document.getElementById('metres').textContent)<6);
   await jump(false);
   await p.waitForFunction(()=>document.getElementById('goal').textContent==='여울 만나기');
   await forward(false);await phase('land');
   await p.waitForTimeout(1600);
   const data=await p.evaluate(()=>{runData.keep=false;return runData});
   const capture=stop&&await stop();
   const summary={loaded,device,capture,input:handheld?'touch':flags.has('--walk')?'walk':'keys'};
   for(const phase of ['all','wind','run','glide','land']){
     const list=data.frames.slice(1).map(([t,w,h,name],i)=>name===phase||phase==='all'?t-data.frames[i][0]:0).filter(Boolean);
     summary[phase]=short(list);
   }
   summary.resolution=Array.from(new Set(data.frames.map(([,w,h])=>w+'x'+h)));
   summary.longFrames=data.long.length;
   if(release){
     summary.late=await p.evaluate(()=>sailCheck);
     assert.equal(summary.late.links,0,'A new program was linked while gliding');
   }
   summary.picked=data.events.some(e=>/별씨/.test(e.hint));summary.errors=errors;
   fs.writeFileSync(path.join(out,'play.json'),JSON.stringify({summary,...data}));
   console.log(JSON.stringify(summary));
   assert(summary.picked,'A straight flight should collect the first star');
   assert.deepEqual(errors,[]);
 }catch(e){
   await p.screenshot({path:path.join(out,'failure.jpg')}).catch(()=>{});
   console.error(errors,await p.evaluate(()=>window.runData?.events.slice(-3)).catch(()=>{}));throw e;
 }finally{await require('./end-play.cjs')(b)}
 if(record)encode(out,'flight');
}
run().catch(e=>{console.error(e);process.exitCode=1});
