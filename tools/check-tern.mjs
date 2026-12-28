// Deterministic deck, warning and lending rules using the ordinary duel.
import assert from 'node:assert/strict';
import {duel,bladeStep} from '../src/v2/duel.js';
import {DECK,deckArea,placePlayer,readyAtDeck,stayInRing} from '../src/v2/duelDeck.js';
import {withinCut,SWEEP,REACH,parryCue,fencingHint} from '../src/v2/fencing.js';
import {arena,gates,journey,routes} from '../src/core/Journey.js';
import {footpaths} from '../src/v2/footpath.js';
import {advance,explorer} from '../src/v2/travel.js';

const {x,z,y}=DECK;
const south={x:0,z:1};
{
 const reach=footpaths([]);
 const paths=[[{x:1.4,z:97.5},arena],[arena,{x:1.4,z:97.5}],
   [{x:x+2,z:z+7.5},arena],[arena,{x:-4,z:80}]];
 for(const [from,to] of paths){
   const walk=reach(from,to);
   assert(walk.length>6,JSON.stringify({from,to}));
   for(let j=1;j<walk.length;j++){
     assert(walk[j].y>=.48);
     assert(Math.hypot(walk[j].x-walk[j-1].x,walk[j].z-walk[j-1].z)<.71);
   }
 }
 // Routes are optional. The chart must never create a seventh shrine
 // or turn a sparring invitation into a loadable room.
 let saved=null;
 const config={local:()=>({setItem:(k,t)=>saved=t,getItem:()=>saved}),tab:()=>({getItem:()=>null})};
 const book=journey(config);
 book.track('tern');
 assert.equal(journey(config).waypoint,arena);assert.equal(book.cleared.length,0);
 assert(!routes.includes(arena));
 assert.equal(gates.length,6);
}
for(const hz of [30,60,90,144]){
 const p=explorer();
 Object.assign(p,{x,z:z-18,y:deckArea.ground(x,z-18)});
 for(let i=0;i<hz*3;i++){
   advance(p,south,[],1/hz,undefined,false,false,deckArea);
   assert(!p.swim&&p.grounded,'걸어서 진입');
 }
 assert(readyAtDeck(p));
 for(let i=0;i<hz*8;i++){
   advance(p,south,[],1/hz,undefined,false,false,deckArea);
   stayInRing(p);
   assert(Math.hypot(p.x-x,p.z-z)<=DECK.bound+.001);
   assert(!p.swim&&p.grounded);
 }
 assert(Math.abs(p.z-z-DECK.bound)<.001);
 assert.equal(p.y,y);
}
for(const face of [0,Math.PI*.5,-Math.PI,.842]){
 const e={x,z,face,intent:'sweep'};
 const polar=(d,b)=>({x:x+d*Math.sin(face+b),z:z+d*Math.cos(face+b)});
 assert(withinCut(e,polar(REACH-.02,0)));
 assert(!withinCut(e,polar(REACH+.02,0)));
 assert(withinCut(e,polar(2.71,SWEEP-.01)));
 assert(!withinCut(e,polar(2.71,SWEEP+.01)));
 assert(!withinCut(e,polar(1,Math.PI)));
 e.intent='drive';
 assert(!withinCut(e,polar(2.4,.67)));
 assert(withinCut(e,polar(2.6,0)));
}
function bout(rate=60){
 const sounds=[],a=duel({life:2,hearts:6},(ev,e,weapon)=>sounds.push([ev,e?.mode,weapon]));
 const p=explorer();placePlayer(p);a.zeal=.29;
 assert(a.challenge(p));
 const e=a.fencer;
 const step=()=>{
   const dt=1/rate;
   bladeStep(a,p,dt,()=>true);
   if(a.dash){p.x+=a.dx*dt*14.7;p.z+=a.dz*dt*14.7}
   stayInRing(p);
   a.update(p,false,dt,deckArea.ground,()=>false);
 };
 function until(test,seconds=8){
   let frames=Math.ceil(seconds*rate);
   while(!test()&&frames-->0)step();
   assert(test(),[test.toString(),e.hp,e.mode,e.guard,e.timer,a.hp,a.foe?.name,sounds.slice(-7)].join(' '));
 }
 const wait=s=>{for(let i=0;i<rate*s;i++)step()};
 return {p,e,a,sounds,step,until,wait};
}
{
 const {a,p,e,until}=bout();
 assert.equal(a.hp,5);assert.equal(a.max,5);
 assert.equal(a.save().life,2);
 assert.equal(a.challenge(p),false);assert.equal(a.foe,e);
 until(()=>a.hp===4);
 assert.equal(a.save().life,2);
 assert(a.withdraw());
 assert.equal(a.foe,null);assert.equal(a.hp,2);assert.equal(a.max,6);assert.equal(a.zeal,.29);
 assert.equal(a.save().ternSeal,undefined);assert(!a.withdraw());
}
{
 const {a,e,until}=bout();
 until(()=>!e.active,29);
 assert.equal(e.result,'loss');assert.equal(a.hp,2);assert.equal(a.max,6);assert.equal(a.foe,null);
 assert(!a.save().ternSeal);
}

for(const hz of [30,60,90,144]){
 const {a,p,e,sounds,until,wait}=bout(hz);
 assert(a.arm.press(p,'gun'));
 until(()=>e.lights===3);
 assert.equal(a.arm.ray.socket,2);
 assert(a.arm.starlit(e));
 assert.equal(e.hp,30);
 assert(!e.guard);
 assert(a.arm.press(p,'spell'));
 until(()=>a.arm.rank===2);
 assert(a.arm.release(p,'spell'));
 until(()=>e.phase===2);
 assert.equal(e.hp,21);
 assert.equal(e.guard,'veil');
 assert(e.contact.linked);
 assert.equal(a.save().life,2);
 // Ordinary sword inputs bounce off the second guard. Parry its high cut
 // instead, and chain two swings inside the openings after contact.
 until(()=>e.mode==='wind'&&e.timer>.8);
 assert(a.attack(p));
 until(()=>!a.swing);
 assert.equal(e.hp,21);
 assert(sounds.some(([name])=>name==='deflect'));
 until(()=>e.timer<=.187);
 assert(parryCue(e,p,a));assert.match(fencingHint(e,p,a,true),/검 받아치기/);
 assert(a.attack(p));
 assert(!e.guard);
 assert(sounds.some(([name])=>name==='counter'));
 assert(sounds.some(([name])=>name==='deckStep'));
 function chain(){
   until(()=>a.beat&&!a.queued);
   assert(a.attack(p));
 }
 assert.equal(a.combo,2);
 chain();
 until(()=>e.phase===3);
 assert.equal(e.hp,12);assert.equal(e.guard,'blade');
 until(()=>e.mode==='wind'&&e.timer<.24);
 assert(!parryCue(e,p,a));assert.match(fencingHint(e,p,a,true),/회피/);
 until(()=>a.canSlip(p));
 assert(a.dodge(p,1,0));assert(a.attack(p));
 until(()=>a.riposte);
 assert.equal(e.intent,'drive');assert.equal(a.hp,5);
 chain();chain();
 until(()=>!e.active);
 assert.equal(e.result,'win');assert.equal(e.hp,0);
 assert.equal(a.hp,2);assert.equal(a.max,6);assert.equal(a.zeal,.29);
 assert.equal(a.save().ternSeal,true);assert(duel(a.save()).ternSeal);
 assert.equal(sounds.filter(([event])=>event==='victory').length,1);
 assert.deepEqual(sounds.filter(([event])=>event==='unseal').map(row=>row[2]),['gun','counter','return']);
 assert(!sounds.some(([event])=>event==='hurt'));
 wait(.8);
 assert(a.challenge(p));
 assert(!a.arm.stars&&a.arm.rounds===3&&a.zeal===0);
 assert(a.arm.press(p,'spell'));wait(.46);assert(a.withdraw());
 assert(!a.arm.holding&&!a.shot&&!a.foe&&!a.swing&&!a.queued&&a.ternSeal);
}
{
 const {a,p,e,until,wait}=bout(60);
 until(()=>a.canSlip(p));
 const angle=e.face;
 p.x+=2.78;
 p.z+=2.28;
 assert(!a.canSlip(p));
 wait(.23);
 assert.equal(e.face,angle);assert.equal(a.hp,5);
}
{
 const {a,p,e,until,wait}=bout();
 // Slow individual shots also count. The physical lenses keep their light.
 for(let i=0;i<3;i++){
   assert(a.arm.press(p,'gun'));a.arm.release(p,'gun');
   until(()=>e.lights===i+1);assert.equal(a.arm.ray.socket,i);
   if(i<2)wait(1.71);
 }
 assert(a.arm.starlit(e)&&!e.guard);
 until(()=>e.mode==='chase'||e.mode==='wind');
 assert.equal(e.guard,'dial');assert.equal(a.arm.stars,0);
}
{
 const {a,p,e,until,wait}=bout(60);
 const radius=()=>Math.hypot(e.x-p.x,e.z-p.z);
 until(()=>e.mode==='wind');
 for(let i=0;i<22;i++){
   p.x=e.x;p.z=e.z-.027;p.vz=4.8;
   wait(.01);assert(radius()>=1.429);assert(Math.abs(p.vz)<.001);
 }
 until(()=>a.canSlip(p));
 // Walking behind a locked swing avoids it. No phantom parry.
 p.z=e.z+2.22;p.x=e.x;
 assert(!a.canSlip(p));assert(a.attack(p));
 wait(.43);
 assert.equal(a.hp,5);assert.equal(e.hp,30);assert.equal(e.guard,'dial');
}
{
 const {a,p,e,until,wait}=bout();
 // Deliberately meet the first cut instead of using the lenses.
 until(()=>a.canSlip(p));assert(a.attack(p));
 assert(e.clash>.2);assert.equal(e.opened,'counter');
 assert(a.attack(p));assert(a.attack(p));
 until(()=>e.phase===2);
 until(()=>!a.swing);
 assert.equal(e.hp,21);
 // A tap cannot break the second guard. A full blossom can.
 assert(a.attack(p,'spell',0));wait(.61);
 assert.equal(e.guard,'veil');assert.equal(e.hp,21);
 until(()=>!a.spell);
 assert(a.arm.press(p,'spell'));
 until(()=>a.arm.rank===2||!a.arm.holding);
 if(!a.arm.holding){
   assert(a.hurt);assert(!a.spell);
   assert(a.arm.press(p,'spell'));until(()=>a.arm.rank===2);
 }
 assert(a.arm.release(p,'spell'));
 until(()=>!e.guard);
 assert.equal(e.opened,'spell');assert.equal(e.hp,14);
 assert(a.arm.press(p,'gun'));until(()=>e.phase===3);
 until(()=>e.mode==='wind'&&e.timer<.25);assert(a.dodge(p,1,0));
 until(()=>e.turn===2&&e.mode==='wind'&&e.timer<.25);assert(a.dodge(p,-1,0));
 until(()=>!e.guard);assert.equal(e.opened,'pause');
 assert.equal(e.hp,12);assert(!e.clash);
}
console.log('PASS 나루 대련장 · 진입, 세 자세와 세 가지 무기, 맨몸 회피, 승패·기권·소인 복원 (30/60/90/144 Hz)');
