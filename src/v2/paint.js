import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const V=(x,y,z)=>new T.Vector3(x,y,z);
export function noise(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
export function texture(name){
 const map=new T.TextureLoader().load(new URL('../../assets/v2/'+name,import.meta.url).href);
 map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
 return map;
}
// The primitive buffers never change. Each batch owns its instance data and
// material, while all scenery on both banks shares the same ten shapes.
const shapes={
  box:new T.BoxGeometry(),round:new T.SphereGeometry(.5,12,8),
  pole:new T.CylinderGeometry(.5,.5,1,10),
  taper:new T.CylinderGeometry(.36,.5,1,8),blade:new T.ConeGeometry(.5,1,3,1,true),cone:new T.ConeGeometry(.5,1,7),
  bud:new T.IcosahedronGeometry(.5),rock:new T.DodecahedronGeometry(.5),crown:new T.IcosahedronGeometry(.5,1),
  peak:new T.CylinderGeometry(.18,.55,1,7)
};
export function palette(parent){
 const sets=new Map(),dummy=new T.Object3D(),up=V(0,1,0);
 const mat=new T.MeshLambertMaterial();
 function put(key,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   if(!sets.has(key))sets.set(key,[]);
   const group=sets.get(key);
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
   if(rx?.isQuaternion)dummy.quaternion.copy(rx);else dummy.rotation.set(rx,ry,rz);
   dummy.updateMatrix();
   group.push([dummy.matrix.clone(),new T.Color(c)]);
 }
 function beam(c,p,q,w,d=w,key='box'){
   const delta=q.clone().sub(p),len=delta.length(),mid=p.clone().lerp(q,.5);
   put(key,c,mid.x,mid.y,mid.z,w,len,d,new T.Quaternion().setFromUnitVectors(up,delta.normalize()));
 }
 function finish(shadow=true){
   for(const [key,items] of sets){
     const m=new T.InstancedMesh(shapes[key],mat,items.length);
     items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)});
     m.receiveShadow=true;m.castShadow=shadow;parent.add(m);
   }
   sets.clear();
 }
 // Small, fixed landmarks use one draw per building. Keep the usual
 // instancing for dense vegetation and anything with moving parts.
 function finishLandmark(){
   const pieces=[];
   for(const [key,items] of sets){
     const base=shapes[key];
     for(const [matrix,color] of items){
       const part=base.index?base.toNonIndexed():base.clone();
       part.deleteAttribute('uv');
       part.applyMatrix4(matrix);
       const colors=new Float32Array(part.attributes.position.count*3);
       for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
       part.setAttribute('color',new T.BufferAttribute(colors,3));
       pieces.push(part);
     }
   }
   mat.vertexColors=true;
   const mesh=new T.Mesh(mergeGeometries(pieces),mat);
   mesh.castShadow=mesh.receiveShadow=true;
   parent.add(mesh);
   sets.clear();
 }
 return {put,beam,finish,finishLandmark};
}
export function panel(parent,points,c){
 const geo=new T.BufferGeometry().setFromPoints(points);
 geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color:c,side:T.DoubleSide}));
 mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
export function pennant(parent,x,y,z,w=2.5,color=0xffa213){
 const geo=new T.PlaneGeometry(w,w*.33,12,3);
 geo.translate(w/2,-w*.16,0);
 const p=geo.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)*(1-p.getX(i)/w*.82));
 const mat=new T.MeshLambertMaterial({color,side:T.DoubleSide,emissive:0x5c2103});
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);
 return t=>{
   for(let i=0;i<p.count;i++){
    const u=p.getX(i)/w;
    p.setZ(i,w*u*(.17+Math.sin(10*u-t*5+y)*.113));
   }
   p.needsUpdate=true;
 };
}
