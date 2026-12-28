// A sealed airmail challenge. The courier keeps the throw, strike window
// and landing site in world space. Rendering and advice read this clock.
import {BLOOM} from './arsenal.js';
const {sin,cos,PI,hypot,max,min}=Math;
const seals={gun:1,spell:2,sword:4};
const names={gun:'별총',spell:'별꽃',sword:'검'};
export const PARRY=.262,LANDING=1.39;
export const countSeals=bits=>(bits&1)+(bits>>1&1)+(bits>>2&1);
export const waitingPost=e=>e?.guard==='post';
const inside=(e,p)=>hypot(e.letter.tx-p.x,e.letter.tz-p.z)<=LANDING&&p.y<e.y+1.24;
export const envelopeOpen=e=>e?.mode==='inbound'&&e.timer<=e.delay*.818&&e.timer>PARRY;
export const atBlade=(e,p)=>e?.mode==='inbound'&&e.timer<=PARRY&&e.timer>0&&inside(e,p);
export const canCatch=(e,p)=>e?.mode==='inbound'&&e.timer<=.39&&inside(e,p);
const ease=f=>f*f*(3-2*f);
function set(e,mode,span){
 e.mode=mode;e.timer=e.delay=span;
}
// The last pose on the compass and the first world-space flight sample
// share a point just forward of its raised face.
export function releasePoint(e,out){
 const u=sin(e.face),v=cos(e.face);
 out.x=e.x+u*1.536+v*.373;out.z=e.z+v*1.536-u*.373;out.y=e.y+1.786;
 return out;
}
function launch(e,p,emit){
 const u=sin(e.face),v=cos(e.face);
 const {x,y,z}=releasePoint(e,{});
 e.letter={x,y,z,fromX:x,fromY:y,fromZ:z,tx:p.x,tz:p.z,ax:u,az:v,
   turn:++e.throws%2?1:-1,reverse:false,art:'',open:false};
 set(e,'inbound',1.23-.091*countSeals(e.stamps));
 emit('postFlight',e);
}
function incoming(e){
 const m=e.letter,f=1-e.timer/e.delay;
 // The spiral uncurls before it reaches the player's blade. The mark on the
 // deck below it never follows a sidestep after the letter leaves the guard.
 const k=ease(f),curl=sin(PI*f)*m.turn*1.21;
 m.x=m.fromX+(m.tx-m.fromX)*k+curl*m.az;
 m.z=m.fromZ+(m.tz-m.fromZ)*k-curl*m.ax;
 m.y=m.fromY+(e.y+1.22-m.fromY)*f+.886*sin(f*PI);
}
function reflect(e,art,emit){
 const m=e.letter;
 m.art=art;m.reverse=true;m.open=false;
 m.fromX=m.x;m.fromY=m.y;m.fromZ=m.z;
 set(e,'redirect',art==='sword'?.562:.399);
 emit(art==='sword'?'postSword':'postShot',e,art);
}
function returning(e){
 const m=e.letter,f=1-e.timer/e.delay;
 const k=ease(f),curl=-sin(PI*f)*m.turn*.812;
 m.x=m.fromX+(e.x+m.ax*1.01+m.az*.375-m.fromX)*k+curl*m.az;
 m.z=m.fromZ+(e.z+m.az*1.01-m.ax*.375-m.fromZ)*k-curl*m.ax;
 m.y=m.fromY+(e.y+1.41-m.fromY)*k+.691*sin(PI*f);
}
function reset(e,why,delay){
 e.letter=null;e.lastPost=why;set(e,'restamp',delay);
}
export function express(e,emit,finale){
 function begin(){
   e.hp=e.max=36;e.express=true;e.guard='post';
   e.throws=e.stamps=0;e.lastPost='';
 }
 function deliver(a,art){
   if(e.stamps&seals[art]){
     emit('repeatSeal',e,art);
     reset(e,'again',1.04);return;
   }
   e.hp-=8;e.stamps|=seals[art];e.lights=countSeals(e.stamps);e.hurt=.21;
   a.zeal=Math.min(1,a.zeal+.218);
   e.contact={heavy:true,art,rank:art==='spell'?2:0,amount:8,delivered:true};
   reset(e,art,1.06);emit('deliver',e,art);
 }
 // A bullet intercepts the moving seal, not the much larger torso.
 function receive(a,art){
   if(art==='gun'&&envelopeOpen(e)){
     const m=e.letter;
     Object.assign(a.arm.ray,{x:m.x,y:m.y,z:m.z,envelope:true});
     a.arm.release(null,'gun');
     reflect(e,art,emit);return true;
   }
   if(art==='spell'&&e.mode==='woven'){
     deliver(a,art);return true;
   }
   return false;
 }
 function flick(p){
   if(!atBlade(e,p))return false;
   reflect(e,'sword',emit);return true;
 }
 function tick(a,p,hit){
   const arm=a.arm;
   if(e.mode==='salute'||e.mode==='restamp'){
     if(!e.timer){
       if(e.stamps===7){finale();return}
       set(e,'posture',.87);
       emit('postLift',e);
     }
   }else if(e.mode==='posture'){
     if(!e.timer)launch(e,p,emit);
   }else if(e.mode==='inbound'){
     incoming(e);
     const m=e.letter;
     if(!m.open&&envelopeOpen(e)){m.open=true;emit('postOpen',e)}
     if(m.open&&e.timer<=PARRY){
       m.open=false;
       if(inside(e,p))emit('postClose',e);
     }
     if(canCatch(e,p)&&arm.holding==='spell'&&arm.rank>=1&&!a.dash){
       // Reserve a fresh release window. Holding through the catch still
       // expires through the normal spell limit and casts exactly once.
       arm.age=BLOOM;arm.rank=2;
       m.art='spell';
       set(e,'held',1.09);emit('postCatch',e,'spell');
       return;
     }
     if(!e.timer){
       const caught=!a.guard&&inside(e,p);
       if(caught)hit(p,e);
       else emit('postMiss',e);
       reset(e,caught?'hurt':'miss',1.12);
     }
   }else if(e.mode==='held'){
     if(a.shot?.art==='spell'&&a.shot.rank>=1){
       // Carry the same folded letter on the flower until impact.
       set(e,'woven',a.shot.duration+.31);
     }else if(!arm.holding||arm.holding!=='spell'||!e.timer)reset(e,'lost',.91);
   }else if(e.mode==='woven'){
     if(!a.shot||!e.timer)reset(e,'lost',.91);
   }else if(e.mode==='redirect'){
     returning(e);
     if(!e.timer)deliver(a,e.letter.art);
   }
 }
 return {begin,receive,flick,tick};
}

export function preferred(e,a){
 if(!(e.stamps&1)&&a.arm.rounds)return 'gun';
 if(!(e.stamps&2)&&!a.spell)return 'spell';
 if(!(e.stamps&4))return 'sword';
 return !(e.stamps&1)?'gun':'spell';
}
export function postHint(e,p,a,touch){
 const gun=touch?'별총':'G',spell=touch?'마법':'I',cut=touch?'검':'J';
 if(e.mode==='redirect')return e.letter.art==='gun'?'봉인 명중!':'편지 되치기!';
 if(e.mode==='held')return '잡았다! '+spell+' 떼기';
 if(e.mode==='woven')return '편지를 품은 별꽃!';
 if(e.mode==='restamp'){
   if(e.lastPost==='again')return '이미 찍은 소인 · 다른 무기로!';
   if(names[e.lastPost])return names[e.lastPost]+' 소인 · '+e.lights+' / 3';
   if(e.lastPost==='hurt')return '붉은 원을 피하거나 받아내세요';
   if(e.lastPost==='miss')return '피했다! 다음 편지를 노려요';
   if(e.lastPost==='lost')return '놓쳤어요 · 잡은 뒤 떼세요';
 }
 const aim=preferred(e,a);
 if(e.mode==='inbound'){
   if(a.arm.holding==='spell')return a.arm.rank?'꽃을 펴고 기다리세요':spell+' 꾹 · 꽃을 피우세요';
   if(atBlade(e,p))return '지금 '+cut+' 되치기!';
   if(!inside(e,p)&&aim!=='gun')return '안전해요 · 원 안에서 받아요';
   if(aim==='gun'&&envelopeOpen(e))return '지금 '+gun+' 봉인 요격!';
   if(aim==='spell'&&!a.spell)return '지금 '+spell+' 길게!';
 }
 if(aim==='gun')return '봉인이 열리면 '+gun+'!';
 if(aim==='spell')return a.spell?'마법 준비 중 · 옆으로':'날아오면 '+spell+' 길게';
 return '닿기 직전 '+cut+' 되치기';
}

export const postGuide='역풍의 편지\n봉인이 열리면 별총으로 맞히고, 날아올 때 마법을 모아 잡은 뒤 손을 떼세요. 몸에 닿기 직전에는 검으로 돌려보낼 수 있어요. 순서와 상관없이 각 무기로 한 번씩 성공하면 돛새가 검을 뽑아요.';
