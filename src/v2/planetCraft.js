import {finishMetal,inlay} from './filigree.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Small, independently loaded collections. A failed request leaves the existing
// scene intact and can be retried when another area uses the same collection.
const sets=new Map();
export function craftLibrary(key){
 if(typeof document==='undefined')return Promise.resolve(null);
 if(!sets.has(key)){
   const job=new GLTFLoader().loadAsync('assets/models/planet-craft/'+key+'.glb').then(({scene})=>{
     const kit=new Map();
     scene.traverse(o=>{if(o.isMesh)kit.set(o.name,o.geometry)});
     return kit;
   }).catch(error=>{
     sets.delete(key);console.warn('소품을 불러오지 못했어요.',key,error);return null;
   });
   sets.set(key,job);
 }
 return sets.get(key);
}
const enamel=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
enamel.onBeforeCompile=finishMetal;
const paper=enamel.clone();
paper.onBeforeCompile=shader=>{
 finishMetal(shader);
 shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=vColor.rgb*(step(.985,vColor.r)+.8*step(.985,min(vColor.g,vColor.b)));
 `);
};
const lit=new Set(['PierLight','Sconce','MoonVotive']);

// A placement is [model, x, y, z, yaw, width, height, depth]. All pivots are
// local to the supplied parent. Moving handles and lids keep their own axes.
export function craftBatch(kit,rows){
 if(!kit||!rows.length||rows.some(([id])=>!kit.has(id)))return null;
 const group=new T.Group(),pose=new T.Object3D(),bins=new Map();
 for(const [id,x=0,y=0,z=0,yaw=0,w=1,h=w,d=w] of rows){
   pose.position.set(x,y,z);pose.rotation.y=yaw;pose.scale.set(w,h,d);pose.updateMatrix();
   if(!bins.has(id))bins.set(id,[]);
   bins.get(id).push(pose.matrix.clone());
 }
 for(const [id,matrices] of bins){
   const mesh=new T.InstancedMesh(kit.get(id),lit.has(id)?paper:enamel,matrices.length);
   mesh.name='Craft/'+id;mesh.receiveShadow=true;
   matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();
   inlay(mesh,id,matrices);
   group.add(mesh);
 }
 return group;
}

// Only replace the shapes belonging to this set. The original, lighter
// silhouette remains available in the distance. Colliders live in game code.
export function installCraft(parent,key,rows,original=[],range=0){
 if(!rows.length)return;
 craftLibrary(key).then(kit=>{
   const detail=craftBatch(kit,rows);
   if(!detail)return;
   if(!range){
     for(const child of original)child.removeFromParent();
     parent.add(detail);return;
   }
   const lod=new T.LOD(),far=new T.Group();
   for(const child of original)far.add(child);
   for(const mesh of detail.children)lod.position.add(mesh.boundingSphere.center);
   lod.position.divideScalar(detail.children.length);
   for(const part of [detail,far])part.position.copy(lod.position).negate();
   lod.addLevel(detail,0);lod.addLevel(far,range,.12);parent.add(lod);
 });
}
