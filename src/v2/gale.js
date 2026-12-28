import {blocked} from './travel.js';
import {clamp,smooth} from './ground.js';
import {gates} from '../core/Journey.js';

// 눈도 물이라 얼리면 벽이 된다. 빙하의 길은 바람과 벽, 이 둘에서만 나온다.
// 바람은 벽 뒤로는 못 오고, 넓은 벽 앞에서는 위로 솟아 활공막을 띄운다.
// 바람은 늘 두 폭포 사이(북쪽)에서 불어온다.
export const SNOW=1.5,TOP=SNOW+1.15;
export const FRONT=2.2,OVER=2.3;
const W=2.7,D=.9,WIDE=2.5,PERIOD=3.6;
export const pillar={x:14.5,z:-14,w:2,d:2,h:4.4};
// 흩어진 답장 세 장. low: 이보다 낮으면 손이 닿지 않는다.
export const sheets=[{x:3,z:-19.9,h:2.8,box:true},{x:-15,z:-3.1,h:7.7,low:6.1},{x:14.5,z:-14,h:4.4,low:4.2}];
// 벌판 북쪽 끝의 얼음 둔덕. 그 바로 밑은 잔잔하다.
const rim={x:0,z:-24,w:44,d:1,h:3.4};
// 돌문도 바람을 가린다. 사당에 들어가려는 사람이 문 앞에서 밀려나면 안 된다.
const door=gates.find(g=>g.ice),screen={x:door.x,z:door.z,w:2.4,d:.56,h:4.3};
export const gust=t=>{const u=t%PERIOD;return .1+.9*smooth(0,.4,u)*smooth(2.75,2.4,u)};

export function gale(blocks,saved,limit=()=>3){
 const found=sheets.map((_,i)=>Array.isArray(saved)&&saved[i]===true),walls=[];
 blocks.push(pillar);
 let solids=[];
 const survey=()=>{solids=[rim,screen,...blocks.filter(b=>!b.roof)]};
 survey();
 const top=b=>b.top??b.h,across=(b,x,r)=>Math.abs(x-b.x)<b.w/2+r;
 const behindWall=(b,x,z,y)=>{
   const over=top(b)-y,behind=z-b.z-b.d/2;
   return over>.5&&behind>-b.d&&behind<Math.min(5,over*2.8)&&across(b,x,.15);
 };
 const lee=(x,z,y)=>solids.some(b=>behindWall(b,x,z,y));
 const front=(x,z,y)=>solids.find(b=>{
   const ahead=b.z-b.d/2-z;
   return b.w>=WIDE&&ahead>-1&&ahead<FRONT&&y<top(b)+OVER&&across(b,x,.2);
 });
 function melt(w){
   walls.splice(walls.indexOf(w),1);blocks.splice(blocks.indexOf(w),1);survey();
 }
 function aim(p){
   if(!p.grounded||p.y>SNOW+.1)return;
   // 루미라에게 바짝 붙어 막을 깬 직후에도 숨을 벽은 세울 수 있어야 한다.
   const at=[2.2,3,1.6,...g.steady?[1]:[]].map(r=>[p.x+Math.sin(p.face)*r,p.z+Math.cos(p.face)*r]);
   for(const [x,z] of at){
     const w=walls.find(w=>across(w,x,.1)&&Math.abs(z-w.z)<.8);
     // 달려드는 상대 앞에서는 세운 벽을 실수로 녹이지 않는다.
     if(w)return p.foe?undefined:{melt:w};
   }
   const apart=(b,x,z,gap)=>Math.abs(x-b.x)>(b.w+W)/2+gap||Math.abs(z-b.z)>(b.d+D)/2+gap;
   for(const [x,z] of at){
     if(Math.abs(x)>20||z<-22.4||z>3.2||g.steady&&Math.hypot(x-g.steady.x,z-g.steady.z)<2.6||
       p.foe&&Math.hypot(x-p.foe.x,z-p.foe.z)<1.9)continue;
     if(apart({x:p.x,z:p.z,w:.68,d:.68},x,z,.05)&&blocks.every(b=>apart(b,x,z,.1)))return {x,z};
   }
 }
 const meets=(w,x,z)=>Math.abs(x-w.x)<W/2+.7&&Math.abs(z-w.z)<D/2+.85;
 // Test the committed lane against the same wall footprint used by ram.
 // A wall beside the tell must never be advertised as a successful block.
 function guard(e,spot,distance){
   const dx=Math.sin(e.face),dz=Math.cos(e.face);
   const stops=w=>{
     for(let r=.1;r<distance;r+=.1)if(meets(w,e.x+dx*r,e.z+dz*r))return true;
     return meets(w,e.x+dx*distance,e.z+dz*distance);
   };
   if(walls.some(stops))return 'set';
   return spot&&stops(spot)?'ready':'away';
 }
 const g={walls,found,power:0,time:0,steady:false,aim,lee,guard,
   get level(){return g.power*(g.steady?1:gust(g.time))},
   get count(){return found.filter(Boolean).length},
   canRise:p=>!!front(p.x,p.z,p.y)&&!lee(p.x,p.z,p.y),
   willCover:(p,spot)=>!!spot&&!spot.melt&&behindWall({x:spot.x,z:spot.z,w:W,d:D,h:TOP},p.x,p.z,p.y),
   clear(){while(walls.length)melt(walls[0])},
   // 무언가 들이받으면 벽도 부서진다.
   ram(x,z){const w=walls.find(w=>meets(w,x,z));if(w)melt(w);return !!w},
   cast(p){
     const spot=aim(p);
     if(!spot)return;
     if(spot.melt){melt(spot.melt);return 'melt'}
     const w={x:spot.x,z:spot.z,w:W,d:D,h:TOP};
     walls.push(w);blocks.push(w);survey();
     if(walls.length>limit())melt(walls[0]);
     return 'freeze';
   },
   // 그 자리의 바람. push는 남쪽으로 미는 세기, lift는 솟는 세기다.
   at(x,z,y){
     const k=g.level*(g.steady?1:smooth(-2,-5,z));
     if(k<.02||lee(x,z,y))return {push:0,lift:0};
     const b=front(x,z,y);
     // 벽에 부딪힌 바람은 앞으로 덜 밀고 위로 더 민다.
     return b?{push:k*.35,lift:k*smooth(top(b)+OVER,top(b)+OVER-1.3,y)}:{push:k,lift:0};
   },
   // steady: 루미라가 일으키는 날개바람. 잦아들지 않고 벌판 끝까지 분다. 루미라가 떠 있는 자리에는 벽을 못 세운다.
   step(on,dt,steady=false){
     g.steady=steady;
     if(on&&!g.power)g.time=0;
     g.time+=dt;g.power=clamp(g.power+(on?dt/1.4:-dt/.8),0,1);
   },
   blow(p,dt){
     const {push,lift}=g.at(p.x,p.z,p.y);
     p.lift=p.grounded?0:lift*7.6;
     // 활공막은 등바람을 타면 실려 가고, 맞바람을 받으면 더 크게 밀린다.
     const z=Math.min(p.z+push*(p.gliding?lift>0?1:8.5+6*Math.max(0,-Math.cos(p.face)):13)*dt,4.6);
     if(z>p.z&&!blocked(p.x,z,p.y,blocks))p.z=z;
   },
   // 우체통 안의 한 장은 열어서 꺼내고, 바람에 걸린 두 장은 가까이 가면 잡힌다.
   touch:p=>sheets.findIndex((q,i)=>!found[i]&&!q.box&&Math.hypot(p.x-q.x,p.z-q.z)<1.7&&p.y>q.low&&p.y<q.h+2.2)};
 return g;
}
