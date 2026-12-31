import assert from 'node:assert/strict';
import {fogHarbor,stations,harborWalls,voices} from '../src/v2/fogHarbor.js';
import {ground} from '../src/v2/ground.js';
import {blocked} from '../src/v2/travel.js';
import {sites} from '../src/v2/bellTrail.js';
import {isles} from '../src/v2/frost.js';
import {lamps} from '../src/v2/fogHarbor.js';
for(const p of lamps){
 assert(ground(p.x,p.z)<-.48);
 for(const b of isles)assert(!blocked(p.x,p.z,0,[b],1.1));
}
import {spots} from '../src/v2/seeds.js';

const make=(q)=>fogHarbor(JSON.parse(JSON.stringify(q.state)));
const newGame=fogHarbor();
assert.deepEqual(newGame.notes(),[]);
assert.equal(Object.keys(voices).length,6);
for(const s of Object.values(stations)){
 const p={...s,z:s.z+1.48,y:ground(s.x,s.z+1.48)};
 assert(!blocked(p.x,p.z,p.y,harborWalls),s.id);
 assert.equal(newGame.near(p).id,s.id);
 assert.equal(newGame.near({...p,y:p.y+5}),undefined);
 for(const t of sites)assert(Math.hypot(s.x-t.x,s.z-t.z)>4.8);
}
for(const p of spots.find(t=>t.id==='c5').trail)assert(!blocked(p.x,p.z,p.y,harborWalls));
for(const reverse of [false,true]){
 let q=fogHarbor();
 assert.equal(q.choose('fisher','answerFog'),undefined);
 assert.equal(q.strike('fishPost'),undefined);
 if(!reverse)for(const id of Object.keys(voices))assert(q.choose(id,'fogStory').text);
 for(const id of reverse?['earWell','oldOven']:['oldOven','earWell']){
   q.inspect(id);
   const bad=id==='earWell'?'trees':'scrub',ok=id==='earWell'?'lake':'flour';
   assert(q.choose(id,bad).text);
   assert(!q.ready());
   assert(q.choose(id,ok).text);
   q=make(q);
 }
 assert(q.ready());
 assert(!q.state.lit);
 assert.match(q.strike('moonPost').text,/물고기/);
 q.strike('fishPost');q=make(q);
 assert.equal(q.state.beats,1);
 q.strike('moonPost');assert.equal(q.state.beats,0);
 q.strike('fishPost');q.strike('fishPost');
 assert.equal(q.state.beats,2);
 q=make(q);assert(q.strike('moonPost').lit);
 assert(q.state.lit);
 assert.equal(q.strike('moonPost'),undefined);
 assert(!q.state.home);
 const p={...stations.fogArch,kit:true,lift:0};
 q.lift(p,false);assert.equal(p.lift,0);
 q.lift(p,true);assert(p.lift>0);
 assert.equal(q.choose('baker','answerFog'),undefined);
 assert(q.choose('fisher','fogStory').choices.some(c=>c[1]==='answerFog'));
 q.choose('fisher','answerFog');
 q=make(q);assert(q.state.home);
 assert.equal(q.choose('fisher','answerFog'),undefined);
 for(const id of Object.keys(voices))assert(q.choose(id,'fogStory',true).text);
 assert.match(q.notes().join(''),/반달/);
}
for(const bad of [null,42,{lit:true,home:true,beats:9,heard:'broken'},{oven:true,well:'yes',beats:Infinity,heard:['foo']}]){
 const q=fogHarbor(bad);assert(!q.state.home&&!q.state.lit);assert.equal(q.state.beats,0);
}
console.log('PASS six memories, glades in either order, navigation, signal retry, save, lift, return and invalid progress');
