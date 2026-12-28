import {arena} from '../core/Journey.js';
import {ground,clamp,smooth} from './ground.js';

// Only the west bay extends beyond the original end of the quay. The
// seabed stays below the floating deck, including the reflected view.
export const DECK={x:arena.x,z:arena.z,y:1.50,radius:9.48,bound:8.16};

export function onDeck(x,z){
 return (x-DECK.x)**2+(z-DECK.z)**2<=DECK.radius**2;
}
export function onPlank(x,z){
 return Math.abs(x-DECK.x)<=1.75&&z>=DECK.z-15.22&&z<=DECK.z-9.15;
}
export function coastFloor(x,z){
 return z>87&&(onDeck(x,z)||onPlank(x,z))?DECK.y:ground(x,z);
}
export const deckArea={
 ground:coastFloor,
 limit(x,z){return [clamp(x,-35,38),clamp(z,-17,101+13*smooth(-10,-14,x))]}
};
export function readyAtDeck(p){
 return p.grounded&&!p.swim&&!p.riding&&Math.hypot(p.x-DECK.x,p.z-DECK.z)<DECK.bound;
}
export function placePlayer(p){
 Object.assign(p,{x:DECK.x,y:DECK.y,z:DECK.z-3.9,face:0,grounded:true,swim:false,gliding:false,
   vx:0,vy:0,vz:0,land:0,lift:0,coyote:0});
}
export function stayInRing(p,bound=DECK.bound){
 const x=p.x-DECK.x,z=p.z-DECK.z,d=Math.hypot(x,z);
 if(d<=bound)return;
 p.x=DECK.x+bound*x/d;p.z=DECK.z+bound*z/d;
 // Slide along the rope without building up outward speed.
 const along=p.vx*x+p.vz*z;
 if(along>0){p.vx-=x*along/(d*d);p.vz-=z*along/(d*d)}
}
