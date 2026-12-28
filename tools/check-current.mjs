import assert from 'node:assert/strict';
import {firstCurrent,sail,voyage} from '../src/v2/engine.js';
import {encounter,advance,forms} from '../src/v2/purify.js';

for(const x of [0,1]){
 const f=firstCurrent();
 while(f.t<f.end)sail(f,x,0,1/60);
 assert.equal(f.to,'first');assert.equal(f.bump,0);assert.equal(f.got,x?0:1);
}
assert.equal(voyage(['first']).rings.length,8);
assert.equal(Object.keys(forms).length,6);
const step=(s,dir=0,action=false)=>advance(s,1/60,dir,action);
for(const id of Object.keys(forms)){
 const s=encounter(id);
 for(let i=0;i<60*55&&s.phase!=='free';i++){
   const dir=s.safe.includes(s.lane)?0:Math.sign(s.safe[0]-s.lane);
   step(s,dir,s.phase==='open');
 }
 assert.equal(s.phase,'free',id);assert.equal(s.hearts,3,id);
 const miss=encounter(id);
 for(let i=0;i<60*90&&miss.phase!=='lost';i++){
   const unsafe=[0,1,2].find(n=>!miss.safe.includes(n));
   step(miss,Math.sign(unsafe-miss.lane));
 }
 assert.equal(miss.phase,'lost',id);
 step(miss,0,true);assert.equal(miss.hearts,3);
 assert.equal(miss.hits,0);
}
console.log('PASS first flight, six distinct purification sequences, dodge, counter, retry');
