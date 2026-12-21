import assert from 'node:assert/strict';
import {restore, operate, running} from '../src/v2/mill.js';
import {duel} from '../src/v2/duel.js';
import {letters} from '../src/v2/letters.js';

const mill=restore();
assert.equal(operate(mill,'ice'),null);
for(const [station,action] of [['yeoul','meet'],['ice','leak'],['patch','wet'],
  ['ice','freeze'],['patch','fit'],['ice','flow'],['finish','sent']]){
  assert.equal(operate(mill,station),action);
}
assert(running(mill));
assert.deepEqual(restore(mill),mill);
assert.equal(duel({}).summon(),false);
const completed={...mill,cleared:[false,false,true],stamped:true};
const combat=duel(completed);
assert(letters(completed,mill,combat.won).stamped);
assert(combat.summon());
assert.equal(combat.summon(),false);
const p={x:3,z:-.35,y:1.5,grounded:true,swim:false};
assert(combat.attack(p,'bow'));
assert.equal(combat.shot.art,'bow');
assert(combat.dodge(p,1,0));
assert.equal(combat.attack(p,'sword'),false);
console.log('PASS 2.0 mill, restored progress, Lumira, bow and dodge');
