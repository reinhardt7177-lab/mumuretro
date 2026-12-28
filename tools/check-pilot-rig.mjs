// Contract for the animated WebGL player. No Blender, driver or GPU required.
import assert from 'node:assert/strict';
import {readGlb,channel} from './pack-navigator.mjs';
const root='assets/characters/sky-navigator/';
const v3=readGlb(root+'navigator-v03.glb');
const hero=readGlb(process.argv[2]??root+'navigator-v04.glb');
const {json:g}=hero;
function primitive(src,name){
 const node=src.json.nodes.find(n=>n.name===name);
 assert.ok(node&&node.skin!=null,name+' is not skinned');
 const m=src.json.meshes[node.mesh];assert.equal(m.primitives.length,1);
 return m.primitives[0];
}
function joints(src){
 const {json:j}=src;
 assert.equal(j.skins.length,1);
 const skin=j.skins[0];
 return skin.joints.map(id=>j.nodes[id].name);
}
assert.deepEqual(joints(hero),joints(v3),'joint order changed');
function near(a,b,eps,key){
 assert.equal(a.length,b.length,key);
 let max=0;
 for(let i=0;i<a.length;++i)max=Math.max(max,Math.abs(a[i]-b[i]));
 assert.ok(max<=eps,key+' moved '+max);
}
for(const name of joints(v3)){
 const a=v3.json.nodes.find(n=>n.name===name),b=g.nodes.find(n=>n.name===name);
 for(const k of ['rotation','scale','translation','matrix'])near(a[k]??[],b[k]??[],2e-5,name+'.'+k);
}
near(channel(hero,g.skins[0].inverseBindMatrices),channel(v3,v3.json.skins[0].inverseBindMatrices),.0001,'rest pose');
// The original wrist loops and every triangle that can be detached by
// gloves() must be identical even after replacing the coat and boots.
function handTriangles(asset){
 const part=primitive(asset,'Navigator body');
 const [xyz,j,w]=['POSITION','JOINTS_0','WEIGHTS_0'].map(k=>channel(asset,part.attributes[k]));
 const indices=channel(asset,part.indices),bones=joints(asset);
 const hand=new Set([bones.indexOf('LeftHand'),bones.indexOf('RightHand')]);
 const relevant=[],row=[];
 for(let i=0;i<xyz.length/3;i++){
   const joint=[];
   for(let k=i*4;k<i*4+4;k++)if(w[k]>.0001){
     joint.push(j[k]+'@'+Math.round(1e5*w[k]));
     if(hand.has(j[k])&&w[k]>.5)relevant[i]=true;
   }
   row.push(Array.from(xyz.subarray(i*3,i*3+3),x=>Math.round(1e5*x)).join(',')+'|'+joint.sort().join(','));
 }
 const triangles=[];
 for(let i=0;i<indices.length;i+=3){
   let [a,b,c]=indices.subarray(i,i+3);
   if(!(relevant[a]||relevant[b]||relevant[c]))continue;
   const points=[row[a],row[b],row[c]];
   const first=points.indexOf([...points].sort()[0]);
   triangles.push([...points.slice(first),...points.slice(0,first)].join('/'));
 }
 assert.ok(triangles.length>100);
 return triangles.sort();
}
const original=handTriangles(v3),live=handTriangles(hero);
assert.equal(original.length,live.length);
assert.equal(original.findIndex((p,i)=>live[i]!==p),-1,'wrist vertex, weight or triangle changed');
const keys={MarinerLids:['Blink'],MarinerHair:['Drift'],MarinerFace:['Smile','Engage'],MarinerEyes:['Glance']};
const suit=['MarinerUniform','MarinerCuffs','MarinerScarf','MarinerBrass','MarinerForearms'];
const names=['Navigator body','Navigator parts',...Object.keys(keys),'MarinerCap','MarinerPeak','MarinerHardware',...suit];
let tris=0,verts=0;
const shapes={};
for(const name of names){
 const part=primitive(hero,name);
 const attr=part.attributes,pts=channel(hero,attr.POSITION),ids=channel(hero,attr.JOINTS_0),values=channel(hero,attr.WEIGHTS_0);
 const weights=values instanceof Uint8Array?255:1;
 const count=pts.length/3;
 assert.ok(pts.every(Number.isFinite)&&channel(hero,attr.NORMAL).every(Number.isFinite),name);
 const indices=channel(hero,part.indices);
 assert.ok(indices.every(i=>i<count),name+' index overflow');
 if(['MarinerHair','MarinerFace','MarinerPeak','MarinerCap','MarinerHardware'].includes(name)){
   // UV seams can split a single point into multiple exported vertices.
   // Detect coincident triangles by their positions, regardless of winding.
   const marks=Array.from({length:count},(_,i)=>pts.subarray(3*i,3*i+3).join('/'));
   const seen=new Set();
   for(let i=0;i<indices.length;i+=3){
     const corners=[marks[indices[i]],marks[indices[i+1]],marks[indices[i+2]]].sort();
     assert.ok(corners[0]!==corners[1]&&corners[1]!==corners[2],name+' collapsed face '+i/3);
     const key=corners.join('|');
     assert.ok(!seen.has(key),name+' duplicate face '+i/3);
     seen.add(key);
   }
 }
 assert.ok(ids.every(i=>i<24));
 assert.equal(ids.length,4*count);
 assert.equal(values.length,ids.length);
 for(let i=0;i<values.length;i+=4){
   const sum=values[i]+values[i+1]+values[i+2]+values[i+3];
   assert.ok(Math.abs(sum-weights)<.0003,name+' lost skin weights at '+i/4);
   if(name.startsWith('Mariner'))for(let j=i;j<i+4;j++){
     if(!values[j])continue;
     if(suit.includes(name))assert.ok(ids[j]<15||ids[j]>=20&&ids[j]<23,name+' attached to face or hand');
     else assert.ok(ids[j]===17||name==='MarinerFace'&&ids[j]===16,name+' attached to non-head joint');
   }
 }
 if(name==='MarinerForearms'){
   const set=new Set(joints(hero).map((b,i)=>/^(Left|Right)ForeArm$/.test(b)?i:-1));
   const hits=new Map();
   for(let i=0;i<ids.length;i++)if(values[i]){
     assert.ok(set.has(ids[i])&&values[i]===weights,'wrist liner twists with the hand');
     hits.set(ids[i],(hits.get(ids[i])??0)+1);
   }
   assert.equal(hits.size,2,'left or right wrist liner is missing');
   assert.ok(Math.min(...hits.values())>=240);
   assert.equal(channel(hero,attr.COLOR_0).length,4*count);
 }
 if(name==='Navigator parts'){
   const joint=joints(hero).indexOf('Spine02');
   for(let k=0;k<ids.length;k++)if(values[k])assert.equal(ids[k],joint,'chart detached from the back');
   const col=channel(hero,attr.COLOR_0),colors=new Set();
   assert.equal(col.length,4*count);
   for(let i=0;i<col.length;i+=4)colors.add(col.subarray(i,i+3).join('/'));
   assert.ok(colors.size>20,'parchment, straps or seal colour layers missing');
 }
 if(name==='MarinerHardware'){
   const uv=channel(hero,attr.TEXCOORD_0),scale=uv instanceof Uint16Array?65535:1;
   const finish=[0,0,0],ids=channel(hero,part.indices);
   assert.equal(uv.length,2*count);
   for(let i=0;i<count;i++){
     const selector=uv[2*i]/scale,n=Math.round(selector*2);
     assert.ok(n>=0&&n<=2&&Math.abs(n*.5-selector)<.00001,'invalid hardware mask');
     finish[n]++;
   }
   assert.ok(finish.every(n=>n>64),'missing leather, brass or glass');
   for(let i=0;i<ids.length;i+=3){
     const u=uv[2*ids[i]];
     assert.ok(uv[2*ids[i+1]]===u&&uv[2*ids[i+2]]===u,'finish changes inside a triangle');
   }
 }
 if(name==='MarinerUniform'){
   // A closed, planar underside on the mantle stretches across the
   // throat when the shoulders lift independently to hold a weapon.
   const triangles=channel(hero,part.indices);
   for(let i=0;i<triangles.length;i++){
     const a=3*triangles[i],b=3*triangles[i%3===2?i-2:i+1];
     if(Math.min(pts[a+1],pts[b+1])>.97)
       assert.ok(Math.abs(pts[a]-pts[b])<.3,'fabric bridges the shoulders');
   }
   const attachments=new Set(Array.from(ids).filter((_,i)=>values[i]>.12*weights));
   for(const group of ['Hips','Spine','Spine01','Spine02','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftArm','RightArm'])
     assert.ok(attachments.has(joints(hero).indexOf(group)),'missing uniform joint '+group);
 }
 verts+=count;tris+=g.accessors[part.indices].count/3;
 const m=g.meshes[g.nodes.find(o=>o.name===name).mesh];
 if(keys[name]){
   const targets=m.extras?.targetNames;
   assert.deepEqual(targets,keys[name]);
   targets.forEach((k,i)=>{
     const delta=channel(hero,part.targets[i].POSITION);
     assert.equal(delta.length,pts.length);
     let peak=0;
     for(const x of delta)peak=Math.max(peak,Math.abs(x));
     assert.ok(peak>.0004&&peak<.08,k+' shape displacement '+peak);
     shapes[k]=Math.round(peak*10000)/10;
   });
 }
 if(!['Navigator parts','MarinerLids','MarinerHardware','MarinerBrass','MarinerForearms'].includes(name)){
   assert.ok(Number.isInteger(g.materials[part.material]?.pbrMetallicRoughness?.baseColorTexture?.index));
   assert.ok(channel(hero,attr.TEXCOORD_0).every(Number.isFinite));
 }
}
assert.ok(g.images.every(o=>o.bufferView!=null&&!o.uri&&/^image\/(jpeg|png)$/.test(o.mimeType)),'external maps');
assert.equal(g.meshes.length,names.length);
assert.ok(tris<85000,'keep the animated hero within the play budget');
assert.ok(hero.bytes<5*1024*1024,'keep the hero under 5 MiB');
console.log('PASS · 24 joints, identical hands, packed maps and live expression ranges', {tris,verts,bytes:hero.bytes,shapes});
