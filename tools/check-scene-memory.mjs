// Closing a tab, skipping, replaying and starting a fresh chapter differ.
import assert from 'node:assert/strict';
import {bookmark,recoverScene} from '../src/v2/sceneMemory.js';
import {gates} from '../src/core/Journey.js';
const done=gates.map(g=>g.id);
const natural={mill:{met:true,fixed:true,open:true,sent:true},last:{sent:true},hill:{opened:true,done:true},landed:true,
 ice:false,crowned:true,won:true,stamped:true,cleared:done,purified:new Set(done),up:false};
const model=(id,update={})=>recoverScene(bookmark({id,t:1,actor:{loop:true},page:{print:{}}}),{...natural,...update});
for(const id of ['rise','touch','ride','cross','home','moth','fly','__proto__','constructor',null,undefined]){
 assert.equal(bookmark({id}),null);
}
for(const id of ['wake','send','sail','stir','bind'])assert.equal(bookmark({id,replay:true}),null);
assert.equal(bookmark(null),null);
assert.equal(model('sail'),null,'a captain replay cannot reopen a completed departure');
assert.equal(model('wake'),null,'never start a glacier shot on the coast');
assert.equal(model('wake',{ice:true,crowned:false}),null);
assert.equal(model('seat',{ice:true,hill:{opened:true}}),null);
assert.equal(model('bind',{last:{waiting:true}}).id,'bind');
assert.equal(model('bind',{last:{tied:true}}),null);
assert.equal(model('send',{last:{}}),null);
assert.equal(model('send',{ice:true}),null);
assert.deepEqual(model('send'),{id:'send'});
for(const [id,extra] of [
 ['meet',{mill:{met:true}}],['flow',{up:true,mill:{met:true,fixed:true,open:true,leaked:true}}],
 ['sail',{mill:{met:true,fixed:true,open:true}}],['dawn',{mill:{}}],
 ['burst',{ice:true,stamped:false}],['lee',{ice:true}],['wake',{ice:true}],['seat',{ice:true,last:{}}],['heave',{ice:true,hill:{opened:true}}],
 ['hours',{cleared:done.slice(0,5)}]
]){
 const raw=bookmark({id,rescued:true,actor:{ring:[1,3]},t:9});
 assert.equal(model(id,extra)?.id,id);
 assert.ok(JSON.stringify(raw).length<55,id);
 for(const key of ['away','aboard','inside','visiting'])assert.equal(model(id,{...extra,[key]:true}),null);
}
const atSea={...natural,cleared:done.slice(0,5)};
const after=bookmark({id:'stir',site:'balance',next:['water','fire'],last:true,freed:true});
assert.equal(recoverScene(after,natural).last,false,'never announce a time gate that has been solved');
assert.equal(recoverScene(after,atSea).last,true);
assert.equal(recoverScene({id:'stir',site:'balance',next:['fire','fire','xxx']},atSea).next.join(','),'fire');
assert.equal(recoverScene(after,{...atSea,cleared:[]}),null);
assert.equal(recoverScene({id:'stir',site:'sift',next:'water'},atSea).next.length,0);
assert.equal(recoverScene({id:'hours'},natural),null);
assert.equal(recoverScene({id:'hours'},{...natural,cleared:done.slice(1)}),null);
for(const raw of [false,'send',null,[{}],{}, {id:'shelf'},{id:'constructor'}, {id:'stir',site:'__proto__'}]){
 assert.equal(recoverScene(raw,natural),null);
}
const poisoned={id:'send',t:40,pitch:Infinity,from:{z:-5000},site:'shadow',end:true,print:'x'};
assert.deepEqual(recoverScene(poisoned,natural),{id:'send'});
console.log('PASS | interrupted scenes, cabin and temple precedence, no replay writes, old or invalid saves');
