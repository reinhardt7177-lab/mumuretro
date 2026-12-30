import assert from 'node:assert/strict';
import {features,blinkAt,hail} from '../src/v2/manners.js';
import {phrasing} from '../src/v2/conversations.js';

const ids=['yeoul','captain','baker','fisher','keeper','porter','next'];
assert.deepEqual(Object.keys(features).sort(),ids.slice().sort());
assert.equal(new Set(ids.map(id=>features[id].iris)).size,ids.length);
for(const id of ids){
 let closed=0,max=0,consecutive=0;
 for(let frame=-60*18;frame<60*18;frame++){
   const blink=blinkAt(id,frame/60);
   closed+=Number(blink);
   consecutive=blink?consecutive+1:0;
   max=Math.max(max,consecutive);
 }
 assert.ok(max>3&&max<10&&closed>40&&closed<125,'blink '+id+' '+[max,closed]);
 assert.equal(hail(id,0),0);
 assert.equal(hail(id,2.6),0);
 assert.equal(hail(id,12.62),0);
 assert.ok(hail(id,.44)>=0&&hail(id,.44)<=1);
}
assert.ok(hail('baker',.45)>.9);
assert.equal(hail('keeper',.45),0,'do not wave the nib in conversation');
assert.equal(hail('porter',.45),0,'the box needs both hands');
assert.ok(phrasing('아, 밤빵!').every(n=>n>=0&&n<=3));
console.log('PASS seven faces, 15120 eyelid samples, working hands and a single greeting');
