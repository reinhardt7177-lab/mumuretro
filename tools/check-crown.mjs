// No renderer or test-only damage. Launch in the air, step live duel time
// and compare the final flight segment with the jewel that actually broke.
import assert from 'node:assert/strict';
import {duel,HIGH} from '../src/v2/duel.js';
import {flightPoint} from '../src/v2/arsenal.js';

const snow=1.5;
function bout(hz,{y=HIGH+.47,wall=false,half=false}={}){
 const log=[],c=duel({cleared:[false,false,true]},(id,e)=>{
   if(id==='hit'||id==='veil')log.push({...e.contact});
 }),p={x:3,y,z:-3.45,grounded:y===snow,face:Math.PI};
 assert(c.summon(half));
 const e=c.queen,block=(x,z)=>wall&&z< -6&&z> -6.13;
 const tick=()=>c.update(p,true,1/hz,()=>snow,block);
 function run(seconds){for(let i=0;i<Math.ceil(hz*seconds);i++)tick()}
 return {log,c,e,p,tick,run};
}
for(const hz of [30,60,90,144]){
 for(const args of [{y:snow},{y:HIGH-.0001},{wall:true},{half:true}]){
   const {c,p,run,e,log}=bout(hz,args);
   assert(c.arm.press(p,'gun'));run(.73);
   assert.equal(c.arm.rounds,0);
   assert.equal(e.hp,args.half?27:54);
   assert.equal(e.feathers,2);
   assert.equal(log.length,0);
   assert.equal(c.arm.stars,0);
   if(args.wall)assert(!c.arm.ray.clear);
   else assert(c.arm.ray.blocked);
 }
 {
   const {c,p,run,tick,e,log}=bout(hz);
   assert(c.arm.press(p,'gun'));
   for(let n=1;n<=3;n++){
     for(let j=0;j<hz&&log.length<n;j++)tick();
     assert.equal(log.length,n);
     assert(c.arm.ray.crown);
     assert.equal(e.feathers,n===3?1:2);
     assert.equal(e.hp,n===3?51:54);
     assert.equal(e.facets,n%3);
     const gem=log[n-1].gem;
     assert.equal(gem.shattered,n===3);
     assert.equal(gem.x,c.arm.ray.x);
     assert.equal(gem.y,c.arm.ray.y);
     assert.equal(gem.z,c.arm.ray.z);
     assert(gem.x>3.4&&gem.y>7&&gem.z>e.z);
   }
   assert(c.arm.starlit(e));
   run(.18);
   assert(c.arm.press(p,'spell'));run(.82);
   assert(c.arm.release(p,'spell'));assert(c.shot);
   assert(flightPoint(c.shot,1,{}).x<2.56,'두 번째 보석으로 조준 이동');
   const s=c.shot;
   for(let j=0;j<hz&&c.shot;j++){
     p.x+=1.32/hz;
     // The altitude of the cast is fixed even if the pilot lands.
     p.y=snow;tick();
   }
   assert(!c.shot&&!e.air&&!e.feathers&&!c.arm.stars);
   assert.equal(e.hp,42);
   const last=log.at(-1);
   assert(last.linked&&last.gem.shattered);
   assert(Math.hypot(last.gem.x-s.last.x,last.gem.y-s.last.y,last.gem.z-s.last.z)<1e-6);
   assert.equal(e.mode,'rest');
 }
 {
   const {c,p,run,e,log}=bout(hz);
   assert(c.arm.press(p,'gun'));run(.072);c.arm.release(p,'gun');run(.26);
   assert.equal(e.facets,1);assert.equal(e.hp,54);
   assert(c.attack(p,'bow'));run(.56);
   assert(!e.facets&&e.feathers===1&&log[1].gem.shattered);
   assert.equal(e.hp,52);
   assert(c.attack(p,'bow'));run(.56);
   assert(!e.air&&!e.feathers);
   assert.equal(e.hp,50);
   c.recover();assert(c.summon());
   assert(!e.facets&&!c.arm.stars&&e.feathers===2);
 }
}
console.log('PASS 루미라 보석 · 30/60/90/144 Hz · 저공 반사 · 가림 · 세 발 · 움직이며 만개 · 화살 · 초기화');
