// Capture four independent, editable poses from the journal. Use the original
// rig's inverse bind transforms, including its centimetre-to-metre root scale.
// node tools/export-pilot-poses.mjs <pilot.glb> <armory.glb> <out.json>
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {T,studio} from './pilot-lab.mjs';

assert.ok(process.argv[4]?.endsWith('.json'),'Please give two GLBs and a new JSON output path');
const {actor,controls,render,display}=studio();
const {book,scope}=controls;
const matrix=(o)=>o.matrixWorld.toArray();
const v=()=>new T.Vector3();
const coords=a=>Array.from({length:a.count},(_,i)=>v().fromBufferAttribute(a,i).toArray());
const elements=new Map();
const frames=[],parts=[];
const modes=['Travel','Tide sabre','Flare pistol','Star bloom'];
const objects=['Right','Left'].map(side=>actor.getObjectByName('Navigator glove '+side));
const {gun,blade,flower}=display.held;
const geometryKeys=new Map();
function add(o,group){
 const {position,color}=o.geometry.attributes;
 let id=elements.get(o);
 if(id===undefined){
   id=elements.size;
   elements.set(o,id);
   const index=o.geometry.index;
   const triangles=index?Array.from(index.array):Array.from({length:position.count},(_,i)=>i);
   const part={group,name:o.name||group,triangles,points:coords(position)};
   if(color){
     part.colors=coords(color);
     if(color.itemSize===4)part.finish=Array.from({length:color.count},(_,i)=>color.getW(i));
   }else part.color=o.material.color.toArray();
   const {normal,uv}=o.geometry.attributes;
   if(group==='Silk')part.uv=Array.from({length:uv.count},(_,i)=>[uv.getX(i),uv.getY(i)]);
   if(normal&&group!=='Gloves'&&group!=='Silk')part.normals=coords(normal);
   parts.push(part);
   geometryKeys.set(o,triangles.length);
 }
 assert.equal(parts[id].points.length,position.count);
 assert.equal(geometryKeys.get(o),o.geometry.index?.count??position.count);
 const state={id,world:matrix(o)};
 if(group==='Gloves')state.points=coords(position);
 return state;
}
for(let i=0;i<4;i++){
 render(i,0,true);
 const frame={name:modes[i],angle:display.angle,props:[],weights:{},reference:[],joints:{}};
 const skin=actor.getObjectByName('MarinerFace').skeleton;
 assert.equal(skin.bones.length,24);
 for(const [j,bone]of skin.bones.entries()){
   const rest=skin.boneInverses[j].clone().invert();
   frame.joints[bone.name]={posed:matrix(bone),rest:rest.toArray()};
 }
 actor.traverseVisible(o=>{
   if(!o.isSkinnedMesh)return;
   if(o.morphTargetDictionary){
     for(const [name,k]of Object.entries(o.morphTargetDictionary)){
       frame.weights[name]=o.morphTargetInfluences[k];
     }
   }
   if(!/^Mariner(Face|Hardware|Scarf|Forearms|Uniform|Cap|Hair|Peak)$/.test(o.name))return;
   // Witness points verify the complete pose across both coordinate systems.
   const a=o.geometry.attributes.position;
   for(let k=0;k<a.count;k+=Math.ceil(a.count/21)){
     const binding=v().fromBufferAttribute(a,k);
     const dest=o.getVertexPosition(k,v()).applyMatrix4(o.matrixWorld);
     frame.reference.push([o.name,...binding.toArray(),...dest.toArray()]);
   }
 });
 for(const [root,group]of [[book.parent,'Travel kit'],[scope.parent,'Travel kit'],
   [actor.getObjectByName('Cape clasp'),'Silk'],...objects.map(o=>[o,'Gloves']),[blade,'Sabre'],[gun,'Pistol'],[flower,'Bloom']]){
   root.traverseVisible(o=>{if(o.isMesh)frame.props.push(add(o,group))});
 }
 frames.push(frame);
}
assert.ok(frames[0].weights.Smile>.8&&frames.slice(1).every(f=>f.weights.Engage>.55),'face needs a v04 rig');
const hero=actor.getObjectByName('Navigator_body');
assert.ok(!hero.visible&&actor.getObjectByName('MarinerForearms')?.visible,'fitted sleeves missing');
const result={frames,parts,handBase:0};
const data=JSON.stringify(result,(_,x)=>typeof x==='number'?+x.toFixed(8):x);
writeFileSync(process.argv[4],data,{flag:'wx'});
console.log('Four poses · '+data.length+' chars, '+parts.length+' parts, '+'fitted forearms');
console.log(frames.map(f=>[f.name,f.props.length,f.reference.length,f.weights]));
