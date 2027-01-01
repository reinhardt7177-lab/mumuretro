import * as T from 'three';
const {smoothstep,clamp}=T.MathUtils;

// Fit the rider to the *current* moving saddle. All contacts are expressed in
// the horse's local axes, not in the character's scaled bind coordinates.
export function saddlePose(actor,nav,turn){
 const {bones}=nav;
 const axis=new T.Vector3(),joint=new T.Vector3(),delta=new T.Vector3(),offset=new T.Vector3();
 const hip=new T.Vector3(),knee=new T.Vector3(),ankle=new T.Vector3(),target=new T.Vector3(),pole=new T.Vector3();
 const parent=new T.Quaternion(),world=new T.Quaternion(),sole=new T.Quaternion(),rotation=new T.Quaternion();
 const q=new T.Quaternion(),pin=new T.Vector3(),seat=new T.Vector3(),base=new T.Vector3(),saved=new T.Vector3();
 let side=1,phase=0,leaving=false;
 function aim(bone,child,destination,w){
   bone.getWorldPosition(joint);
   axis.copy(destination).sub(joint).normalize();
   child.getWorldPosition(delta).sub(joint).normalize();
   bone.getWorldQuaternion(world);
   rotation.setFromUnitVectors(delta,axis).multiply(world);
   bone.parent.getWorldQuaternion(parent).invert();
   bone.quaternion.slerp(parent.multiply(rotation),w);
 }
 function leg(name,sign,frame,w,swing){
   const thigh=bones[name+'UpLeg'],shin=bones[name+'Leg'],boot=bones[name+'Foot'];
   thigh.getWorldPosition(hip);shin.getWorldPosition(knee);boot.getWorldPosition(ankle);
   boot.getWorldQuaternion(sole);
   const a=hip.distanceTo(knee),b=knee.distanceTo(ankle);
   const trailing=side!==sign;
   target.set(sign*(.51+.11*swing),1.16+(trailing?.74:.09)*swing,.004-(trailing?.53:0)*swing);
   frame.localToWorld(target);
   axis.copy(target).sub(hip);
   const d=clamp(axis.length(),Math.abs(a-b)+.0001,a+b-.0001);
   axis.normalize();
   pole.set(sign*1.69,.18,1).applyQuaternion(q);
   pole.addScaledVector(axis,-axis.dot(pole)).normalize();
   const along=(a*a-b*b+d*d)/(2*d);
   knee.copy(hip).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
   aim(thigh,shin,knee,w);aim(shin,boot,target,w);
   boot.parent.getWorldQuaternion(parent).invert();
   boot.quaternion.slerp(parent.multiply(sole),w);
 }
 function ride(view,p,dt,quiet){
   if(!p.riding&&!phase)return;
   if((!p.riding&&(p.swim||p.gliding))||!view.ready){
     phase=0;leaving=false;return;
   }
   const {frame,run,bank,beat}=view;
   if(p.riding&&!phase){
     saved.copy(view.approach??actor.position);
     const approach=frame.worldToLocal(pin.copy(saved)).x;
     side=(Math.abs(approach)<.26?view.cameraSide:approach)>=0?1:-1;
     view.approach=null;
   }
   if(!p.riding&&!leaving)side=frame.worldToLocal(pin.copy(actor.position)).x>=0?1:-1;
   leaving=!p.riding;
   phase=quiet?(leaving?0:1):clamp(phase+dt*(leaving?-2.65:1.56),0,1);
   if(!phase)return;
   const w=smoothstep(phase,leaving?0:.29,1),swing=Math.sin(Math.PI*w);
   const lift=(quiet?0:.015*(1-beat)*run);
   frame.getWorldQuaternion(q);
   actor.quaternion.slerp(q,w);
   seat.set(0,1.697+lift,-.104);
   frame.localToWorld(seat);
   bones.Hips.getWorldPosition(pin);offset.copy(pin).sub(actor.position);
   base.copy(leaving?actor.position:saved).add(offset);
   if(!leaving&&phase<1){
     // A greeting often starts at the muzzle. Approach the shoulder first
     // so the vault cannot take a shortcut through the animal's head.
     pin.set(side*.85,.873,-.04);
     frame.localToWorld(pin);
     base.lerp(pin,smoothstep(phase,0,.375));
     base.addScaledVector(axis.set(side,0,0).applyQuaternion(q),.31*Math.sin(Math.PI*clamp(phase/.375,0,1)));
   }
   // First push up beside the stirrup, then swing the outside leg across.
   if(w<1){
     base.lerp(seat,w);
     base.y+=swing*.442;
     base.addScaledVector(axis.set(side,0,0).applyQuaternion(q),swing*.328);
     seat.copy(base);
   }
   actor.position.copy(seat).sub(offset);
   turn('Spine02',(.052+.222*run+.04*beat+.24*swing-.48*view.root.rotation.x)*w,-side*.32*swing,bank*.41*w);
   turn('Head',(-.046-.175*run-.035*beat)*w,side*.23*swing,-bank*.34*w);
   leg('Left',1,frame,w,swing);
   leg('Right',-1,frame,w,swing);
   for(let i=0;i<2;i++){
     target.copy(view.grips[i]);
     frame.localToWorld(target);actor.worldToLocal(target);
     nav.solvePalm(i?'Right':'Left',target,smoothstep(phase,.04,.74));
   }
 }
 return ride;
}
