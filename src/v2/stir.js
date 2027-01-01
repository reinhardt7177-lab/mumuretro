import {ground,clamp,smooth} from './ground.js';

// 지킴이가 깨어나면 해안에도 자리 하나가 깨어난다. 사당에서 알아낸 것을 손으로 한 번 더 쓰는 곳이고,
// 끝에는 앞사람이 답을 적었다가 지운 종이가 있다. 여기에는 규칙만 두고 그림은 stirred.js가 그린다.
// shortcut: 푸는 도중의 상태는 저장하지 않는다(한 자리가 1분 안팎). 더 긴 자리가 생기면 저장한다.
export const SUN=[-39,57,29];
const flat=Math.hypot(SUN[0],SUN[2]),K=flat/SUN[1];
export const shade={x:-SUN[0]/flat,z:-SUN[2]/flat,k:K};
// 넓은 자리의 가장 높은 땅. 그 위에 깔아야 풀과 흙이 돌바닥을 뚫지 않는다.
function crown(x,z,w,d){
 let h=-9;
 for(let u=-w/2;u<=w/2;u+=.4)for(let v=-d/2;v<=d/2;v+=.4)h=Math.max(h,ground(x+u,z+v));
 return h+.06;
}
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);

// 균형 — 지렛대. 받침이 바위에 가깝고, 사람이 받침에서 멀어야 들린다. s는 바위 반대쪽(북쪽)이 +다.
export const lever={x:-21.5,z:78.3,half:3.5,slots:[-2.2,-.2,1.8],rise:.6,rest:.14,y:crown(-21.5,79,4.4,10)};
const HEAVY=2.2,boulder={x:lever.x,z:lever.z+4.65,w:1.9,d:1.9,h:lever.y+1.9};
// 그림자 — 새겨진 모습에 제 그림자를 맞춘다. 서는 곳은 늘 새긴 돌보다 해 쪽이고, 높이 설수록 멀리 진다.
// 들꽃(0.45)이 돌판을 뚫고 나오지 않을 두께로 깔고, 사람은 그 끝에 올라선다.
const lay=(x,z)=>ground(x+shade.x*.85,z+shade.z*.85)+.46;
const stone={x:6.4,z:59,w:1.6,d:1.6};stone.h=ground(stone.x,stone.z)+.9;
const far=(stone.h-lay(stone.x+.8,stone.z-.6))*K;
export const marks=[{x:2.9,z:57.6},{x:stone.x+shade.x*far,z:stone.z+shade.z*far,stone},{x:7,z:29,y:.3,wing:true}];
for(const m of marks)m.y??=lay(m.x,m.z);
export const dial={x:3.7,z:60.6};dial.y=ground(dial.x,dial.z);
// 체 — 자석돌의 쇳가루 수염은 묻힌 쇠 쪽으로 눕는다. 반짝이는 것은 구리와 유리라 꿈쩍도 하지 않는다.
export const lode={x:27.4,z:49.4},bell={x:31,z:47.5};
export const iron=[[28.4,53.2],[35,48.2],[35.4,53.8],[30.2,42.4]].map(([x,z])=>({x,z}));
export const shiny=[[30.6,51.4],[33,44.4],[36.6,51],[27.4,43.6]].map(([x,z])=>({x,z}));
for(const q of [lode,bell,...iron,...shiny])q.y=ground(q.x,q.z);
// 세 모습 — 김이 오르는 구멍을 얼리면 갇힌 김이 얼음을 밀어 올린다.
export const TOP=12.4,vents=[{x:2.2,z:15.5},{x:16,z:28}].map(v=>({...v,on:false,heat:0,burst:0}));
export const stack={x:9.4,z:18.5,w:2.8,d:2.8,h:8.2};
// 불 — 위에서 흘러내리는 동안에는 식혀도 도로 녹는다. 먼저 끊고, 그다음에 식힌다.
// The hill rises another 30 cm behind the last plate. Seat the whole
// furnace above that slope, sharing one floor height with the player.
export const forge={x:32.6,z:60,mouth:30.4,back:32.6,half:.9,y:Math.max(crown(29,60,5,5),crown(31.7,60,2,1.9))};
forge.h=forge.y+3.2;
export const cells=[28.1,29.55,31].map(x=>({x,to:x+1.45,cool:0}));
export const gate={x:32.9,z:58.7,y:forge.h};
const rock=(x,z,w,d,h)=>({x,z,w,d,h});
const crustLife=2.2;
const curtain=rock(30.35,60,.5,1.9,forge.h-.3);
export const steps=[rock(29.4,56.1,1.6,1.6,forge.y),rock(31.5,55.9,1.7,1.7,forge.y+1.07),rock(33.6,55.9,1.7,1.7,forge.y+2.14)];

export const sites={
 balance:{name:'기울어진 저울대',x:lever.x,z:lever.z,y:lever.y,box:{x:boulder.x,z:boulder.z,y:lever.y},view:[10,4.6,5.4],
   solid:[{...rock(lever.x,lever.z+.7,4.4,10,lever.y),step:true},boulder]},
 shadow:{name:'그림자가 새겨진 돌',x:dial.x,z:dial.z,y:dial.y,box:{x:dial.x,z:dial.z,y:dial.y},view:[-3.4,3.2,8.4],
   solid:[stone,...marks.slice(0,2).map(m=>({...rock(m.x+shade.x*.85,m.z+shade.z*.85,2,2,m.y),step:true})),rock(dial.x,dial.z,.9,.9,dial.y+.8),{...rock(7,29,4.4,4.4,.3),step:true}]},
 sift:{name:'추를 잃은 종',x:bell.x,z:bell.z,y:bell.y,box:{x:bell.x+1.9,z:bell.z+.5,y:bell.y},view:[-7.6,3,6.4],
   solid:[rock(lode.x,lode.z,.7,.7,lode.y+.8),rock(bell.x,bell.z-1.15,.35,.35,bell.y+3),rock(bell.x,bell.z+1.15,.35,.35,bell.y+3)]},
 water:{name:'김이 오르는 호수',x:stack.x,z:stack.z,y:3,box:{x:stack.x,z:stack.z,y:stack.h},view:[-11,2.4,-9],solid:[stack]},
 fire:{name:'붉은 장막',x:29,z:60,y:forge.y,box:{x:32.59,z:59.62,y:forge.y+1.08,foot:forge.y},view:[-9.4,3.4,4.6],
   solid:[{...rock(29,60,5,5,forge.y),step:true},{...rock(32.03,60,1.32,1.81,forge.y),step:true},rock(32.6,58,4.4,2.2,forge.h),rock(32.6,61.8,4.4,1.8,forge.h),rock(33.9,60,2.6,1.8,forge.h),...steps,curtain]}
};
for(const s of Object.values(sites))s.ice=false;
export const order=Object.keys(sites);
// After the erased letter, use the place to write the next question,
// not the earlier clue (e.g. the pier far below the water chest).
export const paperSites=Object.freeze({
 balance:'풀밭의 저울대',shadow:'고갯마루 해시계',sift:'다시 울리는 종',
 water:'연꽃 기둥 꼭대기',fire:'돌문 안쪽 제단'
});

export function stir(blocks,cleared,saved,emit=()=>{}){
 const woken=new Set(),found=new Set(order.filter(id=>Array.isArray(saved)&&saved.includes(id)));
 const drop=b=>{const i=blocks.indexOf(b);if(i>=0)blocks.splice(i,1)};
 const s={
   lever:{slot:1,a:0,v:0,stuck:0,done:found.has('balance')},
   marks:marks.map(()=>({hold:0,lit:found.has('shadow')})),
   lode:{held:false,got:iron.map(()=>found.has('sift')),rung:found.has('sift')},
   forge:{open:!found.has('fire'),safe:null}
 };
 const L=s.lever,F=s.forge;
 for(const c of cells)c.cool=F.open?0:Infinity;
 for(const v of vents)Object.assign(v,{on:false,heat:0,burst:0});
 const pivot=()=>lever.slots[L.slot],pivotZ=()=>lever.z-pivot();
 const beam=z=>lever.y+lever.rise+(lever.z-z-pivot())*Math.sin(L.a);
 const span=()=>[-Math.asin((lever.rise-lever.rest)/(lever.half-pivot())),Math.asin((lever.rise-lever.rest)/(lever.half+pivot()))];
 L.a=span()[1];
 const over=p=>woken.has('balance')&&Math.abs(p.x-lever.x)<.75&&Math.abs(p.z-lever.z)<lever.half+.2;
 const riding=p=>over(p)&&p.grounded&&Math.abs(p.y-beam(p.z))<.25;
 const inside=p=>woken.has('fire')&&p.x>forge.mouth-.3&&p.x<forge.back+.4&&Math.abs(p.z-60)<forge.half+.1;
 // 밟으면 안 되는 자리: 녹은 칸, 흐르는 장막, 위쪽 물길.
 function hot(p,afterMelt=false){
   if(!woken.has('fire')||Math.abs(p.z-60)>1.35)return false;
   if(p.y>forge.h-.4)return (afterMelt||F.open)&&p.grounded&&p.x>forge.mouth&&p.x<33.6&&Math.abs(p.z-60)<.5;
   const c=cells.find(c=>p.x>=c.x&&p.x<c.to);
   return !!c&&(!c.cool||afterMelt&&Number.isFinite(c.cool))&&p.y<forge.y+.12;
 }
 function tilt(p,dt){
   const on=riding(p),arm=on?lever.z-p.z-pivot():0,[lo,hi]=span();
   const pull=arm-(L.done?.3:(lever.half+pivot())*HEAVY);
   L.v+=(pull>0?-3:3)*dt;L.a+=L.v*dt;
   if(L.a<=lo||L.a>=hi){
     if(Math.abs(L.v)>.3)emit('thud');
     L.a=clamp(L.a,lo,hi);L.v=0;
   }
   if(!L.done&&L.a===lo){L.done=true;drop(boulder);emit('pry')}
   L.stuck=on&&arm>1&&pull<0&&!L.done?L.stuck+dt:Math.min(0,L.stuck);
   if(L.stuck>1.1){L.stuck=-4;emit('heavy')}
 }
 function trace(p,dt){
   marks.forEach((m,i)=>{
     const q=s.marks[i],h=p.y-m.y;
     if(q.lit)return;
     const near=Math.hypot(p.x+h*K*shade.x-m.x,p.z+h*K*shade.z-m.z);
     const fits=m.wing?p.gliding&&h>2.5&&near<2.3:p.grounded&&!p.swim&&near<.5;
     q.hold=fits?q.hold+dt:0;
     if(q.hold<(m.wing?.12:.7))return;
     q.lit=true;emit(s.marks.every(q=>q.lit)?'dial':'lit');
   });
 }
 function sweep(p){
   const m=s.lode;
   if(!m.held)return;
   if(gap(p,bell)>30){m.held=false;emit('drop');return}
   iron.forEach((q,i)=>{
     if(m.got[i]||gap(p,q)>1.7||Math.abs(p.y-q.y)>2)return;
     m.got[i]=true;emit(m.got.every(Boolean)?'whole':'clank');
   });
   const lure=shiny.findIndex(q=>gap(p,q)<1.3);
   if(lure>=0&&m.lure!==lure)emit('copper');
   m.lure=lure;
 }
 function boil(p,dt,floes,melt){
   p.lift=0;
   for(const v of vents){
     const f=floes.find(f=>gap(f,v)<.1);
     v.heat=f?v.heat+dt:0;v.burst=Math.max(0,v.burst-dt);
     if(v.heat>2.6){
       const on=p.grounded&&!p.swim&&Math.abs(p.x-v.x)<1.5&&Math.abs(p.z-v.z)<1.5;
       melt(f);v.heat=0;v.burst=4.6;emit('burst');
       if(on)Object.assign(p,{vy:9.5,grounded:false,y:p.y+.05,coyote:0});
     }
     if(v.burst>0&&gap(p,v)<1.6&&!p.grounded)p.lift=7.4*smooth(TOP,TOP-1.4,p.y);
   }
 }
 function flow(p,dt){
   for(const c of cells)if(c.cool&&F.open){
     c.cool=Math.max(0,c.cool-dt);
     if(!c.cool)emit('remelt');
   }
   if(!p.grounded||p.swim)return;
   // A temporary crust can carry the player but cannot be a checkpoint.
   // Otherwise its own melt sends the player back onto it every frame.
   if(!hot(p,true)){F.safe={x:p.x,y:p.y,z:p.z};return}
   if(!hot(p))return;
   const refuge=F.safe&&!hot({...F.safe,grounded:true},true)?F.safe:{x:27.55,y:forge.y,z:60};
   Object.assign(p,refuge,{vx:0,vz:0,vy:0});emit('hot');
 }
 const api={woken,found,state:s,vents,
   get whole(){return found.size===order.length},
   // 새로 깨어난 자리의 이름을 돌려준다.
   wake(){
     const fresh=order.filter(id=>cleared().includes(id)&&!woken.has(id));
     for(const id of fresh){
       woken.add(id);
       const done=found.has(id);
       blocks.push(...sites[id].solid.filter(b=>!(done&&(b===boulder||b===curtain))));
       if(id==='water')for(const v of vents)v.on=true;
     }
     return fresh;
   },
   beam,pivotZ,inside:p=>inside(p)&&p.y<forge.h-.5,
   // 기울어지는 돌과 굴 지붕. 발이 그 위에 있을 때만 바닥이 된다.
   floor(p){
     if(over(p)&&p.y>=beam(p.z)-.45)return beam(p.z);
     if(inside(p)&&p.y>=forge.h-.35)return forge.h;
   },
   step(p,dt,floes=[],melt=()=>{}){
     if(woken.has('balance'))tilt(p,dt);
     if(woken.has('shadow'))trace(p,dt);
     if(woken.has('sift'))sweep(p);
     if(woken.has('water'))boil(p,dt,floes,melt);
     if(woken.has('fire'))flow(p,dt);
   },
   // 쇳가루 수염이 눕는 쪽. 멀면 힘이 없다.
   pull(p){
     const q=iron.filter((_,i)=>!s.lode.got[i]).sort((a,b)=>gap(p,a)-gap(p,b))[0];
     return q&&{x:q.x-p.x,z:q.z-p.z,k:smooth(15,2,gap(p,q))};
   },
   opened:id=>({balance:()=>L.done,shadow:()=>s.marks.every(q=>q.lit),sift:()=>s.lode.rung,water:()=>true,
     fire:()=>!F.open&&cells.every(c=>c.cool)})[id](),
   near(p){
     if(!p.grounded||p.swim)return;
     for(const id of woken){
       const {box}=sites[id];
       if(!found.has(id)&&api.opened(id)&&gap(p,box)<1.75&&Math.abs(p.y-(box.foot??box.y))<1)return {id:'stir',at:id,label:'앞사람의 상자 열기'};
     }
     if(woken.has('balance')&&!riding(p)&&Math.abs(p.x-lever.x)<1.9&&Math.abs(p.z-pivotZ())<1.6&&p.y<lever.y+1)
       return {id:'stir',at:'pivot',label:'받침돌 밀기'};
     if(woken.has('sift')){
       if(gap(p,bell)<2.1&&s.lode.got.every(Boolean))return {id:'stir',at:'bell',label:s.lode.rung?'종 울리기':'종에 추 달기'};
       if(gap(p,lode)<1.7&&!s.lode.rung)return {id:'stir',at:'lode',label:s.lode.held?'검은 돌 내려놓기':'검은 돌 들기'};
     }
     if(woken.has('fire')&&gap(p,gate)<1.5&&p.y>forge.h-.3)return {id:'stir',at:'gate',label:F.open?'돌문 내리기':'돌문 올리기'};
   },
   use(p,at){
     if(at==='pivot'){
       // 미는 쪽은 서 있는 자리가 정한다. 북쪽에 서면 바위 쪽으로 밀린다.
       const next=clamp(L.slot+(p.z<pivotZ()?-1:1),0,2);
       if(next===L.slot)return emit('stay');
       L.slot=next;L.v=0;L.a=clamp(L.a,...span());return emit('push');
     }
     if(at==='lode'){s.lode.held=!s.lode.held;return emit(s.lode.held?'lift':'drop')}
     if(at==='bell'){s.lode.rung=true;s.lode.held=false;return emit('bell')}
     if(at==='gate'){
       F.open=!F.open;
       // A still-warm slab sets as the channel closes. Reopening the
       // sluice gives even a solid plate a finite time to melt.
       for(const c of cells)if(c.cool)c.cool=F.open?crustLife:Infinity;
       if(F.open)blocks.push(curtain);else drop(curtain);
       return emit(F.open?'spill':'shut');
     }
     if(sites[at]&&api.opened(at)){found.add(at);return emit('page',at)}
   },
   // 팔찌로 식힐 수 있는 용암 칸.
   aim(p){
     if(!woken.has('fire')||!p.grounded||Math.abs(p.y-forge.y)>.3)return;
     for(const r of [1,1.6,2.2]){
       const x=p.x+Math.sin(p.face)*r,z=p.z+Math.cos(p.face)*r,c=cells.find(c=>x>=c.x&&x<c.to);
       if(c&&!c.cool&&Math.abs(z-60)<1.2)return {cool:c};
     }
   },
   cast(p){
     const c=api.aim(p)?.cool;
     if(!c)return;
     c.cool=F.open?crustLife:Infinity;return 'freeze';
   }};
 return api;
}
