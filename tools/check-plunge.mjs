// Air into snow, using the same weapons and duel clock as play.js.
import assert from 'node:assert/strict';
import {duel,SWING} from '../src/v2/duel.js';

const snow=1.5;
function session(hz,{wall,edge=-5.44,far=8,alt=4.84,bow=false,charge=.84}={}){
 const log=[];
 let closed=false;
 const a=duel({cleared:[false,false,true]},(key,e)=>{
    if(key==='hit')log.push({...e.contact});
    if(key==='slam')log.push({art:key,y:p.y,z:p.z});
 });
 const p={x:3,y:alt,z:-10+far,face:Math.PI,grounded:false,gliding:true,vx:0,vy:0,vz:0};
 assert(a.summon());
 const e=a.queen;
 const block=(x,z,y)=>closed&&z<edge&&z>edge-.305&&y<wall;
 const tick=()=>a.update(p,true,1/hz,()=>snow,block);
 const run=seconds=>{for(let j=0;j<Math.ceil(seconds*hz);j++)tick()};
 if(bow){assert(a.attack(p,'bow'));run(.61)}
 else {assert(a.arm.press(p,'gun'));run(.72);assert(a.arm.starlit(e))}
 assert(!a.canDive(p),'공중에 떠 있는 나비');
 if(bow)assert(a.attack(p,'bow'));
 else{
   assert(a.arm.press(p,'spell'));run(charge);
   assert(a.arm.release(p,'spell'));
 }
 assert(a.shot?.high);
 while(a.shot&&a.shot.t+1/hz<a.shot.duration-.105)tick();
 assert(a.shot&&e.feathers===1);
 const close=()=>closed=true;
 return {a,p,tick,run,close,e,log};
}

for(const hz of [30,60,90,144]){
 for(const buffered of [false,true])for(const far of [2.45,5.85,10.35]){
   const {a,e,p,log,tick,run}=session(hz,{far});
   if(buffered){assert(a.attack(p));assert(a.queued);assert(!a.dive)}
   while(a.shot)tick();
   assert(!e.air&&e.mode==='rest');
   if(!buffered){assert(!a.dive&&a.canDive(p));assert(a.attack(p))}
   assert(a.dive&&!a.queued);
   assert(!a.canDive(p));
   assert.equal(a.combo,3);
   assert(!a.dodge(p,0,-1));
   assert(!a.unleash(p,4));
   const start=e.hp;
   const impact=SWING[3].long*SWING[3].hit;
   let n=0;
   while(!p.grounded&&n<hz){
     const {x,y,z}=p;
     tick();n++;
     assert(Math.hypot(x-p.x,y-p.y,z-p.z)<39/hz,'연속 이동');
     assert(p.y>=snow&&p.z>=-7.651&&!p.gliding);
     if(!p.grounded)assert.equal(e.hp,start,'공중에서 선판정 금지');
   }
   assert(Math.abs(n/hz-impact)<=1/hz+1e-5);
   assert(Math.abs(p.z+7.65)<1e-5);
   assert.equal(p.y,snow);assert(p.land>0);
   assert.equal(e.hp,start-5);assert(log.at(-1).dive);
   assert.equal(log.filter(l=>l.art==='slam'&&l.y===snow).length,1);
   assert(a.attack(p));run(.79);
   assert(!a.dive&&e.hp===start-7,'착지 후 한 번만 이어 베기');
 }
 {
   const {a,p,run,e}=session(hz);
   run(.65);
   assert(!a.dive&&p.z===-2&&e.hp===42,'검 입력을 기다린다');
   p.grounded=true;p.y=snow;
   assert(!a.canDive(p));
 }
 for(const opt of [{bow:true},{charge:.12}]){
   const {a,p,e,run}=session(hz,opt);
   run(.35);
   assert(!e.air&&!a.canDive(p),'활과 즉시 시전은 그대로 땅에 착지');
   assert(a.attack(p));assert.equal(a.combo,1);
   assert(!a.dive);
 }
 for(const height of [2.65,8]){
   const {a,p,e,tick,run,close}=session(hz,{wall:height});
   while(a.shot)tick();
   close();
   if(height===8){
     assert(!a.canDive(p));a.attack(p);run(1);
     assert(!a.dive&&p.z===-2&&e.hp===42,'눈벽을 뚫을 수 없다');
   }else{
     assert(a.canDive(p));a.attack(p);run(.6);
     assert.equal(e.hp,37,'낮은 턱을 통과');
   }
 }
 {
   const {a,p,e,tick,run,close}=session(hz,{wall:8,edge:-8.87});
   a.attack(p);close();run(.8);
   assert(!a.dive&&!a.queued&&e.hp===51,'투사체를 막으면 선입력도 취소');
   a.recover();tick();assert(!a.dive&&!a.queued);
 }
 {
   const {a,p,e,tick,run,close}=session(hz,{wall:8});
   while(a.shot)tick();
   a.attack(p);run(.14);close();run(.61);
   assert(p.z>=-5.44&&e.hp===42,'뒤늦게 생긴 벽을 통과하지 않는다');
   a.recover();assert(!a.dive&&!a.queued);
 }
}
console.log('PASS 낙하 베기 · 30/60/90/144 Hz · 사전 입력 · 3거리 · 착지 동기 · 높은 벽·낮은 턱 · 뒤늦은 장애물 · 초기화');
