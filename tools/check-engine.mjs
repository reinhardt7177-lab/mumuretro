import assert from 'node:assert/strict';
import {LANE,CRANKS} from '../src/v2/lane.js';
import * as E from '../src/v2/engine.js';
// 엔진의 불 다섯: 답은 하나뿐이고, 하나 켠 불은 안 꺼지고, 글이 답을 흘리지 않는다.
const all=n=>[...Array(1<<n).keys()].map(m=>[...Array(n).keys()].map(i=>m>>i&1));
const full=all(4).filter(js=>E.poured({jars:js})===E.ROOM);
assert.equal(full.length,1,'별가루 통을 채우는 길은 하나여야 한다');assert(full[0].filter(Boolean).length>1,'병 하나로 끝나면 더할 것이 없다');
assert.equal(E.cogs.filter(c=>E.BIG/c===E.TURNS).length,1);assert(E.cogs.every(c=>E.BIG%c===0));
assert(E.REST>0&&E.REST%E.BEND===0&&!E.corners.includes(E.REST),'남은 각은 눈금 위에 있고, 적힌 각과 다르다');
let ways=0;for(let turn=0;turn<4;turn++)for(const flip of [0,1]){const s={...E.helm(),turn,flip};if(E.press(s))ways++}
assert.equal(ways,1,'맞는 판은 하나뿐이다');
{const s={...E.helm(),turn:0,flip:0};assert(!E.press(s),'찍고 싶은 무늬와 똑같은 판은 뒤집혀 찍힌다')}
const s=E.helm();assert.equal(E.count(s),0);
assert(!E.pull(s)&&!E.press(s),'처음부터 맞은 장치가 있다');
// 아무 순서로나 켤 수 있고, 켠 뒤에는 건드려도 그대로다.
s.book=true;for(let i=0;i<3;i++)while(s.rings[i]!==LANE[i])E.dial(s,i);assert.deepEqual(s.lit,[false,false,false,false,true]);
const rings=[...s.rings];E.dial(s,0);assert.deepEqual(s.rings,rings);
E.pour(s,0);assert(!s.lit[0]);E.pour(s,0);full[0].forEach((v,i)=>v&&E.pour(s,i));assert(s.lit[0]);const js=[...s.jars];E.pour(s,1);assert.deepEqual(s.jars,js);
assert(!E.fit(s,0)&&E.fit(s,2)&&s.lit[1]);while(s.angle<E.REST)E.bend(s,1);assert(E.pull(s));
for(let k=0;!s.lit[3]&&k<8;k++){if(!s.flip)E.mirror(s);else if(s.turn)E.spin(s);else E.press(s)}
assert(E.awake(s)&&E.count(s)===E.FIRES);
{const v=E.helm();E.bend(v,-1);for(let i=0;i<40;i++)E.bend(v,1);assert.equal(v.angle,170);for(let i=0;i<40;i++)E.bend(v,-1);assert.equal(v.angle,10)}
// 뒤집기 두 번, 돌리기 네 번이면 제자리다.
{const v={turn:3,flip:0};E.mirror(v);E.mirror(v);for(let i=0;i<4;i++)E.spin(v);assert.deepEqual(v,{turn:3,flip:0})}
// 저장: 켠 불은 남고, 망가진 기록은 처음부터.
const mid={...E.helm(),crank:CRANKS,book:true,read:true,lit:[true,false,true,false,false],angle:70,jars:[0,1,0,1]};
assert.deepEqual(E.resume(JSON.parse(JSON.stringify(mid))),mid);
for(const bad of [null,7,'x',{lit:[1,2]},{crank:99,book:true,lit:Array(5).fill(true)},{crank:3,book:true,angle:33,jars:[9],rings:[1]}]){const r=E.resume(bad);assert(!E.awake(r)&&r.angle%10===0&&r.jars.length===4)}
assert(E.awake(E.resume(null,true)));
const words=[E.manual.title,E.manual.lead,...E.manual.lines,E.manual.mine].join('\n');
assert(!/[0-9]/.test(words)&&!/요[.!?…]*$/m.test(words)&&!/여덟|칠십|일흔/.test(words),'수첩이 답을 흘린다');
// 별바다: 가만히 있어도 도착하고, 몰면 고리를 다 지나고, 불빛은 몬 쪽으로 고른다.
const run=(ports,drive)=>{const f=E.voyage(ports);let bumps=0;while(f.t<f.end){const [x,y]=drive(f);if(E.sail(f,x,y,1/60)==='bump')bumps++}return {f,bumps}};
const chase=f=>{const r=f.rings.find(r=>r.t>f.t);if(!r)return [0,0];return [Math.sign(r.x-f.x)*(Math.abs(r.x-f.x)>.7),Math.sign(r.y-f.y)*(Math.abs(r.y-f.y)>.7)]};
{const {f}=run(['first'],()=>[0,0]);assert.equal(f.to,'first');assert(f.got<f.rings.length,'가만히 있어도 다 지나면 모는 것이 아니다')}
{const {f}=run(['first'],chase);assert.equal(f.got,f.rings.length,'따라가면 고리를 모두 지날 수 있어야 한다');assert(f.end<32)}
for(const [x,to] of [[-1,'dock'],[0,'field'],[1,'ice']])assert.equal(run(['dock','field','ice'],()=>[x,0]).f.to,to);
for(const [x,to] of [[-1,'dock'],[1,'field']])assert.equal(run(['dock','field'],()=>[x,0]).f.to,to);
console.log('PASS 엔진: 불 다섯 답 하나씩, 켠 불은 남음, 수첩은 답을 안 흘림, 별바다는 놓쳐도 도착');
