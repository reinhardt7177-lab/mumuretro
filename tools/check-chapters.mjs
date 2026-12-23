// 장 진행과 수첩 — 겪지 않은 일을 적지 않는가, 목표창이 푸는 차례를 말하지 않는가.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chapters,chapterAt,wetLetters,snowLetters,afterAll,stirLines,erasedNotes,erasedAll,shoreTalk,heaveLines,layerNotes,hillLines,hillTalk,seatLines,lastLayer,pageNotes,pageLines,wonder,bindLines,sendLines,lastLines} from '../src/v2/chapters.js';
import {errand,labels,operate,restore,record} from '../src/v2/mill.js';
import {conversation,journal,memo} from '../src/v2/letters.js';
import {order,sites} from '../src/v2/stir.js';
import {eras} from '../src/v2/layers.js';
import {ENDING_COAST} from '../src/shrine/dialogue.js';

const start={arrived:false,met:false,sent:false,bread:0,replied:false,crowned:false,letters:0,sheets:0,erased:0,shrines:0,strata:false,sender:false,sentOn:false};
const steps=[{arrived:true},{sent:true},{replied:true},{crowned:true},{shrines:5},{sender:true},{sentOn:true}];
assert.equal(chapters.length,7);
let state={...start};
steps.forEach((step,i)=>{assert.equal(chapterAt(state),i);state={...state,...step}});
assert.equal(chapterAt(state),6,'끝낸 뒤에는 종장에 머문다');
assert.equal(chapterAt({...start,shrines:5,strata:true,sender:true,sentOn:true}),0,'사당부터 풀어도 이야기 순서는 지킨다');
assert.equal(chapterAt({...start,met:true}),1,'나루로 돌아가도 서장으로 되돌리지 않는다');

// 겪지 않은 일: 밤빵을 전하지 않았거나 편지를 다 못 모았으면 그 말을 쓰지 않는다.
const all=s=>chapters.map(c=>c.recall({...state,...s})).join('\n');
assert(!all({bread:0,letters:0}).includes('밤빵'));assert(all({bread:2}).includes('밤빵'));
for(const letters of [0,1,2])assert(!all({letters}).includes('답장을 기다리고'));
assert(all({letters:3}).includes('답장을 기다리고'));
// 제2장을 예전에 끝낸 저장에는 종이 세 장이 없다. 그 아이에게 바람 이야기를 지어내지 않는다.
for(const sheets of [0,1,2])assert(!all({sheets}).includes('바람을 막고'));
assert(all({sheets:3}).includes('바람을 막고'));
// 지운 답: 다섯 장을 다 찾은 아이에게만 앞사람이 답을 지웠다고 적는다.
for(const erased of [0,1,4])assert(!/지웠|지운/.test(all({erased})),erased+'장인데 답을 지웠다고 적었다');
assert(/지웠|지운/.test(all({erased:5})));

// 우체통: 세 장이 모이기 전에는 도장을 권하지 않고, 이미 찍은 저장은 세 장 없이도 그대로 이어진다.
const box=(state,won,n)=>conversation('mailbox',{bread:2,stamped:false,replied:false,...state},{sent:true},won,n);
const offers=page=>page.choices.map(c=>c[1]);
assert(!offers(box({},false,0)).includes('stamp'));
for(const n of [0,1,2])assert(!offers(box({},true,n)).includes('stamp'),n+'장인데 도장을 권한다');
assert(offers(box({},true,3)).includes('stamp'));assert(!offers(box({bread:1},true,3)).includes('stamp'));
assert(offers(box({stamped:true},true,0)).includes('summon'),'옛 저장이 막혔다');
assert(offers(box({stamped:true},true,0)).includes('memo'),'바람을 못 배운 옛 저장에 쪽지가 없다');

// 목표창과 수첩: 물레의 모든 상태에서 할 일의 차례가 새지 않는다.
const seen=new Set();
(function visit(m){
  const key=JSON.stringify(m);if(seen.has(key))return;seen.add(key);
  assert(!/얼|녹|홈통|수문|승강기/.test(errand(m)),errand(m));
  assert(!/얼려 보|녹이면|고치자|끼우/.test(m.met?record(m):''),record(m));
  for(const at of [...Object.keys(labels(m,true)),'finish']){const next={...m};operate(next,at);visit(next)}
})(restore({}));
assert(seen.size>6);

// 깨어난 자리: 다섯 곳 모두 장면·종이·마을 사람의 말이 있고, 어디에서도 푸는 차례와 누를 단추를 말하지 않는다.
const heard=/const seen=(\{[\s\S]*?\n?\});\nconst heardAs/.exec(readFileSync(new URL('../src/v2/play.js',import.meta.url),'utf8').replace(/\r/g,''));
assert(heard,'해안에서 뜨는 알림을 못 찾았다');
const notices=Object.values(Function('return '+heard[1])());assert(notices.length>8);
for(const words of [stirLines,erasedNotes,shoreTalk])assert.deepEqual(Object.keys(words).sort(),[...order].sort());
const shore=[...Object.values(stirLines).flat(),...Object.values(erasedNotes),erasedAll,...Object.values(shoreTalk).flatMap(t=>[t.ask,t.say]),...notices,...order.map(id=>sites[id].name)];
for(const line of shore)assert(!/얼려|얼리|식혀|식히|팔찌로|북쪽 끝|돌문을|[EQ] ?키|버튼|단추|누르/.test(line),'푸는 법을 말한다: '+line);

// 눈언덕: 층마다 읽을 글이 있고, 앉은 자리에 닿기 전에는 누가 띄웠는지도 어디를 파는지도 말하지 않는다.
assert.deepEqual(Object.keys(layerNotes).sort(),[...eras].sort());
const hill=[...Object.values(layerNotes),...Object.values(hillLines),hillTalk.ask,hillTalk.say];
for(const line of [...hill,...heaveLines,...ENDING_COAST.flatMap(e=>e[2])])assert(!/묶었다|띄웠다|내가 띄|내가 묶|내가 부[쳤친]|녹이|녹여|파 보|파면|파라|서쪽|팔찌|[EQ] ?키|버튼|단추|누르/.test(line),'미리 말한다: '+line);
for(const line of hill)assert(!/지킴이/.test(line),'누구인지 말한다: '+line);
assert(/지킴이/.test(chapters[5].recall(state)));assert.equal(chapterAt({...start,...Object.assign({},...steps.slice(0,5)),strata:true}),5,'사당만 풀고 뒤집기를 본 것으로 친다');
// 종장: 푸는 법은 '답을 적었다가 지운다'에서만 나온다. 물음과 마을 사람의 말에는 답도 단추도 없다.
const asked=[...Object.values(pageNotes).flatMap(n=>[n.see,n.ask]),...Object.values(pageLines).flat(),...Object.values(wonder),...bindLines,...sendLines,...Object.values(lastLines)];
for(const line of asked)assert(!/얼려|얼리면|식히|받침을|쇳가루|[EQ] ?키|버튼|단추|누르/.test(line),'물음이 답을 말한다: '+line);
assert(Object.values(pageNotes).every(n=>!pageLines.first.includes(n.tell)));
// 답장을 이미 전한 아이에게 또 전하라고 하지 않는다.
assert(!/전하자/.test(journal({bread:2,stamped:true,replied:true},true,true,3)));

// 혼잣말과 편지는 해요체를 쓰지 않는다. 마디가 '요'로 끝나면 이 이야기에 없는 목소리다.
const said=[...asked,...Object.values(pageNotes).map(n=>n.tell),...shore,...hill,...heaveLines,...seatLines,lastLayer,...ENDING_COAST.flatMap(e=>e[2]),...chapters.flatMap(c=>[c.title,c.ask,c.recall(state),c.recall({...state,letters:3,sheets:3,bread:2})]),...wetLetters,...snowLetters,afterAll,memo,conversation('mailbox',{stamped:true,bread:2},{sent:true},true,3,true).text,conversation('keeper',{stamped:true,bread:2},{sent:true},true,3,true).text,box({stamped:true},true,3).text,
  ...[0,1,2,3].flatMap(n=>[box({},true,n).text,journal({bread:2},true,true,n)]),box({},false,0).text,box({bread:1},true,0).text,conversation('mane',{},{},true).text];
for(const line of said)assert(!/요(?=[.!?”"\n]|$)/m.test(line),line);
console.log('PASS 장 일곱 · 겪은 일만 기록 · 목표창 '+seen.size+'상태 · 말투');
