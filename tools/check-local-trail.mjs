// A stalled worker must not delay the return walk from the pier to the ship.
import assert from 'node:assert/strict';
import * as paths from '../src/v2/footpath.js';
const from={x:0,z:94},to={x:4.5,z:98.2};
const near=paths.localTrail;
assert.equal(typeof near,'function');
for(const [ice,a,b] of [[false,from,to],[true,{x:3,z:12},{x:3,z:5}]]){
 const block={x:(a.x+b.x)/2,z:(a.z+b.z)/2,w:.85,d:.8,h:5};
 for(const blocks of [[],[block]]){
   const result=near(blocks,ice,a,b);
   assert.ok(result?.length>=3);
   assert.deepEqual(result,paths.footpaths(blocks,ice)(a,b));
 }
}
assert.equal(near([],false,from,{x:0,z:51}),null);
assert.equal(near([{x:2,z:96,w:20,d:1,h:10}],false,from,to),null);
console.log('PASS local pier, glacier, obstructions and fallback to full search');
