import assert from 'node:assert/strict';
import {firstCurrent,sail,voyage} from '../src/v2/engine.js';
import {encounter,advance,forms,contains,radius,seal} from '../src/v2/purify.js';
import pilot from './arena-pilot.cjs';

for(const x of [0,1]){
 const f=firstCurrent();
 while(f.t<f.end)sail(f,x,0,1/60);
 assert.equal(f.to,'first');assert.equal(f.bump,0);assert.equal(f.got,x?0:1);
}
assert.equal(voyage(['first']).rings.length,8);
assert.equal(Object.keys(forms).length,6);
for(const hz of [30,60,120])for(const id of Object.keys(forms)){
 const step=(s,i)=>advance(s,1/hz,i);
 const s=encounter(id),arts=new Set(),events=[],trace=[];
 for(let i=0;i<55*hz&&s.phase!=='free';i++){
   assert.notEqual(s.phase,'lost',id);
   const input=pilot(s);
   const result=step(s,input);
   if(result.includes('hit'))arts.add(s.contact);
   if(result.includes('impact'))trace.push(s.hits);
   events.push(...result);
   assert(Math.hypot(s.x,s.z)<=radius+1e-6);
   assert(s.shots.length<=4&&s.zones.length+s.embers.length<=12);
 }
 assert.equal(s.phase,'free',id);
 assert.equal(arts.size,3,id);assert.deepEqual(trace,[1,2,3]);
 if(hz===60)console.log(id,s.elapsed.toFixed(2),'s',s.hearts,'hearts',events.filter(e=>e==='hit').length,'hits');
 for(const input of [{action:true},{gun:true},{strike:true}]){
   const idle=encounter(id);
   for(let i=0;i<hz*45&&idle.phase!=='lost';i++)step(idle,input);
   assert.equal(idle.phase,'lost',id+' stationary bypass');
   step(idle,{action:true});assert.deepEqual(idle,encounter(id));
 }
}
// Centre, edge and rotated rectangles use world distances.
assert(contains({type:'bar',x:0,z:0,a:Math.PI/2,len:4,w:.8},0,3));
assert(!contains({type:'bar',x:0,z:0,a:Math.PI/2,len:4,w:.8},2,0));
assert(!contains({type:'disc',x:0,z:0,r:2},1.5,1.5));
const tick=(s,n,input={})=>{for(let i=0;i<n;i++)advance(s,1/60,input)};
const a=encounter('balance');
advance(a,1/60,{x:-1,y:1});assert(a.x>0&&a.z<4.15);
tick(a,18,{strike:true});assert.equal(a.hp,seal,'out-of-range sword');
const charge=encounter('shadow');
tick(charge,1,{spell:true});tick(charge,21);tick(charge,1,{cancel:true});
assert(!charge.charging&&!charge.shots.length&&!charge.spellWait);
tick(charge,1,{gun:true});tick(charge,52);
assert.equal(charge.marks,3);assert.equal(charge.zones.length,1);
const c=encounter('fire');c.hearts=3;c.left=.07;
advance(c,1/60,{dodge:true,x:1});tick(c,16);
assert(c.empowered>0&&c.hearts===3);
tick(c,1,{gun:true,gunUp:true});tick(c,25);assert.equal(c.hearts,4);
assert(!c.empowered);
const risky=encounter('fire');risky.left=.36;tick(risky,1,{dodge:true});tick(risky,35);
assert(!risky.empowered);
const tide=encounter('water');
tide.left=.01;tick(tide,2);const z=tide.zones[0].z;tick(tide,14);assert(Math.abs(tide.zones[0].z-z)>1);
const echo=encounter('strata');
tick(echo,214,{x:-.54,y:.42});
for(let i=0;echo.turn===0&&i<240;i++)advance(echo,1/60,{x:.7});
assert.equal(echo.turn,1);
assert(echo.zones[0].x<echo.zones.at(-1).x);
// Weapon-specific counters must change the actual cast or resource state.
const weight=encounter('balance');weight.x=0;weight.z=-.73;
for(let i=0;i<70;i++)advance(weight,1/60,{strike:true});
assert(weight.breaker);
const crystal=encounter('sift'),before=crystal.zones.length;
tick(crystal,1,{spell:true});tick(crystal,90);
assert(crystal.zones.length<before&&crystal.zones.length>0&&crystal.damage>10);
const foam=encounter('water');foam.empowered=2;foam.spellWait=2;
tick(foam,1,{gun:true,gunUp:true});tick(foam,21);
assert.equal(foam.rounds,3);assert.equal(foam.spellWait,0);
const fire=encounter('fire');
tick(fire,186,{x:1});assert(fire.embers.length);
tick(fire,1,{spell:true,spellUp:true});tick(fire,55);
assert.equal(fire.embers.length,0);assert(fire.damage>4);
const time=encounter('strata');
tick(time,1,{gun:true});tick(time,52);const duration=time.span;
tick(time,1,{spell:true,spellUp:true});tick(time,36);
assert(time.span>duration&&time.marks===0);
console.log('PASS first flight, 6 free arenas, weapon contact, dash recovery, no stationary wins, restart at 30/60/120 Hz');
