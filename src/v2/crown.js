// Simulation time drives both the amber mounts and the trajectories.
// A shot keeps its launch altitude while the target turns towards the pilot.
export const HIGH=4;
export const restTime=e=>e.phase===1?3.8:2.8;
export const canReachCrown=(e,p)=>e.royal&&e.air&&p.y>=HIGH;
export function crownPoint(e,out,i=e.feathers-1){
 const s=i?1:-1,a=e.orbit||0;
 const x=s*(.702+.038*Math.sin(2.3*a)),z=.285+.061*Math.cos(2.9*a);
 const co=Math.cos(e.face),si=Math.sin(e.face);
 out.x=e.x+x*co+z*si;
 out.y=(e.y??1.5)+5.86+.086*Math.sin(a*3.2+s*.67);
 out.z=e.z+z*co-x*si;
 return out;
}
