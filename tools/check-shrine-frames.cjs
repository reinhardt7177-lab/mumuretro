// Cold first entry. Count every frame from removal of the travel overlay,
// including the six initial frames excluded by the steady-state benchmark.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const server=require('../server/app.cjs').createAppServer({allowReview:true});
async function run(){
 const target=process.env.AUDIT_URL;
 if(!target)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url=target||'http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
  p.setDefaultTimeout(140000);
  const errors=[];let visits=0,opens=0;
  const realScript=process.argv.includes('--counter-script');
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  await p.route('https://mumu-visit-counter.reinhardt7177.workers.dev/**',r=>{
   const req=r.request(),u=new URL(req.url());
   if(u.pathname==='/counter.js'){
    visits++;
    return realScript?r.continue():r.fulfill({contentType:'application/javascript',body:''});
   }
   if(u.pathname==='/v1/visit'&&u.searchParams.get('app')==='mumuretro'&&req.method()==='POST'){
    if(JSON.parse(req.postData()).openId)opens++;
   }else if(req.method()!=='OPTIONS')errors.push('Unexpected counter endpoint');
   return r.fulfill({headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST,OPTIONS','access-control-allow-headers':'content-type'},json:{today:1,total:1}});
  });
  const id=process.argv[2]||'balance',trace=process.argv.includes('--trace');
  if(id==='strata'){
   // New browser context only. Stage the five prerequisite orbs and ferry.
   await p.addInitScript(()=>{
    const part={version:1};
    localStorage.setItem('mumuplanet.progress.v1',JSON.stringify({version:1,savedAt:Date.now(),progress:{
     mode:'lab',position:[0,1,0],heading:[1,0,0],lab:{version:1,dials:[0,0,0]},
     map:part,notebook:part,forage:part,kitchen:part,cleared:['balance','shadow','sift','water','fire']
    }}));
    sessionStorage.setItem('mumuplanet.v2.trail.preview.1',JSON.stringify({
     kit:true,met:true,open:true,fixed:true,sent:true,glacier:true,arrived:true,cleared:[true,true,true]
    }));
   });
  }
  await p.goto(new URL('/?audit',url).href);
  await p.waitForFunction(()=>window.preview);
  if(await p.evaluate(()=>!!preview.film))await p.click('#skip');
  const fromField=process.argv.includes('--field');
  await p.evaluate(async ({id,trace,fromField})=>{
   const {routes}=await import('/src/core/Journey.js');
   const {ground}=await import('/src/v2/ground.js');
   const gate=routes.find(g=>g.id===(fromField?'field':id));
   const x=gate.x,z=gate.z+(id==='water'?.9:1.3);
   Object.assign(preview.p,{x,z,y:gate.ice?1.5:ground(x,z),grounded:true,swim:false});
   const perf=window.entryStats={frames:[],slow:[]};
   if(trace){
    const api=WebGL2RenderingContext.prototype;
    for(const key of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced','getProgramInfoLog','getProgramParameter','getShaderInfoLog','getUniformLocation','linkProgram','compileShader','texSubImage2D','bufferData','clear','bindVertexArray','readPixels','getParameter']){
     const fn=api[key];
     api[key]=function(...args){
      const t=performance.now(),v=fn.apply(this,args),elapsed=performance.now()-t;
      if(elapsed>8&&perf.start)perf.slow.push([key,Math.round(t-perf.start),Math.round(elapsed),perf.frames.length]);
      return v;
     };
    }
   }
   const watcher=new MutationObserver(()=>{
    if(!perf.start||!window.game||game.mode!=='room'||document.querySelector('.passage'))return;
    watcher.disconnect();
    let last=performance.now();
    perf.ready=Math.round(last-perf.start);
    function sample(){
     const now=performance.now();
     perf.frames.push(+(now-last).toFixed(1));last=now;
     if(perf.frames.length<90)requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
   });
   watcher.observe(document.documentElement,{childList:true});
  },{id,trace,fromField});
  await p.waitForFunction(()=>!document.querySelector('#use').hidden);
  if(fromField){
   await p.click('#use');
   await p.waitForFunction(()=>window.game?.mode==='planet'&&!document.querySelector('.passage'));
   await p.evaluate(id=>{
    const {player,planet,shrines,SHRINES,dialogue}=game;
    if(dialogue.active)dialogue.close();
    const s=shrines.shrines[SHRINES.findIndex(g=>g.id===id)];
    player.position.copy(s.pos).addScaledVector(s.facing,shrines.ENTER_R-.65);
    planet.projectToSurface(player.position);player._initFrame();player.resetTraversal();
   },id);
   await p.waitForFunction(id=>game.dialogue.hasSeen('enter-'+id),id);
   await p.keyboard.press('Escape');
   await p.waitForFunction(()=>!game.dialogue.active&&document.querySelector('#prompt').textContent.includes('사당'));
   await p.evaluate(()=>entryStats.start=performance.now());
   await p.keyboard.press('e');
  }else await p.evaluate(()=>{entryStats.start=performance.now();document.getElementById('use').click()});
  await p.waitForFunction(()=>entryStats.frames.length===90);
  const stats=await p.evaluate(()=>({...entryStats,id:game.room.spec.id,programs:game.engine.renderer.info.programs.length}));
  assert.equal(stats.id,id);
  stats.peak=Math.max(...stats.frames);
  stats.p95=stats.frames.slice().sort((a,b)=>a-b)[85];
  console.log(JSON.stringify({id,ready:stats.ready,peak:stats.peak,p95:stats.p95,programs:stats.programs,first:stats.frames.slice(0,22),slow:stats.slow.sort((a,b)=>b[2]-a[2]).slice(0,12)}));
  const dir=path.resolve(__dirname,'../tmp','entry-'+id+'-'+Date.now());
  fs.mkdirSync(dir,{recursive:true});console.log(dir);
  fs.writeFileSync(path.join(dir,'frames.json'),JSON.stringify(stats,null,2));
  await p.screenshot({path:path.join(dir,'room.jpg')});
  await p.click('#coast-return');await p.waitForSelector('#view');
  assert.equal(visits,1);
  if(realScript){assert.equal(opens,1);console.log('PASS live script, one mocked mumuretro page open')}
  assert.deepEqual(errors,[]);
  if(process.argv.includes('--check'))assert(stats.peak<250,'Long frame after entry');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
