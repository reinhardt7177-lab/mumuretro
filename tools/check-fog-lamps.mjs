import fs from 'node:fs';
import assert from 'node:assert/strict';

const file=fs.readFileSync('assets/models/fog-harbor/reed.glb');
assert.equal(file.toString('ascii',0,4),'glTF');
assert.equal(file.readUInt32LE(8),file.length);
assert.ok(file.length<225*1024);
const end=20+file.readUInt32LE(12),glb=JSON.parse(file.subarray(20,end));
assert.deepEqual(glb.extensionsRequired,['KHR_mesh_quantization']);
assert.equal(glb.buffers.length,1);
assert.equal(glb.buffers[0].byteLength,file.length-end-8);
assert.ok(!glb.buffers[0].uri&&!glb.images);
for(const id of ['ReedLantern','PaperFerry']){
 for(const suffix of ['', 'Far']){
   const node=glb.nodes.find(n=>n.name===id+suffix);
   assert.ok(node&&!node.translation&&!node.scale&&!node.rotation&&!node.matrix);
   const primitives=glb.meshes[node.mesh].primitives;
   assert.equal(primitives.length,1);
   const [{indices,attributes}]=primitives;
   const tris=glb.accessors[indices].count/3;
   assert.ok(suffix?tris>100&&tris<260:tris>2000&&tris<2800);
   const {POSITION,NORMAL,COLOR_0}=attributes;
   const [position,normal,color]=[POSITION,NORMAL,COLOR_0].map(i=>glb.accessors[i]);
   assert.equal(position.componentType,5126);
   assert.ok(position.min[1]<-.08&&position.max[1]>.76&&position.max[1]<1.2);
   assert.equal(normal.count,position.count);
   assert.equal(color.count,position.count);
   assert.ok(normal.normalized&&normal.componentType===5120);
   assert.ok(color.normalized&&color.componentType===5121&&color.type==='VEC4');
   const base=end+8+glb.bufferViews[color.bufferView].byteOffset;
   let panes=0;
   for(let i=0;i<color.count;i++)if(file[base+4*i]===255)panes++;
   assert.ok(panes>10&&panes<color.count/2);
   console.log(node.name,tris,'triangles');
 }
}
console.log('PASS packed harbor lights and distance models');
