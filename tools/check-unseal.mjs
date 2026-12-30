import assert from 'node:assert/strict';
import {forms} from '../src/v2/purify.js';
import {chapters} from '../src/v2/chapters.js';
import {releaseStamps,warped,unseal,liberated,goddessPages,victoryWords,brokenClasps} from '../src/v2/unseal.js';
const ids=Object.keys(forms);
assert.deepEqual(Object.keys(warped),ids);
for(let hits=1;hits<=3;hits++){
 assert.equal(brokenClasps({hits,phase:'strike',landed:false}),hits-1,'손을 뻗은 것만으로 봉인이 풀리면 안 된다');
 assert.equal(brokenClasps({hits,phase:'strike',landed:true}),hits);
 assert.equal(brokenClasps({hits,phase:'warn',landed:false}),hits);
}
assert.equal(brokenClasps({hits:0,phase:'lost'}),0);
const full=new Set();
for(const id of ids){
 assert.equal(unseal(full,id,false),false,'연습은 정화 기록에 남기지 않는다');
 assert.ok(!full.size||!full.has(id));
 assert.equal(unseal(full,id,true),true);
 assert.equal(unseal(full,id,true),false,'두 번째 승리에 중복 소인이 생겼다');
 assert.match(victoryWords(id),/여신/);
 assert.ok(warped[id].voice.length<17,'A single short line should fit the release shot');
 for(const value of Object.values(warped[id]))assert.ok(value&&value.length<=94);
}
assert.equal(unseal(full,'__proto__',true),false);
assert.equal(unseal(full,'missing',true),false);
assert.deepEqual([...full],ids);
assert.deepEqual([...releaseStamps(['balance',null,{},'water','water','bad'],['water'])],['water']);
assert.deepEqual([...releaseStamps({},ids)],[]);
assert.deepEqual([...releaseStamps(null,ids)],[]);
assert.equal(liberated(full),5,'시간의 사당은 앞의 다섯과 따로 센다');
assert.equal(liberated(new Set(['strata'])),0);
assert.equal(new Set(goddessPages(full)).size,6);
assert.equal(goddessPages(new Set()).length,0);
assert.match(warped.strata.before,/내 배|멎은 배/);
assert.doesNotMatch(warped.strata.before,/조난 신호를 보내/);
for (const page of goddessPages(full))assert.match(page,/지킴이|수호자/);
assert.equal(goddessPages(new Set(['strata']))[0].includes('시간의 여신'),true);
assert.doesNotMatch(chapters[4].recall({shrines:5,freed:0}),/풀려|정화|구했/);
assert.match(chapters[4].recall({shrines:5,freed:5}),/다섯 여신/);
assert.doesNotMatch(goddessPages(full).join(' '),/띄웠단다|매듭을 묶|내가 보낸 (?:소포|수첩|빛)|오늘의 너/);
console.log('PASS 여신 여섯 · 배운 물음과 구한 여신 분리 · 연습전과 중복 저장 필터');
