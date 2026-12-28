// Exercise the 2.0 shadow answer against the rendered owl, not the previous proxies.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('tmp','optic-'+Date.now());fs.mkdirSync(out);console.log(out);
const rows=[],errors=[];
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});try{
const p=await b.newPage({viewport:{width:864,height:486},serviceWorkers:'block'});p.setDefaultTimeout(120000);
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/error|warning/.test(m.type())&&!/GPU stall|fonts|WebGL warning/.test(m.text())){console.log(m.text().slice(-260));if(m.text().includes('Shader Error'))errors.push(m.text())}});
await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
await p.goto((process.env.AUDIT_URL||'http://127.0.0.1:5512')+'/?chapter=4&audit',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
await p.evaluate(async()=>{window.T=await import('three');preview.visit('shadow')});
await p.waitForFunction(()=>preview.temple?.room);
const report=await p.evaluate(()=>{
 const {room}=preview.temple,{final:g,sanctum:s}=room;
 if(!room.shrineJewels?.loaded||s.statue.name!=='Keeper'||s.statue.userData.outlines?.targets?.length!==24)throw Error('No sculpted keeper');
 const meshes=s.casterMeshes.slice(),parts=s.parts.slice(),ray=new T.Raycaster(),down=new T.Raycaster();
 const old={...g.answer},save=g.progressCodec.capture();
 const report={pieces:parts.length,poses:0,rays:0,edges:0,shape:0,contour:0,mark:0};
 down.far=.2;
 function floorHit(m,x,z){
   down.set(new T.Vector3(x,.12,z),new T.Vector3(0,-1,0));
   return down.intersectObject(m,false).length>0;
 }
 try{
   for(let a=0;a<8;a++)for(let h=0;h<3;h++){
     g.ai=g.answer.a=a;g.hi=g.answer.h=h;
     s.replaceOptics(s.statue,parts,meshes);room.scene.updateMatrixWorld(true);
     if(!g.solved||s.targetEdges.length<6)throw Error('Unsolvable projection');
     const lamp=g.lampBall.getWorldPosition(new T.Vector3());
     if(g.lampBall.parent.getObjectByName('Cage').getWorldPosition(new T.Vector3()).distanceTo(lamp)>.001)throw Error('Lamp frame slipped');
     for(let x=-10.15;x<10.2;x+=.71)for(let z=g.gz-7.15;z<g.gz+7.2;z+=.71){
       const d=new T.Vector3(x,0,z).sub(lamp);
       ray.far=d.length();ray.set(lamp,d.normalize());
       const blocked=ray.intersectObjects(meshes,false).length>0;
       if(blocked!==floorHit(g.shadow,x,z))report.shape++;
       report.rays++;
     }
     for(const [p,q] of s.targetEdges){
       const dx=q.x-p.x,dz=q.z-p.z,k=.00005/Math.hypot(dx,dz),x=(p.x+q.x)/2,z=(p.z+q.z)/2;
       if(!floorHit(g.shadow,x-dz*k,z+dx*k)||floorHit(g.shadow,x+dz*k,z-dx*k))report.contour++;
       if(!floorHit(g.mark,x,z))report.mark++;
       report.edges++;
     }
     report.poses++;
   }
   g.eyes.restore(.51);
   const partial=g.progressCodec.capture();
   g.eyes.reset();g.progressCodec.restore(partial);
   if(!g.progressCodec.valid(partial)||g.eyes.awake!==.51)throw Error('Restore');
 }finally{
   Object.assign(g.answer,old);s.replaceOptics(s.statue,parts,meshes);g.progressCodec.restore(save);
 }
 return report;
});
fs.writeFileSync(path.join(out,'optics.json'),JSON.stringify(report));
console.log(report);
assert.equal(report.poses,24);assert.equal(report.shape+report.contour+report.mark,0);
assert.deepEqual(errors,[]);
}finally{await require('./end-play.cjs')(b)}})().catch(e=>{console.error(e);process.exitCode=1})
