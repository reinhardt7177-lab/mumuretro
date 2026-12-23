// Local only. Run with Chrome + Playwright. Each run gets an isolated cache and save store.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const server=require('../server/app.cjs').createAppServer({allowReview:true});
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
  page.setDefaultTimeout(160000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await page.addInitScript(()=>{
   performance.setResourceTimingBufferSize(2000);
   const stamp=()=>{
    if(window.preview&&!window.readyAt)window.readyAt=performance.now();
    if(window.enterAt&&!window.roomAt&&window.game?.mode==='room'&&!document.querySelector('.passage'))window.roomAt=performance.now();
   };
   new MutationObserver(stamp).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
  });
  const label=(process.argv[2]||'local').replace(/[^a-zA-Z0-9_-]/g,'');
  const override=process.env.JOURNEY_SOURCE;
  if(override){
   // Optional src/ snapshot from the same asset release, for A/B testing.
   // Apply identical markers to both builds without changing their game files.
   await page.route('**/src/**/*.js',async r=>{
    const name=new URL(r.request().url()).pathname.slice(5);
    const file=path.resolve(override,name);
    if(!file.startsWith(path.resolve(override)+path.sep))return r.abort();
    let body=fs.readFileSync(file,'utf8');
    if(name==='boot.js')body=body
     .replace('const planet = new Planet(', "performance.mark('planet-start');const planet = new Planet(")
     .replace('const player = new Player(', "performance.mark('build-start');const player = new Player(")
     .replace('const carpet = buildGrassCarpet(', "performance.mark('grass-start');const carpet = buildGrassCarpet(")
     .replace('const meadowField=', "performance.mark('grass-end');const meadowField=")
     .replace('const meadow = buildMeadowDetail(', "performance.mark('build-end');const meadow = buildMeadowDetail(");
    await r.fulfill({body,contentType:'application/javascript'});
   });
  }
  const dir=path.resolve(__dirname,'../tmp','journey-'+label);
  fs.mkdirSync(dir,{recursive:true});
  const profile=process.argv.includes('--profile');
  const dev=await page.context().newCDPSession(page);
  if(profile){await dev.send('Profiler.enable');await dev.send('Profiler.start')}
  await page.goto('http://127.0.0.1:'+server.address().port+'/?audit');
  await page.waitForFunction(()=>window.preview);
  if(await page.evaluate(()=>!!preview.film))await page.click('#skip');
  const stats={};
  async function measure(name,n){
   stats[name]=await page.evaluate(async n=>{
    const raf=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())));
    for(let i=0;i<6;i++)await raf();
    let last=performance.now();
    const intervals=[];
    for(let i=0;i<n;i++){const t=await raf();intervals.push(t-last);last=t}
    intervals.sort((a,b)=>a-b);
    const r=document.querySelector('#view')?preview.renderer:game.engine.renderer;
    const entries=performance.getEntriesByType('resource');
    const bySize=entries.slice().sort((a,b)=>b.decodedBodySize-a.decodedBodySize);
    return {readyMs:Math.round(window.roomAt?roomAt-enterAt:readyAt||0),
      meanMs:+(intervals.reduce((a,b)=>a+b)/n).toFixed(2),p50Ms:+intervals[n>>1].toFixed(2),p95Ms:+intervals[Math.floor(n*.95)].toFixed(2),
      calls:window.roomAt?undefined:r.info.render.calls,triangles:window.roomAt?undefined:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,
      resources:entries.length,MB:+(entries.reduce((a,e)=>a+e.decodedBodySize,0)/1e6).toFixed(2),
      large:bySize.slice(0,10).map(e=>[new URL(e.name).pathname,e.decodedBodySize])};
   },n);
   const {large,...report}=stats[name];console.log(name,report);
   await page.screenshot({path:path.join(dir,name+'.jpg')});
  }
  await measure('coast',60);
  if(profile)fs.writeFileSync(path.join(dir,'coast.cpuprofile'),JSON.stringify((await dev.send('Profiler.stop')).profile));
  stats.draws=await page.evaluate(async()=>{
   const rows=[],restore=[];
   preview.scene.traverse(o=>{
    if(!o.isMesh)return;
    const before=o.onBeforeRender;
    o.onBeforeRender=function(...args){
     const g=this.geometry;
     rows.push([((g.index||g.attributes.position).count/3)*(this.count||1),this.name,this.parent.name,g.type,this.material.type,this.count]);
     return before.apply(this,args);
    };
    restore.push(()=>o.onBeforeRender=before);
   });
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   for(const reset of restore)reset();
   return rows.sort((a,b)=>b[0]-a[0]).slice(0,24);
  });
  await page.evaluate(async()=>{const {ground}=await import('./src/v2/ground.js');Object.assign(preview.p,{x:-4,z:81.3,y:ground(-4,81.3)})});
  await page.waitForFunction(()=>!document.querySelector('#use').hidden);
  await measure('gate',45);
  if(!process.argv.includes('--coast')){
   if(profile)await dev.send('Profiler.start');
   await page.evaluate(()=>{window.enterAt=performance.now();document.querySelector('#use').click()});
   await page.waitForFunction(()=>window.roomAt);
   if(profile)fs.writeFileSync(path.join(dir,'entry.cpuprofile'),JSON.stringify((await dev.send('Profiler.stop')).profile));
   await measure('room',30);
   stats.build=await page.evaluate(()=>{
    const marks=Object.fromEntries(performance.getEntriesByType('mark').map(m=>[m.name,m.startTime]));
    return {terrainMs:Math.round(marks['build-end']-marks['build-start']),
     grassMs:Math.round(marks['grass-end']-marks['grass-start']),
     trailsMs:Math.round(game.worldTrails?.stats.milliseconds),reachable:game.worldTrails?.stats.reachable,
     navigatorRequests:performance.getEntriesByType('resource').filter(e=>e.name.endsWith('navigator-v02.glb')).length};
   });
   console.log(stats.build);
   stats.terrain=await page.evaluate(async()=>{
    const result={};
    for(const key of ['planet','carpet']){
     const g=game[key].mesh.geometry;
     for(const [name,a] of Object.entries({...g.attributes,index:g.index})){
      if(!a)continue;
      const hash=await crypto.subtle.digest('SHA-256',a.array);
      result[key+'.'+name]=Array.from(new Uint8Array(hash)).join('.');
     }
    }
    return result;
   });
   await page.click('#coast-return');
   await page.waitForSelector('#view');
  }
  if(errors.length)throw Error(errors.join('\n'));
  fs.writeFileSync(path.join(dir,'stats.json'),JSON.stringify(stats,null,2));
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
