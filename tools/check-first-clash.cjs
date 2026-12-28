// Cold combat entry in an isolated browser. Track slow work in the existing
// RAF callback without sampling pixels, forcing a WebGL finish or changing state.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const args=process.argv.slice(2),flags=new Set(args);
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const [width,height]=(process.env.VIEWPORT||'1280x720').split('x').map(Number);
const out=path.resolve(__dirname,'../tmp/clash-'+Date.now());

function observe({trace,silent}){
 const storage=['mumuplanet.journey.v2','mumuplanet.progress.v1','mumuplanet.progress.v2'];
 for(const k of storage)localStorage.setItem(k,'test '+k);
 if(silent)localStorage.setItem('mumuplanet.audio.music.v1','off');
 const now=()=>performance.now(),r=x=>Math.round(x*10)/10;
 const q=window.timing={frames:[],busy:[],tasks:[],input:0};
 let last=0,current;
 const raf=window.requestAnimationFrame;
 window.requestAnimationFrame=function(cb){
   if(cb.name!=='tick')return raf.call(this,cb);
   return raf.call(this,t=>{
     const start=now();
     current={at:r(start),stamp:r(t),interval:r(start-(last||start)),draws:0,upload:0,pipelines:0,webgl:0};
     last=start;
     cb(t);
     current.cpu=r(now()-start);
     current.webgl=r(current.webgl);
     const fight=document.querySelector('#fight');
     current.show=!fight.hidden;current.phase=fight.dataset.timing;
     q.frames.push(current);current=null;
   });
 };
 const key=e=>{
   if(!q.input&&(e.code==='KeyE'||e.target.closest?.('#use'))){q.input=now();q.sent=e.timeStamp}
 };
 window.addEventListener('keydown',key,true);
 window.addEventListener('pointerdown',key,true);
 const record=new PerformanceObserver(rows=>{
   for(const f of rows.getEntries())q.tasks.push({at:r(f.startTime),duration:r(f.duration),
     draw:r(f.renderStart||0),scripts:f.scripts?.map(s=>[s.sourceFunctionName,r(s.duration)])});
 });
 record.observe({type:PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')?'long-animation-frame':'longtask'});
 if(!trace)return;
 const proto=WebGL2RenderingContext.prototype;
 for(const method of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced','getProgramParameter',
   'getUniformLocation','getActiveUniform','getAttribLocation','getShaderParameter','createProgram','linkProgram',
   'useProgram','compileShader','bufferData','bufferSubData','texSubImage2D','texImage2D','texStorage2D','generateMipmap',
   'bindFramebuffer','blitFramebuffer','clear','clearColor','viewport','finish','readPixels']){
   const fn=proto[method];
   proto[method]=function(...a){
     if(!q.input)return fn.apply(this,a);
     const start=now(),ret=fn.apply(this,a),dt=now()-start;
     if(current){
       current.webgl+=dt;
       if(method.startsWith('draw'))current.draws++;
       if(['texSubImage2D','texImage2D','bufferData'].includes(method))current.upload++;
       if(method==='linkProgram')current.pipelines++;
     }
     if(dt>4||method==='linkProgram')q.busy.push([r(start),method,r(dt),new Error().stack.split('\n').slice(2,9).map(s=>s.trim())]);
     return ret;
   };
 }
}
async function entry(b,query){
 const touch=flags.has('--touch');
 const ctx=await b.newContext({viewport:{width,height},serviceWorkers:'block',hasTouch:touch,deviceScaleFactor:Number(process.env.DPR)||1});
 const p=await ctx.newPage(),errors=[];
 try{
   await p.route('**/counter.js',r=>r.fulfill({body:''}));
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
   await p.addInitScript(observe,{trace:flags.has('--trace'),silent:flags.has('--silent')});
   p.setDefaultTimeout(70000);
   await p.goto(base+'/?'+query);
   await p.waitForFunction(()=>document.querySelector('#load').hidden&&!document.querySelector('#use').hidden);
   await p.waitForTimeout(1320);
   if(touch)await p.locator('#use').tap();else await p.keyboard.press('e');
   await p.waitForFunction(()=>!document.querySelector('#fight').hidden,null,{timeout:8000});
   const count=flags.has('--through')?155:60;
   await p.waitForTimeout(count===60?1650:3750);
   const q=await p.evaluate(()=>{
     timing.intact=['mumuplanet.journey.v2','mumuplanet.progress.v1','mumuplanet.progress.v2'].every(k=>localStorage.getItem(k)==='test '+k);
     timing.downloads=performance.getEntriesByType('resource').filter(m=>m.startTime>=timing.input-200).map(m=>[m.name.split('/').pop(),m.startTime,m.responseEnd]);
     return timing;
   });
   const split=q.frames.findIndex(f=>f.show);
   assert(split>0&&q.input>0,'전투 진입 확인');
   const at=q.frames[split],rows=q.frames.slice(split,split+count);
   const max=key=>Math.max(...rows.map(f=>f[key]));
   const summary={query,touch,at:Math.round(at.at-q.input),samples:rows.length,cpu:max('cpu'),interval:max('interval'),
     webgl:max('webgl'),pipelines:rows.reduce((n,v)=>n+v.pipelines,0),slow:rows.filter(f=>f.interval>50).length};
   fs.writeFileSync(path.join(out,query.replace(/[^a-z0-9-]/gi,'-')+'.json'),JSON.stringify({summary,...q,errors}));
   console.log(JSON.stringify(summary));
   if(flags.has('--trace')){
     console.log('heavy',JSON.stringify(q.busy.filter(v=>v[2]>5).map(v=>v.slice(0,3)).slice(0,6)));
     console.log('tasks',JSON.stringify(q.tasks.filter(v=>v.at>=q.input-24).slice(0,3)).slice(0,480));
   }
   if(flags.has('--images'))await p.screenshot({path:path.join(out,query.replace(/[^a-z0-9-]/gi,'-')+'.jpg'),quality:91,scale:'css'});
   assert(q.intact&&rows.length>18);assert.deepEqual(errors,[]);
   if(flags.has('--check')){
     assert.equal(rows.length,count);
     assert(summary.interval<90,'첫 교전 한 프레임이 90ms 이상');
   }
 }finally{await ctx.close()}
}
async function main(){
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
   const choices=args.filter(f=>!f.startsWith('--'));
   for(const q of choices.length?choices:['boss','spar=relay','spar=arsenal']){
     assert(/^(boss|spar=[a-z]+)(&pilot)?$/.test(q));
     await entry(b,q);
   }
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
