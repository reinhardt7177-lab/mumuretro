import assert from 'node:assert/strict';
import {frost,posts} from '../src/v2/frost.js';
import {restorePool,watchPool,observation,reeds,driftWord} from '../src/v2/lakeNotes.js';
import {threadLog} from '../src/v2/postmark.js';
for(const mask of [null,undefined,'7',.5,{},-1,64,true])assert.equal(restorePool(mask,[true,true,true],true),0);
for(let flags=0;flags<8;flags++){
 const found=posts.map((_,i)=>!!(flags>>i&1));
 for(let n=0;n<=63;n++)for(const spring of [false,true]){
   const restored=restorePool(n,found,spring);
   assert.equal(restored,n&((spring?flags<<3:0)|flags));
   for(let i=0;i<3;i++){
     const bit=1<<(i+(spring?3:0)),after=watchPool(restored,found,i,spring);
     assert.equal(after,found[i]?restored|bit:restored);
     assert.equal(watchPool(after,found,i,spring),after);
   }
 }
}
const state=frost([],[]);
for(const [i,p] of posts.entries()){
 const above={...p,y:p.h??.14,swim:false,grounded:true};
 if(p.sunk)state.floes.push({x:p.x,z:p.z,lifts:true});
 assert.equal(state.near(above),i);
 assert.equal(state.look(above),-1,'read first');
 state.found[i]=true;
 assert.equal(state.near(above),-1);
 assert.equal(state.look(above),i);
 assert.equal(state.look({...above,swim:true}),-1);
 assert.equal(state.look({...above,grounded:false}),-1);
 if(p.sunk){state.floes.length=0;assert.equal(state.look(above),-1)}
 assert.ok(Math.hypot(reeds[i].x-p.x,reeds[i].z-p.z)>2.75);
 for(const season of [false,true]){
   const page=observation(i,season,false);
   assert.ok(page.choices[0][1]==='watch');
   assert.ok(observation(i,season,true).text.includes('송사리'));
 }
}
assert.equal(driftWord(0),'');
assert.doesNotMatch(driftWord(7),/꽃잎/);
assert.doesNotMatch(driftWord(8),/성에/);
assert.match(driftWord(9),/봄/);
assert.ok(threadLog({pool:9}).includes(driftWord(9)));
console.log('PASS | 1,024 seasonal cases, submerged box, no premature discovery, no duplicate rewards');
