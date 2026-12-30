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
// 깎인 바위. 정다면체는 돌로 안 읽힌다. 공을 평평한 면 열셋으로 잘라 모서리를 내고, 위를 보는 면에는 이끼, 아래에는 그늘을 칠한다.
function boulder(){
 const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,v=V(),rng=noise(5171),planes=[],tint=[],n=V(),a=V(),b=V();
 for(let i=0;i<13;i++){const y=1-2*(i+.5)/13,s=Math.sqrt(1-y*y),t=i*2.4;planes.push([V(s*Math.cos(t)+.3*(rng()-.5),y,s*Math.sin(t)+.3*(rng()-.5)).normalize(),.4+.11*rng()])}
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let r=.56;for(const [q,d] of planes){const c=q.dot(v);if(c>.1)r=Math.min(r,d/c)}v.multiplyScalar(r);p.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals();
 for(let i=0;i<p.count;i+=3){
   n.fromBufferAttribute(p,i);a.fromBufferAttribute(p,i+1);b.fromBufferAttribute(p,i+2);const mid=(n.y+a.y+b.y)/3,up=a.clone().sub(n).cross(b.clone().sub(n)).normalize().y,moss=up>.72;
   const k=(.8+.34*Math.min(1,Math.max(0,mid+.45)))*(.95+.1*rng());for(let j=0;j<3;j++)tint.push(...(moss?[.66*k,.92*k,.42*k]:[k,k*.985,k*.96]));
 }
 return g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
}
// The primitive buffers never change. Each batch owns its instance data and
// material, while all scenery on both banks shares the same ten shapes.
const shapes={
  box:new T.BoxGeometry(),round:new T.SphereGeometry(.5,12,8),
  pole:new T.CylinderGeometry(.5,.5,1,10),
  taper:new T.CylinderGeometry(.36,.5,1,8),blade:new T.ConeGeometry(.5,1,3,1,true),cone:new T.ConeGeometry(.5,1,7),
  bud:new T.IcosahedronGeometry(.5),rock:new T.DodecahedronGeometry(.5),crown:new T.IcosahedronGeometry(.5,1),
  peak:new T.CylinderGeometry(.18,.55,1,7),boulder:boulder()
};
// 만든 뒤에 아무도 색을 안 바꾸는 재료. 같은 것끼리 한 벌로 나눠 쓴다(tidy.js). 복제본은 여기 없다.
export const plain=new WeakSet();
export function palette(parent){
 const sets=new Map(),dummy=new T.Object3D(),up=V(0,1,0);
 const mat=new T.MeshLambertMaterial(),mossy=new T.MeshLambertMaterial({vertexColors:true});plain.add(mat).add(mossy);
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
 // apart: 뒤에 낱개 행렬을 쓰는 재료(첫서리, 빙하 바위)를 입히는 묶음은 합치지 않는다.
 function finish(shadow=true,apart=false){
   let faces=0;
   for(const [key,items] of sets)faces+=items.length*(shapes[key].index??shapes[key].attributes.position).count/3;
   // 면 삼백 개짜리 울타리 하나를 모양마다 나눠 열두 번 그리고 있었다. 작은 묶음은 한 번에 그린다.
   if(!apart&&sets.size>1&&faces<4000)return bake(shadow,true);
   const layers={};
   for(const [key,items] of sets){
     const m=new T.InstancedMesh(shapes[key],key==='boulder'?mossy:mat,items.length);
     items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)});
     m.receiveShadow=true;m.castShadow=shadow;
     if(!apart&&!shadow&&items.length>=60)m.userData.bed=true;
     parent.add(m);layers[key]=m;
   }
   sets.clear();
   return layers;
 }
 // Small, fixed landmarks use one draw per building. Keep the usual
 // instancing for dense vegetation and anything with moving parts.
 const finishLandmark=(relief=null)=>bake(true,false,relief);
 function bake(shadow=true,grain=false,relief=null){
   const pieces=[],q=new T.Quaternion(),at=V(),span=V();
   for(const [key,items] of sets){
     const base=shapes[key];
     for(const [matrix,color] of items){
       const part=base.index?base.toNonIndexed():base.clone();
       part.deleteAttribute('uv');
       if(grain){
         // 나뭇결의 방향. finish.js가 낱개 묶음에서 셰이더로 구하는 값과 같다.
         matrix.decompose(at,q,span);
         const p=part.attributes.position,plank=new Float32Array(p.count*3),{x:w,y:h,z:d}=span,big=Math.max(w,h,d)>=.35?1:0;
         for(let i=0;i<p.count;i++){
           const a=w*p.getX(i),b=h*p.getY(i),c=d*p.getZ(i);
           plank.set([at.x+(w>Math.max(h,d)?a:h>d?b:c),at.y+(w>Math.max(h,d)?b+c:h>d?a+c:a+b),big],3*i);
         }
         part.setAttribute('plank',new T.BufferAttribute(plank,3));
       }
       part.applyMatrix4(matrix);
       const colors=new Float32Array(part.attributes.position.count*3);
       const own=base.attributes.color?.array;
       for(let i=0;i<colors.length;i+=3){color.toArray(colors,i);if(own)for(let k=0;k<3;k++)colors[i+k]*=own[i+k]}
       part.setAttribute('color',new T.BufferAttribute(colors,3));
       pieces.push(part);
     }
   }
   if(relief){
     // Bake both sides into the existing static draw. Blender packs its
     // sRGB pigments as normalized RGBA, Three's Lambert batches use RGB.
     const front=relief.index?relief.toNonIndexed():relief.clone();
     const pigment=front.attributes.color,colors=new Float32Array(pigment.count*3);
     for(let i=0;i<pigment.count;i++){
       colors[3*i]=pigment.getX(i);colors[3*i+1]=pigment.getY(i);colors[3*i+2]=pigment.getZ(i);
     }
     front.deleteAttribute('uv');
     front.setAttribute('color',new T.BufferAttribute(colors,3));
     pieces.push(front,front.clone().rotateY(Math.PI));
   }
   mat.vertexColors=true;
   const mesh=new T.Mesh(mergeGeometries(pieces),mat);
   mesh.castShadow=shadow;mesh.receiveShadow=true;
   parent.add(mesh);
   sets.clear();
   return mesh;
 }
 return {put,beam,finish,finishLandmark};
}
export function panel(parent,points,c){
 const geo=new T.BufferGeometry().setFromPoints(points);
 geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color:c,side:T.DoubleSide}));
 mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
// Shared embroidered wind-rose. The taper and the swallowtail are in the
// cloth geometry, so the tips have a silhouette even when seen edge-on.
const fabrics=new Map();
function banner(color){
 if(fabrics.has(color))return fabrics.get(color);
 const canvas=globalThis.document?.createElement?.('canvas');
 if(canvas){canvas.width=512;canvas.height=192}
 const ink=canvas?.getContext?.('2d'),base=new T.Color(color);
 if(!ink){
   // Geometry-only island checks build the real glacier outside the DOM.
   const plain=new T.MeshLambertMaterial({color,side:T.DoubleSide});
   plain.userData.clothTime={value:0};fabrics.set(color,plain);return plain;
 }
 const stripe=ink.createLinearGradient(0,0,512,14);
 stripe.addColorStop(0,'#'+base.clone().multiplyScalar(.49).getHexString());
 stripe.addColorStop(.36,'#'+base.getHexString());
 stripe.addColorStop(1,'#'+base.clone().lerp(new T.Color(0xd3381b),.4).getHexString());
 ink.fillStyle=stripe;ink.fillRect(0,0,512,192);
 ink.fillStyle='#fff2c8';
 for(const v of [11,174])ink.fillRect(0,v,512,7);
 for(const v of [24,166])for(let i=0;i<512;i+=12)ink.fillRect(i,v,7,2);
 ink.fillRect(31,0,5,192);ink.fillRect(43,0,3,192);
 ink.strokeStyle=ink.fillStyle;ink.lineWidth=3;
 ink.beginPath();ink.ellipse(146,96,52,55,0,0,2*Math.PI);ink.stroke();
 ink.beginPath();
 for(let k=0;k<16;k++){
   const a=k*Math.PI/8,r=k%2?14:k%4?29:61;
   ink.lineTo(146+r*Math.cos(a),96+r*Math.sin(a));
 }
 ink.closePath();ink.fill();
 ink.beginPath();ink.moveTo(210,95);ink.quadraticCurveTo(261,81,312,91);ink.lineTo(435,97);ink.quadraticCurveTo(330,99,210,106);ink.closePath();ink.fill();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:0x74634a});
 const clothTime=mat.userData.clothTime={value:0};
 mat.onBeforeCompile=shader=>{
   shader.uniforms.clothTime=clothTime;
   shader.vertexShader='uniform float clothTime;\n'+shader.vertexShader
    .replace('#include <beginnormal_vertex>',`
     #include <beginnormal_vertex>
     float u=uv.x,v=uv.y-.5;
     float tip=u-.24*max(0.,u*2.-1.)*(1.-abs(2.*v));
     float phase=11.*tip-clothTime*5.1+modelMatrix[3].x*.49+modelMatrix[3].z*.63-.75*v;
     float depth=.14+.118*sin(phase)+.035*sin(1.72*phase);
     float slope=depth+tip*(1.298*cos(phase)+.6622*cos(1.72*phase));
     objectNormal=normalize(vec3(-slope,.21*slope,1.));`)
    .replace('#include <begin_vertex>',`
     vec3 transformed=vec3(tip*(.937+.033*sin(6.*tip-clothTime*4.)),
       v*(.382-.17*tip)-.159-.06*tip+.041*tip*sin(.74*phase),tip*depth);`);
 };
 fabrics.set(color,mat);return mat;
}
export function pennant(parent,x,y,z,w=2.5,color=0xffa213){
 const geo=new T.PlaneGeometry(1,1,16,6);
 geo.boundingSphere=new T.Sphere(V(.47,-.2,.09),.75);
 const m=new T.Mesh(geo,banner(color));m.name='바람별 깃발';m.position.set(x,y,z);m.scale.setScalar(w);parent.add(m);
 return t=>{m.material.userData.clothTime.value=t};
}
