import assert from 'node:assert/strict';
import {journey,gates,canVisit,WORLD_KEY,TRAIL_KEY} from '../src/core/Journey.js';
import {SAVE_KEY,BACKUP_KEY} from '../src/core/SaveGame.js';

const memory=()=>{
  const items=new Map();
  return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)};
};
const local=memory(),tab=memory();
const open=opts=>journey({local:()=>local,tab:()=>tab,...opts});
const progress={
  mode:'planet',position:[0,1,0],heading:[0,0,1],cleared:['shadow'],
  lab:{version:1,dials:[3,0,1]},map:{version:1,seen:[0,1]},
  notebook:{version:1},forage:{version:1,found:{apple:true}},kitchen:{version:1,made:['tea']},
  expedition:{version:1,trail:{glider:true,windNotes:3}}
};
const source=JSON.stringify({version:1,savedAt:100,progress});
const coast=JSON.stringify({kit:false,met:true,cleared:[true,false,false]});
local.setItem(SAVE_KEY,source);
local.setItem(BACKUP_KEY,'original');
tab.setItem(TRAIL_KEY,coast);

assert.equal(gates.length,6);
assert.equal(new Set(gates.map(g=>g.id)).size,6);
for(const g of gates)assert.equal(canVisit(g.id,[]),g.id!=='strata');
assert(!canVisit('fire',['fire']));
assert(!canVisit('balance',['balance']));
assert(!canVisit('missing',[]));
assert(canVisit('strata',gates.slice(0,5).map(g=>g.id)));
const book=open();
assert(book.glider&&book.coast.met);
assert.deepEqual(book.cleared,['shadow']);
assert.deepEqual(book.coast.cleared,[true,false,false]);
assert.equal(local.getItem(WORLD_KEY),null);
book.track('sift');
assert.equal(open().waypoint.id,'sift');
assert(book.enter('sift'));
assert(book.write({...progress,inShrine:true,cleared:['shadow','sift']}));
const restored=open();
assert(restored.inside&&restored.door==='sift'&&!restored.waypoint);
assert(restored.returnHome());
assert(!open().inside&&open().coast.kit);
assert.deepEqual(open().cleared,['shadow','sift']);
assert.deepEqual(open().progress.forage,progress.forage);
assert.equal(open().progress.expedition.trail.windNotes,3);
const snapshot=local.getItem(WORLD_KEY);
assert(!book.saveCoast({kit:false})); // stale tab
assert(!open({practice:true}).saveCoast({}));
assert(!open().write({}));
assert.equal(local.getItem(WORLD_KEY),snapshot);
local.setItem(WORLD_KEY,'broken');
assert(open().saveCoast({kit:true}));
assert.equal(local.getItem(WORLD_KEY+'.previous'),'broken');
assert.equal(local.getItem(SAVE_KEY),source);
assert.equal(local.getItem(BACKUP_KEY),'original');
assert.equal(tab.getItem(TRAIL_KEY),coast);
assert(!open({local:()=>{throw Error('blocked')}}).returnHome());
console.log('PASS shared progress, original saves, stale tabs, practice, gate locks and recovery');
