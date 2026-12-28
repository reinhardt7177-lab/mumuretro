// 입력과 판정만 검사한다. 기본 방울이의 실제 첫 공격에 맞춰 피하고, 회피 중 검을 누른다.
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
for(const patterns of [book,null]){
 for(const dt of [1/30,1/60,1/90,1/144]){
   const {a,p,e,step,wait,count}=encounter(patterns,dt);
   wait();assert(a.canSlip(p));assert(a.dodge(p,0,1));assert.equal(count('slip'),1);
   assert(a.slip>.45&&a.tempo<.6);assert(!a.dodge(p,0,1));
   assert(a.attack(p));assert(!a.attack(p),'회피 한 번에는 검 한 번만 예약');
   assert(!a.attack(p,'bow'));assert(!a.swing&&a.queued);
   step(.24,true);assert.equal(e.hp,4);assert.equal(a.hp,a.max);
   assert.equal(count('swish'),0);assert.equal(count('riposte'),0);
   step(.07,true);assert(a.riposte&&a.swing&&!a.slip);assert.equal(count('riposte'),1);
   assert.equal(e.hp,4,'칼이 닿기 전에 피해');
   step(.16);assert.equal(e.hp,1,'멀리 빠진 뒤 한 번 닿아야 한다');assert(a.zeal>=.2);
   assert.equal(count('hit'),1);assert(a.attack(p));step(1.2);
   assert.equal(count('victory'),1);assert.equal(a.foe,null);assert.equal(a.tempo,1);
   assert(!a.queued&&!a.riposte&&!a.slip);
 }
 for(const why of ['early','outside','guard','late','freeze','lane','air','boss','water']){
   const {a,p,e,step,wait,count}=encounter(patterns);
   wait(why==='early'?.21:.1);
   if(why==='outside')p.x+=5;
   if(why==='guard')a.guard=.16;
   if(why==='late')step(.12);
   if(why==='freeze')e.ice=1;
   if(why==='lane')e.lane=true;
   if(why==='air')p.grounded=false;
   if(why==='boss')e.boss=true;
   if(why==='water')e.kind='water';
   assert(!a.canSlip(p),why);a.dodge(p,1,0);assert.equal(count('slip'),0,why);assert.equal(a.tempo,1);
 }
 for(const why of ['normal','unused','waited','lost','recovered','wall','water','armor','shell']){
   const wall=why==='wall'?(_,z)=>z>70.4&&z<71:open;
   const {a,p,e,step,wait,count}=encounter(patterns,1/90,wall);
   wait(why==='normal'?.62:.11);assert(a.dodge(p,0,1));
   if(!['unused','waited'].includes(why))assert(a.attack(p));
   if(why==='lost')p.z=92;
   if(why==='recovered')a.recover();
   step(.28,why==='wall');
   if(why==='water')e.kind='water';
   if(why==='armor')e.armor=true;
   if(why==='shell')e.kind='shell';
   if(why==='waited')assert(a.attack(p));
   step(.65);
   if(why==='normal'){assert.equal(count('swish'),1);assert.equal(count('riposte'),0);continue}
   if(why==='waited'){assert.equal(count('riposte'),1);assert.equal(e.hp,1);continue}
   if(why==='wall')assert(p.z>71,'벽을 지나쳤다');
   assert.equal(e.hp,4,why);assert.equal(a.slip,0);assert(!a.riposte&&!a.queued);
   if(['unused','lost','recovered'].includes(why))assert.equal(count('riposte'),0);
 }
 const {a,p,e,step,wait,count}=encounter(patterns);
 wait();a.dodge(p,1,0);step(.8);a.attack(p);step(.3);
 assert.equal(count('riposte'),0);assert.equal(e.hp,2);
}
console.log('PASS 회피와 되베기 · 기본/네이티브 · 30/60/90/144Hz · 선입력, 헛손질, 사거리, 벽, 약점, 초기화');
