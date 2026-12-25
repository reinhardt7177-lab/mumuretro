import assert from 'node:assert/strict';
import {deck,turn,clue,routes,CRANKS} from '../src/v2/lane.js';
// 우주 범선의 항로: 별을 세고 번진 글자를 헤아려야 열린다. 여행마다 별의 수가 다르다.
assert(CRANKS>1);assert.equal(deck().crank,0);assert.notEqual(deck().rings,deck().rings);
for(const {sail,ladle,lane} of routes){
  const [a,b,c]=lane;
  assert.deepEqual(lane,[sail.stars.length,ladle.stars.length,sail.stars.length+ladle.stars.length]);
  assert(lane.every(n=>n>=0&&n<=9),'고리 한 칸에 들어가는 수여야 한다');assert.notEqual(a,b);
  // 번진 글자는 더하기로만 읽힌다. 곱하면 두 자리이고, 빼면 가장 크지 않다.
  assert(a*b>9&&Math.abs(a-b)<Math.max(a,b)&&c>a&&c>b);
  // 모든 별이 줄로 이어져 있어야 한 별자리로 보고, 별끼리 떨어져 있어야 셀 수 있다.
  for(const {stars,links} of [sail,ladle]){
    const seen=new Set([0]);for(let i=0;i<9;i++)for(const [p,q] of links)if(seen.has(p)||seen.has(q)){seen.add(p);seen.add(q)}
    assert.equal(seen.size,stars.length,'줄에서 떨어진 별이 있다');
    stars.forEach((p,i)=>stars.forEach((q,j)=>i<j&&assert(Math.hypot(p[0]-q[0],p[1]-q[1])>7.5,'별 둘이 붙어 있다 '+[p,q].join(' / '))));
  }
  const s=deck();assert(s.rings.every((n,i)=>n!==lane[i]),'처음부터 맞은 고리가 있다');
  for(let i=0;i<3;i++)while(s.rings[i]!==lane[i])turn(s,i);
  for(let i=0;i<10;i++)turn(s,2);assert.equal(s.rings[2],c,'한 바퀴 돌리면 제자리다');
}
assert.equal(new Set(routes.map(r=>r.lane.join())).size,routes.length,'똑같은 항로가 두 번 있다');
assert.deepEqual(routes[0].lane,[3,5,8],'하던 여행의 항로가 바뀌었다');
const words=[clue.title,...clue.lines,clue.mine].join(' ');
assert(!/[0-9]/.test(words)&&!/더한|더하/.test(words),'단서가 답을 흘린다');
assert(!/요[.!?…]*$/m.test([...clue.lines,clue.mine].join('\n')));
console.log('PASS 범선 항로: '+routes.map(r=>r.lane.slice(0,2).join('·')).join(', ')+', 셋째는 더하기, 단서에 답 없음');
