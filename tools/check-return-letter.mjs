import assert from 'node:assert/strict';
import {gates} from '../src/core/Journey.js';
import {bottleNotes,canReceive,returnNote,windward,relayStrength} from '../src/v2/returnLetter.js';
const ids=gates.map(g=>g.id);
const old={cleared:ids,answered:true,first:'어제 본 별은 어디로 갔을까?'};
assert.equal(canReceive(old),false);
const phrase='먼저 걷는 이에게';
for(let i=0;i<64;i++){
  const purified=new Set(ids.filter((id,j)=>i>>j&1)),all=i===63;
  for(const answered of [false,true]){
    const save={...old,purified,answered},notes=bottleNotes(save);
    assert.equal(canReceive(save),answered&&all);
    assert.equal(notes.some(q=>q.letter),answered&&all);
    assert.equal(notes.map(q=>q.text).join('\n').includes(phrase),answered&&all);
    assert.equal(notes.filter(q=>q.gate).length,6);
    const captain=windward(save,false);
    if(answered&&!all){
      assert.ok(captain.includes('바람')&&captain.includes('사당'));
      assert.match(notes.at(-1).text,/바람/);
    }
    if(answered&&all)assert.match(captain,/종이배/);
    assert.equal(captain.includes('스물일곱'),false);
    assert.deepEqual(notes.filter(q=>q.freed).map(q=>q.gate),[...purified]);
    assert.ok(notes.every(q=>q.text&&q.text.length<110));
  }
}
assert.equal(bottleNotes({cleared:[]}).length,1);
assert.match(bottleNotes(null)[0].text,/여섯.*바람.*답장/);
assert.equal(windward({cleared:[]},true),'');
for(let k=0;k<6;k++){
 const samples=Array.from({length:190},(_,i)=>relayStrength(i/60,k,false));
 assert.ok(samples.every(v=>v>=0&&v<=1));
 assert.ok(Math.max(...samples)>.99);
 assert.equal(samples[0]+samples.at(-1),0);
 for(const t of [0,.4,.84,1.035,3])assert.equal(relayStrength(t,k,true),0);
 if(k)assert.ok(samples.indexOf(Math.max(...samples))>Array.from({length:190},(_,i)=>relayStrength(i/60,k-1,false)).findIndex(v=>v>.99));
}
assert.match(bottleNotes({cleared:ids.slice(0,4),purified:new Set()}).at(-1).text,/2개/);
const full={...old,purified:new Set(ids)};
assert.equal(canReceive({...full,answered:'yes'}),false);
assert.equal(canReceive({...full,cleared:ids.slice(0,5)}),false);
assert.equal(canReceive({...full,purified:new Set([...ids.slice(0,5),'none'])}),false);
const tail=bottleNotes(full).filter(q=>q.letter);
assert.equal(tail.length,3);assert.equal(tail.at(-1).final,true);
assert.ok(tail.some(q=>q.text.includes(full.first)));
assert.equal(returnNote(full,false),null);
assert.match(windward(full,true),/스물일곱/);
assert.match(tail[0].text,/여섯.*바람/);
assert.match(tail[1].text,/짧은/);
assert.match(returnNote(full,true),/산호색/);
assert.equal(returnNote(old,true),null);
console.log('PASS 128 combinations of postmark, orb and reply. Each shelf contains six places.');
