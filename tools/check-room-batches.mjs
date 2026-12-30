import assert from 'node:assert/strict';
import * as T from '../vendor/three/build/three.module.js';
import {roomBatches} from '../src/v2/roomBatches.js';

const scene=new T.Scene(),material=new T.MeshLambertMaterial(),parent=new T.Group();
scene.add(parent);parent.rotation.z=.4;
const originals=[];
for(let i=0;i<6;i++){
 const o=new T.Mesh(new T.BoxGeometry(1+i/3,2,1),material);
 o.position.set(i*.5,0,-6);o.castShadow=true;o.receiveShadow=true;
 originals.push(o);parent.add(o);
}
const witness=originals[5],moved=originals[4];
witness.geometry.setDrawRange(0,0);
moved.geometry.translate(0,.2,0);
const camera=new T.PerspectiveCamera(80,1,.1,100);
const batches=roomBatches(scene);
function frame(){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 batches.begin(camera);
 return scene.children.filter(m=>m.isInstancedMesh&&m.visible);
}
const [draw]=frame();
assert.ok(draw?.castShadow&&draw.receiveShadow);
assert.equal(draw.count,4);
assert.ok(originals.slice(0,4).every(m=>m.layers.mask===0&&m.visible));
assert.ok(moved.layers.mask===1&&!witness.layers.mask);
function samePoint(i,source){
 const matrix=new T.Matrix4();
 draw.getMatrixAt(i,matrix);
 for(let p=0;p<24;p++){
   const a=new T.Vector3().fromBufferAttribute(draw.geometry.attributes.position,p).applyMatrix4(matrix).applyMatrix4(draw.matrixWorld);
   const b=new T.Vector3().fromBufferAttribute(source.geometry.attributes.position,p).applyMatrix4(source.matrixWorld);
   assert.ok(a.distanceTo(b)<1e-5,'scaled box and shadow must coincide with original');
 }
}
samePoint(2,originals[2]);batches.end();
assert.ok(originals.every(m=>m.layers.mask===1));
assert.equal(draw.visible,false);
witness.geometry.setDrawRange(0,Infinity);
originals[0].visible=false;originals[1].rotation.y=.23;
originals[2].material=material.clone();
frame();
assert.equal(draw.count,2);samePoint(0,originals[1]);
assert.ok(originals[2].layers.mask===1&&witness.layers.mask===1);
batches.end();
originals[0].visible=true;originals[2].material=material;
parent.visible=false;assert.deepEqual(frame(),[]);batches.end();
parent.visible=true;originals[0].removeFromParent();originals[1].scale.x=-1;
frame();assert.equal(draw.count,2);assert.ok(originals[1].layers.mask===1);batches.end();
originals[2].layers.disable(0);frame();batches.end();
assert.equal(originals[2].layers.mask,0);
assert.equal(originals[3].layers.mask,1);
assert.equal(witness.geometry.drawRange.count,Infinity);
const cuts=new T.Scene(),shared=new T.IcosahedronGeometry(.2),clones=[];
for(let i=0;i<8;i++){
 const o=new T.Mesh(shared,material);o.position.set(i*2,0,-5);
 cuts.add(o);clones.push(o);
}
const same=roomBatches(cuts);cuts.updateMatrixWorld(true);
same.begin(camera);
const group=cuts.children.find(m=>m.isInstancedMesh);
assert.ok(group.visible&&group.count>=2&&group.count<8);
same.end();
material.transparent=true;same.begin(camera);
assert.ok(!group.visible&&clones.every(m=>m.layers.mask===1));
same.end();
console.log('PASS | shrine render batches, restored layers, shared changes, doors, transforms, shadows and frustum');
