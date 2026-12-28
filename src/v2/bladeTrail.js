import {Vector3} from 'three';
import {SWING} from './duel.js';

// An older part of the wake must remain still in world space even while
// the pilot advances. Keep samples of both ends of the edge, not a stamp
// in front of the current wrist. Blender blade coordinates are in metres.
const sample=()=>({tip:new Vector3(),heel:new Vector3(),x:0,z:0,r:0,age:0});
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
function spline(out,a,b,c,d,f,l,r){
 const g=1-f,k=g*g*f*l,h=f*f*g*r,t=f*f*(3-2*f);
 out.copy(b).multiplyScalar(1-t+h).addScaledVector(c,t+k).addScaledVector(a,-k).addScaledVector(d,-h);
}
function radius(out,a,b,f){
 const x=mix(a.x,b.x,f),z=mix(a.z,b.z,f);
 const dx=out.x-x,dz=out.z-z,len=Math.hypot(dx,dz);
 if(len<.1)return;
 const k=mix(a.r,b.r,f)/len;
 out.x=x+dx*k;out.z=z+dz*k;
}

export function bladeTrail({v,stroke,flare,view,snow,water,ice,gold,butter,rose,violet}){
 const path=Array.from({length:32},sample);
 let m=sample(),n=sample(),count=0,last=0,combo=0,accent=false;
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),d=new Vector3();
 const tip=new Vector3();
 function reset(){count=last=combo=0;accent=false}
 function segment(left,right,cap,tone,lip){
   const fa=clamp(1-left.age/cap),fb=clamp(1-right.age/cap);
   // A fine pearl edge and a broad wash, tapering into the oldest part.
   const thick=combo===4?.71:combo>=3?.59:.48;
   a.lerpVectors(left.tip,left.heel,thick*fa);
   b.lerpVectors(right.tip,right.heel,thick*fb);
   c.lerpVectors(left.tip,left.heel,-.044*fa);
   d.lerpVectors(right.tip,right.heel,-.044*fb);
   v(left.tip,tone,.84*fa);v(a,tone,0);v(b,tone,0);v(right.tip,tone,.84*fb);
   v(left.tip,snow,.92*fa);v(c,lip,fa);v(d,lip,fb);v(right.tip,snow,.92*fb);
   if(accent||combo>3){
     a.lerpVectors(left.tip,left.heel,-.129*fa);
     b.lerpVectors(right.tip,right.heel,-.129*fb);
     stroke(a,b,view,.016*fa,.016*fb,lip,snow,.84*fa,.84*fb);
   }
 }
 function draw(state,p,sword,dt){
   if(!sword||state.dash){reset();return}
   const swing=state.swing;
   if(swing&&(!last||swing>last||combo!==state.combo)){
     combo=state.combo;count=0;accent=false;
   }
   last=swing;
   if(!combo)return;
   const cut=SWING[combo],t=1-swing/cut.long;
   const cap=combo===4?.16:combo>=3?.204:.142;
   if(state.stopped>0)dt*=.27;
   for(let i=0;i<count;i++)path[i].age+=dt;
   while(count&&path[0].age>cap){path.push(path.shift());count--}
   if(swing&&sword.visible&&t>cut.wind-.057&&t<cut.end+.079){
     accent||=!!(state.dive||state.inTime||state.riposte||state.arm.starlit(state.foe));
     sword.localToWorld(tip.set(.124,0,1.53));
     if(!count||path[count-1].tip.distanceToSquared(tip)>.0002){
       if(count===path.length){path.push(path.shift());count--}
       const q=path[count++];
       q.age=0;q.tip.copy(tip);sword.localToWorld(q.heel.set(.008,0,.38));
       q.x=p.x;q.z=p.z;q.r=Math.hypot(tip.x-p.x,tip.z-p.z);
     }
   }
   if(!count)return;
   const tone=accent||combo===6?gold:combo===7?violet:water;
   const lip=accent||combo===4||combo===6?butter:combo===7?rose:ice;
   for(let i=1;i<count;i++){
     const prev=path[Math.max(0,i-2)],left=path[i-1],right=path[i],next=path[Math.min(count-1,i+1)];
     const dist=left.tip.distanceTo(right.tip);
     const steps=Math.min(12,Math.max(1,Math.ceil(dist/.205)));
     const back=dist/(dist+left.tip.distanceTo(prev.tip));
     const fore=dist/(dist+right.tip.distanceTo(next.tip));
     let start=left;
     for(let j=1;j<=steps;j++){
       const f=j/steps;
       // Chord-weighted tangents keep the ink from folding back when a
       // hit freezes the pose. Restore the spin radius between samples.
       if(j<steps){
         spline(n.tip,prev.tip,left.tip,right.tip,next.tip,f,back,fore);
         spline(n.heel,prev.heel,left.heel,right.heel,next.heel,f,back,fore);
         if(combo===4)radius(n.tip,left,right,f);
         n.age=mix(left.age,right.age,f);
         segment(start,n,cap,tone,lip);
         const swap=m;m=n;n=swap;start=m;
       }else segment(start,right,cap,tone,lip);
     }
   }
   const point=path[count-1];
   if(accent)flare(point.tip,.235*(1-point.age/cap),lip,.92,-.3);
 }
 return {draw,reset};
}
