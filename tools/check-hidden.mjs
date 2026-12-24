// 언덕에 가린 것만 빼는가. 보이는 것을 빼면 물건이 사라지고, 가린 것을 안 빼면 나루가 다시 무거워진다.
import assert from 'node:assert/strict';
import {ground} from '../src/v2/ground.js';
import {buried} from '../src/v2/pace.js';
const eye=(x,z,up=2.6)=>({x,y:Math.max(1.5,ground(x,z))+up,z}),at=(x,y,z)=>({x,y,z});
const dock=eye(1.4,102);
// 나루에서 고개 너머 마을은 안 보인다
for(const x of [-15,-5,5,11])assert.ok(buried(dock,at(x,4,4),2,6,ground),`나루에서 마을 x=${x}이 가려지지 않는다`);
// 고개 위와 나루 앞, 봉우리는 보인다
for(const [x,y,z,r] of [[0,ground(0,64)+2,64,2],[-8,4,88,1],[0,60,-60,20],[0,30,4,2]])assert.ok(!buried(dock,at(x,y,z),r,y+r,ground),`나루에서 보이는 (${x},${y},${z})을 뺀다`);
// 가까운 것은 가려져도 그림자를 드리울 수 있으니 남긴다
assert.ok(!buried(eye(0,84),at(0,1.6,54),1,2.6,ground),'가까운 것을 뺀다');
// 하늘에서 내려다보면 아무것도 빼지 않는다
for(let x=-30;x<=30;x+=10)for(let z=-20;z<=60;z+=10)assert.ok(!buried({x:0,y:90,z:100},at(x,ground(x,z)+2,z),1.5,ground(x,z)+3.5,ground),`하늘에서 (${x},${z})을 뺀다`);
// 넓고 낮은 선착장은 공으로 재면 높아 보인다. 꼭대기로 재서 가려야 한다
assert.ok(buried(dock,at(0,1,-6),22.8,3,ground),'나루에서 물돌 선착장이 가려지지 않는다');
assert.ok(!buried(dock,at(-6,17,-49),40,60,ground),'나루에서 보이는 절벽을 뺀다');
// 무작위로 견준다: 뺀 것은 꼭대기 높이의 어느 곳을 봐도 땅에 막혀 있어야 한다 (0.25m마다 촘촘히)
let shut=0,seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
for(let i=0;i<4000;i++){
 const e=eye(rnd()*30-15,rnd()*110-10),r=.4+rnd()*(i%4?3:24),c=at(rnd()*70-35,0,rnd()*120-20),peak=ground(c.x,c.z)+rnd()*9;c.y=peak-1;
 if(!buried(e,c,r,peak,ground))continue;
 shut++;
 for(let n=0;n<12;n++){
   const a=rnd()*6.283,q=r*Math.sqrt(rnd()),x=c.x+q*Math.cos(a),z=c.z+q*Math.sin(a),d=Math.hypot(x-e.x,z-e.z);let blocked=false;
   for(let t=1;t<d-.5&&!blocked;t+=.25){const k=t/d;blocked=ground(e.x+(x-e.x)*k,e.z+(z-e.z)*k)>e.y+(peak-e.y)*k}
   assert.ok(blocked,`보이는 것을 뺀다: 눈 ${JSON.stringify(e)} 물건 ${JSON.stringify(c)} 크기 ${r} 곳 ${x},${z}`);
 }
}
assert.ok(shut>150,`가려진 것을 ${shut}개밖에 못 찾는다`);
console.log(`PASS 언덕에 가린 것 ${shut}/4000, 보이는 것을 뺀 일 없음`);
