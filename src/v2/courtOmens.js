import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// The brass objects cast the attack. The painted footprints still define
// the exact contact surface when the art is unavailable or motion is reduced.
export async function courtOmens(scene){
 const source=(await new GLTFLoader().loadAsync('assets/models/sky-current/omens.glb')).scene;
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const batch=new T.InstancedMesh(source.getObjectByName('Drop_balance').geometry,mat,16);
 batch.name='CourtOmens';batch.frustumCulled=false;batch.visible=false;scene.add(batch);
 const dummy=new T.Object3D();
 let last='';
 return (s,quiet,prime=false)=>{
   if(s.id!==last){
     last=s.id;
     batch.geometry=source.getObjectByName('Drop_'+s.id).geometry;
   }
   let count=0;
   const wave=s.id==='water',shadow=s.id==='shadow',weight=s.id==='balance';
   const t=quiet?0:s.elapsed,age=s.phase==='active'?s.span-s.left:-s.left;
   const place=(x,y,z,scale,angle,roll=0)=>{
     if(count>=16||Math.hypot(x,z)>8.12)return;
     dummy.position.set(x,y,z);dummy.scale.setScalar(scale);dummy.rotation.set(0,angle,roll);
     dummy.updateMatrix();batch.setMatrixAt(count++,dummy.matrix);
   };
   for(let i=0;i<s.zones.length;i++){
     const h=s.zones[i],left=h.start-age;
     if(age>h.end)continue;
     const f=T.MathUtils.smoothstep(left,0,.86);
     const fade=age<h.start?1:Math.max(.08,1-(age-h.start)/(h.end-h.start));
     if(wave){
       const x=h.flow==='z';
       for(let j=0;j<6;j++){
         const offset=h.len*((j+.5)/3-1);
         const a=h.x+(x?offset:0),b=h.z+(x?0:offset);
         place(a,.32+.11*Math.sin(j+t*5),b,h.len/6,x?0:-Math.PI/2);
       }
     }else if(shadow){
       for(const side of [-1,1]){
         const step=side*(1.82+1.72*f);
         place(h.x+Math.cos(h.a)*step,.65+f,h.z+Math.sin(h.a)*step,
           .64*fade,h.a*.35,side*(f-.5));
       }
     }else{
       // Put the falling model just behind the reticle so it never covers
       // the player standing on it. Hourglasses tip in reverse order.
       const size=weight?1.21:s.id==='sift'?.64:s.id==='fire'?.86:.56;
       const y=quiet?1.48:.65+f*(weight?3:1.46)+.09*Math.cos(t*3+i);
       const angle=weight?.42:s.id==='strata'?.18:t+i;
       place(h.x,y,h.z-.41,size*fade,angle,s.id==='strata'?Math.PI*f:0);
     }
   }
   if(prime&&!count)place(0,1,0,1,0);
   batch.visible=count>0;batch.count=count;
   if(count)batch.instanceMatrix.needsUpdate=true;
 };
}
