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
 const block=encounter(id);
 block.lane=[0,1,2].find(n=>!block.safe.includes(n));
 block.left=.18;
 assert.equal(step(block,0,true),'parry');
 assert.equal(block.hearts,3);
 for(let i=0;i<6;i++)step(block);
 assert.equal(step(block,0,true),'strike');
 let impacts=0;
 for(let i=0;i<50;i++)if(step(block)==='impact')impacts++;
 assert.equal(impacts,1);
 const held=encounter(id);
 held.lane=[0,1,2].find(n=>!held.safe.includes(n));
 held.left=.14;assert.equal(step(held,0,true),'parry');
 step(held,0,true);
 for(let i=0;i<8;i++)step(held);
 assert.equal(held.hits,1,'counter on the first visible frame');
 const early=encounter(id);
 early.lane=[0,1,2].find(n=>!early.safe.includes(n));
 early.left=.29;step(early,0,true);
 for(let i=0;i<19;i++)step(early,0,true);
 assert.equal(early.hearts,2);
 const dodge=encounter(id);
 dodge.lane=[0,1,2].find(n=>!dodge.safe.includes(n)&&dodge.safe.some(k=>Math.abs(n-k)===1));
 dodge.left=.1;
 const to=dodge.safe.find(n=>Math.abs(n-dodge.lane)===1);
 step(dodge,to-dodge.lane);
 for(let i=0;i<9;i++)step(dodge);
 assert.equal(dodge.focus,true);
 assert.equal(dodge.phase,'open');
 const queued=encounter(id);
 queued.lane=queued.safe[0];queued.left=.01;
 step(queued);queued.turn=forms[id].casts[0].length-1;
 queued.left=.13;step(queued,0,true);
 for(let i=0;i<10;i++)step(queued);
 assert.equal(queued.hits,1);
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
