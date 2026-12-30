import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {V} from './paint.js';
import {lensDistance} from './coastDetail.js';

// Bake static parts once per joint. Position arguments are in the model's
// original rest pose, so each pivot can move without scaling the other limbs.
const sphere=new T.SphereGeometry(.5,16,12);
// 두건의 2.7cm짜리 점까지 352면짜리 공이라 여울 머리 하나가 5만 면이었다. 작은 것은 성글게 깎는다.
const bead=new T.SphereGeometry(.5,6,4),marble=new T.SphereGeometry(.5,10,8);
const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(.5,.5,1,14);
const up=V(0,1,0);
const cloth=new T.MeshLambertMaterial({vertexColors:true});
const distant=new WeakMap();
const coarseSphere=[...new T.SphereGeometry(.5,8,6).index.array].map(i=>
  2*(Math.floor(i/9)*17+i%9));

// At the far shore one silhouette replaces the detailed hair, facial
// texture, cuffs, and tools. Keep the walking courier's separate legs.
const standins=new WeakMap();
export function atDistance(body,mesh){
 if(!mesh)return;
 const joints=body.children.filter(o=>o.name!=='걸음');
 standins.set(body,{mesh,joints});
 body.add(mesh);mesh.visible=false;
}
export function residentDetail(scene){
 const actors=new Map(),point=V();
 scene.traverse(mesh=>{
   const far=distant.get(mesh),proxy=standins.get(mesh);
   if(!far&&!proxy)return;
   const body=proxy?mesh:mesh.parent.parent;
   if(!actors.has(body))actors.set(body,{body,parts:[],proxy:standins.get(body)});
   if(far)actors.get(body).parts.push({mesh,near:mesh.geometry,far});
 });
 return camera=>{
   const lens=lensDistance(camera);
   for(const {body,parts,proxy} of actors.values()){
     if(!body.parent.visible)continue;
     body.getWorldPosition(point);
     const d2=point.distanceToSquared(camera.position)*lens*lens;
     if(proxy){
       const far=d2>(proxy.mesh.visible?26*26:30*30);
       if(far!==proxy.mesh.visible){
         proxy.mesh.visible=far;
         for(const joint of proxy.joints)joint.visible=!far;
       }
       if(far)continue;
     }
     for(const {mesh,near,far} of parts){
       const limit=mesh.geometry===near?17:14;
       mesh.geometry=d2>limit*limit?far:near;
     }
   }
 };
}

// Keep each character's world-space feet and hand pivots, but taper the
// silhouette and lengthen the legs below the waist to match the navigator.
export function expeditionFit(body,head,adult,tailored=false){
 body.scale.set(adult?.8:.72,adult?1:.965,.82);
 head.scale.set(.62,.64,.61);
 if(tailored)return; // The Blender pieces already follow the fitted proportions.
 const remap=y=>y<.62?y*1.26:y<1.16?y+.1612*(1.16-y)/.54:y;
 for(const part of body.children){
   const mesh=part.children[0];
   if(mesh?.geometry?.userData.rounds){
     const original=mesh.geometry,far=new T.BufferGeometry();
     for(const [key,attr] of Object.entries(original.attributes))far.setAttribute(key,attr);
     const index=[],source=original.index.array;
     let start=0;
     for(const [first,offset] of original.userData.rounds){
       while(start<first)index.push(source[start++]);
       for(const i of coarseSphere)index.push(offset+i);
       start+=sphere.index.count;
     }
     while(start<source.length)index.push(source[start++]);
     far.setIndex(index);
     delete original.userData.rounds;
     distant.set(mesh,far);
   }
   if(part===head||!part.children[0]?.geometry)continue;
   const geometry=part.children[0].geometry,pos=geometry.attributes.position;
   const base=part.position.y,next=remap(base);
   for(let i=0;i<pos.count;i++)pos.setY(i,remap(base+pos.getY(i))-next);
   part.position.y=next;geometry.computeVertexNormals();
 }
}

// Brass star in a dark enamel setting repeated on coats and postal capes.
export function insignia(j,x,y,z,r){
 j.ball(0x75422a,x,y,z,r*2.4,r*2.4,.035);
 j.ball(0xffc457,x,y,z+.017,r*2.14,r*2.14,.032);
 j.ball(0x17384b,x,y,z+.029,r*1.88,r*1.88,.031);
 for(let i=0;i<4;i++)j.box(0xffdb89,x,y,z+.048,r*.144,r*1.58,.009,0,0,i*Math.PI*.25);
 j.box(0x78e7eb,x,y,z+.056,r*.63,r*.63,.014,0,0,.785);
}
export function joint(body,pivot=V(),name=''){
 const group=new T.Group(),parts=[];
 group.position.copy(pivot);group.name=name;body.add(group);
 function cast(base,c,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
   const g=base.clone(),pos=g.attributes.position;
   g.deleteAttribute('uv');
   const rgb=new T.Color(c),tint=[];
   for(let i=0;i<pos.count;i++){
     const shade=.96+.14*Math.max(-.5,Math.min(.5,pos.getY(i)));
     tint.push(rgb.r*shade,rgb.g*shade,rgb.b*shade);
   }
   g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
   g.scale(w,h,d);
   if(rx.isQuaternion)g.applyQuaternion(rx);
   else g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)));
   g.translate(x-pivot.x,y-pivot.y,z-pivot.z);
   if(base===sphere)g.userData.round=true;
   parts.push(g);
 }
 const ball=(c,x=0,y=0,z=0,w=1,h=1,d=1,...turn)=>{const size=Math.max(w,h,d);cast(size<.04?bead:size<.2?marble:sphere,c,x,y,z,w,h,d,...turn)},box=(...args)=>cast(cube,...args),chip=(...args)=>cast(bead,...args);
 function beam(c,a,b,r){
   const delta=b.clone().sub(a),mid=a.clone().lerp(b,.5),len=delta.length();
   cast(rod,c,mid.x,mid.y,mid.z,r,len,r,new T.Quaternion().setFromUnitVectors(up,delta.normalize()));
 }
 function lathe(c,x,z,profile,depth=1,fold=0){
   const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),fold?48:24);
   const pos=geo.attributes.position;
   if(fold)for(let i=0;i<pos.count;i++){
     const a=Math.floor(i/profile.length)*Math.PI/24;
     const f=1+fold*Math.cos(12*a)*(1-i%profile.length/profile.length);
     pos.setX(i,pos.getX(i)*f);pos.setZ(i,pos.getZ(i)*f);
   }
   geo.computeVertexNormals();cast(geo,c,x,0,z,1,1,depth);
 }
 function lock(c,points,width,depth=1){
   const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
   const geo=new T.TubeGeometry(curve,12,1,8,false),pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++){
     const f=Math.floor(i/9)/12,p=curve.getPointAt(f);
     const r=width*(.01+.99*Math.sin((f*.83+.17)*Math.PI)**.61);
     pos.setXYZ(i,p.x+r*(pos.getX(i)-p.x),p.y+r*(pos.getY(i)-p.y),p.z+depth*r*(pos.getZ(i)-p.z));
   }
   geo.computeVertexNormals();cast(geo,c);
 }
 function finish(){
   const mesh=new T.Mesh(mergeGeometries(parts),cloth);
   if(parts.some(g=>g.userData.round)){
     let offset=0,first=0;
     const rounds=[];
     for(const g of parts){
       if(g.userData.round)rounds.push([first,offset]);
       first+=g.index.count;
       offset+=g.attributes.position.count;
     }
     mesh.geometry.userData.rounds=rounds;
   }
   mesh.castShadow=true;group.add(mesh);parts.length=0;return group;
 }
 return {group,ball,box,chip,beam,lathe,lock,finish};
}
