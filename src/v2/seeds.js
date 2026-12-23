import {ground} from './ground.js';
import {land} from './field.js';

// 길가의 별씨. 아무도 있다고 말해 주지 않는다. 낯선 것이 보이면 가 본다.
//  perch 꼭대기: 바람개비가 도는 바위 위에 선다      ring 꽃고리: 활공으로 하늘의 고리를 지난다
//  hop 달아나는 꽃: 다가가면 저만치 옮겨 핀다         pads 연꽃 고리: 빈 가운데를 얼린다
//  dash 잎 새긴 그루터기: 밟으면 빛기둥이 서고, 사그라지기 전에 닿는다. steed는 두 발로 모자란다
export const spots=[
 {id:'c1',kind:'perch',x:-11.44,z:62.9,h:8.9},{id:'c2',kind:'perch',x:-16,z:2,h:3.76},
 {id:'c3',kind:'ring',x:-.6,z:31,y:10,face:0},{id:'c4',kind:'ring',x:-14.2,z:23.4,y:8,face:.36},
 {id:'c5',kind:'hop',trail:[[-14,56],[-21.5,57.5],[-20.5,65.5],[-26,66.5]]},
 {id:'c6',kind:'pads',x:-4,z:22},
 {id:'c7',kind:'dash',x:26.2,z:41.5,to:[24.6,13],time:4.8},
 {id:'f1',kind:'ring',x:-31,z:-9.6,y:21.8,face:-.08,field:true},{id:'f2',kind:'ring',x:-7.8,z:-33.3,y:20.7,face:1.5,field:true},
 {id:'f3',kind:'hop',trail:[[14,48],[8,42],[3,34],[-6,36],[-10,44]],field:true},
 {id:'f4',kind:'dash',x:30,z:-10,to:[46,-32],time:4.9,field:true},
 {id:'f5',kind:'dash',x:-20,z:52,to:[24,52],time:4.9,steed:true,field:true}
];
for(const s of spots){
 const g=s.field?land:ground;
 if(s.trail){s.trail=s.trail.map(([x,z])=>({x,z,y:g(x,z)}));[s.x,s.z]=[s.trail[0].x,s.trail[0].z]}
 if(s.to)s.to={x:s.to[0],z:s.to[1],y:g(...s.to)};
 s.y??=s.h??(s.kind==='pads'?0:g(s.x,s.z));
}
// 별들판의 나무와 바위가 달리는 길과 꽃자리를 막지 않는다.
export function clearing(x,z,r=0){
 return spots.some(s=>{
   if(!s.field||s.kind==='ring')return false;
   if(s.trail)return s.trail.some(q=>Math.hypot(q.x-x,q.z-z)<2.2+r);
   const dx=s.to.x-s.x,dz=s.to.z-s.z,t=Math.max(0,Math.min(1,((x-s.x)*dx+(z-s.z)*dz)/(dx*dx+dz*dz)));
   return Math.hypot(s.x+dx*t-x,s.z+dz*t-z)<2.4+r;
 });
}
export const HEART=4,HEARTS=5;
export function seeds(saved){
 const found=new Set(spots.map(s=>s.id).filter(id=>Array.isArray(saved)&&saved.includes(id))),at={};let race=null,off=true;
 const near=(p,q,r)=>Math.hypot(p.x-q.x,p.z-q.z)<r;
 return {
   found,get race(){return race},at:s=>s.trail[at[s.id]??0],
   get hearts(){return HEARTS+Math.floor(found.size/HEART)},
   save:()=>[...found],
   // 한 번에 하나만 일어난다. 새로 찾으면 {event:'seed'}.
   step(p,region,dt,floes=[]){
     const take=(s,x,y,z)=>{found.add(s.id);race=null;return {event:'seed',spot:s,x,y,z,heart:found.size%HEART===0}};
     if(region==='ice'){race=null;return}
     if(race){
       const {spot:s}=race;
       if(!!s.field!==(region==='field'))race=null;
       else if(near(p,s.to,1.9)&&Math.abs(p.y-s.to.y)<2.4)return take(s,s.to.x,s.to.y,s.to.z);
       else if((race.left-=dt)<=0){race=null;return {event:'late',spot:s,steed:s.steed&&!p.riding}}
     }
     let stood=false;
     for(const s of spots){
       if(found.has(s.id)||!!s.field!==(region==='field'))continue;
       if(s.kind==='perch'){if(p.grounded&&near(p,s,1.3)&&Math.abs(p.y-s.h)<.3)return take(s,s.x,s.h,s.z)}
       else if(s.kind==='ring'){if(p.gliding&&Math.hypot(p.x-s.x,p.y+.9-s.y,p.z-s.z)<1.9)return take(s,s.x,s.y-.6,s.z)}
       else if(s.kind==='pads'){if(floes.some(f=>near(f,s,1.25)))return take(s,s.x,.14,s.z)}
       else if(s.kind==='hop'){
         const i=at[s.id]??0,q=s.trail[i];
         if(near(p,q,1.7)&&Math.abs(p.y-q.y)<1.5){
           if(i===s.trail.length-1)return take(s,q.x,q.y,q.z);
           at[s.id]=i+1;return {event:'hop',spot:s};
         }
       }else if(near(p,s,1.1)&&p.y<s.y+1){
         stood=true;
         // 밟고 서 있기만 해서는 다시 켜지지 않는다. 내려왔다 다시 밟는다.
         if(off&&!race){off=false;race={spot:s,left:s.time};return {event:'start',spot:s}}
       }
     }
     if(!stood)off=true;
   }
 };
}
