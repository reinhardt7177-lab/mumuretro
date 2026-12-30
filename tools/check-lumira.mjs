// 루미라전 — 진짜 규칙(싸움·바람·이동·공격 모양) 위에서 가상 플레이어들이 처음부터 끝까지 싸운다.
// 벽을 안 세우면 무엇을 눌러도 못 이기고, 제2장에서 배운 두 가지를 쓰면 이긴다.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {duel,fence,aloft,HIGH} from '../src/v2/duel.js';
import {gale,SNOW} from '../src/v2/gale.js';
import {explorer,advance} from '../src/v2/travel.js';
import {patternBook} from '../src/v2/patterns.js';

const {instance}=await WebAssembly.instantiate(await readFile(new URL('../assets/v2/landscape.wasm',import.meta.url)));
const patterns=patternBook(instance.exports);
const HZ=1/90;
const mailbox={x:3,z:-20.4,w:2,d:.99,h:4.52},lamp={x:10.9,z:-.8,w:1.56,d:1.56,h:6.7};

export function battle({native=true,seed=1,half=false}={}){
 let n=seed*7919;
 const rng=()=>(n=(n*48271)%2147483647)/2147483647;
 const log=[],blocks=[mailbox,lamp],w={};
 const g=gale(blocks,[true,true,true]),p={...explorer(),kit:true,x:3,z:-.35,y:SNOW,face:Math.PI};
 const c=duel({cleared:[false,false,true],stamped:true},(event,e)=>{
   log.push({event,t:w.t});
   if(event==='spent')g.clear();
 },native?patterns:null);
 c.shelter=p=>g.lee(p.x,p.z,p.y);
 Object.assign(w,{c,g,p,log,rng,blocks,t:0,move:[0,0],jump:false,glide:false,
   count:name=>log.filter(l=>l.event===name).length,
   step(){
     w.t+=HZ;g.step(c.blowing,HZ,c.trial&&c.queen);
     const before=c.dash;
     c.update(p,true,HZ,()=>SNOW,()=>false);
     let [x,z]=w.move;const d=Math.hypot(x,z);if(d>1){x/=d;z/=d}
     if(before>0){x=z=0;p.vx=14.7*c.dx;p.vz=14.7*c.dz}
     p.lift=0;if(c.trial)g.blow(p,HZ);
     advance(p,{x,z,run:true,jump:w.jump&&!before,glide:w.glide||aloft(c,p)},blocks,HZ,SNOW,true,before>0);
     w.jump=false;if(c.trial)fence(p);
   }});
 assert(c.summon(half));return w;
}
// 사람처럼 .15초마다 한 번 마음을 정한다. 예고를 알아차리는 데 .35초가 더 걸린다.
export function play(brain,opt={},max=180){
 const w=battle(opt);let next=0;
 while(w.c.trial&&w.c.hp&&w.t<max){
   if(w.t>=next){next=w.t+.12+.08*w.rng();w.move=[0,0];w.glide=false;brain(w,w.c.queen)}
   w.step();
 }
 return {won:w.c.crowned,t:w.t,hp:w.c.hp,falls:w.count('fall'),gems:w.count('hit'),w};
}
// 사이에 벽이 있으면 가까운 끝으로 돌아간다.
const toward=(w,x,z)=>{
 const {p,g}=w,d=Math.hypot(x-p.x,z-p.z);
 const b=p.grounded&&p.y<SNOW+1&&g.walls.find(b=>(p.z-b.z)*(z-b.z)<0&&Math.abs(p.x+(x-p.x)*(b.z-p.z)/(z-p.z)-b.x)<1.75&&Math.abs(p.z-b.z)<2.6);
 const tx=b?b.x+(p.x+x<2*b.x?-2.1:2.1):x,tz=b&&Math.abs(p.x-b.x)<1.75?p.z:b?b.z+Math.sign(z-b.z)*.9:z,k=Math.hypot(tx-p.x,tz-p.z);
 if(d>.25&&k>.05)w.move=[(tx-p.x)/k,(tz-p.z)/k];
 return d;
};
const seen=e=>e.mode==='wind'&&e.delay-e.timer>.35;
// 예고를 보면 옆이나 바깥으로 비킨다.
function evade(w,e,skill=1){
 if(!seen(e)||e.storm||w.p.y>e.y+1.14||w.miss===e.turn)return false;
 if(w.judged!==e.turn){w.judged=e.turn;if(w.rng()>skill){w.miss=e.turn;return false}}
 if(!patterns.contains(e,w.p)&&e.timer>.1)return false;
 if(e.timer<.3)w.c.dodge(w.p,w.p.x<3?-1:1,.2);
 else if(e.pattern===6)w.move=[w.p.x<3?-1:1,0];
 else toward(w,w.p.x+(w.p.x-e.mark.x||.1)*9,w.p.z+(w.p.z-e.mark.z||.3)*9);
 return true;
}
// 벽을 모르는 플레이어. 회피는 완벽하고 공격을 쉬지 않는다.
export const masher=(w,e)=>{
 if(evade(w,e))return;
 if(toward(w,3,-7.6)<1)w.move=[0,0];
 if(w.p.grounded&&w.rng()<.3){w.jump=true}w.glide=w.rng()<.5;
 w.c.attack(w.p,e.shield?'spell':['sword','bow','spell'][Math.floor(w.rng()*3)]);
};
// 제2장을 겪은 플레이어. 등 뒤에 벽을 세워 솟고, 춤이 시작되면 벽 뒤로 간다.
export const reader=(skill=1,slip=0)=>(w,e)=>{
 const {c,g,p}=w;
 const wall=g.walls.find(b=>Math.abs(b.x-3)<4);
 if(e.storm){
   if(g.lee(p.x,p.z,p.y))return;
   // 가까운 벽 뒤로 달리거나, 바람 쪽을 보고 새로 얼린다.
   const near=g.walls.map(b=>[Math.hypot(b.x-p.x,b.z+1.2-p.z),b]).sort((a,b)=>a[0]-b[0])[0];
   if(near&&near[0]<3&&p.z>near[1].z-2){toward(w,near[1].x,near[1].z+1.2);return}
   if(p.grounded&&w.rng()>=slip){p.face=Math.PI;g.cast(p)}
   return;
 }
 // 벽 앞에서 바람을 받으면 피하는 대신 떠오른다. 높이 뜬 사람에게는 바닥의 별빛이 닿지 않는다.
 const ready=wall&&e.air&&Math.abs(p.x-wall.x)<1.4&&p.z<wall.z&&p.z>wall.z-2.4;
 if(ready&&p.grounded&&g.level>.3&&c.blowing&&e.breath>1){w.jump=w.glide=true;return}
 if(evade(w,e,skill))return;
 if(e.shield){c.attack(p,'spell');return}
 if(!e.air){if(toward(w,e.x,e.z)<3.2)w.move=[0,0];c.attack(p,'sword');return}
 if(!wall){
   if(toward(w,3,-6.6)<1.2&&p.grounded&&w.rng()>=slip){w.move=[0,0];p.face=0;g.cast(p)}
   return;
 }
 // 벽 앞(북쪽)에서 기다렸다가 바람이 불면 뛴다.
 if(p.grounded){
   toward(w,wall.x,wall.z-1.3);
 }else{
   w.glide=true;w.move=[0,p.z<wall.z-1.4?.3:-1];
   if(p.y>=HIGH&&w.rng()>=slip)c.attack(p,'bow');
 }
};

if(process.argv[2]!=='probe'){
 const seeds=(n,brain,opt={},max)=>Array.from({length:n},(_,i)=>play(brain,{...opt,seed:i+1},max));
 const wins=runs=>runs.filter(r=>r.won).length;
 // 1. 벽을 안 세우면 회피가 완벽해도, 무엇을 눌러도 루미라는 한 번도 내려앉지 않는다.
 for(const native of [true,false])for(const r of seeds(12,masher,{native},90))assert(!r.won&&r.falls===0,'벽 없이 이겼다');
 // 2. 제2장에서 배운 대로 읽으면 이긴다. 서툴러도 쓰러진 고비부터 이어서 하면 몇 번 안에 이긴다.
 const good=seeds(30,reader(1)),times=good.filter(r=>r.won).map(r=>r.t).sort((a,b)=>a-b);
 assert(wins(good)>=28,'읽어도 못 이긴다 '+wins(good));
 assert(times[times.length>>1]>24&&times[times.length>>1]<75,'싸움 길이 '+times[times.length>>1]);
 assert(good.filter(r=>r.won).every(r=>r.falls>=2),'한 번만 띄워도 끝났다');
 assert(wins(seeds(20,reader(1),{native:false}))>=17,'예비 규칙에서 못 이긴다');
 let most=0;
 for(let child=1;child<=20;child++){
   let half=false,tries=0,won=false;
   while(!won&&tries<8){const r=play(reader(.4,.75),{seed:child*31+tries,half});tries++;won=r.won;half=r.w.c.queen.phase===2}
   assert(won,'서툰 아이가 여덟 번 만에도 못 이겼다');most=Math.max(most,tries);
 }
 // 3. 벽 위에서 뛰어도 보석에는 안 닿는다. 바람을 타야만 닿는다.
 {
   const w=battle();w.p.face=0;w.p.z=-5;assert.equal(w.g.cast(w.p),'freeze');const b=w.g.walls[0];
   Object.assign(w.p,{x:b.x,z:b.z,y:b.h});w.c.queen.timer=99;let top=0;
   for(let i=0;i<180;i++){w.jump=w.p.grounded;w.glide=true;w.step();top=Math.max(top,w.p.y)}
   assert(top>b.h+1&&top<HIGH,'벽 위에서 뛰면 '+top);
   w.c.queen.breath=9;Object.assign(w.p,{x:b.x,z:b.z-1.4,y:SNOW,grounded:true,vy:0});let up=0;
   // 단추에서 손을 떼고 점프만 해도 떠올라서 머문다.
   w.glide=false;for(let i=0;i<270;i++)w.step();w.jump=true;for(let i=0;i<270;i++){w.step();if(w.p.y>=HIGH)up+=HZ}
   assert(up>1,'손을 떼면 바람을 못 탄다 '+up);
   // 높이 떠 있으면 바닥의 별빛에 안 맞고, 공격은 머리 위 보석에 닿는다.
   const q=w.c.queen;q.phase=2;q.mode='hover';q.timer=.01;q.sigh=true;w.step();assert.equal(q.mode,'wind');
   const hp=w.c.hp;while(q.mode==='wind')w.step();assert.equal(w.c.hp,hp,'떠 있는데 바닥 공격에 맞았다');
   assert(w.c.attack(w.p,'bow'));for(let i=0;i<60;i++)w.step();assert.equal(q.feathers,1,'위에서 쏜 화살이 빗나갔다');
 }
 // 4. 나비춤: 벌판에 서 있으면 두 번 맞고, 벽 뒤에 있으면 한 번도 안 맞는다. 끝나면 벽이 깨진다.
 for(const native of [true,false])for(const hide of [false,true]){
   const w=battle({half:true,native});
   // 보랏빛 막은 검과 화살을 튕긴다.
   for(const art of ['bow','sword']){Object.assign(w.p,{x:3,z:-7.2,y:SNOW});assert(w.c.attack(w.p,art));for(let i=0;i<60;i++)w.step();assert(w.c.queen.shield,art+'에 막이 깨졌다')}
   for(let i=0;i<900&&!w.c.queen.storm;i++){w.c.hp=5;w.c.attack(w.p,'spell');w.step()}
   assert(w.c.queen.storm,'마법으로도 막이 안 깨진다');w.c.hp=5;
   Object.assign(w.p,{x:3,z:-3,y:SNOW,vx:0,vz:0,face:Math.PI});if(hide)w.g.cast(w.p);
   while(w.c.queen.storm)w.step();
   assert.equal(5-w.c.hp,hide?0:native?2:1,'나비춤 '+hide);assert.equal(w.g.walls.length,0);
   assert(w.c.queen.air&&w.c.queen.feathers===2,'춤 뒤에 다시 떠오르지 않는다');
 }
 // 벽 앞에 떠오른 채로 막을 깨도, 손을 떼면 곧 땅에 내려와 숨을 틈이 있다.
 {const w=battle({half:true});const q=w.c.queen;w.p.z=-5.3;w.g.cast(w.p);Object.assign(w.p,{z:w.g.walls[0].z-1.3,y:4.8,grounded:false});
  q.shield=false;q.storm=true;q.mode='hover';q.timer=1.6;q.breath=9;w.g.power=1;const t=w.t;
  while(!w.p.grounded&&w.t<t+3)w.step();assert(w.t-t<1,'떠 있다가 못 내려온다 '+(w.t-t))}
 // 바람에 끝까지 밀려나 있어도, 숨을 들이쉬는 틈에 이미 세워 둔 벽까지 달려가 숨는다.
 for(const native of [true,false]){const w=battle({half:true,native});w.p.z=-1.5;assert.equal(w.g.cast(w.p),'freeze');w.p.z=.4;w.g.power=1;w.c.attack(w.p,'spell');
  for(let i=0;i<900&&!w.c.queen.storm;i++)w.step();
  while(w.c.queen.storm){w.move=w.p.z>w.g.walls[0]?.z+1.2?[0,-1]:[0,0];w.step()}
  assert.equal(w.c.hp,5,'눈앞의 벽까지 못 간다')}
 // 5. 루미라가 떠 있는 자리에는 벽이 안 선다. 저장에는 싸움 도중의 것이 남지 않는다.
 {const w=battle();w.step();Object.assign(w.p,{x:3,z:-7.4,face:Math.PI});assert.notEqual(w.g.cast(w.p),'freeze');
  // 검이 닿는 자리에서 막을 깼더라도 바로 벽을 세워 숨을 수 있다.
  w.p.z=-6.35;assert.equal(w.g.cast(w.p),'freeze','루미라 가까이에서 벽이 안 선다');w.g.clear();
  assert.deepEqual(w.c.save(),{life:5,cleared:[false,false,true],crowned:false})}
 // 6. 싸움 화면은 보이는 것만 말한다. 무엇을 하라는 말은 쪽지와 바람에 맡긴다.
 const source=await readFile(new URL('../src/v2/play.js',import.meta.url),'utf8');
 // 여신전도 같은 공격 버튼과 음향을 쓴다. 루미라 분기 다음의 경계만 찾는다.
 const section=(start,end)=>{
   const from=source.indexOf(start),to=source.indexOf(end,from+start.length);
   assert(from>=0&&to>from,'루미라 대사 구간 누락 '+start);
   return source.slice(from,to);
 };
 const said=section(' if(foe.royal){'," techLabel('strike'")+section("if(e?.royal&&event==='deflect')mutter",' fx.fight(');
 assert(said.length>300);assert(!/벽|얼리|얼려|마법|화살|솟/.test(said.replace(/\/\/.*/g,'')),'싸움 화면이 답을 말한다');
 console.log('PASS 루미라 · 벽 없이 0승 · 읽으면 '+wins(good)+'/30승 '+times[times.length>>1].toFixed(0)+'초 · 서툴러도 '+most+'번 안에 · 나비춤 · 말');
}
if(process.argv[2]==='probe'){
 const stat=(name,brain,opt,max)=>{
   const runs=Array.from({length:40},(_,i)=>play(brain,{...opt,seed:i+1},max)),t=runs.filter(r=>r.won).map(r=>r.t).sort((a,b)=>a-b);
   console.log(name.padEnd(18),'승',t.length+'/40','시간',t[0]?.toFixed(0),t[t.length>>1]?.toFixed(0),t.at(-1)?.toFixed(0),'남은 생명',(runs.reduce((s,r)=>s+r.hp,0)/40).toFixed(1),'착지',(runs.reduce((s,r)=>s+r.falls,0)/40).toFixed(1));
   return runs;
 };
 stat('연타만',masher);stat('잘 읽음',reader(1));stat('보통',reader(.7,.4));stat('서툼',reader(.4,.75));
 stat('못 피함',reader(0,.4));stat('예비 규칙',reader(1),{native:false});
 const r=play(reader(1));console.log(r.w.log.map(l=>l.t.toFixed(1)+l.event).join(' '));
}
