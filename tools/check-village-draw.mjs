// Run in Node with the pinned local Three.js build. Compare the drawn
// stream, including order, normals, linear paint and grain at every level.
// node tools/check-village-draw.mjs <new-record> [reference-record]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {register} from 'node:module';
const vendor=new URL('../vendor/three/',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export const resolve=(s,c,next)=>s==='three'?{url:'${vendor}build/three.module.js',shortCircuit:true}:
 s.startsWith('three/addons/')?{url:'${vendor}examples/jsm/'+s.slice(13),shortCircuit:true}:next(s,c)`));
const T=await import('three'),{buildVillage}=await import('../src/v2/village.js');
function test(){
 const scene=new T.Group(),camera=new T.PerspectiveCamera(58,1.4,.03,500);
 const start=performance.now();
 const v=buildVillage(scene,null);
 const ms=performance.now()-start;
 const report={ms,bytes:0,drawn:{}};
 const geometry=new Set();
 for(const distance of [0,57,121,0]){
   camera.position.set(0,3,distance-5);v.update(10,false,camera);
   scene.traverse(m=>{
     if(!m.isMesh)return;
     const g=m.geometry;
     if(!geometry.has(g)){
       geometry.add(g);
       for(const a of [...Object.values(g.attributes),g.index])if(a)report.bytes+=a.array.byteLength;
     }
     const count=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count);
     assert.equal(count%3,0);assert.ok(count>0,JSON.stringify([m.name,distance,g.attributes.position.count,g.index?.count,g.drawRange]));
     const key=m.name+' '+distance;
     const digest={triangles:count/3};
     for(const name of ['position','normal','plank','color']){
       const a=g.attributes[name];assert.equal(a.itemSize,3);
       const data=new Float32Array(3*count);
       for(let i=0;i<count;i++){
         const k=g.index?g.index.getX(i):i;
         assert(k<a.count);data[3*i]=a.getX(k);data[3*i+1]=a.getY(k);data[3*i+2]=a.getZ(k);
       }
       assert(data.every(Number.isFinite));digest[name]=createHash('sha256').update(data).digest('hex');
     }
     if(report.drawn[key])assert.deepEqual(digest,report.drawn[key]);
     report.drawn[key]=digest;
   });
 }
 report.colliders=v.blocks;
 return report;
}
const report=test();
const roof=[0,57,121].map(k=>report.drawn['기와 골목 '+k].triangles);
assert.ok(roof[0]>roof[1]&&roof[1]>roof[2]&&roof[2]>roof[0]*.4,'distant street lost its facade '+roof);
assert.ok(report.bytes<=8750000,'village geometry budget');
assert.equal(Object.keys(report.drawn).length,12);
console.log('PASS watermill town · deck, tiled houses, belfry, wheel',report.bytes,'bytes · alleys',roof);
if(process.argv[2]){
const times=[report.ms];
for(let i=0;i<3;i++){
 const group=new T.Group(),a=performance.now();buildVillage(group);times.push(performance.now()-a);
}
report.runs=times.map(t=>+t.toFixed(2));
const where='reports/2026-12-29/starlit-post/village-';
const run=process.argv[2];assert.match(run,/^[a-z][a-z0-9_-]*$/);
writeFileSync(where+run+'.json',JSON.stringify(report,null,2),{flag:'wx'});
console.log(run,report.bytes,report.runs,Object.keys(report.drawn).length,'views');
if(process.argv[3]){
 assert.match(process.argv[3],/^[a-z][a-z0-9_-]*$/);
 const ref=JSON.parse(readFileSync(where+process.argv[3]+'.json','utf8'));
 assert.deepEqual(report.colliders,ref.colliders);
 for(const key of Object.keys(ref.drawn)){
   for(const k in ref.drawn[key])assert.equal(report.drawn[key][k],ref.drawn[key][k],key+' '+k);
 }
 assert.deepEqual(report.drawn,ref.drawn);
 console.log('PASS original triangle order, linear colour, normals, grain, position, collisions. From',ref.bytes,'to',report.bytes);
}
}
