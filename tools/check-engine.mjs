import assert from 'node:assert/strict';
import {CRANKS} from '../src/v2/lane.js';
import * as E from '../src/v2/engine.js';
// 엔진의 불 다섯: 여행마다 숫자가 달라도 답은 하나뿐이고, 하나 켠 불은 안 꺼지고, 글이 답을 흘리지 않는다.
const masks=[...Array(16).keys()].map(m=>[0,1,2,3].map(i=>m>>i&1)),all=E.tables.map(t=>t.length),old=[0,0,0,0,0];
const only=(i,k)=>old.map((v,j)=>j===i?k:v),each=(i,fn)=>E.tables[i].forEach((_,k)=>fn(E.helm(only(i,k)),k));
const press=s=>{const p={...s,lit:[...s.lit]};return E.press(p)};
each(0,(s,k)=>{
  const {room,filled,jars}=E.fuel(s),full=masks.filter(jars=>E.poured({...s,jars})===room);
  assert.equal(full.length,1,'별가루 통 '+k+'을 채우는 길은 하나여야 한다');const n=full[0].filter(Boolean).length;assert(n>1&&n<4,'병 하나로 끝나거나 다 부으면 고를 것이 없다');
  assert(filled>0&&room>=6&&room<=10&&new Set(jars).size===4&&jars.every(j=>j<room));
});
each(1,(s,k)=>{const {big,turns,cogs}=E.gear(s);assert.equal(cogs.filter(c=>big/c===turns).length,1,'톱니 '+k);assert(cogs.every(c=>big%c===0&&c>=6)&&new Set(cogs).size===3&&E.laps(s))});
each(2,(s,k)=>{const r=E.rest(s);assert(r>=10&&r<=170&&r%E.BEND===0&&!E.rope(s).includes(r)&&r!==s.angle,'남은 각 '+k+'은 눈금 위에 있고, 적힌 각이나 처음 각과 다르다')});
each(3,(s,k)=>{
  let ways=0;for(let turn=0;turn<4;turn++)for(const flip of [0,1])if(press({...s,turn,flip}))ways++;assert.equal(ways,1,'맞는 판은 하나뿐이다');
  assert(!press({...s,...E.seal(s)}),'찍고 싶은 무늬와 똑같은 판은 뒤집혀 찍힌다');
  const one=f=>{const v={...s};f(v);return press(v)};assert(!press(s)&&!one(E.spin)&&!one(E.mirror),'도장 '+k+'은 한 번만 만지면 풀린다');
});
// 표의 어떤 줄끼리 만나도 실제로 손으로 풀린다.
const solve=s=>{
  const a=E.solution(s.set);s.book=true;
  a.jars.forEach((v,i)=>v&&E.pour(s,i));E.fit(s,a.cog);while(s.angle!==a.angle)E.bend(s,Math.sign(a.angle-s.angle));E.pull(s);
  if(s.flip!==a.flip)E.mirror(s);while(s.turn!==a.turn)E.spin(s);E.press(s);for(let i=0;i<3;i++)while(s.rings[i]!==a.rings[i])E.dial(s,i);return s;
};
let sets=0;const go=set=>{if(set.length<all.length){for(let k=0;k<all[set.length];k++)go([...set,k]);return}sets++;const s=E.helm(set);assert.equal(E.count(s),0);assert(E.awake(solve(s)),'안 풀리는 숫자 '+set)};go([]);
// 새 여행은 숫자를 새로 뽑고, 하던 여행은 그대로 잇는다.
{const seen=E.tables.map(()=>new Set);for(let i=0;i<400;i++)E.resume(null).set.forEach((v,j)=>seen[j].add(v));assert.deepEqual(seen.map(s=>s.size),all,'안 나오는 문제가 있다')}
assert.deepEqual(E.resume({crank:CRANKS,book:true,read:true}).set,old,'하던 여행의 숫자가 바뀌었다');
assert.deepEqual(E.solution(old),{jars:[0,1,0,1],cog:2,angle:70,turn:0,flip:1,print:{turn:0,flip:0},rings:[3,5,8],spun:[3,5,8]},'하던 여행의 답이 바뀌었다');
for(const set of [[1,2,3,4,1],[5,6,5,2,4]]){const s=E.resume({set},true);assert(E.awake(s));assert.deepEqual(s.set,set,'다시 탄 갑판의 숫자가 다르다');assert.equal(E.poured(s),E.fuel(s).room)}
for(const set of [[0,0,0,0],[99,0,0,0,0],'12345',[0,0,0,0,1.5],null])assert.deepEqual(E.resume({set}).set,old,'망가진 숫자');
// 켠 뒤에는 건드려도 그대로다. 틀린 것은 불을 켜지 않는다.
const s=E.helm();s.book=true;assert(!E.pull(s)&&!E.press(s)&&!E.fit(s,0)&&!E.pour(s,0));E.pour(s,0);solve(s);
{const was=JSON.stringify(s);E.dial(s,0);E.pour(s,1);E.fit(s,0);E.bend(s,1);assert.equal(JSON.stringify(s),was)}
assert(E.awake(s)&&E.count(s)===E.FIRES);
{const v=E.helm();for(let i=0;i<40;i++)E.bend(v,1);assert.equal(v.angle,170);for(let i=0;i<40;i++)E.bend(v,-1);assert.equal(v.angle,10)}
// 뒤집기 두 번, 돌리기 네 번이면 제자리다.
{const v={turn:3,flip:0};E.mirror(v);E.mirror(v);for(let i=0;i<4;i++)E.spin(v);assert.deepEqual(v,{turn:3,flip:0})}
// 저장: 켠 불은 남고, 망가진 기록은 처음부터.
const mid={...E.helm([1,2,3,4,1]),crank:CRANKS,book:true,read:true,lit:[true,false,true,false,false],angle:60,jars:[0,1,0,1]};
assert.deepEqual(E.resume(JSON.parse(JSON.stringify(mid))),mid);
for(const bad of [null,7,'x',{lit:[1,2]},{crank:99,book:true,lit:Array(5).fill(true)},{crank:3,book:true,angle:33,jars:[9],rings:[1]}]){const r=E.resume(bad);assert(!E.awake(r)&&r.angle%10===0&&r.jars.length===4)}
assert(E.awake(E.resume(null,true)));
each(1,s=>{
  const words=[E.manual.title,E.manual.lead,...E.manual.lines(s),E.manual.mine].join('\n');
  assert(words.includes(E.laps(s)+' 바퀴 돌아야')&&!/[0-9]/.test(words)&&!/요[.!?…]*$/m.test(words)&&!/여덟|아홉|열두|십/.test(words),'수첩이 답을 흘린다');
});
// 별바다: 가만히 있어도 도착하고, 몰면 고리를 다 지나고, 불빛은 몬 쪽으로 고른다.
const run=(ports,drive)=>{const f=E.voyage(ports);let bumps=0;while(f.t<f.end){const [x,y]=drive(f);if(E.sail(f,x,y,1/60)==='bump')bumps++}return {f,bumps}};
const chase=f=>{const r=f.rings.find(r=>r.t>f.t);if(!r)return [0,0];return [Math.sign(r.x-f.x)*(Math.abs(r.x-f.x)>.7),Math.sign(r.y-f.y)*(Math.abs(r.y-f.y)>.7)]};
{const {f}=run(['first'],()=>[0,0]);assert.equal(f.to,'first');assert(f.got<f.rings.length,'가만히 있어도 다 지나면 모는 것이 아니다')}
{const {f}=run(['first'],chase);assert.equal(f.got,f.rings.length,'따라가면 고리를 모두 지날 수 있어야 한다');assert(f.end<32)}
for(const [x,to] of [[-1,'dock'],[0,'field'],[1,'ice']])assert.equal(run(['dock','field','ice'],()=>[x,0]).f.to,to);
for(const [x,to] of [[-1,'dock'],[1,'field']])assert.equal(run(['dock','field'],()=>[x,0]).f.to,to);
console.log('PASS 엔진: 숫자 '+sets+'가지가 모두 풀림, 불 다섯 답 하나씩, 켠 불은 남음, 수첩은 답을 안 흘림, 별바다는 놓쳐도 도착');
