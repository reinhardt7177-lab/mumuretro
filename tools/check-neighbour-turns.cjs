// Isolated neutral stage. Import the same actors, joints, geometry, expression,
// shadow / colour settings and tools that the player sees in the harbour.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(root,/^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const imports=fs.readFileSync('index.html','utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0];
const out=path.resolve('reports/2026-12-29/starlit-post','cast-'+Date.now());
fs.mkdirSync(out);console.log(out);
const ids={yeoul:'여울',captain:'모래 선장',baker:'소담',fisher:'잔물',porter:'토리',keeper:'흰솔'};
const angles=[0,-45,45,-75,75,-90,90,135,180];
async function setup(names){
 const [T,{postKit},{crew},{residents},{residentDetail}]=await Promise.all([
  import('three'),import('/src/v2/postalArt.js'),import('/src/v2/crew.js'),import('/src/v2/residents.js'),import('/src/v2/model.js')
 ]);
 const [faces,clothes]=await Promise.all([postKit('neighbours'),postKit('tailoring')]);
 const kit=new Map([...faces,...clothes]);
 const canvas=document.createElement('canvas'),w=384,h=480;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(w,h);
 const world=new T.Scene(),studio=new T.Scene();
 studio.background=new T.Color(0xe3dfd4);
 const cam=new T.OrthographicCamera(-.94,.94,1.175,-1.175,.04,15);
 const front=new T.DirectionalLight(0xffeccf,1.9),rim=new T.DirectionalLight(0xffdb9e,1.18);
 const ground=new T.HemisphereLight(0xe2f4ff,0xffd3bb,1.67);
 studio.add(front,rim,ground);
 const plan=new T.Group();world.add(plan);
 const state={replied:true};
 function create(kit){
   const berth=new T.Group(),ice=new T.Group();plan.add(berth,ice);
   const deck=crew(berth,kit),land=residents(berth,ice,kit,state);
   return {deck,land,berth,ice,models:Object.fromEntries(Object.entries(names).map(([id,name])=>[id,(id==='keeper'?ice:berth).getObjectByName(name)]))};
 }
 const orig=create(null),cast=create(kit),size=v=>Math.round(v*1e10)/1e10;
 const lod=residentDetail(plan);
 const inventory=obj=>{
   let triangles=0,draws=0,cpu=0;
   const buffers=new Set();
   obj.traverseVisible(m=>{
     if(!m.isMesh)return;
     draws++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
     for(const a of [m.geometry.index,...Object.values(m.geometry.attributes)])if(a){
       const b=(a.isInterleavedBufferAttribute?a.data.array:a.array).buffer;
       if(!buffers.has(b)){cpu+=b.byteLength;buffers.add(b)}
     }
   });
   return {draws,triangles,cpu};
 };
 const recap={};
 for(const id in names){
   const at=cast.models[id].position;
   cam.position.copy(at);cam.updateMatrixWorld(true);lod(cam);
   const close=inventory(cast.models[id]),old=inventory(orig.models[id]);
   cam.position.x+=90;cam.updateMatrixWorld(true);lod(cam);
   const far=inventory(cast.models[id]);
   cam.position.copy(at);cam.updateMatrixWorld(true);lod(cam);
   recap[id]={close,old,far};
 }
 const sheet=document.createElement('canvas');sheet.width=3*w;sheet.height=3*h;
 const grid=sheet.getContext('2d');
 const round=v=>v.toArray().map(size);
 const joints=(root,head)=>{
   const rows=[];
   root.traverseVisible(o=>{
     if(!o.isMesh||!o.geometry||!o.name)return;
     const m=root.matrixWorld.clone().invert().multiply(o.matrixWorld);
     const worldpos=new T.Vector3(),rot=new T.Quaternion(),s=new T.Vector3();
     m.decompose(worldpos,rot,s);
     const socket=o===head?o.parent.parent:o.parent;
     rows.push({name:o===head?'Face':o.name,position:round(worldpos),rotation:round(rot),scale:round(s),
       pivot:socket===root?[0,0,0]:round(socket.position)});
   });
   return rows;
 };
 window.study=(id,angles)=>{
   const body=cast.models[id],eye=body.getObjectByName('눈빛 · '+id);
   cam.position.copy(body.position);cam.updateMatrixWorld(true);lod(cam);
   const x=body.position.x,z=body.position.z,p={x:x+.1,y:1.5,z:z+1};
   for(let tick=0;tick<72;tick++){
     const t=1.1+(tick-71)/30;
     cast.deck.update(t,p,null,1/30);
     cast.land.update(t,p,'',1/30,cam,0);
   }
   const parent=body.parent,home=body.position.clone(),yaw=body.rotation.y;
   body.rotation.y=0;body.position.set(0,0,0);studio.add(body);
   body.updateMatrixWorld(true);
   const bind={scale:round(body.scale),parts:joints(body,eye)};
   const face=eye.material.map.image.toDataURL('image/png');
   const views=[];
   // Fit feet, crown and sleeves. The long cast of the fishing rod is outside
   // the figure but its wooden reel and the grip must remain visible.
   for(let k=0;k<angles.length;k++){
     const phi=angles[k]*Math.PI/180;
     cam.position.set(4*Math.sin(phi),1.27,4*Math.cos(phi));cam.lookAt(0,1.013,0);
     front.position.set(3*Math.sin(phi-.8),3.2,3*Math.cos(phi-.8));
     rim.position.set(3*Math.sin(phi+2.2),2,3*Math.cos(phi+2.2));
     renderer.render(studio,cam);
     grid.drawImage(canvas,k%3*w,Math.floor(k/3)*h);
     grid.fillStyle='#333d41';grid.font='600 16px system-ui';grid.fillText(angles[k]+'°',k%3*w+12,Math.floor(k/3)*h+25);
     const q=new T.Vector3();
     const record={angle:angles[k],outside:0,xmin:1,xmax:-1,ymin:1,ymax:-1};
     body.traverseVisible(o=>{
       if(!o.isMesh||!o.name||o.name==='KingfisherReel')return;
       const pos=o.geometry.attributes.position;
       for(let j=0;j<pos.count;j++){
         q.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld).project(cam);
         record.xmin=Math.min(q.x,record.xmin);record.xmax=Math.max(q.x,record.xmax);
         record.ymin=Math.min(q.y,record.ymin);record.ymax=Math.max(q.y,record.ymax);
         if(Math.abs(q.x)>1||Math.abs(q.y)>1||Math.abs(q.z)>1)record.outside++;
       }
     });
     views.push(record);
   }
   body.position.copy(home);body.rotation.y=yaw;parent.add(body);
   return {face,bind,views,metrics:recap[id],image:sheet.toDataURL('image/jpeg',.94)};
 };
 const geo=cast.models.yeoul.getObjectByName('눈빛 · yeoul').geometry;
 window.surface={p:Array.from(geo.attributes.position.array),uv:Array.from(geo.attributes.uv.array),
   index:Array.from(geo.index.array)};
 window.finishStage=()=>renderer.dispose();
 return true;
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const errors=[],characters={};
 try{
   const p=await browser.newPage({viewport:{width:1152,height:1440},serviceWorkers:'block'});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(0,200))});
   await p.route(root+'/',r=>r.fulfill({body:'<!doctype html>'+imports,contentType:'text/html'}));
   await p.goto(root+'/');await p.evaluate(setup,ids);
   for(const id of Object.keys(ids)){
     const {image,face,...record}=await p.evaluate(([id,angles])=>study(id,angles),[id,angles]);
     characters[id]=record;
     fs.writeFileSync(path.join(out,id+'.jpg'),Buffer.from(image.split(',')[1],'base64'));
     fs.writeFileSync(path.join(out,id+'.png'),Buffer.from(face.split(',')[1],'base64'));
     const {old,close,far}=record.metrics;
     console.log(id,record.views.reduce((n,v)=>n+v.outside,0),'outside',old.triangles,'to',close.triangles,'far',far.triangles);
   }
   fs.writeFileSync(path.join(out,'face.json'),JSON.stringify(await p.evaluate(()=>window.surface)));
   await p.evaluate(()=>finishStage());
   assert.deepEqual(errors,[]);
   let near=0,baseline=0;
   for(const [id,{metrics:{old,close,far},views,bind}] of Object.entries(characters)){
     near+=close.triangles;baseline+=old.triangles;
     assert.ok(far.triangles<close.triangles*.17,id+' distance');
     assert.equal(views.length,9);
     assert.ok(views.every(v=>!v.outside),id+' clipping');
     for(const key of ['Crown_'+id,'Coat_'+id,'Left_'+id,'Right_'+id,'Face'])
       assert.equal(bind.parts.filter(o=>o.name===key).length,1,id+' '+key);
   }
   console.log('PASS',near,'triangles, procedural fallback',baseline);
 }finally{
   fs.writeFileSync(path.join(out,'recap.json'),JSON.stringify({characters,errors},null,1));
   await require('./end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
