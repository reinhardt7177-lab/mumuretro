// Take a real hit window, roll out and pick one of the three return routes.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {duel,bladeStep} from '../src/v2/duel.js';
import {patternBook} from '../src/v2/patterns.js';

const {instance}=await WebAssembly.instantiate(await readFile(new URL('../assets/v2/landscape.wasm',import.meta.url)));
const book=patternBook(instance.exports),flat=()=>1.5,open=()=>false;
function encounter(patterns,dt=1/90,wall=open){
 const events=[],a=duel({},(event,e)=>events.push([event,e?.hp]),patterns),e=a.foes[0];
 const p={x:e.homeX,z:e.homeZ+2.22,y:flat(),face:Math.PI,grounded:true};
 const step=(t,move=false)=>{
   for(let left=t;left>1e-7;left-=dt){
     const h=Math.min(dt,left),before=a.dash;
     bladeStep(a,p,h,(x,z)=>!wall(x,z));
     a.update(p,false,h,flat,wall);
     if(before&&move){
       const go=14.7*(before-a.dash);
       p.x+=a.dx*go;p.z+=a.dz*go;
     }
   }
 };
 step(dt);assert.equal(e.mode,'wind');assert.equal(a.foe,e);
 return {a,p,e,step,wait:(t=.135)=>step(e.timer-t),count:event=>events.filter(([v])=>v===event).length};
}

for(const patterns of [book,null])for(const dt of [1/30,1/60,1/90,1/144]){
 function ready(early=false,wall=open){
   const ctx=encounter(patterns,dt,wall),{a,p,wait}=ctx;
   wait(early?.31:.13);
   assert(a.dodge(p,0,1));
   assert.equal(a.windReady,!early);
   return {...ctx,arm:a.arm};
 }
 // The amber interval is a forecast, never an extension of the actual dodge.
 for(const why of ['ready','early','behind','away','cool','guard']){
   const wall=why==='behind'?(_,z)=>z>68.6&&z<69.7:open;
   const {a,e,p,wait,count,step}=encounter(patterns,dt,wall);
   if(why==='away')p.x+=3.8;
   if(why==='guard'||why==='cool')a[why]=2;
   const near=why==='early'||why==='ready';
   wait(.32);
   assert.equal(a.canSlip(p,e.delay),near,why);
   assert.equal(a.canSlip(p),false);
   assert.equal(count('fan'),+near,why);
   if(why==='early')assert(a.dodge(p,0,1)&&!a.slip);
   step(.19);
   assert.equal(a.canSlip(p),why==='ready');
   assert.equal(count('fan'),+near);
 }
 // Two buttons can arrive before the next frame, even after the roll.
 for(const art of ['gun','spell']){
   const {a,p,arm,e,step,count}=ready();
   e.hp=e.max=10;a.zeal=1;
   step(.31);assert.equal(a.dash,0);
   assert(arm.press(p,art));assert.equal(arm.wind,art);
   assert(!a.attack(p)&&!a.attack(p,'bow')&&!a.unleash(p,4));
   assert(arm.release(p,art));step(.64);
   assert.equal(count(art==='gun'?'windShot':'windBud'),1);
   assert.equal(e.hp,art==='gun'?8:5);
 }
 for(const empty of [false,true]){
   const {arm,a,e,p,step,count}=ready();
   if(empty){arm.rounds=0;arm.refill=1.24}
   const left=arm.rounds;
   assert(arm.press(p,'gun'));assert.equal(arm.wind,'gun');assert(!a.windReady);
   assert(!arm.press(p,'spell'));assert(!a.attack(p));assert(!arm.press(p,'gun'));
   assert(arm.release(p,'gun'));step(.24,true);assert.equal(count('pistol'),0);
   assert.equal(arm.rounds,left);assert.equal(e.hp,4);
   step(.09,true);assert.equal(e.hp,2);assert.equal(a.hp,a.max);
   assert(arm.ray.clear&&arm.ray.wind&&!arm.ray.quick&&e.contact.wind);
   assert.equal(arm.rounds,left);assert.equal(arm.stars,2);
   assert(Math.abs(arm.refill-(empty?.91:0))<1e-6);
   assert(!arm.wind&&!a.slip&&!a.windReady);step(.33);
   assert.equal(count('pistol'),1);assert.equal(count('inscribe'),0);
   if(empty){
     assert(arm.quick,'기존 속사 구간은 유지');
     step(.29);assert(!arm.quick&&!arm.press(p,'gun'));
     step(.43);assert.equal(arm.rounds,3);
   }
   else{
     assert(arm.press(p,'gun'));arm.release(p,'gun');step(.16);
     assert.equal(arm.rounds,2);assert(!arm.ray.wind&&!e.contact.wind);assert.equal(e.hp,1);
     assert(arm.starlit(e));assert.equal(count('inscribe'),1);
     assert(a.attack(p,'spell',1));step(.61);assert.equal(count('resonate'),1);
   }
 }
 for(const delay of [0,.32])for(const hold of [0,.38,.5,1.01]){
   const {a,p,arm,e,step,count}=ready();
   e.hp=e.max=10;
   step(delay,true);assert(a.windReady);assert(arm.press(p,'spell'));
   if(!delay){
     assert(!a.attack(p));assert(!arm.press(p,'gun'));assert.equal(arm.age,0);
     step(.24,true);assert.equal(count('gather'),0);assert.equal(a.spell,0);
   }
   if(hold)step(hold+(delay?0:.02),true);
   if(hold<1)assert(arm.release(p,'spell'));
   step(.09,true);assert.equal(count('spell'),1);
   assert(a.shot?.wind);assert.equal(a.shot.rank,hold>.44?2:1);assert(a.spell>4);
   assert(!arm.wind&&!a.windReady&&!a.slip);step(.53);
   assert.equal(e.hp,hold>.44?3:5);assert(e.contact.wind);
   assert.equal(count('spell'),1);assert.equal(count('hit'),1);
 }
 for(const art of ['gun','spell'])for(const why of ['blocked','lost','water','cancel','recover','armor','early','expired']){
   const wall=why==='blocked'?(_,z)=>z>70.4&&z<71:open;
   const {a,p,arm,e,step,count}=ready(why==='early',wall);
   if(why==='early'){assert(!arm.press(p,art));continue}
   if(why==='expired'){
     step(.73,true);assert(!a.windReady);
     assert(arm.press(p,art));arm.release(p,art);step(.52);
     assert(!e.contact.wind);assert.equal(e.contact.amount,art==='spell'?4:1);continue;
   }
   assert(arm.press(p,art));arm.release(p,art);
   if(why==='water')p.swim=true;
   if(why==='lost')p.z=92;
   if(why==='cancel')arm.cancel();
   if(why==='recover')a.recover();
   if(why==='armor')e.armor=true;
   step(.34,why==='blocked');step(.55);
   assert(!arm.wind&&!a.windReady&&!a.slip,why);
   assert.equal(e.hp,4,why);assert.equal(arm.stars,0);
   if(why==='blocked'||why==='armor')assert.equal(count(why==='blocked'?'obstructed':'deflect'),1,why);
   else{assert.equal(a.spell,0,why);assert.equal(count('pistol'),0,why)}
 }
 {
   const {a,p,arm}=ready();a.spell=1;
   assert(!arm.press(p,'spell'));assert(a.windReady);
   assert(a.attack(p));assert(!a.windReady&&!arm.press(p,'gun'));
 }
}
console.log('PASS 바람 반격 · 기본/네이티브 30/60/90/144 Hz · 한 번에 한 무기, 빈 약실, 별무늬, 짧게/길게, 취소, 엄폐, 기한');
