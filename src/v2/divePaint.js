import {Vector3} from 'three';
import {onArc} from './plunge.js';

const {sin,cos,PI}=Math;
const X=new Vector3(1,0,0),Z=new Vector3(0,0,1);

// Deposit two thin trails from the boots. Split the plume to the sides on
// contact, keeping the pilot and the strike in the middle legible.
export function divePaint({stroke,ellipse,chip,arc,x,y,view,ice,water,butter,snow}){
 const toe=new Vector3(),side=new Vector3(),forward=new Vector3();
 const a=new Vector3(),b=new Vector3(),c=new Vector3();
 function ribbons(d,angle){
   if(!d||d.landed||d.progress<.055)return;
   side.set(cos(angle),0,-sin(angle));
   for(let i=0;i<4;i++){
     const s=i%2?1:-1;
     const width=i<2?.022:.009,trail=i<2?.62:.45;
     const reach=i<2?.32:.55;
     const start=Math.max(.0,d.progress-trail);
     for(let j=0;j<=15;j++){
       const u=j/15,t=start+u*(d.progress-start);
       const drift=.16*sin((t*1.32+.5*i)*PI)*(1.-u);
       onArc(d,t,b).addScaledVector(side,s*(reach+drift+.24*(1-u)));
       b.y+=.28+.06*i+.17*(1.-u)*cos(t*4.2);
       const f=sin(PI*u);
       if(j)stroke(a,b,view,width*f,width*f,i<2?water:ice,i<2?ice:snow,.81*f);
       a.copy(b);
     }
   }
 }
 function stamp(p){
   toe.set(p.x,p.y+.047,p.z);
   forward.set(sin(p.face),0,cos(p.face));side.set(forward.z,0,-forward.x);
   toe.addScaledVector(forward,.68);
 }
 function snowFan(t,quiet){
   if(t>=1)return;
   const keep=(1-t)**1.6;
   const reach=(1-(1-t)**3);
   const count=quiet?10:29;
   if(!quiet)for(let i=0;i<4;i++){
     const f=i%2;
     arc(toe,side,forward,.43+reach*(f?1.23:2.08),(.04+f*.046)*keep,
       (i>1?PI:0)-.99+.24*f,1.37+.49*f,f?ice:snow,keep*.84,18,true);
   }
   for(let i=0;i<count;i++){
     const s=i%2?1:-1;
     const r=.18+reach*(1.17+.72*sin(i*7.57));
     a.copy(toe).addScaledVector(side,s*r).addScaledVector(forward,cos(i*11.48)*r*.72);
     const height=.08+(.51+.44*cos(i*3.83))*4*t*(1-t);
     b.copy(a);b.y+=height;
     const h=(.09+.041*cos(i*1.65))*keep;
     if(!quiet){
       const cloud=(.09+.28*reach)*(.8+.24*sin(i));
       ellipse(a,x,y,cloud,cloud*.81,ice,.43*keep);
     }
     const tone=i%5?snow:butter;
     chip(b,x,y,h,h*.38,i+t*3,tone,.88*keep,ice);
     if(!quiet&&i%3!==0){
       c.lerpVectors(b,toe,.19);c.y=.14+b.y+.055*cos(i*1.98);
       stroke(c,b,view,.003,.018*keep,water,tone,.01,.92*keep);
     }
   }
 }
 return {ribbons,stamp,snowFan};
}
