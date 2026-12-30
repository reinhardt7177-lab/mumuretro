import {strict as assert} from 'node:assert';
import {linesOnPage,postingSite,printSize} from '../src/v2/questionPage.js';
import {spots} from '../src/v2/last.js';
import {postcardBook,vistas,printOrder} from '../src/v2/postcards.js';
import {pageNotes} from '../src/v2/chapters.js';
for(const [x,y] of [[1280,720],[390,844],[1024,768],[195,422],[842,183]]){
 const {w,h}=printSize(x,y);assert.ok(w<431&&h<356&&Math.abs(w/h-x/y)<1e-6);
}
assert.equal(printSize(1,0),undefined);
const letters=[
 '별고리는 왜 거꾸로 돌았을까?',
 '물'.repeat(39)+'?',
 '첫눈이 내리던 밤, 호수의 송사리들은 누구의 발자국을 먼저 들었을까?',
 '🥕🍊'.repeat(10),'A'.repeat(40),'☁ 겨울을 건네주는  바람을  본 적 있니?',
 ...Object.values(pageNotes).map(s=>s.ask)
];
const collected=postcardBook(['mill','arch','pier','fake']),blank=postcardBook([]);
for(const spot of spots){
 assert.ok(postingSite(spot.id),spot.id);
 assert.deepEqual(printOrder(blank,spot.id),[]);
 assert.deepEqual([...printOrder(collected,spot.id)].sort(),['arch','mill','pier']);
}
for(const [site,expected] of [['wheel','mill'],['ridge','mill'],['hill','arch'],['winter','arch'],['balance','pier']]){
 assert.equal(printOrder(collected,site)[0],expected);
 const single=postcardBook(vistas.filter(s=>s.id!==expected).map(s=>s.id));
 assert.ok(!printOrder(single,site).includes(expected));
}
assert.deepEqual(collected.save(),['pier','mill','arch'],'여행의 원래 엽서 순서는 유지');
const natural=linesOnPage('물레를 돌린 물은 어디까지 흘러갈까?',(s,n)=>Array.from(s).reduce((a,x)=>a+(x===' '?.4:1)*n,0));
assert.deepEqual(natural.lines,['물레를 돌린','물은 어디까지','흘러갈까?']);
assert.ok(natural.size>=58);
for(const line of letters){
 const measure=(s,n)=>Array.from(s).reduce((a,x)=>a+(x===' '?.4:1)*n,0);
 const {lines,size}=linesOnPage(line,measure);
 assert.ok(lines.length<=6&&lines.length>0);
 for(const part of lines){
   assert.ok(measure(part,size)<=396);
   assert.ok(part.length);
   assert.doesNotMatch(part,/^[?.!,]/);
 }
 assert.equal(lines.join('').replaceAll(' ',''),line.replaceAll(' ',''));
}
assert.equal(postingSite('__proto__'),'무무 행성');
console.log('PASS | eleven places, ink layout with 40 letters, punctuation and supplementary characters');
