import {gates} from '../core/Journey.js';
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function smooth(a,b,t){
 const f=clamp((t-a)/(b-a),0,1);
 return f*f*(3-2*f);
}
const {sin,cos,abs}=Math;
export function pathX(z){
 return 25*smooth(86,58,z)-6*smooth(13,2,z);
}
export function road(x,z){
 const slope=abs(x-1.15*sin((z-49)*.17));
 const low=abs(x-pathX(z));
 // Link from the flag to the east shore lets a walker change routes.
 const east=abs(z-(51-.47*x))+Math.max(-x,x-25,0);
 return Math.min(slope+Math.max(0,47-z),low,east);
}
// 사당 문이 서는 자리는 땅을 평평하게 골라 둔다. 비탈에 그대로 세우면 문이 반쯤 묻힌다.
const pads=[];
export function grass(x,z){
 let h=slope(x,z);
 for(const g of pads){
   const d=Math.hypot(x-g.x,z-g.z);
   if(d<8.4)h=g.y+(h-g.y)*smooth(2.8,8.4,d);
 }
 return h;
}
function slope(x,z){
 const shore=32+2*sin(x*.32)+2*cos(x*.2);
 const south=smooth(shore-2,shore+7,z)*smooth(96,84,z);
 const east=smooth(16,20,x)*(1-smooth(12,18,z))*smooth(-15,1,z);
 const skirt=smooth(21,27,x)*smooth(-30,-3,z)*smooth(100,80,z)*smooth(14,24,z);
 const land=Math.max(south,east,skirt);
 const crest=smooth(87,52,z)*smooth(36,50.7,z)*(1-smooth(4,26,abs(x)));
 const hills=(.65*sin(x*.24+z*.09)+.9*cos(z*.24-x*.17)+.4*sin(x*.5+z*.38)+.2*cos(x*1.2-z*.84));
 const edges=smooth(28,54,abs(x))*(4.4+2.7*sin(z*.13)+3*cos(x*.3));
 const side=smooth(1.5,5,road(x,z));
 const h=1.5+crest*12.1+side*(hills*.62+edges)+.18*cos(z*.42)*smooth(13,26,z);
 const back=smooth(-23,-45,z)*smooth(13,25,abs(x+6))*(13+5*cos(x*.13)+2*sin(x*.49+z*.25));
 return -2.2+land*(h+2.2)+back;
}
for(const g of gates)if(!g.ice&&g.id!=='water')pads.push({x:g.x,z:g.z,y:slope(g.x,g.z)});
export function paved(x,z,extra=.22){
 const radius=2.62+extra;
 return pads.some(g=>(x-g.x)**2+(z-g.z)**2<radius*radius);
}
// The east quay runs along x. Both its doorway and its spawn point must
// follow the planks. All other gates open along z.
export function gateAxis(g){return g.id==='water'?'x':'z'}
export function atGate(g,offset=1.3){
 const pos={x:g.x,z:g.z};pos[gateAxis(g)]+=offset;
 pos.y=g.ice?1.5:ground(pos.x,pos.z);return pos;
}
export function bridge(z){
 return 1.54+1.25*Math.sin(Math.PI*clamp((z-10)/31,0,1));
}
export function ground(x,z){
 if(z>=85 && z<=103 && Math.abs(x)<=5)return 1.76;
 if(z<=5 && z>=-17 && Math.abs(x)<=20)return 1.5;
 if(x>=19 && x<=26 && z>=1 && z<=5)return 1.5;
 if(Math.abs(x-25)<=2.35&&z>=10&&z<=41)return bridge(z);
 return grass(x,z);
}
