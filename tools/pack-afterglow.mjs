// node tools/pack-afterglow.mjs [--check]. No Blender dependency for CI.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {gunzipSync,gzipSync} from 'node:zlib';
import {compactPaintedGLB} from './compact-painted-glb.mjs';
import {parts} from '../src/v2/afterglow.js';
import {roomPacks,packName} from '../src/v2/roomPacks.js';
const check=process.argv.includes('--check');
const file=path=>new URL('../'+path,import.meta.url);
let total=0;
const assets=[];
for(const [id,required] of Object.entries(parts)){
 const stem='awaken-'+id,name='shrine-vistas/'+stem;
 const model=file('assets/models/'+name+'.glb'),packed=file('assets/v2/rooms/'+packName(name));
 const glb=check?fs.readFileSync(model):
   compactPaintedGLB(fs.readFileSync(file('tmp/afterglow-raw/'+stem+'.glb')),{keepGlaze:true,grid:4096});
 const bytes=check?fs.readFileSync(packed):gzipSync(glb,{level:8});
 assert.equal(glb.toString('ascii',0,4),'glTF');
 assert.equal(glb.readUInt32LE(8),glb.length);
 assert.ok(gunzipSync(bytes).equals(glb),stem+' stale pack');
 assert.ok(roomPacks.includes(name),stem+' missing from streaming catalog');
 const end=20+glb.readUInt32LE(12);
 const doc=JSON.parse(glb.subarray(20,end));
 const bin=glb.subarray(end+8);
 assert.equal(doc.buffers[0].byteLength,bin.length);
 assert.deepEqual(doc.nodes.map(o=>o.name).sort(),required.map(k=>id+'_'+k).sort());
 let tris=0;
 for(const node of doc.nodes){
   assert.ok(!node.matrix&&!node.rotation&&!node.translation&&!node.scale,node.name+' pivot');
   const mesh=doc.meshes[node.mesh].primitives;
   assert.equal(mesh.length,1);
   const {attributes:a,indices}=mesh[0];
   const pos=doc.accessors[a.POSITION];
   for(const key of ['COLOR_0','NORMAL','TEXCOORD_0'])assert.equal(doc.accessors[a[key]]?.count,pos.count,node.name+': '+key);
   assert.ok([...pos.min,...pos.max].every(n=>Number.isFinite(n)&&Math.abs(n)<17),node.name+' bounds');
   const count=doc.accessors[indices].count/3;
   assert.ok(Number.isInteger(count)&&count>30);
   if(node.name.endsWith('_Courier'))assert.ok(count<3600,node.name+' triangle budget');
   tris+=count;
   const uv=doc.accessors[a.TEXCOORD_0],off=doc.bufferViews[uv.bufferView].byteOffset||0;
   assert.equal(uv.componentType,5126);
   for(let i=0;i<uv.count;i++)assert.ok([0,1,2].includes(bin.readFloatLE(off+i*8)),node.name+' finish');
 }
 console.log(stem,doc.nodes.length,'parts',tris,'triangles',glb.length,'GLB',bytes.length,'compressed');
 assert.ok(tris<36000&&bytes.length<330*1024,stem+' transfer or draw budget');
 total+=bytes.length;
 assets.push({glb,bytes,model,packed});
}
assert.ok(total<1400*1024,'six model packs exceed the full route budget');
if(!check)for(const {glb,bytes,model,packed} of assets){
 fs.writeFileSync(model,glb);fs.writeFileSync(packed,bytes);
}
console.log('Afterglow · six working instruments, paint, mesh names and pivots ·',total,'bytes');
