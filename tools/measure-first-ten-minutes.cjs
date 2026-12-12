// One prepared landing view, real rAF ABBA. Not a student-device FPS claim.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const arg=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
const root=path.resolve(__dirname,'..'),before=arg('before-url'),after=arg('after-url'),out=arg('out'),beforeDir=arg('before-dir');
assert(before&&after&&out,'--before-url --after-url --out are required');assert(!fs.existsSync(out),'Use a new evidence folder');fs.mkdirSync(out,{recursive:true});
const temp=path.join(root,'tmp/browser-validation/first-ten-minutes');fs.mkdirSync(temp,{recursive:true});process.env.TEMP=temp;process.env.TMP=temp;
const {chromium}=require(path.join(process.env.AUDIT_NODE_MODULES||path.join(require('node:os').homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'),'playwright'));
const files=['src/ui/Notebook.js','src/ui/QuestGuide.js','src/shrine/BalanceTrials.js','src/ui/TouchControls.js'],sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const stats=values=>{const a=[...values].sort((a,b)=>a-b);return{mean:a.reduce((s,v)=>s+v,0)/a.length,p95:a[Math.ceil(a.length*.95)-1],max:a.at(-1),over50:a.filter(v=>v>50).length};};
const report={scope:'local PC prepared landing, 1280x800 DPR1 mid; fixed 1/60 simulation and actual rAF; not continuous play, student hardware or GPU-completed time',rows:[],errors:[],warmup:60,samples:300};
(async()=>{let browser;try{
 browser=await chromium.launch({executablePath:process.env.AUDIT_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});report.browser=browser.version();
 for(const [order,phase]of['before','after','after','before'].entries()){
  const context=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1}),p=await context.newPage(),pending=[];
  p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|THREE/i.test(m.text()))report.errors.push(m.text());});p.on('response',r=>{const f=new URL(r.url()).pathname.slice(1);if(files.includes(f))pending.push(r.body().then(b=>({file:f,status:r.status(),sha256:sha(b)})));});
  try{
   if(phase==='before'&&beforeDir)for(const f of files)await p.route('**/'+f,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(beforeDir,f))}));
   await p.goto((phase==='before'?before:after)+'/?q=mid');await p.waitForFunction(()=>window.game&&document.getElementById('load').style.display==='none',null,{timeout:120000});
   await p.evaluate(()=>game.loop.stop());await p.locator('#title .go').click();
   const pose=await p.evaluate(async()=>{
    game.loop.stop();game.dialogue.close();game.brief.hide();(await import('/src/render/Quality.js')).quality.pin('mid');
    game.lab.importState({version:1,dials:[3,5,8],hasNote:true,read:true,open:true,done:false,sent:false,parcelRecovered:true});game.notebook.setHas(true);game.landOnPlanet();game.dialogue.close();game.brief.hide();game.input.setTestIntent({});game.input.camDist=7.6;game.input.camPitch=.32;
    for(let i=0;i<240;i++)game.step(1/60);game.engine.render();game.engine.render();
    return{actor:game.player.position.toArray(),camera:game.engine.camera.position.toArray(),quaternion:game.engine.camera.quaternion.toArray(),fov:game.engine.camera.fov};
   });
   const data=await p.evaluate(async config=>{
    const values=[];let previous=null,frames=0;const actor=game.player.position.clone(),camera=game.engine.camera.position.clone(),info=game.engine.renderer.info,auto=info.autoReset;info.autoReset=false;let maxActorDelta=0,maxCameraDelta=0;
    try{await new Promise(resolve=>{function frame(t){const start=performance.now();game.step(1/60);const stepped=performance.now();info.reset();game.engine.render();const rendered=performance.now();
     maxActorDelta=Math.max(maxActorDelta,actor.distanceTo(game.player.position));maxCameraDelta=Math.max(maxCameraDelta,camera.distanceTo(game.engine.camera.position));
     if(frames++>=config.warmup)values.push({rafMs:t-previous,stepMs:stepped-start,submitMs:rendered-stepped,calls:info.render.calls,triangles:info.render.triangles});previous=t;if(values.length===config.samples)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});}finally{info.autoReset=auto;}
    return{values,maxActorDelta,maxCameraDelta};
   },{warmup:report.warmup,samples:report.samples});
   const network=await Promise.all(pending);for(const f of files){const expected=phase==='before'&&beforeDir?sha(fs.readFileSync(path.join(beforeDir,f))):sha(fs.readFileSync(path.join(root,f)));assert(network.some(r=>r.file===f&&r.status===200&&r.sha256===expected),'Served source mismatch: '+f);}
   assert.equal(data.values.length,300);assert(data.maxActorDelta<1e-6&&data.maxCameraDelta<1e-5,'Prepared pose drift');
   report.rows.push({order:order+1,phase,pose,network,...data});console.log(JSON.stringify({order:order+1,phase,raf:stats(data.values.map(v=>v.rafMs))}));
   if(order<2)await p.screenshot({path:path.join(out,phase+'.png')});
  }finally{await context.close();}
 }
 for(const key of['actor','camera','quaternion'])for(const row of report.rows)assert(row.pose[key].every((v,i)=>Math.abs(v-report.rows[0].pose[key][i])<1e-6),'ABBA pose mismatch '+key);
 report.comparison={};for(const phase of['before','after']){const rows=report.rows.filter(r=>r.phase===phase),a=rows.flatMap(r=>r.values);report.comparison[phase]={repeats:rows.map(r=>stats(r.values.map(v=>v.rafMs))),...Object.fromEntries(['rafMs','stepMs','submitMs','calls','triangles'].map(k=>[k,stats(a.map(v=>v[k]))]))};}
 report.relativePass=report.comparison.after.rafMs.p95<=report.comparison.before.rafMs.p95*1.05;report.pass=report.relativePass&&!report.errors.length;
}catch(e){report.pass=false;report.failure=e.stack;console.error(e.message);}finally{await browser?.close();fs.writeFileSync(path.join(out,'performance.json'),JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1;}})();
