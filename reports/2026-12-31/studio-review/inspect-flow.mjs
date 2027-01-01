// Inspect the rules for the studio discussion. No saves or network calls.
import assert from 'node:assert/strict';
import {gates,canVisit} from '../../../src/core/Journey.js';
import {itinerary} from '../../../src/v2/itinerary.js';
import {farewell} from '../../../src/v2/last.js';
import {restorePower,FIRES} from '../../../src/v2/engine.js';
import {order} from '../../../src/v2/stir.js';

function* routes(left,walked=[]){
  if(!left.length){yield walked;return}
  for(const id of left)yield* routes(left.filter(it=>it!==id),[...walked,id]);
}

const coast=gates.slice(0,5).map(g=>g.id);
assert.deepEqual([...order].sort(),[...coast].sort());
const spring={mill:{sent:true},won:true,crowned:true,mail:{stamped:true,replied:true},
  p:{x:0,z:65},ice:false,up:false,wild:false,last:{},hill:{},purified:new Set()};
const report={orders:0,transitions:0,compass:{},enginePatterns:0,restored:0,accepted:[],pages:[]};
for(const path of routes(coast)){
  const cleared=[];
  for(let n=0;n<=path.length;n++){
    const route=itinerary({...spring,cleared});
    const expected=coast.find(id=>!cleared.includes(id))??'strata';
    assert.equal(route.main.key,expected);
    assert.equal(route.leg.key,n===5?'outbound':expected);
    assert.equal(canVisit('strata',cleared),n===5);
    if(n<path.length){
      assert.ok(canVisit(path[n],cleared));
      const g=gates.find(g=>g.id===path[n]);
      assert.equal(itinerary({...spring,cleared},g).leg.key,g.id);
    }
    (report.compass[n]??={})[route.main.key]=(report.compass[n][route.main.key]??0)+1;
    report.transitions++;
    if(n<path.length)cleared.push(path[n]);
  }
  report.orders++;
}
const pages=['ridge','wheel','hill'].map(at=>({at,text:'무엇이 달라졌을까?'}));
for(let mask=0;mask<2**FIRES;mask++){
  const lit=Array.from({length:FIRES},(_,i)=>!!(mask>>i&1));
  const deck=restorePower(JSON.parse(JSON.stringify({lit})));
  const end=farewell({pages,tied:true,powering:true},()=>({sender:true}));
  assert.deepEqual(deck.lit,lit);
  report.restored++;
  const ok=end.release(deck);
  assert.equal(ok,lit.every(Boolean));
  if(ok)report.accepted.push(lit);
  report.enginePatterns++;
}
// Number of possible places to leave a new question after the hill's story.
for(const n of [0,1,3,5]){
  const state={sender:true,sheets:3,crowned:true,sent:true,pool:1,found:new Set(coast.slice(0,n))};
  const end=farewell(null,()=>state);
  const places=[...end.blanks(false),...end.blanks(true)].map(({id})=>id);
  assert.equal(places.length,6+n);
  report.pages.push({footprints:n,places});
}
assert.equal(report.orders,120);
assert.equal(report.transitions,720);
assert.equal(report.accepted.length,1);
console.log(JSON.stringify(report,null,2));
