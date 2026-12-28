import {DECK,stayInRing} from './duelDeck.js';
import {clamp} from './ground.js';
import {express,postHint,waitingPost} from './dispatch.js';

// Angles and lengths belong to both the collision test and its painted sector.
// The sharpened tip is 2.74 from the ankle line. A pilot has a 34 cm radius.
export const REACH=3.08,SWEEP=1.05,COUNTER=.24;
const {hypot,atan2,sin,cos,PI,max,min}=Math;
const shields=['','dial','veil','blade'];
const stops=[0,21,12,0];
export const halfAngle=e=>e.intent==='sweep'?SWEEP:e.intent==='high'?.462:.305;
export function withinCut(e,p){
 const x=p.x-e.x,z=p.z-e.z,r=hypot(x,z);
 return r<=REACH&&(x*sin(e.face)+z*cos(e.face))>=r*cos(halfAngle(e));
}
// Stay on the player's side of the guard. A roll is allowed to carry
// through the opponent, but walking must not sink into its chest.
export function holdDistance(e,p,dashing){
 stayInRing(p);
 if(dashing)return;
 const x=p.x-e.x,z=p.z-e.z,d=hypot(x,z);
 if(d>=1.43)return;
 const u=d>.001?x/d:sin(e.face),v=d>.001?z/d:cos(e.face);
 p.x=e.x+u*1.43;p.z=e.z+v*1.43;
 const into=u*p.vx+v*p.vz;
 if(into<0){p.vx-=into*u;p.vz-=into*v}
}
export function postmaster(){
 return {name:'우편 검객 돛새',id:4,kind:'tern',tern:true,land:'coast',boss:false,mode:'idle',
   hp:30,max:30,x:DECK.x,z:DECK.z+2.42,y:DECK.y,face:PI,active:false,result:'',
   timer:0,delay:1,impact:0,hurt:0,flash:0,clock:0,lights:0,clash:0,guard:'',intent:'',deflect:0,turn:0,speed:0,stride:0,
   express:false,letter:null,stamps:0,throws:0,lastPost:''};
}

export function fencing(e,emit){
 // Leave a narrowing line in the last stance. First telegraph a broad cut,
 // then step to the other foot for a quicker thrust or overhead strike.
 function salute(phase){
   Object.assign(e,{phase,guard:shields[phase],lights:0,mode:'salute',timer:1.12,
     delay:1.12,turn:0,impact:0,speed:0,misses:0,deflect:0});
   e.intent='';emit('salute',e);
 }
 const post=express(e,emit,()=>salute(3));
 function begin(advanced=false){
   Object.assign(e,postmaster(),{active:true,hurt:0,dead:false,contact:null});
   salute(1);if(advanced)post.begin();
 }
 function end(result){
   e.letter=null;e.active=false;e.result=result;e.mode='yield';e.guard='';e.timer=1.16;
   e.speed=e.hurt=e.impact=e.lights=e.deflect=e.clash=0;
 }
 // A heel lands each time cos(stride) changes sign in the boot rig.
 function step(dt){
   const from=e.stride;
   e.stride+=dt*min(1,e.speed/3)*9.8;
   if(cos(from)*cos(e.stride)<=0)emit('deckStep',e);
 }
 function move(dx,dz){
   e.x+=dx;e.z+=dz;stayInRing(e,DECK.bound-1.45);
 }
 function face(p,dt){
   const target=atan2(p.x-e.x,p.z-e.z)-e.face;
   e.face+=clamp(atan2(sin(target),cos(target)),-dt*5.72,dt*5.72);
 }
 function lower(why,span){
   e.guard='';e.mode='rest';e.timer=e.delay=span;
   e.impact=e.speed=0;e.opened=why;
   e.clash=why==='counter'?.28:0;e.flash=.56;emit('unseal',e,why);
 }
 function tick(a,p,dt,hit){
   e.clock+=dt;
   const last=e.timer;
   for(const key of ['hurt','timer','impact','deflect','flash','clash'])e[key]=max(0,(e[key]||0)-dt);
   e.speed=0;
   if(waitingPost(e)){
     if(!e.letter)face(p,dt);
     // Preserve throwing room during the wind-up. A sidestep after release
     // is never followed by either the dial or the marked spot.
     const gap=hypot(p.x-e.x,p.z-e.z);
     if(!e.letter&&e.mode!=='woven'&&gap<4.81){
       e.speed=min(2.79,(4.81-gap)*4.75);
       move(-sin(e.face)*e.speed*dt,-cos(e.face)*e.speed*dt);step(dt);
     }
     post.tick(a,p,hit);return;
   }
   if(e.mode==='wind'){
     // Commit to a heading. Leaving the painted arc remains legal until contact.
     if(last>.172&&e.timer<=.172)emit('feint',e);
     if(!e.timer){
       if(!a.guard&&p.y<e.y+1.14&&withinCut(e,p))hit(p,e);
       e.mode='follow';e.impact=.55;e.timer=.69;
       emit('fenceCut',e);
     }
     return;
   }
   if(e.mode==='follow'){
     if(e.timer>.33)return;
     if(last>.33&&e.phase===3&&++e.misses>=2){
       e.misses=0;lower('pause',1.48);return;
     }
     if(e.timer)return;
   }
   face(p,dt);
   const d=hypot(p.x-e.x,p.z-e.z);
   const dx=sin(e.face),dz=cos(e.face);
   if(e.mode==='salute'){
     // Restore space after a phase break, without jumping across the ring.
     if(e.phase>1&&d<4.08&&e.timer>.1){
       e.speed=min(3.16,(4.08-d)*6);
       move(-dx*dt*e.speed,-dz*dt*e.speed);step(dt);
     }
     if(e.timer)return;
   }
   if(e.mode==='rest'){
     if(e.timer)return;
     e.guard=shields[e.phase];e.lights=0;
     a.arm.erase();emit('guardUp',e);
   }
   e.mode='chase';
   const dot=(p.x-e.x)*dx+(p.z-e.z)*dz;
   if(d<=2.61&&dot>=d*.98){
     e.turn++;
     e.intent=e.phase===1?'sweep':e.phase===2?(e.turn%2?'high':'sweep'):
       ['drive','sweep','high'][(e.turn-1)%3];
     e.timer=e.delay=e.intent==='sweep'?1.12:e.intent==='drive'?.843:1.03;
     e.mode='wind';emit('tell',e);return;
   }
   if(dot<d*.83||d<1.31)return;
   e.speed=2.87+e.phase*.329;
   const veer=clamp((d-3)/2,0,1)*sin(e.clock*3.1)*.59;
   move((dx+dz*veer)*e.speed*dt,(dz-dx*veer)*e.speed*dt);step(dt);
 }
 // A perfectly timed sword can unlock any stance. The fixed rule for a
 // normal input is three live shots, an unfurling flower, then a sword.
 function shield(a,art,rank,parry){
   if(!e.guard)return false;
   if(waitingPost(e))return true;
   if(art==='sword'&&(parry||a.riposte)){
     lower(parry?'counter':'return',3.18);return false;
   }
   if(e.guard==='dial'&&art==='gun'){
     e.deflect=.139;
     a.arm.ray.socket=e.lights++;
     a.arm.tag(e);emit('socket',e,art);
     if(e.lights===3){
       // The lenses stay lit if the first two were spaced farther apart.
       for(let i=a.arm.stars;i<3;i++)a.arm.tag(e);
       lower('gun',3.1);
     }
     return true;
   }
   if(e.guard==='veil'&&art==='spell'&&rank>=1){
     lower('spell',3.24);return false;
   }
   e.deflect=.192;
   if(art==='gun')a.arm.ray.socket=-1;
   return true;
 }
 function advance(a,n){
   const stop=stops[e.phase];
   e.hp=max(stop,e.hp-n);
   if(e.hp===stop&&stop>0){
     a.arm.erase();salute(e.phase+1);
   }
 }
 return {begin,end,tick,shield,advance,post};
}

// Keep the message about the action that works *now* short enough for a
// phone. The physical cut and the last-instant command use the same timer.
// The sword has a slightly longer window than a perfect dodge. Tell the
// player which one to prepare, and keep that cue through contact. Both
// inputs still work. If a roll is cooling down the sword can cover it.
const teachBlade=(e,a)=>e.phase===2||a.cool>e.timer;
export function parryCue(e,p,a){
 return e.tern&&e.mode==='wind'&&e.timer<COUNTER&&teachBlade(e,a)&&
   !a.swing&&!a.cast&&!a.dash&&p.grounded&&!p.swim&&withinCut(e,p);
}
export function fencingHint(e,p,a,touch){
 if(waitingPost(e))return postHint(e,p,a,touch);
 const {arm}=a,close=hypot(e.x-p.x,e.z-p.z)<=3.7;
 const strike=touch?'검':'J',dodge=touch?'회피':'K',flower=touch?'마법':'I',gun=touch?'별총':'G';
 if(e.mode==='wind'){
   if(parryCue(e,p,a))return '지금 '+strike+' 받아치기!';
   const tell=e.intent==='drive'?'찌르기':e.intent==='high'?'내려베기':'가로베기';
   if(!withinCut(e,p))return '칼끝을 피했어요';
   if(teachBlade(e,a))return tell+' · '+strike+' 준비';
   if(e.timer<.72||e.guard==='blade')return tell+' · '+dodge+' 옆으로';
 }
 if(arm.holding==='spell')return arm.rank===2?'활짝 핀 별꽃 · 떼기!':arm.rank?'꽃봉오리 · 더 모으기':'별빛 모으는 중';
 if(a.shot?.art==='spell')return '별꽃 발사!';
 if(!e.guard){
   if(e.timer<.56)return '곧 방어 자세!';
   if(arm.starlit(e)&&!a.spell)return '별무늬 · '+flower+' 길게!';
   if(a.beat&&!a.queued)return '지금 '+strike+' 한 번 더!';
   if(a.zeal>=1&&close)return (touch?'지금':'U')+' 필살기!';
   return close?'빈틈! '+strike+' 연속 공격':'빈틈! '+gun+' 길게';
 }
 if(e.guard==='dial')return gun+' 길게 · 불빛 '+e.lights+' / 3';
 if(e.guard==='veil')return a.spell?'빛날 때 '+strike+' 받아치기':'꽃방패 · '+flower+' 길게';
 return '공격 직전 '+dodge+' → '+strike;
}
export const instructions='우편 검객 돛새와의 대련\n나침반의 세 불빛은 별총으로, 꽃방패는 모은 마법으로 열어요. 칼을 내밀면 맞기 직전 검을 눌러 받아치거나, 회피한 뒤 바로 베세요. 대련을 마치면 원래 체력과 별빛이 돌아와요.';
