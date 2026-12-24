import assert from 'node:assert/strict';
import {deck,turn,opened,clue,LANE,CRANKS,sail,ladle} from '../src/v2/lane.js';
// 우주 범선의 항로: 별을 세고 번진 글자를 헤아려야 열린다.
assert.deepEqual(LANE,[sail.length,ladle.length,sail.length+ladle.length]);
assert(LANE.every(n=>n>=0&&n<=9),'고리 한 칸에 들어가는 수여야 한다');
assert.notEqual(LANE[0],LANE[1]);
// 번진 글자는 더하기로만 읽힌다. 곱하면 두 자리이고, 빼면 가장 크지 않다.
assert(LANE[0]*LANE[1]>9);assert(Math.abs(LANE[0]-LANE[1])<Math.max(LANE[0],LANE[1]));
assert(LANE[2]>LANE[1]&&LANE[2]>LANE[0]);
const words=[clue.title,...clue.lines,clue.mine].join(' ');
assert(!/[0-9]/.test(words)&&!/더한|더하/.test(words),'단서가 답을 흘린다');
assert(!/요[.!?…]*$/m.test([...clue.lines,clue.mine].join('\n')));
const s=deck();assert.equal(s.crank,0);assert(CRANKS>1);
assert(s.rings.every((n,i)=>n!==LANE[i]),'처음부터 맞은 고리가 있다');
for(let i=0;i<3;i++)while(s.rings[i]!==LANE[i])turn(s,i);
assert.equal(opened(s),false,'수첩을 얻기 전에는 열리지 않는다');s.book=true;assert(opened(s));
turn(s,2);assert(!opened(s));for(let i=0;i<9;i++)turn(s,2);assert(opened(s),'한 바퀴 돌리면 제자리다');
assert.notEqual(deck().rings,deck().rings);
console.log('PASS 범선 항로: 별 '+LANE.slice(0,2).join('·')+', 셋째는 더하기, 단서에 답 없음, 되돌리기 가능');
