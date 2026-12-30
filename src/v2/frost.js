import {ground} from './ground.js';
import {blocked} from './travel.js';

// 물은 얼면 뜬다. 호수의 길은 모두 이 한 줄에서 나온다.
// 물에서는 뛸 수 없으므로 높은 바위에 오르려면 디딜 얼음이 필요하고,
// 가라앉은 것은 그 자리의 물을 얼리면 얼음과 함께 떠오른다.
export const TOP=.14;
const SIZE=2.3,DEPTH=-.9;
export const isles=[
  {x:-9,z:14,w:2.8,d:2.8,h:1},
  {x:-21,z:24,w:3,d:3,h:2.05},{x:-17.4,z:22.6,w:1.8,d:1.8,h:1.05}
];
export const posts=[{x:-9,z:14,h:1},{x:-21,z:24,h:2.05},{x:14.5,z:22,sunk:true}];

// vents: 김이 오르는 구멍(stir.js). 그 위를 얼리면 구멍에 맞춰 뚜껑처럼 덮인다.
export function frost(blocks,saved,vents=[]){
 const found=posts.map((_,i)=>Array.isArray(saved)&&saved[i]===true),floes=[];
 blocks.push(...isles);
 const over=(f,x,z,r)=>Math.abs(x-f.x)<r&&Math.abs(z-f.z)<r;
 const under=(p,f)=>p.grounded&&!p.swim&&over(f,p.x,p.z,SIZE/2+.34);
 function melt(f){
   floes.splice(floes.indexOf(f),1);blocks.splice(blocks.indexOf(f),1);
 }
 // 바라보는 물. 이미 언 자리면 녹일 얼음을, 얼릴 수 없으면 아무것도 돌려주지 않는다.
 function aim(p){
   if(!p.grounded||p.y>4)return;
   const at=[2.4,3.2,1.8].map(r=>[p.x+Math.sin(p.face)*r,p.z+Math.cos(p.face)*r]);
   for(const [x,z] of at){
     const f=floes.find(f=>over(f,x,z,1.3)&&!under(p,f));
     if(f)return {melt:f};
   }
   for(const [x,z] of at){
     const near=q=>Math.hypot(x-q.x,z-q.z)<1.9;
     const deep=posts.find(q=>q.sunk&&near(q)),vent=vents.find(v=>v.on&&near(v)),spot=deep??vent??{x,z};
     if(vent?.burst)continue;
     if(ground(spot.x,spot.z)>DEPTH||blocked(spot.x,spot.z,-.4,blocks,SIZE/2)||floes.some(f=>over(f,spot.x,spot.z,2)))continue;
     return {x:spot.x,z:spot.z,lifts:!!deep};
   }
 }
 return {floes,found,
   get limit(){return found.every(Boolean)?5:3},
   aim,melt,
   clear(){while(floes.length)melt(floes[0])},
   cast(p){
     const spot=aim(p);
     if(!spot)return;
     if(spot.melt){melt(spot.melt);return 'melt'}
     const f={x:spot.x,z:spot.z,w:SIZE,d:SIZE,h:TOP,step:true,lifts:spot.lifts};
     floes.push(f);blocks.push(f);
     if(floes.length>this.limit)melt(floes.find(q=>q!==f&&!under(p,q)));
     return 'freeze';
   },
   raised:()=>floes.some(f=>f.lifts),
   // 물속에서 팔만 뻗어서는 열 수 없다. 우체통과 같은 높이에 서야 한다.
   near(p,opened=false){
     if(!p.grounded||p.swim)return -1;
     return posts.findIndex((q,i)=>found[i]===opened&&Math.hypot(p.x-q.x,p.z-q.z)<2.1&&(q.sunk?this.raised():p.y>=q.h-.05));
   },
   look(p){return this.near(p,true)}
 };
}
