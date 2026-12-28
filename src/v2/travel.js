import {ground,clamp} from './ground.js';
import {PACE} from './steed.js';

export function explorer(){
 return {x:0,z:94,y:1.76,vx:0,vz:0,vy:0,face:Math.PI,kit:false,
   grounded:true,swim:false,gliding:false,coyote:0,land:0,lift:0};
}
export function blocked(x,z,y,blocks,r=.34,veil=false){
 // step: 헤엄치다 그대로 올라설 수 있는 낮은 얼음
 // 카메라가 한 프레임에 마흔 번 넘게 묻는다. 느린 기기에서 드러나서 콜백 없이 돈다.
 for(let i=0;i<blocks.length;i++){
   const b=blocks[i];
   if(y<b.h && !b.step && Math.abs(x-b.x)<b.w*.5+r && Math.abs(z-b.z)<b.d*.5+r && !(veil&&b.canopy))return true;
 }
 return false;
}
// area: 해안이 아닌 땅. {ground,limit}으로 땅의 높이와 끝을 넘긴다.
export function advance(p,input,blocks,dt,platform,ice=false,dashing=false,area=null){
 const {x,z,run,jump,glide}=input,move=Math.hypot(x,z);
 p.land=Math.max(0,p.land-dt);
 p.coyote=p.grounded?.1:Math.max(0,p.coyote-dt);
 if(jump && p.coyote>0 && !p.swim){
   p.vy=6.6;p.grounded=false;p.coyote=0;
 }
 p.gliding=!!(p.kit&&!p.grounded&&glide&&(p.vy<.8||p.lift>0)&&!p.swim);
 if(move>.08){
   const diff=Math.atan2(x,z)-p.face;
   p.face+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*(p.gliding?5:p.riding?7:15)));
 }
 // 솟는 바람 속에서 손을 놓으면 앞으로 나가지 않고 그 자리에서 떠오른다.
 const speed=p.swim?4:p.gliding?p.lift>0?move>.08?5.2:0:9.7:p.riding?run?PACE.run:PACE.walk:run?7.7:4.8;
 const k=dashing?0:1-Math.exp(-dt*(p.riding?4.5:p.grounded?18:7));
 p.vx+=((p.gliding?Math.sin(p.face):x)*speed-p.vx)*k;
 p.vz+=((p.gliding?Math.cos(p.face):z)*speed-p.vz)*k;
 let nx=clamp(p.x+p.vx*dt,-35,38),nz=clamp(p.z+p.vz*dt,-17,101);
 if(area)[nx,nz]=area.limit(p.x+p.vx*dt,p.z+p.vz*dt);
 if(ice){
   nx=clamp(p.x+p.vx*dt,p.z>4.6?.42:-21.55,p.z>4.6?5.58:21.55);
   nz=clamp(p.z+p.vz*dt,-23.45,nx<.42||nx>5.58?4.6:15.55);
 }
 if(!blocked(nx,p.z,p.y,blocks))p.x=nx;
 if(!blocked(p.x,nz,p.y,blocks))p.z=nz;
 // A jump can clear a low rail. Catch the descending feet on the
 // same expanded footprint used by the two horizontal collision tests.
 let floor=platform??(area?.ground??ground)(p.x,p.z);
 for(const b of blocks){
   if(p.y>=b.h-(b.step?.7:0) && b.h>floor && Math.abs(p.x-b.x)<b.w*.5+.34 && Math.abs(p.z-b.z)<b.d*.5+.34)floor=b.h;
 }
 const water=floor<-.48,limit=water?-.48:floor;
 const stick=p.grounded && limit>=p.y-.36;
 // 꼭대기에서는 재빨리 잦아든다. 지나쳐 오르면 솟는 바람을 벗어나 떠밀린다.
 p.vy=p.gliding?p.lift>0?p.vy+(p.lift-p.vy)*(1-Math.exp(-dt*(p.lift<p.vy?14:5))):Math.max(p.fine?-1.9:-2.75,p.vy-13*dt):Math.max(-24,p.vy-18*dt);
 p.y+=p.vy*dt;
 if(stick || p.y<=limit){
   if(!p.grounded)p.land=.22;
   p.grounded=true;p.y=limit;p.vy=0;p.gliding=false;
 }else p.grounded=false;
 p.swim=p.grounded&&water;
 if(!area&&!p.kit&&p.grounded&&Math.abs(p.x)<6 && p.z>=45 && p.z<=56)p.kit=true;
}
