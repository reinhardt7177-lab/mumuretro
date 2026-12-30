// At the fork the parcel keeps its coast-space trajectory. Only its light
// enters the dial. The incoming ship is the same hull as the opening.
import * as T from 'three';
import {clockFace} from './tomorrow.js';
import {postLight} from './postalArt.js';
export {timeEcho} from './tomorrow.js';
import {shipModel} from './shipPaint.js';
import {smooth} from './ground.js';
import {path} from './last.js';

const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const ray=(p,u)=>p.set(11*u+2.45*Math.sin(Math.PI*u),.46+5.68*u+1.6*Math.sin(Math.PI*u),23.5*u);
const color=0xffda71;
export function meetingLight(parent){
 const g=new T.Group(),face=clockFace(),echo=new T.Group();
 g.name='첫날로 건너간 빛';g.visible=false;parent.add(g);g.add(face,echo);
 face.name='되감기는 별고리';face.scale.setScalar(.309);
 face.rotation.y=Math.PI;face.position.set(11,7.15,30);
 const outline=new T.MeshLambertMaterial({color:0xfff4dc,vertexColors:true,emissive:0x392443,fog:false});
 const sails=new T.MeshLambertMaterial({color:0xfff2be,emissive:0x44311b,side:T.DoubleSide,fog:false});
 shipModel().then(asset=>{
   for(const source of asset.scene.children){
     if(!['Ship','Sails cloth'].includes(source.name.replace(/_/g,' ')))continue;
     const mesh=source.clone();
     mesh.traverse(o=>{
       if(!o.isMesh)return;
       o.material=source.name==='Ship'?outline:sails;
       o.castShadow=o.receiveShadow=false;
     });echo.add(mesh);
   }
 }).catch(()=>{}); // The sky and the returning beam work even offline.
 echo.name='첫 조난의 범선';echo.position.set(11,5.46,24.5);
 const ringGeo=new T.TorusGeometry(1,.021,5,56);
 const hoopMat=new T.MeshBasicMaterial({color:0xffc774,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});
 const hoops=[];
 for(const u of [.23,.5,.76]){
   const hoop=new T.Mesh(ringGeo,hoopMat.clone());
   ray(hoop.position,u);hoop.rotation.y=.43;hoop.renderOrder=5;g.add(hoop);
   hoops.push({hoop,u});
 }
 const N=94,dot=new T.Object3D(),temp=new T.Vector3();
 const fire=new T.MeshBasicMaterial({color,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false});
 const ribbon=new T.InstancedMesh(new T.OctahedronGeometry(1),fire,N);
 ribbon.frustumCulled=false;ribbon.renderOrder=6;g.add(ribbon);
 const star=postLight();g.add(star);
 return {update(t,from,camera){
   g.visible=t>2.25&&t<13.84;
   if(!g.visible)return;
   g.position.copy(path(from,3.35/13));
   const v=smooth(3.35,8.45,t),alpha=smooth(3.54,4.24,t)*smooth(13.84,12.28,t);
   const u=face.material.uniforms;
   u.time.value=quiet.matches?0:13-t;
   u.light.value=.98*alpha;
   u.tomorrow.value=quiet.matches?1:smooth(4.12,5.26,t);
   u.answer.value=1-smooth(8.1,9.42,t);
   echo.visible=alpha>.02;
   const reveal=smooth(6.5,9.36,t);
   echo.scale.setScalar(.335*reveal*smooth(13.6,12.37,t));
   echo.rotation.set(-.16+reveal*.19,2.26+.21*reveal,.39-.43*reveal);
   echo.position.y=5.14+.34*reveal;
   const vanish=smooth(13.45,12.1,t);
   for(const {hoop,u} of hoops){
     const hit=Math.exp(-Math.abs(v-u)*24);
     hoop.material.opacity=alpha*(.42+.5*hit)*smooth(9.13,7.83,t);
     hoop.scale.setScalar(1.31+u*.58+(quiet.matches?0:hit*.58));
   }
   if(t<3.35){
     star.position.copy(path(from,t/13)).sub(g.position);star.position.y+=.6;
   }else ray(star.position,v);
   star.quaternion.copy(camera.quaternion);
   star.scale.setScalar((1.6+3.9*v)*smooth(2.25,3.56,t)*vanish*(quiet.matches?1:1+.14*Math.sin(8*t)));
   ribbon.visible=t>3.35&&t<10.4;
   if(!ribbon.visible)return;
   for(let i=0;i<N;i++){
     const r=i/(N-1),k=Math.max(0,v-.46*r),a=i*2.399963+t*1.52;
     ray(temp,k);
     dot.position.set(temp.x+Math.cos(a)*r*.71,temp.y+Math.sin(a)*r*.57,temp.z);
     dot.rotation.set(i,k+a,r*4.2);
     const w=k>0?.14*(1-r*.8)*(.63+.37*Math.cos(i*1.878))*smooth(10.4,8.42,t):0;
     dot.scale.set(w*.64,w*1.9,w*.64);dot.updateMatrix();ribbon.setMatrixAt(i,dot.matrix);
   }
   ribbon.instanceMatrix.needsUpdate=true;
 }};
}
