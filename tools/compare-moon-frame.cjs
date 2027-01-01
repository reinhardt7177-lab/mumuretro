// Alternate the old and current entrance path inside one WebGL scene.
// Only this isolated page sees the three instrumented module responses.
// The renderer, lights, random layout, avatar, camera, shaders, canvas,
// input and step clock all stay live. This is a standing camera benchmark.
const {chromium}=require('playwright');
const {origin}=require('./journey-fixture.cjs');
const {short}=require('./play-film.cjs');
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const out=fs.mkdtempSync(path.resolve('tmp','moon-compare-'));
const ref='a85da1d902da96310cec4e685179f8fbde97e1f7';
console.log(out);
const read=file=>fs.readFileSync('src/'+file,'utf8').replaceAll('\r','');
function replaceOnce(src,match,other){
 assert.equal(src.split(match).length,2,'missing test seam '+match);
 return src.replace(match,()=>other);
}
const older=cp.execFileSync('git',['cat-file','blob',ref],{encoding:'utf8'}).replaceAll('\r','');
const prior=older.split('\n').find(line=>line.includes('function aim(name,child,target,weight)'));
assert.ok(prior.endsWith('}')&&prior.includes('k.updateMatrixWorld(true)'));
const signature='function aim(name,child,target,weight){';
const variants={
 'sphere/Navigator.js':replaceOnce(read('sphere/Navigator.js'),signature,
    prior.trim().replace('function aim(','function originalAim(')+'\n  '+signature+
    '\n    if(window.study.old)return originalAim(name,child,target,weight);'),
 'v2/play.js':replaceOnce(read('v2/play.js'),'const stride=n>','const stride=!window.study.old&&n>'),
 'v2/roomBatches.js':replaceOnce(read('v2/roomBatches.js'),'o.material=copy;',
    'o.material=copy;window.study.copies.push([o,base,copy]);')
};
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const fixed=process.argv.includes('--fixed');
 const errors=[],data={ref,display:fixed?'speed':'auto',errors,rounds:[]};
 try{
  const p=await browser.newPage({viewport:{width:1550,height:620},serviceWorkers:'block'});
  try{
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(0,200))});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   for(const [file,body] of Object.entries(variants))await p.route('**/src/'+file,
     r=>r.fulfill({body,contentType:'text/javascript;charset=utf-8'}));
   await p.addInitScript(()=>{window.study={old:false,copies:[]}});
   await p.goto(origin+'/?chapter=4&shrine=shadow&audit',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.preview?.temple?.inside==='shadow'&&!preview.flight&&
      document.getElementById('load').hidden&&preview.temple.scene.getObjectByName('shadow_Home'));
   data.copies=await p.evaluate(()=>study.copies.length);assert.ok(data.copies>12);
   // Repeat with a constant display setting after warm-up. Keep the real
   // rendering path for that setting, including its reduced shadow cadence.
   if(fixed){
     await p.evaluate(()=>document.querySelector('#resolution [data-detail="speed"]').click());
     await p.waitForFunction(()=>document.querySelector('#resolution [data-detail="speed"]').getAttribute('aria-pressed')==='true'&&preview.artBudget.pressure===3);
   }
   const cd=await p.context().newCDPSession(p);
   try{
    for(const cpu of [1,4]){
     await cd.send('Emulation.setCPUThrottlingRate',{rate:cpu});
     if(fixed)await p.waitForTimeout(4500);
     const samples=await p.evaluate(async ({cpu,fixed})=>{
       const {temple,renderer,artBudget}=preview,rows=[];
       const raf=()=>new Promise(requestAnimationFrame);
       const place=temple.actor.position.toArray(),eye=preview.camera.position.toArray();
       const sequence=[false,true,true,false,true,false,false,true];
       if(fixed)sequence.reverse();
       // Count only CPU time spent in the temple and the final WebGL render.
       // Report entire requestAnimationFrame intervals separately.
       const draw=renderer.render,step=temple.step;
       let renderMs=0,stepMs=0,steps=0;
       renderer.render=function(...args){
          const now=performance.now();
          try{return draw.apply(this,args)}
          finally{renderMs+=performance.now()-now}
       };
       temple.step=function(...args){
          const now=performance.now();steps++;
          try{return step.apply(this,args)}
          finally{stepMs+=performance.now()-now}
       };
       try{
        for(const old of sequence){
          study.old=old;
          for(const [mesh,single,instanced] of study.copies)mesh.material=old?single:instanced;
          for(let i=0;i<12;i++)await raf();
          let last=await raf();const frames=[];
          for(let i=0;i<(cpu===1?64:38);i++){
            renderMs=stepMs=steps=0;
            const now=await raf();
            frames.push([+(now-last).toFixed(2),+stepMs.toFixed(2),+renderMs.toFixed(2),steps,
              renderer.info.render.calls,renderer.domElement.width,artBudget.pressure]);
            last=now;
          }
          rows.push({cpu,old,frames,programs:renderer.info.programs.length});
        }
       }finally{renderer.render=draw;temple.step=step}
       if(JSON.stringify(temple.actor.position.toArray())!==JSON.stringify(place)||
          JSON.stringify(preview.camera.position.toArray())!==JSON.stringify(eye))throw Error('Moved away from same view');
       return rows;
     },{cpu,fixed});
     if(fixed){
       const settings=new Set(samples.flatMap(r=>r.frames.map(f=>f[5]+'/'+f[6])));
       assert.equal(settings.size,1,'Display changed during fixed comparison');
       const [value]=settings;
       assert.ok(value.endsWith('/3'));
       if(data.fixed)assert.equal(value,data.fixed);
       data.fixed=value;
     }
     for(const row of samples){
       const series=row.frames;
       const summarize=a=>{const {median,p95,max}=short(a);return {median,p95,max}};
       data.rounds.push({...row,rate:short(series.map(v=>v[0])),step:summarize(series.map(v=>v[1])),
         render:summarize(series.map(v=>v[2])),unit:summarize(series.map(v=>v[1]/v[3]))});
     }
     const pairs=Array.from({length:4},(_,i)=>samples.slice(2*i,2*i+2));
     for(const old of [true,false]){
        const list=samples.filter(s=>s.old===old).flatMap(s=>s.frames);
        const count=short(list.map(v=>v[0])),step=short(list.map(v=>v[1])),draw=short(list.map(v=>v[2]));
        console.log(cpu,old?'previous':'current','fps',count.fps,'p95',count.p95,'step,draw',step.median,draw.median,'slots',pairs.length);
     }
    }
   }finally{await cd.send('Emulation.setCPUThrottlingRate',{rate:1});await cd.detach()}
   assert.deepEqual(errors,[]);
   assert.equal(data.rounds.length,16);
  }finally{await p.context().close()}
 }finally{
  fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(data)+'\n');
  await require('./end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
