import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {forms} from '../src/v2/purify.js';
import {sites,bellTrail} from '../src/v2/bellTrail.js';

for(const name of ['wind','courts','omens']){
 const file=readFileSync(new URL('../assets/models/sky-current/'+name+'.glb',import.meta.url));
 assert.equal(file.toString('ascii',0,4),'glTF');assert.equal(file.readUInt32LE(8),file.length);
 const gltf=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)));
 for(const id of name==='wind'?['SilkCarp','WindBell']:Object.keys(forms).map(k=>(name==='omens'?'Drop_':'Court_')+k)){
   const node=gltf.nodes.find(m=>m.name===id);
   assert(node,id);
   const mesh=gltf.meshes[node.mesh];
   assert.equal(mesh.primitives.length,1);
   const attrs=mesh.primitives[0].attributes,pos=gltf.accessors[attrs.POSITION];
   for(const key of ['NORMAL','COLOR_0'])assert.equal(gltf.accessors[attrs[key]].count,pos.count);
   assert([...pos.min,...pos.max].every(Number.isFinite));
   assert(pos.count>50&&pos.count<14000);
 }
}

const trail=bellTrail([null,'invalid','grove','grove']);
assert.equal(trail.heard.size,1);
assert.equal(bellTrail('grove').heard.size,0);
for(const site of sites){
 const p={...site,lift:0,kit:true};
 if(!trail.heard.has(site.id)){
   trail.lift(p,true);assert.equal(p.lift,0);
   assert.equal(trail.near(p).at,site);trail.ring(site,true);
 }
 assert(!trail.near(p));
 trail.lift(p,false);assert.equal(p.lift,0);
 p.grounded=true;trail.lift(p,true);assert.equal(p.lift,0);
 p.grounded=false;trail.lift(p,true);assert(p.lift>7);
 p.lift=0;p.y+=14;trail.lift(p,true);assert.equal(p.lift,0);
}
assert(bellTrail([...trail.heard]).full());

console.log('PASS Blender meshes, wind bells, lift and save');
