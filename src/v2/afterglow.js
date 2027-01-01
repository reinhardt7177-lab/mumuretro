import {smooth,ground,atGate} from './ground.js';
import {gates} from '../core/Journey.js';
import {sites,lever,cells,forge,marks,shade,iron,shiny} from './stir.js';

// Model names are kept in sync with Blender's pivot groups by the packing check.
// Each shrine owns exactly one courier, even if its goddess is visited later.
export const parts={
 balance:['Pavement','Beam','Fulcrum','Boulder','Chest','Cover','Blossom','Courier'],
 shadow:['Tablet','Traveller','Sunstone','Sundial','Lake','Sail','Chest','Cover','Blossom','Courier'],
 sift:['Belfry','Bell','Tongue','Magnet','Stand','Iron','Trinket','Chest','Cover','Blossom','Courier'],
 water:['Fountain','Spring','Wheel','Chest','Cover','Blossom','Courier'],
 fire:['Kiln','Shutter','Winch','Chest','Cover','Blossom','Courier'],
 strata:['Arch','Clock','Hand','Blossom','Courier']
};

// A review link reuses the existing disposable journey, never the normal
// save. Only its entrance is staged. Movement, clues and the cut are live.
export function returnPreview(chapter,id,reserved=false){
 if(chapter!==4||reserved)return null;
 const index=gates.findIndex(g=>g.id===id);
 if(index<0)return null;
 const g=gates[index],cleared=gates.slice(0,index+1).map(q=>q.id);
 return {cleared,data:{glacier:g.ice,stirred:cleared.slice(0,-1),
   anchor:{...atGate(g),yaw:id==='water'?-Math.PI/2:0}}};
}

// Two consumers may request the same GLB, the animation at the site and
// the flock above the pass. Never retire the playable geometry on failure.
export function almanac(load){
 const pending=new Map();
 return id=>{
   if(!Object.hasOwn(parts,id))return null;
   if(!pending.has(id))pending.set(id,Promise.resolve().then(()=>load('awaken-'+id)).then(scene=>{
     const kit={};
     for(const name of parts[id]){
       const o=scene?.getObjectByName(id+'_'+name);
       if(!o?.isMesh||!['position','color','normal','uv'].every(k=>o.geometry.getAttribute(k)))return null;
       kit[name]=o;
     }
     return kit;
   }).catch(()=>null));
   return pending.get(id);
 };
}

// The wing is a second half of the shadow instrument, over 30 m from
// the dial. It is in the water gate's camera even with the pass behind us.
const wing=marks.find(m=>m.wing);
const closeTo=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2<39**2;
export function nearInstrument(id,p){
 return closeTo(p,sites[id])||id==='shadow'&&closeTo(p,wing);
}

export function reveal(id,film){
 if(film?.id!=='stir')return 1;
 if(film.site===id)return smooth(.25,2.1,film.t);
 return film.next?.includes(id)?0:1;
}

// The sky can wake before spring. The buried trail and its mail must wait.
export function clockScene(cleared,crowned,opened,seen){
 if(opened||!cleared.includes('strata'))return null;
 return crowned?'heave':seen?null:'orbits';
}
// Once the winter sky has turned, the same dial remains aloft through the
// thaw. Only the hill underneath should rise on that second visit.
export function clockRise(film,quiet){
 if(quiet||film?.remembered||!['heave','orbits'].includes(film?.id))return 1;
 return smooth(.06,1.94,film.t);
}

// Keep both the slate and the little sand pockets readable. Apply
// this after drawing random plant values so the other fields stay put.
export const banks=[...iron,...shiny];
export function clearOfRelief(x,z){
 if(z<40||z>85||x>38||x< -24)return true;
 if(x>cells[0].x-.6&&x<forge.back+1.05&&Math.abs(z-forge.z)<1.56)return false;
 if(Math.abs(x-lever.x)<2.01&&Math.abs(z-lever.z-.7)<4.49)return false;
 if(x<0)return true;
 if(x>26&&x<38&&z>41&&z<55){
   for(const q of banks)if((x-q.x)**2+(z-q.z)**2<.66**2)return false;
 }
 for(const m of marks){
   if(m.wing)continue;
   const dx=x-(m.x+.85*shade.x),dz=z-(m.z+.85*shade.z);
   if(Math.abs(-shade.z*dx+shade.x*dz)<1.10&&Math.abs(-shade.x*dx-shade.z*dz)<1.34)return false;
 }
 return true;
}

// A loose pile for each iron or glass fragment. On the steep eastern bank
// the soil rises 70 cm across a radius. Every ring samples the local turf.
export function digSite(q,x,z,taken=false){
 const r=Math.hypot(x,z),reach=1-smooth(.06,.833,r);
 const ripples=.012*Math.cos(17*x+2.21*Math.sin(8*z)+q.x);
 const hollow=taken?.196*(1-smooth(.063,.414,r)):0;
 return ground(q.x+x,q.z+z)+(.277+ripples)*reach-.045-hollow;
}

// Dry banks carry bulbs. The east-facing water gate grows its lilies in
// small vessels on the timber. Leave the threshold and the centre lane clear.
export function flowerBeds(g){
 const beds=[],pier=g.id==='water';
 for(const side of [-1,1])for(const face of [-1,1]){
   for(let i=0;i<(pier?2:5);i++){
     const x=g.x+(pier?(1.72+.33*i)*face:(1.79+.347*i)*side);
     const z=g.z+(pier?1.624*side:(1.412+.17*Math.sin(i*1.8+side))*face);
     const y=g.ice?1.5:ground(x,z);
     beds.push([x,y-.03,z,pier?.97:1.05+.252*Math.cos(i*3.8+side+2*face)]);
   }
 }
 return beds;
}
