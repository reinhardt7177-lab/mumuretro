// A charged blossom detonating a three-round mark opens this cut on a broken
// crown. Keep the bow route independent. Use the same standoff
// used by the ground lunge. Follow the player's own line, never cross the moth.
export const BLADE_GAP=2.35;
const progress=t=>t*t*(2-t);
const height=(d,t)=>d.y+(d.floor-d.y)*t*t+.32*t*(1-t);

// Probe the exact flight curve with the world collision callback, including
// the player's radius. Reject a cut through a tall shelf even if its end is free.
function clear(d,from,to,blocked){
 const count=Math.max(1,Math.ceil((to-from)*d.samples));
 for(let i=1;i<=count;i++){
   const t=from+(to-from)*i/count,u=progress(t);
   if(blocked(d.x+d.dx*u,d.z+d.dz*u,height(d,t)))return false;
 }
 return true;
}

export function divePlan(a,p,blocked){
 const e=a.foe;
 if(!e?.contact?.gem?.shattered||!e.contact.linked||e.contact.art!=='spell')return null;
 if(!a.trial||!a.hp||!e?.royal||e.air||e.dead||e.mode!=='rest'||e.timer<.48||
   p.grounded||p.swim||p.y-e.y<1.08||a.swing||a.cast||a.dash||a.shot||a.arm.holding)return null;
 const x=e.x-p.x,z=e.z-p.z,r=Math.hypot(x,z);
 if(r<1.47||r>11.4)return null;
 const f=Math.max(0,1-BLADE_GAP/r);
 const d={x:p.x,y:p.y,z:p.z,dx:x*f,dz:z*f,floor:e.y,progress:0,landed:false,
   samples:Math.ceil((2*(p.y-e.y)+1.34*r*f+1)/.12)};
 return clear(d,0,1,blocked)?d:null;
}

// The trailing snow samples the very same arc as the feet.
export function onArc(d,t,out){
 const u=progress(t);
 out.x=d.x+u*d.dx;out.z=d.z+u*d.dz;
 out.y=t===1?d.floor:height(d,t);
 return out;
}

// Use elapsed attack time so that a hit pause also pauses descent.
// The contact sample is exactly on the snow at every simulation rate.
export function dropToSnow(d,p,elapsed,blocked){
 const t=Math.min(1,Math.max(d.progress,elapsed));
 if(!clear(d,d.progress,t,blocked))return false;
 onArc(d,t,p);
 p.gliding=false;p.lift=0;p.coyote=0;
 p.vx=p.vy=p.vz=0;
 p.grounded=d.landed=t===1;
 if(d.landed)p.land=.24;
 d.progress=t;
 return true;
}
