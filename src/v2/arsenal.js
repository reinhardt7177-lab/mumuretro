// 별총과 별꽃 마법. 손을 뗀 시점과 전투 시계가 다를 수 있다.
// 총의 첫 발은 다음 판정까지 보존하고 이후 두 발만 누르고 있는 동안 내보낸다.
import {canReachCrown,crownPoint} from './crown.js';
export const CHAMBER=3,INTERVAL=.24,REFILL=1.32,ETCH=3.6;
export const RECOIL=.21;
// The glint on the cylinder and the notch under G share this interval.
export const QUICK_OPEN=.40,QUICK_CLOSE=.68;
export function wheelPosition(rounds,kick){
  // Stay on the current chamber through peak recoil. The next one clicks
  // into place before the barrel returns, without spinning backwards.
  const t=Math.max(0,Math.min(1,(kick/RECOIL-.16)/.7));
  return CHAMBER-rounds-t*t*(3-2*t);
}
export const BUD=.36,BLOOM=.8,CAST_LIMIT=1.28;
export const flightTime=(distance,magic)=>Math.min(.5,.14+distance/(magic?23:32));
// The break can close while the spell is in flight. Allow a short reaction
// time when choosing whether to wait for the next flower stage.
export function releaseCue(remaining,distance,age){
 const spare=remaining-flightTime(distance,true);
 if(spare<=0)return '갑옷이 먼저 돌아와요';
 const toNext=(age<BUD?BUD:BLOOM)-age;
 if(spare<.23+Math.max(0,toNext))return '곧 갑옷 복구 · 지금 떼기!';
 return '';
}
export const heartHeight=e=>e.y+(e.up||0)+(e.tern?1.31:e.royal?(e.air?2.95:1.46):e.boss?1.19:.78);

// At launch, capture the heading and hand once. A camera pan cannot bend
// a missile around a pillar. These coefficients match starfx.rs::flight.
export const targetHeight=e=>e.boss?e.y+(e.royal?(e.air?3.5:2):1.54):heartHeight(e);
export function flightFraction(shot,t=shot.t){
 const start=shot.charge>.12?0:.23;
 return Math.max(0,Math.min(1,(t/shot.duration-start)/(1-start)));
}
export function shotTarget(s,o){
 const {e}=s;
 if(s.high&&e.royal&&e.air)return crownPoint(e,o);
 o.x=e.x;o.y=targetHeight(e);o.z=e.z;
 return o;
}
export function flightPoint(s,f,o){
 shotTarget(s,o);
 const bend=4*f*(1-f),magic=s.art==='spell',side=bend*(magic?.98:-.42);
 o.x=s.x+(o.x-s.x)*f+side*Math.cos(s.yaw);
 o.z=s.z+(o.z-s.z)*f-side*Math.sin(s.yaw);
 o.y=s.y+(o.y-s.y)*f+bend*(magic?.63:.44);
 return o;
}
// Only walk the part covered in this tick. Projectiles use a narrow test
// separate from the enemy's walking radius. The visual follows the same
// curve, including changes of position and height of a moving target.
export function advanceShot(s,dt,ground,blocked,nock){
 const from=flightFraction(s),to=flightFraction(s,s.t+=dt);
 if(!to)return;
 if(!s.last){
   nock?.(s);
   s.last={x:s.x,y:s.y,z:s.z};
   s.next={};
 }
 // Split long frames into short pieces of the quadratic arc. A single
 // chord would cut through cover under the high point at low frame rates.
 const n=Math.max(1,Math.ceil((to-from)*14));
 for(let i=1;i<=n;i++){
   flightPoint(s,from+(to-from)*i/n,s.next);
   const wall=lineImpact(s.last,s.next,ground,blocked,true);
   if(wall)return wall;
   const swap=s.last;s.last=s.next;s.next=swap;
 }
}
function lineImpact(p,q,ground,blocked,includeEnd=false){
 const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z;
 const n=Math.max(1,Math.ceil(Math.hypot(x,y,z)/.058));
 for(let i=1;i<n+Number(includeEnd);i++){
   const t=i/n,u=p.x+x*t,h=p.y+y*t,v=p.z+z*t;
   if(blocked(u,v,h)||ground(u,v)>h)return {x:u,y:h,z:v,clear:false};
 }
}
export function cutBarrier(p,e,ground,blocked){
 const q=canReachCrown(e,p)?crownPoint(e,{}):{x:e.x,y:heartHeight(e),z:e.z};
 return lineImpact({x:p.x,y:p.y+1.08,z:p.z},q,ground,blocked);
}
function trace(p,e,ground,blocked){
 const q=canReachCrown(e,p)?crownPoint(e,{clear:true,crown:true}):{x:e.x,y:heartHeight(e),z:e.z,clear:true};
 return lineImpact({x:p.x,y:p.y+1.16,z:p.z},q,ground,blocked)||q;
}
export function arsenal(a,emit,steady,fire,closeOpening){
 let target=null,engraved=null,first=false,held=false,interval=0;
 let primed=false;
 const arm={
   holding:null,wind:null,age:0,rank:0,rounds:CHAMBER,refill:0,stars:0,fade:0,
   ray:null,kick:0,aim:0,sighting:false,
   get quick(){
     const progress=1-arm.refill/REFILL;
     return arm.reloading&&!arm.holding&&!a.queued&&!a.windReady&&progress>=QUICK_OPEN&&progress<QUICK_CLOSE;
   },
   get reloading(){return a.art==='gun'&&!arm.rounds&&!!a.foe&&a.hp>0&&!a.hurt&&!a.dash},
   sight(p,on){
     arm.sighting=!!(on&&a.foe&&a.hp&&steady(p)&&!a.dash&&!a.swing&&!a.cast&&arm.holding!=='spell');
     if(arm.sighting){a.art='gun';a.angle=p.face=Math.atan2(a.foe.x-p.x,a.foe.z-p.z)}
     return arm.sighting;
   },
   starlit(e){return !!e&&engraved===e&&arm.stars===CHAMBER},
   erase(){engraved=null;arm.stars=arm.fade=0},
   tag(e){
     if(engraved!==e)arm.erase();
     const complete=arm.stars===CHAMBER;
     engraved=e;
     arm.stars=Math.min(CHAMBER,arm.stars+1);
     arm.fade=arm.stars===CHAMBER?ETCH:1.56;
     if(!complete&&arm.stars===CHAMBER)emit('inscribe',e,'gun');
   },
   cancel(){
     target=arm.wind=arm.holding=null;first=held=primed=false;
     arm.sighting=false;arm.age=arm.rank=arm.kick=arm.aim=0;
   },
   reset(){
     arm.cancel();arm.erase();arm.rounds=CHAMBER;arm.ray=null;
     arm.refill=interval=0;
   },
   press(p,art){
     const gun=art==='gun',wind=a.windReady;
     if(!a.foe||!a.hp||!steady(p)||a.dash&&!wind||a.queued||arm.wind||arm.holding===art||(!gun&&art!=='spell'))return false;
     const quick=gun&&arm.quick;
     if(gun?!wind&&!quick&&(!arm.rounds||interval>.125):a.spell>0)return false;
     // 다음 손짓을 조금 일찍 눌러도 직전 동작이 끝난 뒤 이어진다.
     if(Math.max(a.cast,a.swing,a.shot?a.shot.duration-a.shot.t:0)>.15)return false;
     const sighting=gun&&arm.sighting;
     arm.cancel();arm.sighting=sighting;primed=quick;target=a.foe;arm.holding=art;first=held=true;
     // Commit once, even for a tap between two ticks. Spend no ammo or spell
     // cooldown until the pilot has both feet back on the ground.
     if(wind){closeOpening();arm.wind=art;emit('windPick',target,art)}
     if(!a.dash&&!a.swing&&!a.cast&&!a.shot&&!gun)begin(p);
     return true;
   },
   release(p,art){
     if(arm.holding!==art)return false;
     held=false;
     if(first)return true;
     if(art==='gun'){target=arm.holding=null;return true}
     return cast(p);
   },
   step(p,dt,ground,blocked){
     if(interval>0)interval-=dt;
     arm.kick=Math.max(0,arm.kick-dt);
     arm.aim=Math.max(0,arm.aim-dt);
     if(arm.sighting||arm.aim){
       if(!a.foe||!steady(p)||!a.hp)arm.sighting=false;
       else a.angle=p.face=Math.atan2(a.foe.x-p.x,a.foe.z-p.z);
     }else if(!arm.holding&&a.art==='gun'&&!a.cast&&!arm.reloading)a.art='sword';
     if(arm.refill>0){
       const before=1-arm.refill/REFILL;
       arm.refill=Math.max(0,arm.refill-dt);
       if(before<QUICK_OPEN&&arm.quick)emit('prime',a.foe,'gun');
       if(!arm.refill){
         arm.rounds=CHAMBER;
         if(a.foe&&a.hp)emit('reload',a.foe,'gun');
       }
     }
     if(engraved&&(engraved!==a.foe||!a.hp||(arm.fade-=dt)<=0))arm.erase();
     if(!target)return;
     if(!a.hp||a.foe!==target||!steady(p)||a.dash&&!arm.wind){arm.cancel();return}
     if(a.dash)return;
     if(a.swing||a.cast||a.shot)return;
     const gun=arm.holding==='gun';
     if(first&&!gun)begin(p);
     a.angle=p.face=Math.atan2(target.x-p.x,target.z-p.z);
     if(gun){
       if(!arm.wind&&interval>1e-7)return;
       interval=INTERVAL+(first?0:interval);
       const e=target,quick=primed,wind=arm.wind==='gun';
       arm.wind=null;
       // Take the new cartridge only at fire time. Cancelled input costs nothing.
       if(quick){arm.rounds=CHAMBER;primed=false}
       first=false;
       if(!wind){arm.rounds--;arm.refill=REFILL}
       arm.kick=RECOIL;arm.aim=.56;
       a.art='gun';a.cast=.135;a.chain=a.beat=0;a.riposte=a.inTime=false;
       arm.ray=trace(p,e,ground,blocked);arm.ray.quick=quick;arm.ray.wind=wind;
       if(!held||!arm.rounds)target=arm.holding=null;
       if(wind)emit('windShot',e,'gun');
       if(quick)emit('snap',e,'gun');
       emit('pistol',e,'gun');
       if(arm.ray.clear)fire(e,p);
       else{arm.erase();emit('obstructed',e,'gun')}
       return;
     }
     arm.age+=dt;
     const rank=arm.age>=BLOOM-1e-7?2:arm.age>=BUD-1e-7?1:0;
     if(rank>arm.rank){arm.rank=rank;emit(rank===2?'blossom':'bud',target,'spell')}
     if(!held||arm.age>=CAST_LIMIT-1e-7)cast(p);
   },
 };
 function begin(p){
   first=false;
   a.angle=p.face=Math.atan2(target.x-p.x,target.z-p.z);
   a.art='spell';a.chain=a.beat=0;a.inTime=a.riposte=false;
   if(arm.wind){arm.age=BUD;arm.rank=1;emit('windBud',target,'spell')}
   emit('gather',target,'spell');
 }
 function cast(p){
   const e=target,power=arm.rank,cast={charge:arm.age,wind:!!arm.wind};
   arm.cancel();
   return !!e&&e===a.foe&&a.attack(p,'spell',power,false,cast);
 }
 return arm;
}
