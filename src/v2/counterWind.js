import * as T from 'three';
import {RETURN_TIME,DODGE_TIME,SWING} from './duel.js';
import {RECOIL,BUD} from './arsenal.js';

// Two crossed wakes. The first follows the feet out of danger. The second
// only appears when the player commits the sword, back along the actual step.
// World space + depth testing keep the ribbons behind the coat and terrain.
const fleck=new T.Color(0xfff2be),sea=new T.Color(0x16ead4),ice=new T.Color(0xd5fffb);
const N=24,blush=new T.Color(0xffa4e8),sun=new T.Color(0xffbf45);
export function counterWind(scene){
 const geo=new T.BufferGeometry(),cap=1024;
 const xyz=new T.BufferAttribute(new Float32Array(cap*3),3).setUsage(T.DynamicDrawUsage);
 const tint=new T.BufferAttribute(new Float32Array(cap*4),4).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',xyz);geo.setAttribute('color',tint);
 const index=[];
 for(let i=0;i<cap;i+=4)index.push(i,i+1,i+2,i,i+2,i+3);
 geo.setIndex(index);geo.setDrawRange(0,0);
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
   side:T.DoubleSide,toneMapped:false,forceSinglePass:true});
 const mesh=new T.Mesh(geo,mat);
 mesh.name='되베기 · 겹바람';mesh.renderOrder=7;mesh.frustumCulled=false;mesh.visible=false;
 scene.add(mesh);
 const start=new T.Vector3(),turn=new T.Vector3(),end=new T.Vector3(),point=new T.Vector3();
 const left=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),side=new T.Vector3();
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3();
 let count=0,here=0;
 const vertex=(v,color,weight)=>{
   xyz.setXYZ(count,v.x,v.y,v.z);
   tint.setXYZW(count++,color.r,color.g,color.b,weight);
 };
 // A tapering teal feather edged with a sharp white filament. Varying the
 // phase along the direction of flight keeps it readable at oblique views.
 function wake(from,to,phase,life,returning,ink=sea){
   const length=Math.hypot(to.x-from.x,to.z-from.z);
   if(length<.12||life<.01)return;
   const gain=Math.min(1,length*.72)*life;
   side.set((to.z-from.z)/length,0,(from.x-to.x)/length);
   for(let strand=0;strand<2;strand++){
     let last=0;
     for(let i=0;i<=N;i++){
       const u=i/N,s=Math.sin(Math.PI*u),theta=phase+u*3.72+strand*3.32;
       const w=gain*s*(strand?.58:1);
       point.lerpVectors(from,to,u).addScaledVector(side,(.13+.43*s)*Math.cos(theta));
       point.y+=.29+.33*u+(.55+.29*Math.sin(theta))*s;
       a.copy(point);b.copy(point);c.copy(point);
       a.y+=.039*w;c.y-=(returning?.35:.22)*w;
       if(i){
         vertex(left,ice,last);vertex(a,ice,w);vertex(b,ice,w);vertex(right,ice,last);
         vertex(right,ink,.87*last);vertex(b,ink,.87*w);vertex(c,ink,0);vertex(d,ink,0);
       }
       left.copy(a);right.copy(b);d.copy(c);last=w;
     }
   }
 }
 function mote(center,radius,col,alpha){
   a.copy(center).addScaledVector(up,radius);
   b.copy(center).addScaledVector(side,.34*radius);
   c.copy(center).addScaledVector(up,-radius);
   d.copy(center).addScaledVector(side,-.34*radius);
   vertex(a,col,alpha*.42);vertex(b,col,alpha);vertex(c,col,alpha*.42);vertex(d,col,alpha);
 }
 function scatter(from,to,f,life,reverse){
   for(let i=0;i<15;i++){
     const u=(i*.613+.19)%1,s=Math.sin(f*4.8+i*9.7);
     point.lerpVectors(from,to,u).addScaledVector(side,.55*s*(.3+f));
     point.y+=.21+f*(1.28+.71*Math.cos(i*2.8))+.39*Math.abs(s);
     mote(point,(.04+.09*Math.sin(i*6.9)**2)*life,i%4===0?fleck:reverse?sea:ice,life);
   }
 }
 function frame(state,p,camera,quiet){
   mesh.visible=false;
   // Preserve the path of the step through a buffered shot. The return
   // draws the wake into the gun or the flower as the feet plant.
   const {arm,shot}=state;
   const wind=arm.wind||(shot?.wind?'spell':arm.ray?.wind&&arm.kick?'gun':null);
   if(!state.slip&&!state.riposte&&!wind){here=0;return}
   if(!here||quiet)return;
   count=0;
   const back=state.riposte;
   const time=state.dash||!wind?0:wind==='gun'?RECOIL-arm.kick:arm.wind?
     arm.age-BUD:shot.charge-BUD+shot.t;
   const f=back?1-state.swing/SWING[1].long:wind?(DODGE_TIME-state.dash+time)/RETURN_TIME:1-state.slip/RETURN_TIME;
   if(!back&&(!wind||time<=0))turn.set(p.x,p.y,p.z);
   if(back&&f<.54)end.set(p.x,p.y,p.z);
   const fade=back?Math.max(0,1-(f-.14)*2.6):Math.min(1,2.5*(1-f));
   const drive=back?Math.min(1,Math.max(0,(.73-f)*3.65)):0;
   if(fade>0)wake(start,turn,here+(back?2.1:3.3*f),fade,false,wind==='spell'?blush:wind==='gun'?sun:sea);
   if(drive>0)wake(turn,end,3.8*f,drive,true);
   side.set(1,0,0).applyQuaternion(camera.quaternion);
   up.set(0,1,0).applyQuaternion(camera.quaternion);
   if(fade>0)scatter(start,turn,back?.62+f*.45:f,fade,false);
   if(drive>0)scatter(turn,end,f,drive,true);
   if(!count)return;
   geo.setDrawRange(0,count*1.5);
   xyz.clearUpdateRanges();xyz.addUpdateRange(0,3*count);xyz.needsUpdate=true;
   tint.clearUpdateRanges();tint.addUpdateRange(0,4*count);tint.needsUpdate=true;
   mesh.visible=true;
 }
 return {
   start(p,dx,dz){start.set(p.x,p.y,p.z);turn.copy(start);end.copy(start);here=1+.33*dx+.39*dz},
   frame
 };
}
