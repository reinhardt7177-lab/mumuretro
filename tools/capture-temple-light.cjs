// Diagnostic cameras use the live 2.0 scene and renderer, in an isolated save.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('tmp','courts-'+Date.now());fs.mkdirSync(out);console.log(out);
const rows=[],errors=[];
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});try{
const p=await b.newPage({viewport:{width:864,height:486},serviceWorkers:'block'});p.setDefaultTimeout(120000);
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/error|warning/.test(m.type())&&!/GPU stall|fonts|WebGL warning/.test(m.text())){console.log(m.text().slice(-260));if(m.text().includes('Shader Error'))errors.push(m.text())}});
await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
await p.goto((process.env.AUDIT_URL||'http://127.0.0.1:5512')+'/?chapter=4&audit',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
await p.evaluate(async()=>{window.T=await import('three');preview.visit('shadow')});
await p.waitForFunction(()=>preview.temple?.room);
for(const key of (process.argv.length>2?process.argv.slice(2):['shadow','sift','balance','water','fire','strata'])){
const info=await p.evaluate(async id=>{
const t=preview.temple, r=await t.prepare(id),f=r.final,s=r.shrineSeg;
const z=id==='fire'?-53:id==='water'?s.z0+4:id==='balance'?-59:id==='sift'?f.obstacles[0].z:f.gz,y=id==='fire'?3.2:0;
window.gaze={r,z,y,id};const units=[];r.scene.updateMatrixWorld(true);
r.scene.traverseVisible(o=>{if(!o.isMesh||o.isInstancedMesh)return;const bx=new T.Box3().setFromObject(o,true),v=bx.getCenter(new T.Vector3());if(Math.abs(v.z-z)<4&&Math.abs(v.x)<2&&v.y>y+.1&&v.y<y+15)units.push([o.name,o.parent.name,o.material.name,o.geometry.type,o.material.color?.getHexString(),v.toArray().map(n=>+n.toFixed(2)),bx.getSize(new T.Vector3()).toArray().map(n=>+n.toFixed(2))])});
return {id,z,y,units,seg:r.dungeon.rects.map(({id,x0,x1,z0,z1})=>[id,x0,x1,z0,z1]),art:r.shrineJewels?.loaded,moon:r.moonSanctum?.loaded};
},key);
console.log(key,info.z,info.art,info.moon);rows.push(info);info.shots={};
for (const view of (process.env.TERRAIN==='1'?['valley','range']:['entry','hall','close'])){
const {data,...metrics}=await p.evaluate(view=>{
const {r,id,z,y}=gaze,e=preview.renderer,c=preview.camera.clone(),h=({shadow:3.25,balance:6.7,water:5.2,sift:5.7,fire:5.8,strata:13.5})[id];
const front=view==='entry',hall=view==='hall',a=new T.Vector3(0,y,z+3);
if(view==='valley'||view==='range'){
  // Two elevated inspection views, across the approach and over the court.
  const high=view==='range',side=high?-1:1,mid=z*.49;
  c.position.set(side*(high?20:1.6),high?18:9.2,mid+(high?30:15));
  c.lookAt(high?0:-13,high?1:4,mid-(high?0:4));
  c.fov=high?62:68;
  a.set(0,0,mid);
}else if(front){
const [cy,cz]=id==='fire'?[5,26]:[3.6,12];c.position.set(.3,cy,cz);c.lookAt(0,1,cz-12);c.fov=60;a.set(0,0,cz-4);
}else{
if(id==='shadow')r.final.eyes.restore(1);
c.fov=hall?55:42;c.position.set(hall?-.24*h:.28*h,y+(hall?.95:.81)*h,z+h*(hall?1.88:1.21));c.lookAt(0,y+h*(hall?.38:.55),z);}
c.updateProjectionMatrix();r.dressed.update(a,.016,c);
const q=e.info;q.autoReset=false;q.reset();e.render(r.scene,c);q.autoReset=true;
return {data:e.domElement.toDataURL('image/jpeg',.93),calls:q.render.calls,tris:q.render.triangles}
},view);fs.writeFileSync(path.join(out,key+'-'+view+'.jpg'),Buffer.from(data.split(',')[1],'base64'));info.shots[view]=metrics;
}fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(rows));}
assert.deepEqual(errors,[]);
}finally{await require('./end-play.cjs')(b)}})().catch(e=>{console.error(e);process.exitCode=1})
