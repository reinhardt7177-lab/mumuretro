import {ground,smooth} from './ground.js';

// Off the main road. The current only catches a deliberate open sail, so
// walking, short jumps and the scripted final ascent are unchanged.
export const sites=[
 ['cape','나루 언덕',5,73,0,77],
 ['grove','서쪽 솔숲',-12,54,-1,59],
 ['falls','동쪽 벼랑',8.5,45,.4,49]
].map(([id,name,x,z,sx,sz])=>({id,name,x,z,sx,sz,y:ground(x,z)}));

export function bellTrail(saved){
 const heard=new Set(sites.filter(b=>Array.isArray(saved)&&saved.includes(b.id)).map(b=>b.id));
 const close=(p,b,r)=>Math.hypot(p.x-b.x,p.z-b.z)<r;
 const full=()=>heard.size===sites.length;
 return {
   heard,full,
   near(p){
     const at=sites.find(b=>!heard.has(b.id)&&close(p,b,2.45)&&Math.abs(p.y-b.y)<2.65);
     if(at)return {id:'windBell',at,label:at.name+' · 바람종 울리기'};
   },
   ring(at,kit){
     heard.add(at.id);
     const tip=kit?'종 곁에서 점프를 길게 눌러 날아보세요':'바람고개에서 날개를 펼치면 이 바람을 탈 수 있어요';
     return full()?'세 바람이 이어졌어요 · 활공할 때 비단잉어가 함께 날아요':
       at.name+'의 바람종 '+heard.size+' / '+sites.length+' · '+tip;
   },
   lift(p,glide){
     if(!glide||!p.kit||p.grounded||p.swim||p.riding||!heard.size)return;
     for(const b of sites){
       if(!heard.has(b.id)||!close(p,b,3.35))continue;
       const top=b.y+(full()?12:8.5);
       const lift=7.8*smooth(top,top-2.5,p.y);
       if(lift>.06)p.lift=Math.max(p.lift,lift);
     }
   }
 };
}
