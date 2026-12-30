// Run via tools/play-isolated.cjs. The continuous playthrough is separate.
// Reload both a long island route and the short walk that timed out before.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{session,story,ids}=require('./journey-fixture.cjs');
const out=path.resolve('reports/2026-12-30','boot-'+Date.now());
fs.mkdirSync(out,{recursive:true});console.log(out);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const errors=[],warnings=[],visits=[],rows=[];
 try{
  for(const pier of [true,false]){
   const seed=pier?{...story,rest:'harbour',purified:ids,berth:'dock'}:{signal:true,landed:true};
   const p=await session(browser,{seed,cleared:pier?ids:[],dest:'story',errors,warnings,visits,prepare:async p=>{
    p.on('console',m=>{if(/GL_INVALID|X4000|THREE.WebGLProgram|shader error/i.test(m.text()))errors.push(m.text().slice(0,220))});
    await p.addInitScript(()=>{
      let first,done;
      performance.setResourceTimingBufferSize(2500);
      function check(){
        const v=window.preview;
        if(v&&document.getElementById('load').hidden){
          first??=performance.now();
          if(v.walk.aim&&!v.walk.pending){
            done=performance.now();
            window.routeReady={play:Math.round(first),path:Math.round(done-first)};
            return;
          }
        }
        requestAnimationFrame(check);
      }
      requestAnimationFrame(check);
    });
    if(pier)await p.route('**/pathWorker.js',r=>r.abort());
   }});
   try{
    for(let turn=0;turn<3;turn++){
     if(turn)await p.reload({waitUntil:'domcontentloaded',timeout:60000});
     await p.waitForFunction(()=>window.routeReady,null,{timeout:120000});
     const row=await p.evaluate(()=>({...window.routeReady,leg:preview.itinerary.leg.key,
       marks:performance.getEntriesByType('mark').filter(m=>m.name.startsWith('mumu-')).map(m=>[m.name,Math.round(m.startTime)]),
       gl:preview.renderer.getContext().getError(),count:preview.walk.count,requests:performance.getEntriesByType('resource').length}));
     rows.push(row);console.log(turn,row.leg,row.play,row.path,row.gl);
     assert.equal(row.leg,pier?'letter':'ridgeUp');assert.ok(row.count>2);assert.equal(row.gl,0);
     assert.ok(row.path<11000&&row.play<120000);
    }
    if(!pier){
      // Material/link verification only. No solution or victory is injected.
      for(const id of ['water','balance','shadow','sift','fire','strata']){
        await p.evaluate(async id=>{await preview.visit(id)},id);
        await p.waitForFunction(id=>preview.temple?.inside===id&&!preview.flight,id,{timeout:90000});
        await p.waitForTimeout(650);
        await p.screenshot({path:path.join(out,id+'.jpg'),quality:85});
        const code=await p.evaluate(()=>preview.renderer.getContext().getError());
        console.log('gl',id,code);assert.equal(code,0);
        if(id==='sift'){
          // Isolated camera regression at the exact pose recorded while playing.
          await p.evaluate(()=>{
            const t=preview.temple;
            t.actor.setAt(-4.35,-31.95,-1);
            t.actor._camPlaced=false;
          });
          await p.waitForTimeout(900);
          await p.screenshot({path:path.join(out,'furnace.jpg'),quality:90});
          assert.equal(await p.evaluate(()=>preview.temple.room.gates[2].gate.workshop.resetSign.visible),false);
        }
        await p.evaluate(()=>preview.temple.leave());
        await p.waitForFunction(()=>!preview.temple&&!preview.flight&&!preview.film);
      }
    }
   }finally{await p.context().close()}
  }
  assert.deepEqual(errors,[]);assert.ok(visits.length);console.log('PASS',rows.length,'loads and six room entries');
 }finally{
  fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify({rows,errors,warnings,visits},null,2));
  await require('./end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
