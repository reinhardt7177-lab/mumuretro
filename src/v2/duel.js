// The tell is locked in world space. Leaving it or dodging before impact
// avoids damage. All intervals are in simulation seconds, including hit stop.
//
// 루미라는 잠든 채 싸운다. 날개바람이 불 때 눈벽 앞에서 솟아올라야 머리 위 서리 보석에 손이 닿고,
// 백야의 나비춤은 벽 뒤에서만 비껴간다. 바람과 벽의 규칙은 gale.js에 있다. 여기서는 언제 부는지만 정한다.
export const HIGH=4;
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
const SHOVE=.17;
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
 ['꽃길 깃털이',-15,72,8,'coast','wing'],['물가 물렁이',13,40.5,12,'coast','water']
];
const AWAY=22,TURN=1.2,SOAR=2.7,ICED=3.6;
const roster=[
 ['들꽃 방울이',-3.38,68,4],['개울 방울이',22,55,5],['서리갈기',3,-9,45]
];
// 서리갈기의 갈기는 얼음 갑옷이다. 눈벽을 들이받아야 깨지고, 어지러운 동안에만 칼이 든다.
const RUSH=15,LANE=6.55,DIZZY=2.8;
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
 let pendingStrike=null,followUp=null,hero=null;
 const a={foes,queen,patterns,trial:false,crowned:data.crowned===true&&foes[2].dead,
   shot:null,spell:0,bow:0,art:'sword',cast:0,foe:null,max:data.hearts??5,hp:Number.isInteger(data.life)&&data.life>0&&data.life<=(data.hearts??5)?data.life:data.hearts??5,
   dash:0,guard:0,hurt:0,cool:0,swing:0,chain:0,combo:0,zeal:0,dx:0,dz:0,angle:0,
   shelter:null,brace:null,
   get won(){return foes[2].dead},
   get blowing(){return a.trial&&queen.breath>0},
   save(){return {life:a.hp,cleared:foes.slice(0,3).map(e=>e.dead),crowned:a.crowned}},
   // half: 둘째 고비에서 쓰러졌다면 거기서부터 다시 한다.
   summon(half=false){
     if(!a.won||a.trial)return false;
     a.recover();
     Object.assign(queen,{y:1.5,phase:1,air:true,shield:false,feathers:2,mode:'hover',timer:1.8,storm:false,impact:0});
     if(half)Object.assign(queen,{hp:queen.max/2,phase:2,air:false,shield:true});
     a.trial=true;a.foe=queen;emit('awaken',queen);return true;
   },
   recover(){
     pendingStrike=followUp=null;
     a.hp=a.max;a.guard=1.4;a.hurt=a.dash=a.cool=a.swing=a.chain=0;
     a.foe=null;foes.forEach(reset);reset(queen);queen.storm=queen.shield=queen.dead=false;
     a.trial=false;a.shot=null;a.bow=a.spell=a.cast=0;a.art='sword';
   },
   dodge(p,x,z){
     if(!a.foe||a.hp<1||a.cool>0||!p.grounded||p.swim)return false;
     const d=Math.hypot(x,z);
     a.dx=d>.12?x/d:Math.cos(p.face);
     a.dz=d>.12?z/d:-Math.sin(p.face);
     pendingStrike=followUp=null;
     a.dash=.26;a.guard=Math.max(a.guard,.41);a.cool=.78;a.swing=0;
     a.hurt=Math.min(a.hurt,a.dash);
     emit('dash',a.foe);return true;
   },
   attack(p,art='sword'){
     const e=a.foe;hero=p;
     // 칼은 적이 없어도 휘두를 수 있다.
     if(!e&&art!=='sword'||!steady(p)||!a.hp||a.dash>0)return false;
     const remaining=Math.max(a.cast,a.swing);
     if(remaining>0){
       // 톡톡톡 빠르게 눌러도 세 번을 다 벤다: 휘두르는 동안 누른 칼질은 셋째까지 받아 둔다.
       // 다른 기술은 마지막 0.1초부터 받는다.
       const flow=art==='sword'&&a.swing>0;
       if(flow&&followUp?.art==='sword'&&a.combo+followUp.more<3){followUp.more++;return true}
       if(remaining>.1&&!flow||followUp)return false;
       if(art!=='sword'&&(a[art]>remaining||a.shot&&a.shot.duration-a.shot.t>remaining))return false;
       followUp={art,e,more:1};
       return true;
     }
     const d=e?distance(e,p):0;
     if(art==='spell'||art==='bow'){
       if(a[art]>0||a.shot)return false;
       const magic=art==='spell';
       a.angle=p.face=Math.atan2(e.x-p.x,e.z-p.z);
       a.art=art;a.cast=.36;a.chain=0;a[art]=magic?4.5:.55;
       a.shot={art,x:p.x,y:p.y+1.1,z:p.z,e,high:p.y>=HIGH,t:0,duration:Math.min(.5,.14+d/(magic?23:32))};
       emit(art,e);return true;
     }
     a.art='sword';
     a.combo=a.chain>0?a.combo%3+1:1;
     const cut=SWING[a.combo];
     a.swing=cut.long;a.chain=cut.long+.5;
     a.angle=e?p.face=Math.atan2(e.x-p.x,e.z-p.z):p.face;
     emit('swish',e);
     // Counters still interrupt immediately. Ordinary hits land when the
     // sweep passes its midpoint, before the follow-through.
     if(e&&e.mode==='wind'&&e.timer<.24&&!e.air&&!e.armor&&e.kind!=='water'&&!shut(e)&&inReach(p,e)){
       // 받아치기는 곧바로 닿으므로 칼도 닿는 순간부터 보인다.
       a.swing=cut.long*(1-cut.hit);damage(e,'sword',true);
     }
     else pendingStrike={e,contact:cut.long*(1-cut.hit)};
     return true;
   },
   // 필살기. 별빛은 닿았을 때만 쓴다. 튕기면 그대로 남는다.
   unleash(p,combo){
     const e=a.foe,cut=SWING[combo];hero=p;
     if(!e||!cut||a.zeal<1||!steady(p)||!a.hp||a.cast>0||a.dash>0||a.combo>3&&a.swing>0)return false;
     if(distance(e,p)>(cut.from??cut.reach))return false;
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
     ice(e);p.face=Math.atan2(e.x-p.x,e.z-p.z);return true;
   },
   // land: 빙하면 true, 별들판이면 'field', 해안이면 false
   update(p,land,dt,ground,blocked){
     if(!a.hp)return;
     const icy=land===true,here=icy?'ice':land||'coast';
     hero=p;
     for(const k of ['dash','guard','hurt','cool','swing','chain','spell','bow','cast'])a[k]=Math.max(0,a[k]-dt);
     // A projectile only belongs to the encounter in which it was cast.
     a.foe=null;
     if(a.trial){
       a.foe=queen;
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
     for(const e of foes){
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
       const safe=icy?(p.z>1.1||p.z< -18||Math.abs(p.x)>9.6||Math.hypot(p.x+5,p.z+2)<3.2):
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
         // 깃털이는 노린 자리로 내리꽂힌다. 비켜서 있으면 바로 옆에 떨어진다.
         if(e.kind==='wing'&&e.timer<.3){const k=Math.min(1,dt*11),x=e.x+(e.tx-e.x)*k,z=e.z+(e.tz-e.z)*k;if(!blocked(x,z,e.y)&&ground(x,z)>0){e.x=x;e.z=z}}
         if(!e.timer&&e.lane){
           cancel(e);e.mode='rush';e.left=LANE;emit('rush',e);
         }else if(!e.timer){
           if(!a.guard&&inside(e,p)&&p.y<e.y+1.14){
             receive(p,e);
           }
           e.impact=.66;e.mode='rest';e.timer=e.boss?.96:e.kind==='wing'?2:1.32;emit('impact',e);
         }
         continue;
       }
       if(e.mode==='rest'&&e.timer>0)continue;
       if(e.boss&&!e.armor){e.armor=true;emit('regrow',e)}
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
       if(!blocked(x,z,e.y)&&ground(x,z)>0){e.x=x;e.z=z}
     }
     if(pendingStrike){
       const {e,contact}=pendingStrike;
       if(!a.hp||a.foe!==e||!steady(p))pendingStrike=null;
       else if(a.swing<=contact){
         pendingStrike=null;
         if(a.combo>=3)emit('slam',e);
         if(e&&inReach(p,e))damage(e,'sword',false,p.y>=HIGH);
       }
     }
     if(a.shot){
       const shot=a.shot;
       if(!a.hp||shot.e!==a.foe)a.shot=null;
       else if((shot.t+=dt)>=shot.duration){
         a.shot=null;damage(shot.e,shot.art,false,shot.high);
       }
     }
     if(followUp){
       if(!a.hp||a.foe!==followUp.e||!steady(p))followUp=null;
       else if(!a.cast&&a.swing<=(followUp.art==='sword'&&a.swing&&a.combo<3?SWING[a.combo].long*.22:0)){
         const {art,more}=followUp;followUp=null;a.swing=0;
         a.attack(p,art);
         if(more>1&&a.swing)followUp={art,e:a.foe,more:more-1};
       }
     }
   }
 };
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
       Object.assign(e,{armor:false,left:0,mode:'rest',timer:DIZZY,hurt:.2});emit('crash',e);return;
     }
     if(blocked(x,z,e.y)){e.left=0;break}
     e.x=x;e.z=z;
     if(!a.guard&&Math.hypot(p.x-x,p.z-z)<1.3&&p.y<e.y+1.14)receive(p,e);
   }
   if(e.left<=1e-6){e.mode='rest';e.timer=.96;emit('impact',e)}
 }
 function inside(e,p){
   return e.pattern?a.patterns.contains(e,p):distance(p,e.mark)<e.radius;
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
   if(e.kind!=='shell'||e.flip||!hero)return false;
   const to=Math.atan2(hero.x-e.x,hero.z-e.z)-e.face;
   return Math.cos(to)>-.1;
 }
 function inReach(p,e){
   if(e.up>1.3)return false;
   return distance(e,p)<=(SWING[a.combo]?.reach??(a.combo===3?4.35:3.7))&&(e.air||Math.abs(p.y-e.y)<=1.86);
 }
 function receive(p,e){
   const x=p.x-e.x,z=p.z-e.z,d=Math.hypot(x,z);
   a.dx=d>.01?x/d:-Math.sin(p.face);
   a.dz=d>.01?z/d:-Math.cos(p.face);
   a.hp--;a.hurt=.4;a.guard=1.03;emit('hurt',e);
 }
 function damage(e,art,parry=false,high=false){
   const magic=art==='spell',blade=art==='sword';
   if(e.armor||shut(e)){emit('deflect',e);return}
   if(e.kind==='water'&&!e.ice){if(blade&&SWING[a.combo].chill)ice(e);else{emit('through',e,art);return}}
   let amount=magic?4:blade?SWING[a.combo].blow+(parry||e.mode==='rest'?1:0):2;
   if(e.royal){
     if(e.shield){
       if(!magic){emit('deflect',e);return}
       cancel(e);e.shield=false;e.mode='hover';e.storm=true;e.timer=1.6;e.breath=0;emit('break',e);
     }else if(e.air){
       if(!high){emit('deflect',e);return}
       if(--e.feathers===0){
         cancel(e);e.air=false;e.breath=0;e.mode='rest';e.timer=e.phase===1?3.8:2.8;emit('fall',e);
       }
     }else if(e.storm){emit('deflect',e);return}
     else if(!blade)amount=magic?3:1;
   }
   const heavy=parry||blade&&a.combo>=3,art4=blade&&a.combo>3;
   a.zeal=art4?0:Math.min(1,a.zeal+(blade?FILL[a.combo]:.08)+(parry?.2:0));
   e.hp=Math.max(0,e.hp-amount);e.hurt=.2;e.blow=heavy?1.7:blade&&a.combo===2?1.2:1;
   if(hero&&!e.royal){
     const x=e.x-hero.x,z=e.z-hero.z,far=Math.hypot(x,z)||1;
     e.kx=x/far;e.kz=z/far;e.shove=SHOVE;e.far=(heavy?1.15:.28)*(e.boss?.3:1);
     e.stun=art4&&!e.boss&&SWING[a.combo].chill||(heavy?.7:.34);
     if(e.kind==='shell'&&heavy){e.flip=2.4;cancel(e);e.mode='rest';e.timer=2.4;emit('flip',e)}
     if(e.up>1.3){cancel(e);e.mode='rest';e.timer=e.stun=2.6;emit('drop',e)}
     if(e.ice)e.shove=0;
     if(e.mode==='wind'){if(heavy&&!e.boss){cancel(e);e.mode='rest';e.timer=.9}else e.shove=0}
   }
   if(parry){cancel(e);e.mode='rest';e.timer=1.12}
   if(e.royal&&e.phase===1&&e.hp<=e.max/2){
     cancel(e);e.hp=e.max/2;e.phase=2;e.breath=0;e.air=false;e.shield=true;e.mode='hover';e.timer=1.6;
     emit('veil',e,art);return;
   }
   if(!e.hp){
     cancel(e);e.dead=true;e.mode='gone';e.timer=.65;a.foe=null;a.hp=Math.min(a.max,a.hp+1);a.shot=null;
     if(e.royal){a.trial=false;a.crowned=true;e.breath=0}
     emit('victory',e,art);
   }else emit(parry?'counter':'hit',e,art);
 }
 function cycle(p){
   const e=queen;
   if(e.mode==='wind'){
     if(struck(p))receive(p,e);
     e.impact=e.pattern?.66:.43;emit(e.split?'nova':'impact',e);
     if(e.storm){
       // 춤이 끝나면 벽도 함께 깨진다. 숨을 고르는 동안 자리를 다시 만든다.
       Object.assign(e,{storm:false,breath:0,sigh:false,air:true,feathers:2,mode:'hover',timer:2.6});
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
