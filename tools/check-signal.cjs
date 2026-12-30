// Run via play-isolated.cjs. Observe source scheduling and the game's
// master output independently of the operating system speaker volume.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('tmp','signal-'+Date.now());
fs.mkdirSync(out,{recursive:true});console.log(out);
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist','--autoplay-policy=user-gesture-required']});
 const issues=[];
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p.setDefaultTimeout(75000);
   p.on('pageerror',e=>{issues.push(e.message);console.error(e.stack)});
   p.on('console',m=>{if(m.type()==='error'){issues.push(m.text().slice(-260));console.error(issues.at(-1))}});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.addInitScript(()=>{
     const proto=AudioBufferSourceNode.prototype,start=proto.start;
     const active=new Set();
     window.recorded=[];window.activeCues=()=>active.size;
     proto.start=function(...args){
       if(this.buffer?.duration>4){
         recorded.push([this.buffer.duration,args[1],args[2]]);active.add(this);
         this.addEventListener('ended',()=>active.delete(this));
       }
       return start.apply(this,args);
     };
   });
   const snap=n=>p.screenshot({path:path.join(out,n+'.jpg'),quality:89});
   const open=async chapter=>{
     await p.goto((process.env.AUDIT_URL||'http://127.0.0.1:5512')+(chapter===6?'/?chapter=6&echo&audit':'/?audit'),{waitUntil:'domcontentloaded'});
     const trigger=p.locator('#signalStart button');await trigger.waitFor();
     for(const [width,height] of [[390,844],[844,390],[1024,768],[768,1024],[640,360],[512,384],[384,512],[195,422],[422,195],[1280,720]]){
       await p.setViewportSize({width,height});
       const fits=await trigger.evaluate(button=>{
         const r=button.getBoundingClientRect(),title=document.querySelector('#signalTitle').getBoundingClientRect();
         return r.x>=0&&r.right<=innerWidth&&r.height>=44&&r.bottom<=innerHeight&&title.top>=0&&title.bottom<=r.top;
       });
       assert.ok(fits,'start screen '+width+'x'+height);
     }
     await snap('start-'+chapter);await trigger.click();
     await p.waitForFunction(()=>preview.fx.device?.ctx.state==='running'&&activeCues()>=2);
     await p.evaluate(()=>{
       const {ctx,mix}=preview.fx.device;
       const analyser=ctx.createAnalyser();mix.connect(analyser);
       const a=new Float32Array(analyser.fftSize);
       window.soundLevel=()=>{analyser.getFloatTimeDomainData(a);return a.reduce((s,v)=>s+v*v,0)/a.length};
     });
     await p.waitForFunction(()=>soundLevel()>.00001);
   };
   await open(6);
   for(const t of [4,9,12,15.8,21,26,30.7]){
     await p.waitForFunction(t=>preview.film?.t>=t,t);
     console.log(t,await p.locator('#line').textContent(),await p.evaluate(()=>[activeCues(),soundLevel()]));
     await snap('end-'+t);
   }
   assert.ok(await p.evaluate(()=>preview.film.far&&preview.last.pages.length===3));
   assert.ok(await p.evaluate(()=>[8.55,15.85].every(at=>recorded.some(([len,offset])=>len>20&&len<22&&offset>=at&&offset<at+1))));
   await p.waitForFunction(()=>!document.querySelector('#card').hidden&&activeCues()===0);
   await p.locator('#stay').click();await p.waitForFunction(()=>!preview.film);
   assert.ok(await p.evaluate(()=>!localStorage.getItem('mumuplanet.journey.v2')));
   console.log('PASS send, return, stop, isolated journal',await p.evaluate(()=>recorded));
   await open(0);await p.waitForFunction(()=>preview.temple.voyage.t>3);
   await p.locator('#hush').click();await p.waitForFunction(()=>activeCues()===0);
   await p.locator('#hush').click();await p.waitForFunction(()=>activeCues()>=2);
   assert.ok(await p.evaluate(()=>recorded.some(([len,offset])=>len>30&&offset>2.9)&&recorded.some(([len,offset])=>len>20&&len<22&&offset>1.45)));
   await p.keyboard.press('e');await p.waitForFunction(()=>preview.film?.id==='dawn'&&activeCues()===0);
   assert.deepEqual(issues,[]);console.log('PASS sound, mute, resume, skip',await p.evaluate(()=>recorded));
 }finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
