import * as T from 'three';
import {releasePoint} from './dispatch.js';

const {sin,cos,PI,min,max}=Math;
// Immediate substitute for a missing parcel. The same four axes are used.
function folded(){
 function dye(g,c){
   const v=new Float32Array(g.attributes.position.count*3),ink=new T.Color(c);
   for(let i=0;i<v.length;i+=3)ink.toArray(v,i);
   return g.setAttribute('color',new T.BufferAttribute(v,3));
 }
 return {
   LetterCase:dye(new T.BoxGeometry(.442,.29,.058),0xffebc5),
   LetterSeal:dye(new T.CylinderGeometry(.105,.102,.052,12).rotateX(PI/2).translate(0,0,.024),0xe83721),
   LetterWing:dye(new T.ConeGeometry(.098,.516,4).rotateZ(-1.21).translate(.22,.057,0),0xffce77),
   LetterTail:dye(new T.BoxGeometry(.036,.018,.74,1,1,8).rotateX(-.6).rotateY(-.21).translate(.072,-.206,-.296),0x27b9be)
 };
}
export function messenger(kit){
 const art=kit??folded(),root=new T.Group();
 root.name='역풍의 편지';
 const paper=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const wax=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xffbb58,shininess:43});
 const stream=paper.clone();
 function piece(name,x,y,z,material,s=1,geometry=art[name]){
   const m=new T.Mesh(geometry,material);
   m.position.set(x,y,z);m.scale.x=s;m.name=name;
   m.castShadow=true;m.receiveShadow=true;root.add(m);
   return m;
 }
 piece('LetterCase',0,0,0,paper);
 const seal=piece('LetterSeal',0,0,.035,wax);
 const rest=art.LetterTail.attributes.position;
 const sides=[-1,1].map(s=>{
   const wing=piece('LetterWing',s*.231,.034,0,paper,s);
   const ribbon=piece('LetterTail',s*.048,-.158,-.005,stream,s,art.LetterTail.clone());
   const attr=ribbon.geometry.attributes.position;
   attr.setUsage(T.DynamicDrawUsage);
   ribbon.geometry.boundingSphere=new T.Sphere(new T.Vector3(.11,-.147,-.293),.86);
   return {s,wing,ribbon,attr};
 });
 // Lift from the brass pivot. A delayed wave travels down both streamers.
 // Only these small vertex buffers change; the leading seam stays pegged.
 function pose(t,fold=0,glow=0,turn=0,quiet=false){
   const flap=quiet?0:sin(t*17.4+.17*cos(t*17.4));
   seal.rotation.z=quiet?0:turn*.42;
   const k=1+.056*glow;
   seal.scale.setScalar(k);
   wax.emissive.setHex(turn>0?0x08dcbc:0xff4514).multiplyScalar(.061+.48*glow);
   stream.emissive.setHex(0x145866).multiplyScalar(.11+.42*turn);
   paper.emissive.setHex(turn>0?0x16c9af:0xff992c).multiplyScalar(.042+turn*.15);
   for(const {s,wing,ribbon,attr} of sides){
     wing.rotation.set(.074+.1*flap,(.065+.85*fold)*s,s*(flap*.63*(1-.6*fold)-fold*.29),'ZXY');
     ribbon.rotation.x=-.31-.366*fold;
     for(let i=0;i<rest.count;i++){
       const u=max(0,min(1,-rest.getZ(i)/.59));
       const wave=quiet?0:u*sin(11.8*t-5.9*u+s*.39);
       const curl=quiet?0:u*cos(12.4*t-6.36*u+s*.51);
       attr.setXYZ(i,rest.getX(i)+.055*wave+s*.124*u*turn,
         rest.getY(i)+.128*wave+.152*u*fold,rest.getZ(i)-.051*curl);
     }
     attr.needsUpdate=true;
   }
 }
 const center=out=>seal.localToWorld(out.set(0,0,.061));
 const v=new T.Vector3(),u=new T.Vector3(),dial=new T.Vector3(),contact=new T.Vector3();
 let captured=null;
 function fly(e,master,arms,t,quiet){
   const m=e?.letter,loading=e?.mode==='posture';
   root.visible=!!(e?.guard==='post'&&(m||loading));
   if(!root.visible){captured=null;return false}
   const f=1-e.timer/e.delay;
   const back=e.mode==='redirect',woven=e.mode==='woven',caught=e.mode==='held'||woven;
   const k=back?T.MathUtils.smoothstep(f,0,.465):0;
   const glow=m?.open?1:back?.95:caught?.73:0;
   const bank=quiet?0:back?sin(PI*k)*.712:m?.turn*sin(f*2*PI)*.231||0;
   const heading=m?Math.atan2(m.ax,m.az):e.face;
   master.dialFrame(dial,u,v);
   if(loading){
     const start=T.MathUtils.smoothstep(f,0,.37);
     root.position.copy(dial).addScaledVector(v,.122*start);
     root.position.x+=.074*sin(e.face);root.position.z+=.074*cos(e.face);
     root.position.lerp(releasePoint(e,u),T.MathUtils.smoothstep(f,.43,.964));
     root.scale.setScalar(.018+1.06*start);
   }else{
     root.position.copy(m);
     root.scale.setScalar(1.078+min(1,f)*.129);
     if(back&&m.art==='sword'&&arms.blade?.visible){
       // Keep the wax seal on the edge during the hit stop. As the
       // blade follows through the return unrolls from this contact.
       if(captured!==m||f<.047){
         arms.blade.localToWorld(contact.set(.018,0,1.04));captured=m;
       }
     }
     if(caught){
       // The petals carry a miniature folded letter, wax seal facing the
       // player. The holder is the actual blossom mesh during flight.
       const pull=woven?1:T.MathUtils.smoothstep(f,0,.092);
       root.position.lerp(arms.flower.visible?arms.flower.position:arms.stem,pull);
       root.position.x+=.237*sin(heading)*pull;
       root.position.y+=.049*pull;
       root.position.z+=.237*cos(heading)*pull;
       root.scale.setScalar(1.18-.598*pull);
     }else if(back)root.position.lerp(dial,T.MathUtils.smoothstep(f,.58,1));
   }
   root.rotation.set((quiet?0:.16*sin(PI*f))+(caught?.31:0),heading+k*PI,bank,'YXZ');
   if(back&&m.art==='sword'&&captured===m){
     // The seal sits in front of the envelope. Its gold star, rather
     // than the centre of the folded paper, meets the sword.
     u.set(0,0,-.096*root.scale.z).applyQuaternion(root.quaternion).add(contact);
     root.position.lerp(u,1-T.MathUtils.smoothstep(f,.047,.466));
   }
   pose(t,back?k:caught?(woven?.34:.69):m?.open?.08:loading?1-.702*f:.298,glow,k,quiet);
   return true;
 }
 return {root,pose,center,fly};
}
