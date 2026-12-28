// Three independent counters, any order, using the normal action entry points.
import assert from 'node:assert/strict';
import {duel,bladeStep} from '../src/v2/duel.js';
import {deckArea,placePlayer,stayInRing} from '../src/v2/duelDeck.js';
import {explorer} from '../src/v2/travel.js';

const keys={gun:1,spell:2,sword:4};
function training(rate){
 const log=[],a=duel({hearts:7,life:2,ternSeal:true},(type,e,id)=>log.push([type,id]));
 const p=explorer();placePlayer(p);a.zeal=.23;
 assert(a.challenge(p,true));
 const e=a.fencer;
 assert.equal(e.hp,36);assert.equal(e.guard,'post');
 const step=()=>{
   const dt=1/rate;
   bladeStep(a,p,dt,()=>true);
   if(a.dash){p.x+=a.dx*dt*14.7;p.z+=a.dz*dt*14.7}
   stayInRing(p);
   a.update(p,false,dt,deckArea.ground,()=>false);
   assert(Number.isFinite(e.timer)&&Number.isFinite(e.hp));
   if(e.letter)assert([e.letter.x,e.letter.y,e.letter.z].every(Number.isFinite));
 };
 function until(test,seconds=7){
   let n=rate*seconds;
   while(!test()&&n-->0)step();
   assert(test(),[String(test),rate,e.hp,e.mode,e.timer,a.hp,a.art,log.slice(-5)].join(' '));
 }
 const shoot=()=>{
   until(()=>e.mode==='inbound'&&e.timer/e.delay<.68);
   assert(a.arm.press(p,'gun'));step();a.arm.release(p,'gun');
   assert(a.arm.ray.envelope);
   assert.equal(e.mode,'redirect');
   assert(!a.arm.stars&&!a.arm.holding);
 };
 const bind=()=>{
   until(()=>e.mode==='inbound'&&!a.spell);
   assert(a.arm.press(p,'spell'));
   until(()=>e.mode==='held');
   assert.equal(a.arm.rank,2);assert(!a.spell);
 };
 const counter=()=>{
   until(()=>e.mode==='inbound'&&e.timer<.191);
   assert(a.attack(p));assert.equal(e.mode,'redirect');
 };
 const returnBy={
   gun:shoot,sword:counter,
   spell:()=>{bind();assert(a.arm.release(p,'spell'));assert.equal(a.shot.rank,2)}
 };
 return {a,p,e,step,until,returnBy,bind,log};
}
const styles=Object.keys(keys);
let total=0;
for(const hz of [30,60,90,144])for(const first of styles)for(const second of styles){
 if(first===second)continue;
 const last=styles.find(x=>x!==first&&x!==second);
 const {p,a,e,step,until,returnBy,log}=training(hz);
 let expected=36,bits=0;
 for(const skill of [first,second,last]){
   returnBy[skill]();
   assert.equal(e.hp,expected,'damage before the return arrived');
   expected-=8;bits|=keys[skill];
   until(()=>e.hp===expected);
   assert.equal(e.stamps,bits);
   assert.equal(a.hp,5);
   assert(!a.save().expressSeal);
 }
 until(()=>e.guard==='blade');
 assert(!e.letter);
 until(()=>a.canSlip(p),10);
 assert(a.dodge(p,1,0));
 assert(a.attack(p));until(()=>a.riposte);
 for(let i=0;i<2;i++){
   until(()=>a.beat&&!a.queued);assert(a.attack(p));step();
 }
 until(()=>!e.active);
 assert.equal(e.result,'win');
 assert(a.save().expressSeal&&a.save().ternSeal);
 assert(duel(a.save()).expressSeal);
 assert(!log.some(([t])=>t==='hurt'));
 assert.equal(a.hp,2);assert.equal(a.max,7);assert.equal(a.zeal,.23);
 assert.deepEqual(log.filter(([t])=>t==='deliver').map(r=>r[1]),[first,second,last]);
 assert(a.challenge(p));assert.equal(e.hp,30);assert.equal(e.guard,'dial');assert(!e.letter);
 assert(a.withdraw());assert(a.expressSeal);
 total++;
}
for(const rate of [30,60,90,144]){
 { // The crossing point is locked. A sidestep also works without a dodge.
   const {p,e,a,until}=training(rate);
   until(()=>e.mode==='inbound');
   p.x+=2;
   until(()=>e.mode==='restamp');
   assert.equal(a.hp,5);assert(!e.stamps);
   until(()=>a.hp===4);assert(a.withdraw());assert(!e.letter&&!a.foe);
   assert.equal(a.hp,2);assert(a.save().ternSeal&&!a.save().expressSeal);
 }
 { // Repeating one counter returns the parcel for safety, not an extra seal.
   const {a,e,until,returnBy,log}=training(rate);
   returnBy.gun();until(()=>e.hp===28);
   returnBy.gun();until(()=>e.mode==='restamp');
   assert.equal(e.hp,28);assert.equal(e.stamps,1);assert.equal(a.hp,5);
   assert.equal(log.filter(([t])=>t==='deliver').length,1);
   assert(log.some(([t])=>t==='repeatSeal'));
 }
 { // Releasing magic before touching, or dropping a charge on blur, cannot win.
   const {a,e,p,bind,step,until}=training(rate);
   bind();a.arm.cancel();step();
   assert(!a.shot&&!a.spell&&e.hp===36);
   until(()=>e.mode==='inbound');
   assert(a.arm.press(p,'spell'));assert(a.arm.release(p,'spell'));
   until(()=>a.hp===4);
   assert(!e.stamps);
   assert(a.withdraw());assert(!e.letter);
 }
 { // Long press may auto-release after a catch; it must consume just one charge.
   const {a,e,bind,until,log}=training(rate);
   bind();until(()=>e.hp===28);
   assert.equal(e.stamps,2);assert.equal(log.filter(([t])=>t==='spell').length,1);
   assert(a.withdraw());assert(!a.arm.holding&&!a.shot&&!a.spell);
 }
 { // Defeat restores the loan and offers an ordinary rematch.
   const {a,e,until}=training(rate);
   until(()=>!e.active,32);
   assert.equal(e.result,'loss');assert(!e.letter&&!a.save().expressSeal);
   assert.equal(a.hp,2);assert(a.ternSeal);
 }
}
console.log('PASS 역풍의 편지 · '+total+'가지 순서·주사율 조합, 중복·회피·실패·중단·자동 발사·복원');
