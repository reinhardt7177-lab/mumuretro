import assert from 'node:assert/strict';
import {load,budget,layer,detail,chooseStage} from '../src/v2/artDirection.js';
const list=Array.from({length:10},(_,i)=>layer({},i+1));
for(let i=-1;i<=11;i++){
 chooseStage(i);
 assert.equal(detail.value,Math.min(10,Math.max(0,i)));
 assert.deepEqual(list.map(node=>node.visible),list.map((_,index)=>index<i));
}
const test=budget(),steps=[];
for(let i=0;i<480;i++){
 test.feed(.039,'auto');
 if(steps.at(-1)!==test.pressure)steps.push(test.pressure);
}
assert.deepEqual(steps,[0,1,2,3]);
for(let i=0;i<4200;i++){
 test.feed(.016,'auto');
 if(steps.at(-1)!==test.pressure)steps.push(test.pressure);
}
assert.deepEqual(steps,[0,1,2,3,2,1,0]);
load.feed(.016,'speed');assert.equal(load.pressure,3);
load.feed(.016,'detail');assert.equal(load.pressure,0);
load.feed(.016,'auto');load.feed(2,'auto');assert.equal(load.pressure,0);
console.log('PASS art steps, bounds, gradual degradation and recovery, manual settings');
