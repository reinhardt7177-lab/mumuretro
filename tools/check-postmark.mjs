// Story state regressions. Run with plain Node, separate from the visual stations.
import assert from 'node:assert/strict';
import {chapters,wetLetters,seatLines,bindLines,layerNotes,sendLines} from '../src/v2/chapters.js';
import {conversation,letters,journal} from '../src/v2/letters.js';
const find=(id,s,crowned=true)=>conversation(id,s,{sent:true},true,3,crowned).choices.map(([_,key])=>key);
// A saved errand may outlive the queen, an old stamp or the final chapter.
for(const crowned of [true,false])for(const stamped of [true,false])for(const replied of [true,false]){
 const s=letters({bread:1,stamped,replied},{sent:true},true);
 assert.ok(find('keeper',s,crowned).includes('deliver'),'밤빵을 든 채 루미라를 먼저 깨워도 흰솔이 받는다');
 assert.match(journal(s,true,true,3),/밤빵/);
 assert.ok(!find('keeper',{...s,bread:2},crowned).includes('deliver'));
}
assert.ok(find('baker',{bread:0,stamped:true,replied:true}).includes('bread'),'첫 답장을 전하고 나서도 약속한 빵을 보낼 수 있다');
assert.ok(find('mailbox',{bread:1,stamped:true,replied:true}).includes('summon'),'추가 심부름이 기존 보스 재도전을 막지 않는다');
const {restoreEcho,deliver,postscript,threadLog,foundLine,sendCaption,answerFrom,remembered}=await import('../src/v2/postmark.js');
for(const crowned of [false,true])for(let n=0;n<=3;n++){
 for(const saved of [null,'',[],true,1,'wake','wind','invalid']){
   const route=restoreEcho(saved,crowned,n);
   assert.equal(route,crowned&&n===3&&['wake','wind'].includes(saved)?saved:'');
   const next=deliver(route,crowned,n,'wind');
   assert.equal(next,crowned&&n===3?route||'wind':'');
   assert.equal(deliver(next,crowned,n,'wake'),next,'다시 싸워도 늦게 건넨 기억은 그대로다');
   const after=postscript(route,crowned,n);
   assert.equal(after.pending,crowned&&n===3&&!route);
   assert.equal(!!after.line,!!route);
 }
}
assert.equal(deliver('',true,3,'wake'),'wake');
assert.equal(deliver('',true,3,'noise'),'');
assert.match(postscript('wind',true,3).line,/바람/);
assert.notEqual(postscript('wake',true,3).line,postscript('wind',true,3).line);
assert.doesNotMatch(chapters[3].recall({letters:2}),/답장을 기다리고/);
assert.doesNotMatch(chapters[3].recall({letters:3}),/읽어 주었다|건넸다/);
assert.match(chapters[3].recall({letters:3,echo:'wind'}),/바람/);
for(const key of ['baker','keeper'])assert.ok(!find(key,{bread:2,stamped:true,replied:true}).includes('bread'));
assert.doesNotMatch(answerFrom({stamped:true,replied:true},false),/우체통에 넣어|날아갔/);
assert.match(answerFrom({stamped:false},true),/날아/);
assert.match(wetLetters[1],/같은 부피/);assert.match(wetLetters[2],/나루|물목/);
assert.match(layerNotes.white,/붉은/);assert.match(seatLines.join(''),/붉은/);
assert.match(bindLines.join(''),/흰 실/);assert.match(sendLines.join(''),/흰 실/);
const clean={shrines:0,letters:0,stamped:false,sender:false,sentOn:false};
assert.equal(threadLog(clean).length,0,'옛 기록에 조난을 지어내지 않는다');
const first=threadLog({...clean,signal:true}).join(' ');
assert.match(first,/별고리 시계/);
assert.match(first,/오늘/);
assert.match(threadLog({...clean,signal:true,sender:true}).join(' '),/답장.*한 칸/);
const finished=threadLog({...clean,signal:true,sender:true,sentOn:true}).join(' ');
assert.doesNotMatch(finished,/어디서 왔을까/);
assert.match(finished,/내일/);
assert.match(sendCaption(2,true),/한 칸/);
assert.match(first,/붉은/);assert.doesNotMatch(first,/지킴이|내가 보낸|오늘의 나|다음 아이/);
assert.doesNotMatch(threadLog({...clean,signal:true,shrines:5,strata:true}).join(' '),/여신이 묶|여신이 띄|내가 보낸/);
assert.match(threadLog({...clean,sender:true}).join(' '),/붉은/);
assert.match(threadLog({...clean,sender:true,sentOn:true}).join(' '),/첫날/);
assert.match(foundLine,/빛/);
assert.equal(sendCaption(21,true),foundLine);
assert.match(sendCaption(1,true),/빛/);
assert.match(sendCaption(6,true),/빛/);
assert.match(sendCaption(9,true),/그날 널 구한 건/);
assert.match(sendCaption(12,true),/오늘의 너/);
assert.match(sendCaption(16,true),/다른|또 한/);
for(const far of [false,true]){
 assert.equal(sendCaption(26,far),null,'플레이어의 실제 질문이 우선한다');
 assert.match(sendCaption(30,far),/누군가의 내일/);
 assert.equal(sendCaption(33,far),'');
}
assert.equal(sendCaption(16,false),null,'범선 로드 실패 시 나루의 실제 장면을 따른다');
assert.equal(remembered(false,{}),false);
assert.equal(remembered(true,{}),true);
assert.equal(remembered(false,{signal:true}),true);
assert.equal(remembered(false,{signal:'yes'}),false);
console.log('PASS 붉은 매듭과 흰 실 · 선택 편지 64갈래 · 늦은 밤빵 · 기록 복원 · 두 결말 화면');
