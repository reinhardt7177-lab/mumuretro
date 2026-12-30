import {HIGH,crownPoint,restTime} from './crown.js';
import {BLADE_GAP,divePlan,dropToSnow} from './plunge.js';
import {arsenal,flightTime,advanceShot,cutBarrier} from './arsenal.js';
import {fencing,postmaster,withinCut,holdDistance,COUNTER} from './fencing.js';
import {placePlayer,readyAtDeck} from './duelDeck.js';
// The tell is locked in world space. Leaving it or dodging before impact
// avoids damage. All intervals are in simulation seconds, including hit stop.
//
// 루미라는 잠든 채 싸운다. 날개바람이 불 때 눈벽 앞에서 솟아올라야 머리 위 서리 보석에 손이 닿고,
// 백야의 나비춤은 벽 뒤에서만 비껴간다. 바람과 벽의 규칙은 gale.js에 있다. 여기서는 언제 부는지만 정한다.
export {HIGH};
// 세 번 베기의 박자. long 초 가운데 wind까지 젖히고 hit에 닿는다. 셋째는 크게 들었다 내리찍는다.
// 가벼운 적은 세 번을 다 맞아야 쓰러진다(1+2+4).
export const SWING={
 1:{long:.46,wind:.27,hit:.41,end:.54,blow:1,lunge:.42},
 2:{long:.45,wind:.24,hit:.39,end:.52,blow:2,lunge:.42},
 3:{long:.82,wind:.37,hit:.50,end:.55,blow:4,lunge:.95},
 // 필살기. 별빛이 가득 차야 한 번 쓴다. reach: 닿는 거리, chill: 굳는 시간, sure: 베는 동안 안 맞는다.
 4:{long:1.0,wind:.22,hit:.42,end:.76,blow:7,lunge:.7,reach:4.9},
 5:{long:.95,wind:.38,hit:.50,end:.56,blow:5,lunge:.5,reach:7,chill:2.6},
 6:{long:.78,wind:.28,hit:.46,end:.60,blow:6,lunge:5.4,reach:3.7,from:9,sure:true},
 7:{long:1.15,wind:.40,hit:.62,end:.66,blow:6,lunge:0,reach:11},
};
const FILL=[0,.09,.11,.2];
// 적이 찍어 둔 자리에 서서 마지막 0.18초 안에 비키면, 다음 한 번만 되밟을 수 있다.
export const LAST_STEP=.18,RETURN_TIME=.56,DODGE_TIME=.26,DODGE_WAIT=.78;
const RUSTLE=LAST_STEP+.215;
const RETURN_STEP=3.05;
export const BEAT=.16;
// 닿기까지 남은 구간만 적분한다. 저속 프레임이나 벽 앞에서도 목적지로 순간 이동하지 않는다.
export function bladeStep(a,p,dt,free){
 if(!a.swing||a.dive||a.dash||!p.grounded||p.swim)return;
 const cut=SWING[a.combo],e=a.foe,from=cut.wind*.55;
 const t=1-a.swing/cut.long;
 if(t>=cut.hit||t+dt/cut.long<=from)return;
 const start=Math.max(from,t),end=Math.min(cut.hit,t+dt/cut.long);
 const distanceLeft=e?Math.hypot(e.x-p.x,e.z-p.z)-(e.boss?BLADE_GAP:1.55):Infinity;
 const lunge=a.riposte?RETURN_STEP:cut.lunge+(a.combo<4&&a.arm?.starlit(e)?1.35:a.inTime?.21:0);
 let go=Math.min(distanceLeft,lunge*(e?1:.6)*(end-start)/(cut.hit-from));
 const dx=Math.sin(a.angle),dz=Math.cos(a.angle);
 while(go>1e-7){
   const step=Math.min(.15,go),x=p.x+dx*step,z=p.z+dz*step;
   if(!free(x,z))break;
   p.x=x;p.z=z;go-=step;
 }
}
const SHOVE=.17,REBOUND=.21;
const GUST=4.4;
// 싸움터의 가장자리. 루미라의 몸도 지나갈 수 없다.
export function fence(p){
 p.x=Math.min(8.7,Math.max(-2.7,p.x));p.z=Math.min(.4,Math.max(-16.9,p.z));
 const dx=p.x-3,dz=p.z+10,r=Math.hypot(dx,dz);
 if(r<1.48){p.x=3+dx*1.48/(r||1);p.z=-10+(r?dz/r:1)*1.48}
}
// 싸우는 동안에는 솟는 바람에 닿으면 활공막이 저절로 펴진다. 손은 무기를 쥐어야 한다.
// 나비춤이 오면 접힌다. 떠 있는 채로는 벽 뒤에 못 숨는다.
export const aloft=(a,p)=>a.trial&&!a.queen.storm&&(p.lift>0||p.gliding&&p.vy>-1&&a.blowing);
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
// 별들판의 방울이들. 물리쳐도 멀리 갔다 오면 다시 나온다. 새 필살기를 써 볼 상대가 늘 있다.
const wilds=[['풀숲 방울이',24.5,1,9],['이슬 방울이',-11,-27,10],['나무그늘 방울이',-14,9,12],['바닷가 방울이',30,40,14]];
// 저마다 다른 약점. 셋 다 이미 배운 손짓으로만 풀린다.
//  shell 돌등이: 앞은 바위다. 천천히 도니까 등 뒤로 돌아가야 한다. 거기서 셋째 칼질까지 맞으면 뒤집힌다.
//  water 물렁이: 물이라서 칼이 지나가 버린다. 얼려야 베인다.
//  wing 깃털이: 활이 닿는 높이에 떠 있다. 쏘아 떨어뜨리거나, 덮치러 내려온 틈을 벤다.
const kinds=[
 ['돌등이',14,-31,9,'field','shell'],['물렁이',-9,28,12,'field','water'],['깃털이',5,-8,8,'field','wing'],
 ['이끼 돌등이',-30,44,11,'field','shell'],['여울 물렁이',-42,14,14,'field','water'],['노을 깃털이',38,8,10,'field','wing'],
 ['꽃길 깃털이',-15,72,8,'coast','wing'],['물가 물렁이',22,83,12,'coast','water']
];
const AWAY=22,TURN=1.2,SOAR=2.7,ICED=3.6;
const roster=[
 ['들꽃 방울이',-3.38,68,4],['개울 방울이',22,55,5],['서리갈기',3,-9,45]
];
// 서리갈기의 갈기는 얼음 갑옷이다. 눈벽을 들이받아야 깨지고, 어지러운 동안에만 칼이 든다.
// The HUD and the damage check use the same armoured arc.
export function facesRock(p,e){
 if(e.kind!=='shell'||e.flip)return false;
 const angle=Math.atan2(p.x-e.x,p.z-e.z)-e.face;
 return Math.cos(angle)>-.1;
}
const RUSH=15;
export const LANE=6.55,DIZZY=2.8;
const beyondIce=(x,z)=>z>1.1||z< -18||Math.abs(x)>9.6||Math.hypot(x+5,z+2)<3.2;
function reset(e){
 Object.assign(e,{x:e.homeX,z:e.homeZ,hp:e.max,mode:'idle',timer:0,hurt:0,face:0,turn:0,
   pattern:0,second:false,split:0,impact:0,breath:0,sigh:false,stun:0,shove:0,far:0,blow:1,flip:0,ice:0,up:e.kind==='wing'?SOAR:0,armor:e.boss&&!e.royal,left:0});
}
export function duel(data={},emit=()=>{},patterns=null){
 const foes=roster.map(([name,homeX,homeZ,max],id)=>{
   const e={id,name,homeX,homeZ,max,boss:id===2,dead:data.cleared?.[id]===true};
   e.land=id===2?'ice':'coast';reset(e);return e;
 });
 // id는 공격 모양을 고르는 번호라 해안의 두 방울이와 같은 것을 쓴다.
 wilds.forEach(([name,homeX,homeZ,max],i)=>{
   const e={id:i%2,name,homeX,homeZ,max,boss:false,land:'field',dead:false,rested:0};
   reset(e);foes.push(e);
 });
 kinds.forEach(([name,homeX,homeZ,max,land,kind],i)=>{
   const e={id:i%2,name,homeX,homeZ,max,boss:false,land,kind,wild:true,dead:false,rested:0};
   reset(e);foes.push(e);
 });
 const queen={id:3,boss:true,royal:true,name:'루미라',homeX:3,homeZ:-10,max:54};
 reset(queen);
 const fencer=postmaster(),match=fencing(fencer,emit);
 let solid=()=>false,bodyBlocked=solid,floor=()=>-Infinity;
 let loan=null,pendingStrike=null,followUp=null,hero=null,opening=null;
 function closeOpening(){opening=null;a.slip=0}
 const a={foes,queen,fencer,patterns,trial:false,ternSeal:data.ternSeal===true,expressSeal:data.expressSeal===true&&data.ternSeal===true,crowned:data.crowned===true&&foes[2].dead,
   shot:null,barrier:null,spell:0,bow:0,art:'sword',cast:0,foe:null,max:data.hearts??5,hp:Number.isInteger(data.life)&&data.life>0&&data.life<=(data.hearts??5)?data.life:data.hearts??5,
   dash:0,guard:0,hurt:0,cool:0,swing:0,chain:0,combo:0,zeal:0,dx:0,dz:0,angle:0,rebound:0,
   dive:null,canDive(p){return !!divePlan(a,p,bodyBlocked)},
   shelter:null,brace:null,slip:0,riposte:false,beat:0,inTime:false,
   get queued(){return !!followUp},
   get windReady(){
     // 돛새의 세 시험은 각자 정해진 방식으로 풀어야 한다.
     return !!opening&&opening===a.foe&&a.slip>0&&!opening.tern&&!opening.boss&&
       !a.hurt&&!a.shot&&!a.cast&&!a.swing&&!followUp;
   },
   get tempo(){
     // 칼을 미리 눌렀으면 바로 속도를 되찾는다. 입력을 기다리느라 동작을 붙잡지 않는다.
     if(!a.slip)return 1;
     const elapsed=1-a.slip/RETURN_TIME;
     return Math.max(followUp?.art==='sword'?.81:0,.34+.66*elapsed*(2-elapsed));
   },
   canSlip(p,within=LAST_STEP){
     const e=a.foe;
     return !!e&&!e.boss&&!e.lane&&!e.ice&&!e.flip&&e.kind!=='water'&&e.mode==='wind'&&e.timer>0&&e.timer<=within&&
       !a.guard&&!a.cool&&a.hp>0&&p.grounded&&!p.swim&&p.y<e.y+1.14&&inside(e,p)&&!solidBetween(p,e);
   },
   get won(){return foes[2].dead},
   get blowing(){return a.trial&&queen.breath>0},
   save(){return {life:loan?.hp??a.hp,cleared:foes.slice(0,3).map(e=>e.dead),crowned:a.crowned,
     ...(a.ternSeal?{ternSeal:true}:{}),...(a.expressSeal?{expressSeal:true}:{})}},
   challenge(p,advanced=false){
     if(a.trial||loan||a.foe||a.hp<=0||!readyAtDeck(p))return false;
     loan={hp:a.hp,max:a.max,zeal:a.zeal};
     clearHands();placePlayer(p);hero=p;
     a.foe=fencer;a.max=a.hp=5;a.zeal=0;match.begin(advanced);
     return true;
   },
   withdraw(){
     if(!loan)return false;
     finishMatch('leave');clearHands();return true;
   },
   // half: 둘째 고비에서 쓰러졌다면 거기서부터 다시 한다.
   summon(half=false){
     if(!a.won||a.trial)return false;
     a.recover();
     Object.assign(queen,{y:1.5,calm:null,phase:1,air:true,shield:false,feathers:2,facets:0,orbit:0,contact:null,mode:'hover',timer:1.8,storm:false,impact:0});
     if(half)Object.assign(queen,{hp:queen.max/2,phase:2,air:false,shield:true});
     a.trial=true;a.foe=queen;emit('awaken',queen);return true;
   },
   recover(){
     if(loan)finishMatch('leave');
     a.dive=pendingStrike=followUp=null;
     a.arm.reset();a.barrier=null;a.beat=0;a.inTime=false;
     closeOpening();a.riposte=false;
     a.hp=a.max;a.guard=1.4;a.hurt=a.dash=a.cool=a.swing=a.chain=a.rebound=0;
     a.foe=null;foes.forEach(reset);reset(queen);queen.storm=queen.shield=queen.dead=false;
     a.trial=false;a.shot=null;a.bow=a.spell=a.cast=0;a.art='sword';
   },
   dodge(p,x,z){
     if(!a.foe||a.hp<1||a.cool>0||!p.grounded||p.swim)return false;
     const exact=a.canSlip(p);
     const d=Math.hypot(x,z);
     a.dx=d>.12?x/d:-Math.cos(p.face);
     a.dz=d>.12?z/d:Math.sin(p.face);
     a.dive=pendingStrike=followUp=null;
     a.arm.cancel();a.beat=0;a.inTime=false;
     closeOpening();a.riposte=false;
     a.dash=DODGE_TIME;a.guard=Math.max(a.guard,.41);a.cool=DODGE_WAIT;a.swing=a.rebound=0;
     a.hurt=Math.min(a.hurt,a.dash);
     emit('dash',a.foe);
     if(exact){
       a.slip=RETURN_TIME;opening=a.foe;
       emit('slip',a.foe);
     }
     return true;
   },
   attack(p,art='sword',rank=0,timed=false,cast=null){
     const e=a.foe;hero=p;
     if(art==='gun')return a.arm.press(p,art);
     // 칼은 적이 없어도 휘두를 수 있다.
     if(!e&&art!=='sword'||!steady(p)||!a.hp||a.arm.wind)return false;
     if(a.dash>0){
       // 화살과 마법의 시전 동작이 먼저 끝나야 한다.
       if(!e||art!=='sword'||followUp||a.cast>.1)return false;
       followUp={art,e,more:1};
       return true;
     }
     // The last high projectile may be about to break the second stone.
     // Buffer the player's cut, and discard it if the projectile is stopped.
     if(art==='sword'&&a.shot?.high&&a.shot.art==='spell'&&a.shot.rank>0&&a.arm.starlit(e)&&
       a.shot.e===e&&e?.royal&&e.air&&e.feathers===1&&
       a.shot.duration-a.shot.t<=.2&&!p.grounded&&!followUp){
       followUp={art,e,more:1,fall:true};return true;
     }
     const remaining=Math.max(a.cast,a.swing);
     if(remaining>0){
       // 톡톡톡 빠르게 눌러도 세 번을 다 벤다: 휘두르는 동안 누른 칼질은 셋째까지 받아 둔다.
       // 다른 기술은 마지막 0.1초부터 받는다.
       const flow=art==='sword'&&a.swing>0;
       if(flow&&followUp?.art==='sword'&&a.combo+followUp.more<3){followUp.more++;return true}
       if(remaining>(a.art==='gun'?.14:.1)&&!flow||followUp)return false;
       if(art!=='sword'&&(a[art]>remaining||a.shot&&a.shot.duration-a.shot.t>remaining))return false;
       a.arm.cancel();
       followUp={art,e,more:1,rank,timed:flow&&a.beat>0};
       return true;
     }
     const d=e?distance(e,p):0;
     if(art==='spell'||art==='bow'){
       if(a[art]>0||a.shot)return false;
       a.arm.cancel();a.beat=0;a.inTime=false;
       closeOpening();a.riposte=false;
       const magic=art==='spell';
       a.angle=p.face=Math.atan2(e.x-p.x,e.z-p.z);
       a.art=art;a.cast=.36;a.chain=0;a[art]=magic?4.5:.55;
       a.shot={art,x:p.x,y:p.y+1.1,z:p.z,e,rank,wind:!!cast?.wind,charge:cast?.charge??0,yaw:a.angle-Math.PI,high:p.y>=HIGH,t:0,duration:flightTime(d,magic)};
       emit(art,e);return true;
     }
     a.arm.cancel();
     a.art='sword';
     a.riposte=a.slip>0&&e===opening&&d<=3.7+RETURN_STEP;
     closeOpening();
     a.dive=divePlan(a,p,bodyBlocked);
     a.combo=a.dive?3:!a.riposte&&a.chain>0?a.combo%3+1:1;
     a.inTime=!!(timed&&a.combo>1);a.beat=0;
     const cut=SWING[a.combo];
     a.swing=cut.long*(a.riposte?.86:1);a.chain=a.swing+.5;
     a.angle=e?p.face=Math.atan2(e.x-p.x,e.z-p.z):p.face;
     if(a.dive){
       p.gliding=false;p.lift=0;
       emit('plunge',e);
     }else emit(a.riposte?'riposte':'swish',e);
     // Counters still interrupt immediately. Ordinary hits land when the
     // sweep passes its midpoint, before the follow-through.
     if(e?.tern&&e.guard==='post'&&match.post.flick(p)){
       a.swing=cut.long*(1-cut.hit);pendingStrike=null;
     }else if(e&&e.mode==='wind'&&e.timer<COUNTER&&(!e.tern||withinCut(e,p))&&!e.air&&!e.armor&&e.kind!=='water'&&!shut(e)&&inReach(p,e)){
       // 받아치기는 곧바로 닿으므로 칼도 닿는 순간부터 보인다.
       a.swing=cut.long*(1-cut.hit);landBlade(p,e,true);
     }
     else pendingStrike={e,contact:cut.long*(1-cut.hit)};
     return true;
   },
   // 필살기. 별빛은 닿았을 때만 쓴다. 튕기면 그대로 남는다.
   unleash(p,combo){
     const e=a.foe,cut=SWING[combo];hero=p;
     if(!e||!cut||a.arm.wind||a.zeal<1||!steady(p)||!a.hp||a.dash>0||a.combo>3&&a.swing>0)return false;
     if(distance(e,p)>(cut.from??cut.reach))return false;
     if(a.dive){
       if(!a.dive.landed||followUp)return false;
       followUp={art:'unleash',e,combo};return true;
     }
     if(a.cast>0){
       // 마지막 탄의 반동 중 눌러도 별무늬가 새겨진 바로 그 상대에게 이어진다.
       if(a.art!=='gun'||followUp||a.cast>.14)return false;
       a.arm.cancel();followUp={art:'unleash',e,combo};return true;
     }
     closeOpening();a.riposte=false;
     a.arm.cancel();a.beat=0;a.inTime=false;
     followUp=null;a.art='sword';a.combo=combo;a.chain=0;a.swing=cut.long;
     a.angle=p.face=Math.atan2(e.x-p.x,e.z-p.z);
     if(cut.sure)a.guard=Math.max(a.guard,cut.long*cut.end);
     pendingStrike={e,contact:cut.long*(1-cut.hit)};
     emit('unleash',e);return true;
   },
   // 바로 앞의 물렁이를 얼린다. 물이 아닌 것은 얼지 않는다.
   get wet(){const e=a.foe;return e?.kind==='water'&&!e.ice&&!e.dead?e:null},
   chill(p){
     const e=a.wet;
     if(!e||!steady(p)||!a.hp||distance(e,p)>6)return false;
     a.arm.cancel();ice(e);p.face=Math.atan2(e.x-p.x,e.z-p.z);return true;
   },
   // land: 빙하면 true, 별들판이면 'field', 해안이면 false
   update(p,land,dt,ground,blocked,narrow=blocked,pilotBlocked=blocked){
     solid=narrow;bodyBlocked=pilotBlocked;floor=ground;
     if(a.barrier&&(a.barrier.time-=dt)<=0)a.barrier=null;
     if(!a.hp)return;
     const icy=land===true,here=icy?'ice':land||'coast';
     hero=p;
     if(a.rebound>0){
       // Push the pilot away from the ice horns in short, wall-tested steps.
       const from=a.rebound/REBOUND;
       a.rebound=icy?Math.max(0,a.rebound-dt):0;
       let go=icy?.97*(from*from-(a.rebound/REBOUND)**2):0;
       while(go>1e-6){
         const step=Math.min(.14,go),x=p.x+a.dx*step,z=p.z+a.dz*step;
         if(beyondIce(x,z)||blocked(x,z,p.y)){a.rebound=0;break}
         p.x=x;p.z=z;go-=step;
       }
     }
     for(const k of ['dash','guard','hurt','cool','swing','chain','spell','bow','cast','slip','beat'])a[k]=Math.max(0,a[k]-dt);
     if(!a.swing){a.riposte=a.inTime=false;a.dive=null}
     if(a.dive&&!a.dive.landed){
       const cut=SWING[3],contact=cut.long*(1-cut.hit);
       const t=a.swing<=contact?1:(1-a.swing/cut.long)/cut.hit;
       if(!dropToSnow(a.dive,p,t,bodyBlocked)){
         a.dive=pendingStrike=followUp=null;
         a.swing=a.chain=0;emit('obstructed',queen,'sword');
       }
     }
     // A projectile only belongs to the encounter in which it was cast.
     a.foe=null;
     if(loan){
       a.foe=fencer;holdDistance(fencer,p,a.dash);
       match.tick(a,p,dt,receive);
       if(!a.hp){
         finishMatch('loss');clearHands();emit('truce',fencer);return;
       }
     }else if(a.trial){
       a.foe=queen;
       queen.orbit+=dt;
       queen.hurt=Math.max(0,queen.hurt-dt);
       queen.impact=Math.max(0,queen.impact-dt);
       queen.timer=Math.max(0,queen.timer-dt);
       queen.breath=Math.max(0,queen.breath-dt);
       queen.face=Math.atan2(p.x-queen.x,p.z-queen.z);
       if(queen.mode==='wind'&&queen.split&&!queen.second&&queen.timer<=queen.split){
         if(struck(p))receive(p,queen);
         queen.second=true;emit('bloom',queen);
       }
       if(!queen.timer)cycle(p);
     }
     if(queen.dead&&queen.hurt)queen.hurt=Math.max(0,queen.hurt-dt);
     if(!loan&&!a.rehearsal)for(const e of foes){
       if(e.land!==here)continue;
       if(e.kind==='water'&&!a.cold)continue;
       if(e.dead&&(e.wild||e.land==='field')&&Math.hypot(p.x-e.homeX,p.z-e.homeZ)>AWAY&&(e.rested+=dt)>30){e.dead=false;e.rested=0;reset(e)}
       e.timer=Math.max(0,e.timer-dt);e.hurt=Math.max(0,e.hurt-dt);
       e.impact=Math.max(0,e.impact-dt);e.stun=Math.max(0,e.stun-dt);
       if(e.dead)continue;
       e.flip=Math.max(0,e.flip-dt);
       if(e.ice&&!(e.ice=Math.max(0,e.ice-dt)))emit('thawed',e);
       if(e.kind==='wing')hover(e,dt);
       if(e.shove>0){
         // 맞은 쪽으로 밀려난다. 처음에 세게, 끝에서 멎는다.
         const was=e.shove/SHOVE;e.shove=Math.max(0,e.shove-dt);
         const go=e.far*(was**2-(e.shove/SHOVE)**2),x=e.x+e.kx*go,z=e.z+e.kz*go;
         if(!blocked(x,z,e.y)&&ground(x,z)>0){e.x=x;e.z=z}
       }
       e.y=ground(e.x,e.z);
       const d=distance(e,p),base=Math.hypot(p.x-e.homeX,p.z-e.homeZ);
       const safe=icy?beyondIce(p.x,p.z):
         here==='field'||e.wild?p.swim:
         (p.z<46||p.z>78||p.swim);
       // 머리 위로 높이 날아가는 여행자에게는 덤비지 않는다.
       if(safe||base>(e.boss||e.kind?12:8.8)||p.y>e.y+7){
         // 숨을 고르러 물러나도 서리갈기에게 준 피해는 남는다.
         if(e.mode!=='idle'){const {hp}=e;reset(e);if(e.boss)e.hp=hp}
         continue;
       }
       if(e.mode==='idle'&&d>(e.boss?10:6.8))continue;
       a.foe=e;
       if(e.mode==='rush'){rush(e,p,dt,blocked);continue}
       // 맞은 적은 그 자리에 굳는다. 이미 시작한 공격은 가벼운 칼질로 끊기지 않는다.
       if(e.ice||e.flip||e.stun>0&&e.mode!=='wind')continue;
       if(e.mode==='wind'){
         // Follow the attack clock. Pausing or leaving cancels the warning too.
         if(!e.kind&&!e.boss&&e.timer<=RUSTLE&&e.timer+dt>RUSTLE&&a.canSlip(p,RUSTLE))emit('fan',e);
         if(e.lane&&e.timer<=.61&&e.timer+dt>.61)emit('snort',e);
         // 깃털이는 노린 자리로 내리꽂힌다. 비켜서 있으면 바로 옆에 떨어진다.
         if(e.kind==='wing'&&e.timer<.3){const k=Math.min(1,dt*11),x=e.x+(e.tx-e.x)*k,z=e.z+(e.tz-e.z)*k;if(!blocked(x,z,e.y)&&ground(x,z)>0){e.x=x;e.z=z}}
         if(!e.timer&&e.lane){
           cancel(e);e.mode='rush';e.left=LANE;emit('rush',e);
         }else if(!e.timer){
           if(!a.guard&&inside(e,p)&&p.y<e.y+1.14&&(e.radial||!solidBetween(p,e))){
             receive(p,e);
           }
           e.impact=.66;e.mode='rest';e.timer=e.boss?.96:e.kind==='wing'?2:1.32;emit('impact',e);
         }
         continue;
       }
       if(e.mode==='rest'&&e.timer>0)continue;
       if(e.boss&&!e.armor){e.armor=true;emit('regrow',e)}
       if(e.mode!=='chase'&&e.boss)e.pace=.09;
       e.mode='chase';
       const want=Math.atan2(p.x-e.x,p.z-e.z),off=Math.atan2(Math.sin(want-e.face),Math.cos(want-e.face));
       if(e.kind==='shell'){
         e.face+=Math.max(-TURN*dt,Math.min(TURN*dt,off));
         if(Math.abs(off)>.5)continue; // 다 돌기 전에는 덤비지 못한다
       }else e.face=want;
       // 붙어 있으면 한 번 떨쳐 내고, 그다음에는 반드시 돌진한다.
       const lane=e.boss&&(d>3.4||e.turn%3!==1);
       if(d<=(e.boss?LANE-.4:2.37)){
         e.turn=!e.boss?e.turn+1:lane?1:e.hp>e.max/2?2:3;e.lane=lane;
         if(e.kind==='wing'){e.tx=p.x;e.tz=p.z}
         e.radial=e.boss&&!lane;
         if(a.patterns){
           begin(e,p);
           // 벽을 세울 틈. 그림은 마지막 순간에만 웅크린다.
           if(lane)e.timer=e.delay=e.hp>e.max/2?1.7:1.35;
           continue;
         }
         e.mark=e.radial?{x:e.x,z:e.z}:{x:p.x,z:p.z};
         e.radius=e.radial?4.22:e.boss?1.91:1.47;
         e.mode='wind';e.timer=e.delay=e.boss&&e.hp<9?.73:.94;
         emit('tell',e);continue;
       }
       const stride=dt*(e.boss?3.18:2.52);
       const x=e.x+Math.sin(e.face)*stride,z=e.z+Math.cos(e.face)*stride;
       if(!blocked(x,z,e.y)&&ground(x,z)>0){
         e.x=x;e.z=z;
         if(e.boss&&(e.pace-=dt)<=0){emit('paw',e);e.pace+=.232}
       }
     }
     if(opening&&(!a.slip||a.foe!==opening||!steady(p)))closeOpening();
     if(pendingStrike){
       const {e,contact}=pendingStrike;
       if(!a.hp||a.foe!==e||!steady(p)){pendingStrike=null;a.riposte=false}
       else if(a.swing<=contact){
         pendingStrike=null;
         if(a.combo>=3)emit('slam',e);
         if(e&&inReach(p,e))landBlade(p,e,false);
       }
     }
     if(a.shot){
       const shot=a.shot;
       if(!a.hp||shot.e!==a.foe)a.shot=null;
       else{
         const wall=advanceShot(shot,dt,floor,solid,a.nock);
         if(wall){a.shot=null;obstruct(wall,shot.e,shot.art)}
         else if(shot.t>=shot.duration){
           a.shot=null;damage(shot.e,shot.art,false,shot.high,shot.rank,shot.wind);
         }
       }
     }
     a.arm.step(p,dt,ground,solid);
     if(followUp){
       if(!a.hp||a.foe!==followUp.e||!steady(p))followUp=null;
       else if(followUp.fall&&!a.shot&&!a.canDive(p))followUp=null;
       else if(!(followUp.fall&&a.shot)&&!a.dash&&!a.cast&&a.swing<=(followUp.art==='sword'&&a.swing&&a.combo<3?SWING[a.combo].long*.22:0)){
         const {art,more,rank,timed,combo}=followUp;followUp=null;a.swing=0;
         if(art==='unleash')a.unleash(p,combo);
         else a.attack(p,art,rank,timed);
         if(more>1&&a.swing)followUp={art,e:a.foe,more:more-1};
       }
     }
   }
 };
 function clearHands(){
   a.dive=pendingStrike=followUp=null;closeOpening();
   a.arm.reset();a.shot=a.barrier=null;a.beat=a.dash=a.cool=a.rebound=a.swing=a.chain=a.guard=a.hurt=0;
   a.bow=a.spell=a.cast=0;a.inTime=a.riposte=false;a.art='sword';
 }
 function finishMatch(result){
   closeOpening();pendingStrike=followUp=null;
   match.end(result);Object.assign(a,loan);loan=null;a.foe=null;
   if(result==='win'){
     a.ternSeal=true;
     if(fencer.express)a.expressSeal=true;
   }
 }
 // 루미라 앞에서는 떠 있는 채로도 무기를 쓴다.
 function steady(p){return (p.grounded||a.trial)&&!p.swim}
 function struck(p){
   return !a.guard&&(queen.storm?!a.shelter?.(p):p.y<queen.y+1.14&&inside(queen,p));
 }
 function begin(e,p){
   // 나비춤은 바닥의 원이 아니라 바람이다. 원은 보이지 않는 곳에 그린다.
   a.patterns.start(e,e.storm?{x:e.x,z:e.z-900}:p);
   e.mode='wind';emit(e.split?'aurora':'tell',e);
 }
 function rush(e,p,dt,blocked){
   const sx=Math.sin(e.face),sz=Math.cos(e.face);
   for(let go=Math.min(e.left,RUSH*dt);go>1e-6;){
     const step=Math.min(.2,go),x=e.x+sx*step,z=e.z+sz*step;
     go-=step;e.left-=step;
     if(a.brace?.(x,z)){
       Object.assign(e,{armor:false,left:0,mode:'rest',timer:DIZZY,hurt:.2,contact:null,blow:1.35});
       emit('crash',e);return;
     }
     if(blocked(x,z,e.y)){e.left=0;break}
     e.x=x;e.z=z;
     if(!a.guard&&p.y<e.y+1.14){
       // The horns arrive before the body. Keep the same lane width and
       // the same far end: stopping early mustn't extend the attack.
       const dx=p.x-x,dz=p.z-z,front=dx*sx+dz*sz,across=dx*sz-dz*sx;
       if(front>=-.1&&front<=2&&across*across+Math.max(0,front-e.left)**2<1.3**2){
         receive(p,e);
         a.rebound=REBOUND;
         e.kx=-sx;e.kz=-sz;e.shove=SHOVE;e.far=.29;e.left=0;
         break;
       }
     }
   }
   if(e.left<=1e-6){e.mode='rest';e.timer=.96;emit('impact',e)}
 }
 function inside(e,p){
   return e.tern?withinCut(e,p):e.pattern?a.patterns.contains(e,p):distance(p,e.mark)<e.radius;
 }
 function cancel(e){
   e.pattern=e.split=e.impact=0;e.second=false;
 }
 function ice(e){
   cancel(e);e.ice=ICED;e.shove=0;e.mode='rest';e.timer=.6;emit('iced',e);
 }
 // 깃털이는 덮칠 때와 맞았을 때만 땅에 내려온다.
 function hover(e,dt){
   const low=e.stun>0||e.mode==='rest'&&e.timer>0||e.mode==='wind'&&e.timer<.3;
   e.up=low?Math.max(0,e.up-9*dt):Math.min(SOAR,e.up+3.4*dt);
 }
 // 바위 등은 앞에서 오는 것을 모두 튕긴다.
 function shut(e){
   return !!hero&&facesRock(hero,e);


 }
 function inReach(p,e){
   if(e.up>1.3)return false;
   return distance(e,p)<=(SWING[a.combo]?.reach??(a.combo===3?4.35:3.7))&&(e.air||Math.abs(p.y-e.y)<=1.86);
 }
 function solidBetween(p,e){
   // The fencer's wooden ring is clear. General terrain outside the deck
   // must not be mistaken for a wall in this borrowed encounter.
   return !e.tern&&cutBarrier(p,e,floor,solid);
 }
 function obstruct(point,e,art){
   a.barrier={...point,art,time:.29};
   emit('obstructed',e,art);
 }
 function landBlade(p,e,parry){
   const wall=solidBetween(p,e);
   if(wall)obstruct(wall,e,'sword');
   else damage(e,'sword',parry,p.y>=HIGH);
 }
 function receive(p,e){
   closeOpening();
   a.arm.cancel();a.beat=0;
   const x=p.x-e.x,z=p.z-e.z,d=Math.hypot(x,z);
   a.dx=d>.01?x/d:-Math.sin(p.face);
   a.dz=d>.01?z/d:-Math.cos(p.face);
   a.hp--;a.hurt=.4;a.guard=1.03;emit('hurt',e);
 }
 function damage(e,art,parry=false,high=false,rank=0,wind=false){
   const magic=art==='spell',blade=art==='sword',gun=art==='gun';
   if(e.tern&&e.guard==='post'&&match.post.receive(a,art))return;
   if(e.tern&&match.shield(a,art,rank,parry)){
     if(gun&&a.arm.ray.socket>=0)return;
     return repel(e,art);
   }
   if(e.armor||shut(e)||gun&&(e.air&&!(e.royal&&high)||e.up>1.3))return repel(e,art);
   if(e.kind==='water'&&!e.ice){if(blade&&SWING[a.combo].chill)ice(e);else return repel(e,art,'through')}
   const returning=blade&&a.riposte;
   const timed=blade&&a.inTime;
   // 쓰러진 보스는 이미 빈틈 피해를 받는다. 박자는 이때도 별빛을 더 채워 준다.
   const rhythm=timed&&!(e.boss&&e.mode==='rest');
   const quick=gun&&a.arm.ray.quick;
   let gem=null;
   let amount=magic?[4,5,7][rank]:gun?(quick||wind?2:1):blade?SWING[a.combo].blow+(parry||e.mode==='rest'?1:0)+(returning||rhythm?1:0):2;
   if(e.royal){
     if(e.shield){
       if(!magic)return repel(e,art);
       cancel(e);e.shield=false;e.mode='hover';e.storm=true;e.timer=1.6;e.breath=0;emit('break',e);
     }else if(e.air){
       if(!high)return repel(e,art);
       // A high burst splits one stone, never three. Chips persist on that
       // stone. Breaking it with the bow or a spell clears the old cracks.
       const shattered=!gun||++e.facets===3;
       gem=crownPoint(e,{shattered,side:e.feathers-1});
       if(gun)amount=shattered?3:0;
       if(shattered)e.facets=0;
       if(shattered&&--e.feathers===0){
         // Breaking the final stone releases the casting hand even at close range.
         if(magic&&rank>0&&a.arm.starlit(e))a.cast=0;
         cancel(e);e.air=false;e.breath=0;e.mode='rest';e.timer=restTime(e);emit('fall',e);
       }
     }else if(e.storm)return repel(e,art);
     else if(!blade)amount=magic?3+rank:quick?2:1;
   }
   const linked=(blade||magic&&rank>0)&&a.arm.starlit(e);
   if(linked){amount+=2;a.arm.erase();emit('resonate',e,art)}
   if(gun){a.arm.tag(e);if(wind)a.arm.tag(e)}
   if(blade&&a.combo<3)a.beat=BEAT;
   const heavy=parry||returning||wind||!!gem?.shattered||linked||magic&&rank===2||blade&&a.combo>=3,art4=blade&&a.combo>3;
   // Precision links restore spell time only after an actual field hit.
   // Never grant it on armour, scenery, a miss or a staged fencing lesson.
   const earned=returning||parry?1.1:timed?.65:quick||gun&&wind?.8:0;
   const refund=e.tern||!amount?0:Math.min(a.spell,earned);
   a.spell-=refund;
   e.contact={art,amount,rank,linked,timed,heavy,quick,wind,parry,gem,refund,dive:!!a.dive&&blade};
   a.zeal=art4?0:Math.min(1,a.zeal+(blade?FILL[a.combo]:gun?.04:.08)+(parry?.2:returning?.15:timed?.09:0)+(linked?.11:0));
   if(e.tern)match.advance(a,amount);
   else e.hp=Math.max(0,e.hp-amount);
   e.hurt=.2;e.blow=heavy?1.7:blade&&a.combo===2?1.2:1;
   if(hero&&!e.royal&&!e.tern){
     const x=e.x-hero.x,z=e.z-hero.z,far=Math.hypot(x,z)||1;
     e.kx=x/far;e.kz=z/far;e.shove=SHOVE;e.far=(gun?.085:returning?.78:heavy?1.15:.28)*(e.boss?.3:1);
     e.stun=art4&&!e.boss&&SWING[a.combo].chill||(gun?.08:heavy?.7:.34);
     if(e.kind==='shell'&&heavy&&blade){e.flip=2.4;cancel(e);e.mode='rest';e.timer=2.4;emit('flip',e)}
     if(e.up>1.3){cancel(e);e.mode='rest';e.timer=e.stun=2.6;emit('drop',e)}
     if(e.ice)e.shove=0;
     if(e.mode==='wind'){if(heavy&&!e.boss){cancel(e);e.mode='rest';e.timer=.9}else e.shove=0}
   }
   if(parry&&!e.tern){cancel(e);e.mode='rest';e.timer=1.12}
   if(e.royal&&e.phase===1&&e.hp<=e.max/2){
     cancel(e);e.hp=e.max/2;e.phase=2;e.breath=0;e.air=false;e.shield=true;e.facets=0;e.mode='hover';e.timer=1.6;
     emit('veil',e,art);return;
   }
   if(!e.hp){
     if(e.tern){finishMatch('win');a.shot=null;emit('victory',e,art);return}
     closeOpening();followUp=null;
     cancel(e);e.dead=true;e.mode='gone';e.timer=.65;a.foe=null;a.hp=Math.min(a.max,a.hp+1);a.shot=null;
     if(e.royal){
       a.trial=false;a.crowned=true;
       e.breath=e.facets=e.feathers=0;e.air=e.storm=e.shield=false;
     }
     emit('victory',e,art);
   }else emit(parry?'counter':'hit',e,art);
 }
 function repel(e,art,event='deflect'){
   if(art==='gun'){a.arm.erase();a.arm.ray.blocked=true}
   emit(event,e,art);
 }
 a.arm=arsenal(a,emit,steady,(e,p)=>{closeOpening();damage(e,'gun',false,p.y>=HIGH,0,a.arm.ray.wind)},closeOpening);
 function cycle(p){
   const e=queen;
   if(e.mode==='wind'){
     if(struck(p))receive(p,e);
     e.impact=e.pattern?.66:.43;emit(e.split?'nova':'impact',e);
     if(e.storm){
       // 춤이 끝나면 벽도 함께 깨진다. 숨을 고르는 동안 자리를 다시 만든다.
       Object.assign(e,{storm:false,breath:0,sigh:false,air:true,feathers:2,mode:'hover',timer:2.6});
       if(!e.pattern)e.impact=0;
       emit('spent',e);return;
     }
     if(!e.air&&!e.shield){
       e.air=true;e.feathers=2;
     }
     e.mode='hover';e.timer=e.phase===2?1.2:1.28;
     return;
   }
   if(e.mode==='gust'&&e.phase===1){e.mode='hover';e.timer=.7;return}
   if(e.air&&!e.breath&&(e.sigh=!e.sigh)){
     emit('gust',e);
     // 둘째 고비에서는 바람 속으로 별빛도 떨어진다. 그 전에 떠오를 틈은 준다.
     e.breath=e.phase===1?GUST:GUST+1;e.mode='gust';e.timer=e.phase===1?GUST:1.3;return;
   }
   // Starfall fixes the marked position. A grounded moth instead sends a pulse around itself.
   e.radial=!e.air&&!e.shield&&!e.storm;
   // 숨을 들이쉬는 동안은 잔잔하다. 그 틈에 벽 뒤로 달려간다.
   if(e.storm)e.breath=9;
   if(a.patterns){e.turn++;begin(e,p);return}
   e.mark=e.radial?{x:e.x,z:e.z}:{x:p.x,z:p.z};
   e.radius=e.radial?5.15:e.phase===2?2.85:2.2;
   e.mode='wind';e.timer=e.delay=e.phase===2?1.05:1.35;
   emit('tell',e);
 }
 return a;
}
