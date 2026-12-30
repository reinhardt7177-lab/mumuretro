// Lens safety between edits. Trace the actual hull and deck fixtures against
// the clock face and the red package, not merely the centre of the screen.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const origin=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(origin,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const folder=path.resolve('reports/2026-12-29/starlit-post','watch-'+Date.now());
fs.mkdirSync(folder);console.log(folder);
const errors=[],report=[];
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
   const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text().slice(0,360))});
   await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.goto(origin+'/?chapter=0&audit',{waitUntil:'domcontentloaded'});
   await p.locator('#signalStart button').click();
   await p.waitForFunction(()=>window.preview?.temple?.film?.id==='wake'&&preview.temple.film.t>4.44);
   const result=await p.evaluate(async quick=>{
     const T=await import('three'),{renderer:r,camera:c,temple:t}=preview,s=t.scene;
     const caseRoot=s.getObjectByName('소포'),dial=s.getObjectByName('별고리 시계'),v=new T.Vector3(),ray=new T.Raycaster();
     if(!dial||!caseRoot||!dial.getObjectByName('TomorrowHand'))throw Error('props have not reached the deck');
     const dimensions=r.getSize(new T.Vector2()),a=c.aspect,film={...t.film},mode=r.getPixelRatio();
     const blockers=[];
     function belongs(o,root){for(let q=o;q;q=q.parent)if(q===root)return true;return false}
     s.traverse(o=>{
       if(o.isMesh&&!o.isInstancedMesh&&o.material.visible!==false&&!o.material.transparent&&o.material.side!==T.BackSide)blockers.push(o);
     });
     const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
     const rows=[];
     const deck=[[1280,720],[390,844],[768,1024],[844,390],[1024,768]];
     try{
       r.setPixelRatio(1);
       for(const [w,h] of deck.slice(0,quick?2:5)){
         r.setSize(w,h,false);c.aspect=w/h;c.updateProjectionMatrix();
         // Reset the winch after the preceding lens has delivered the parcel.
         t.film.id='haul';t.film.t=0;t.step(0,{x:0,y:0});
         for(const [id,moments] of [['wake',[4.45,4.9,5.7,6.55,6.98,7.01,7.44,8.08,8.61,9.56]],['haul',Array.from({length:21},(_,i)=>i/10)]]){
           for(const m of moments){
             t.film.id=id;t.film.t=m;t.step(0,{x:0,y:0});
             const watch=id==='wake'&&m>=7,root=watch?dial:caseRoot;
             s.updateMatrixWorld(true);c.updateMatrixWorld(true);
             const hits=[],active=blockers.filter(o=>visible(o)&&!belongs(o,root));
             let overflow=0;
             for(let i=0;i<=8;i++){
               const angle=i*Math.PI/4,k=i===8?0:1;
               v.set(.418*k*Math.cos(angle),(watch?0:.27)+(watch?.417:.165)*k*Math.sin(angle),watch?.194:.27);
               root.localToWorld(v);v.project(c);
               if(Math.max(Math.abs(v.x),Math.abs(v.y))>.97)overflow++;
               ray.setFromCamera(v,c);ray.far=c.position.distanceTo(v.unproject(c))-.028;
               const hit=ray.intersectObjects(active,false)[0];
               if(hit)hits.push([i,hit.object.name||hit.object.parent?.name||hit.object.id,...hit.point.toArray().map(x=>+x.toFixed(2))]);
             }
             const row={w,id,m,overflow,hits};
             if([1280,390].includes(w)&&(id==='wake'?[5.7,7.01,8.61,9.56]:[0,.4,.7,.8,.9,1.2,1.4,1.7,2]).includes(m)){
               r.render(s,c);row.image=r.domElement.toDataURL('image/jpeg',.85).split(',')[1];
             }
             rows.push(row);
           }
         }
       }
     }finally{
       r.setPixelRatio(mode);r.setSize(dimensions.x,dimensions.y,false);c.aspect=a;c.updateProjectionMatrix();Object.assign(t.film,film);
     }
     return rows;
   },!!process.env.QUICK);
   for(const row of result){
     if(row.image)fs.writeFileSync(path.join(folder,[row.id,row.w,row.m].join('-')+'.jpg'),Buffer.from(row.image,'base64'));
     delete row.image;
     if((row.hits.length||row.overflow)&&[1280,390].includes(row.w))console.log(row.w,row.id,row.m,'outside',row.overflow,'blocked',row.hits.length,row.hits[0]);
     report.push(row);
   }
   assert.deepEqual(errors,[]);
   const bad=report.filter(row=>row.hits.length||row.overflow);
   assert.equal(bad.length,0,'Occluded closeups');
   console.log('PASS',report.length,'positions including the four corners and centre');
 }finally{
   fs.writeFileSync(path.join(folder,'visibility.json'),JSON.stringify({report,errors},null,2));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
