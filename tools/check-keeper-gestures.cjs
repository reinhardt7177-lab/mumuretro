// Pose, joint and lens audit for all six enamel figures. Driven by the actual
// combat state machine. No production save, no analytics or WebGL mocks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(base,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const out=path.resolve('reports/2026-12-30/free-court','gestures-'+Date.now());
fs.mkdirSync(out,{recursive:true});console.log(out);
const errors=[],report=[];
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
   p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text().slice(0,420))});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.addInitScript({path:require.resolve('./arena-pilot.cjs')});
   await p.goto(base+'/?chapter=4&audit',{waitUntil:'domcontentloaded'});
   const coast=()=>p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.temple&&!preview.flight&&!preview.film);
   const ids=['balance','shadow','sift','water','fire','strata'];
   const only=process.argv.slice(2);
   for(const id of ids.filter(id=>!only.length||only.includes(id))){
     await coast();await p.evaluate(id=>preview.visit(id),id);
     await p.waitForFunction(id=>preview.temple?.inside===id&&!preview.flight,id);
     for(const [w,h] of [[1280,720],[390,844],[1024,768],[768,1024],[844,390]]){
       await p.setViewportSize({width:w,height:h});
       await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&Math.abs(preview.camera.aspect-w/h)<.0001,[w,h],{timeout:8000});
       const result=await p.evaluate(async width=>{
         const T=await import('three');
         const {temple:t,camera:c,renderer:r}=preview;
         if(!t.challenge())throw Error('Cannot start practice');
         let subject;
         const scene=t.scene;
         scene.traverse(o=>{if(o.material?.uniforms?.jointWorld)subject=o});
         if(!subject)throw Error('Missing articulated enamel');
         const {position:p,castJoint:j}=subject.geometry.attributes;
         const joints=subject.material.uniforms.jointWorld.value;
         const rows=[],point=new T.Vector3(),still=new T.Vector3(),lens=new T.Matrix4(),box=new T.Box3();
         const initial=joints.map(m=>m.clone());
         function sample(key){
           r.render(scene,c);
           lens.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).multiply(subject.matrixWorld);
           box.makeEmpty();let travel=0;
           for(let i=0;i<p.count;i++){
             const pin=j.getX(i);
             still.fromBufferAttribute(p,i);point.copy(still);
             point.applyMatrix4(joints[pin]);still.applyMatrix4(initial[pin]);
             travel=Math.max(travel,still.distanceToSquared(point));
             box.expandByPoint(point.applyMatrix4(lens));
           }
           const row={key,left:+box.min.x.toFixed(3),right:+box.max.x.toFixed(3),
             foot:+box.min.y.toFixed(3),head:+box.max.y.toFixed(3),travel:+Math.sqrt(travel).toFixed(3),calls:r.info.render.calls};
           if(width===1280||width===390&&['gather','answer'].includes(key)||width===844&&key==='cast')
             row.data=r.domElement.toDataURL('image/jpeg',.9).split(',')[1];
           rows.push(row);
         }
         sample('listen');
         for(let i=0;i<3950&&t.battle;i++){
           const s=t.battle,u=1-s.left/s.span;
           if(s.phase==='warn'&&s.hits===0&&s.turn===0){
             if(u>=.71&&rows.length===1)sample('gather');
             if(u>=.98&&rows.length===2)sample('cast');
           }
           if(s.phase==='strike'&&s.hits===1&&s.landed&&u>=.67&&rows.length===3)sample('recoil');
           if(s.phase==='free'&&u>=.81&&rows.length===4)sample('answer');
           t.step(1/60,window.arenaPilot(s));
         }
         return {rows,vertices:p.count,joints:joints.length,ended:!t.battle,earned:t.cleared};
       },w);
       for(const row of result.rows){
         if(row.data)fs.writeFileSync(path.join(out,id+'-'+w+'-'+row.key+'.jpg'),Buffer.from(row.data,'base64'));
         delete row.data;
       }
       report.push({id,w,h,...result});
       assert.equal(result.ended,true);assert.equal(result.earned,false);
     }
     await p.setViewportSize({width:1280,height:720});
     await p.evaluate(()=>preview.temple.leave());
     const rows=report.filter(m=>m.id===id).flatMap(m=>m.rows);
     console.log(id,'poses',rows.length,'head max',Math.max(...rows.map(x=>x.head)),'travel',Math.max(...rows.map(x=>x.travel)));
   }
   for(const {id,w,rows} of report){
     assert.deepEqual(rows.map(x=>x.key),['listen','gather','cast','recoil','answer']);
     assert.ok(rows.every(x=>x.left>-1&&x.right<1&&x.foot>-1&&x.head<1),id+' '+w+' clipped');
     assert.ok(rows.slice(1).every(x=>x.travel>.01),id+' '+w+' stuck articulation');
     const size=r=>r.head-r.foot;
     assert.ok(size(rows.at(-1))>size(rows[0])*1.25,id+' '+w+' farewell gesture is too small');
   }
   assert.deepEqual(errors,[]);
 }finally{
   fs.writeFileSync(path.join(out,'gestures.json'),JSON.stringify({report,errors},null,2));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
