import {finishMetal,inlay} from './filigree.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readModel} from './packedModel.js';

// Small, independently loaded collections. A failed request leaves the existing
// scene intact and can be retried when another area uses the same collection.
const sets=new Map(),counts={coast:19,wild:13,hall:8,voyage:4};
function collection(key,light){
 if(typeof document==='undefined')return Promise.resolve(null);
 const id=light?key+'-light':key;
 if(!sets.has(id)){
   const reserve='assets/v2/reserve/'+key;
   const job=readModel(new GLTFLoader(),light?reserve+'.bin':'assets/models/planet-craft/'+key+'.glb',
       light?null:reserve+'.pack').then(({scene})=>{
     const kit=new Map();
     scene.traverse(o=>{if(o.isMesh&&o.geometry.attributes.color)kit.set(o.name,o.geometry)});
     if(kit.size!==counts[key])throw Error('Incomplete Blender collection '+key);
     return kit;
   }).catch(error=>{
     sets.delete(id);
     if(!light)return collection(key,true);
     console.warn('소품을 불러오지 못했어요.',key,error);return null;
   });
   sets.set(id,job);
 }
 return sets.get(id);
}
export const craftLibrary=key=>collection(key,false);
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

// Keep both distances in the Blender art style. Measure from the nearest
// edge of an instanced group so an outlying lamp never switches up close.
export function installCraft(parent,key,rows,original=[],range=0){
 if(!rows.length)return;
 const silhouettes=range&&original.length?collection(key,true):null;
 craftLibrary(key).then(kit=>{
   const detail=craftBatch(kit,rows);
   if(!detail)return;
   for(const child of original)child.removeFromParent();
   if(!range){parent.add(detail);return}
   const lod=new T.LOD(),far=new T.Group();
   const bounds=new T.Sphere();
   for(const mesh of detail.children)bounds.union(mesh.boundingSphere);
   lod.position.copy(bounds.center);
   for(const part of [detail,far])part.position.copy(lod.position).negate();
   lod.addLevel(detail,0);parent.add(lod);
   const distance=(range+bounds.radius)/.88;
   if(!silhouettes){lod.addLevel(far,distance,.12);return}
   silhouettes.then(reduced=>{
     if(!reduced||reduced===kit)return;
     const shape=craftBatch(reduced,rows);
     if(!shape)return;
     far.add(shape);lod.addLevel(far,distance,.12);
   });
 });
}
