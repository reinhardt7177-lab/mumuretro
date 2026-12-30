// Check the action on the released geometry, not just Blender's edit scene.
import * as T from '../vendor/three/build/three.module.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {bindMotion,profile} from '../src/v2/enamelMotion.js';
import {forms} from '../src/v2/purify.js';
const all=JSON.parse(fs.readFileSync('assets/models/starlit-post/articulation.json'));
const pose=new T.Vector3(),v=new T.Vector3(),bounds=new T.Box3();
for(const id of Object.keys(forms)){
 const buffer=fs.readFileSync('assets/models/keeper-figures/'+id+'.glb'),json=buffer.readUInt32LE(12);
 const gltf=JSON.parse(buffer.toString('utf8',20,20+json));
 const attr=gltf.accessors[gltf.meshes[0].primitives[0].attributes.POSITION],view=gltf.bufferViews[attr.bufferView];
 const start=28+json+(attr.byteOffset??0)+(view.byteOffset??0);
 const position=new T.BufferAttribute(new Float32Array(buffer.buffer,buffer.byteOffset+start,attr.count*3),3);
 const g=new T.BufferGeometry();g.setAttribute('position',position);
 const state=bindMotion(g,all[id]);
 assert.ok(state&&g.attributes.castJoint.count===attr.count,id);
 const skin=g.attributes.castJoint.array;
 assert.equal(new Set(skin).size,all[id].bones.length);
 const phases=['rest','listen','gather','cast','recoil','answer'];
 let span=0;
 for(const name of phases){
   for(const a of [0,.25,.5,.75,1]){
     state.pose('rest',name,a);
     for(const mat of state.transforms)assert.ok(Math.abs(mat.determinant()-1)<.0001,'hinged enamel cannot stretch');
     bounds.makeEmpty();
     for(let i=0;i<position.count;i++){
       v.fromBufferAttribute(position,i);pose.copy(v).applyMatrix4(state.transforms[skin[i]]);
       if(!a)assert.ok(pose.distanceTo(v)<.00001,'neutral returns to collision geometry');
       if(name==='cast')span=Math.max(span,v.distanceTo(pose));
       bounds.expandByPoint(pose);
     }
     assert.ok(bounds.min.y>-.12&&bounds.max.y<2.17,id+' '+name+' exceeds surveyed platform');
   }
 }
 assert.ok(span>.018&&span<.91,id+' needs a visible cast');
 assert.equal(bindMotion(g,{...all[id],count:3}),null);
 assert.equal(bindMotion(g,{...all[id],crc:1}),null);
 console.log(id,position.count+' vertices',all[id].bones.length+' joints',Math.round(span*100)+' cm at launch');
}
assert.deepEqual(profile({phase:'strike',landed:false},.48,false),['listen','listen',0]);
assert.equal(profile({phase:'strike',landed:true},.51,false)[1],'recoil');
assert.equal(profile({phase:'free'},.83,false)[1],'answer');
assert.deepEqual(profile({phase:'warn'},.8,true),['rest','rest',0]);
console.log('PASS | 6 Blender actions, exact rest poses, rigid pivots, optical geometry unchanged, quiet mode');
