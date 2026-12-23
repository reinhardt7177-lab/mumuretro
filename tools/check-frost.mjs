// 호수 얼리기 — 순간이동으로 확인하지 않는다. 헤엄치고, 걷고, 뛰어서 닿는지를 잰다.
import assert from 'node:assert/strict';
import {explorer,advance} from '../src/v2/travel.js';
import {frost,posts,isles,TOP} from '../src/v2/frost.js';

const swimmer=(x,z)=>({...explorer(),x,z,y:-.48,swim:true});
function lake(saved){const blocks=[];return {blocks,ice:frost(blocks,saved)}}
// 목표 쪽으로 실제 이동 함수를 돌린다. hop이면 땅을 밟을 때마다 뛴다.
function walk(p,blocks,x,z,{hop=false,seconds=4,run=true,until}={}){
  let top=p.y,wet=false;
  for(let t=0;t<seconds;t+=1/90){
    const d=Math.hypot(x-p.x,z-p.z)||1,go=d>.12;
    advance(p,{x:go?(x-p.x)/d:0,z:go?(z-p.z)/d:0,run,jump:hop&&p.grounded,glide:false},blocks,1/90);
    top=Math.max(top,p.grounded?p.y:-9);wet||=p.swim;
    if(until?.(p))break;
  }
  return {top,wet};
}
const face=(p,x,z)=>{p.face=Math.atan2(x-p.x,z-p.z)};
const on=h=>p=>p.grounded&&Math.abs(p.y-h)<.01;

// 1. 헤엄쳐서는 어느 바위에도 못 오른다. 어느 쪽에서 가도 같다.
for(const isle of isles)for(let a=0;a<6.28;a+=.785){
  const {blocks}=lake(),p=swimmer(isle.x+5*Math.cos(a),isle.z+5*Math.sin(a));
  const {top}=walk(p,blocks,isle.x,isle.z,{hop:true,seconds:3});
  assert(top<=-.47,`헤엄쳐서 바위에 올랐다 ${isle.x},${isle.z}`);
}
// 2. 얼음 하나를 디디면 첫 바위에 오르고, 거기 서야 우체통이 열린다.
{
  const {blocks,ice}=lake(),p=swimmer(-9,19);
  assert.equal(ice.near(p),-1);
  face(p,-9,14);assert.equal(ice.cast(p),'freeze');
  walk(p,blocks,-9,16.6,{seconds:2});assert(on(TOP)(p),'얼음 위에 못 섰다 '+p.y);
  walk(p,blocks,-9,15.76,{seconds:2});assert(on(TOP)(p)&&p.z<16.09,'바위 바로 앞까지 못 갔다 '+p.z);
  assert.equal(ice.near(p),-1,'얼음에서 손이 닿으면 바위에 오를 이유가 없다');
  walk(p,blocks,-9,14,{hop:true,until:on(1)});assert(on(1)(p),'첫 바위에 못 올랐다 '+p.y);
  assert.equal(ice.near(p),0);
}
// 3. 높은 바위는 얼음에서 바로 못 오르고, 디딤 바위를 거쳐야 한다.
{
  for(let a=0;a<6.28;a+=.785){
    const {blocks,ice}=lake(),p=swimmer(-21+5*Math.cos(a),24+5*Math.sin(a));
    face(p,-21,24);ice.cast(p);const f=ice.floes[0];
    if(!f)continue;
    walk(p,blocks,f.x,f.z,{seconds:2});
    // 디딤 바위 쪽에서 오르는 길은 정답이므로 뺀다.
    if(Math.hypot(f.x+17.4,f.z-22.6)<3.4)continue;
    const {top}=walk(p,blocks,-21,24,{hop:true,seconds:3});assert(top<2,'디딤 바위 없이 올랐다');
  }
  const {blocks,ice}=lake(),p=swimmer(-12,21);
  face(p,-17.4,22.6);ice.cast(p);walk(p,blocks,ice.floes[0].x,ice.floes[0].z,{seconds:2});
  if(Math.hypot(ice.floes[0].x+17.4,ice.floes[0].z-22.6)>3.2){face(p,-17.4,22.6);ice.cast(p)}
  walk(p,blocks,-17.4,22.6,{hop:true,until:on(1.05)});assert(on(1.05)(p),'디딤 바위에 못 올랐다 '+[p.x,p.y,p.z]);
  walk(p,blocks,-21,24,{hop:true,until:on(2.05)});assert(on(2.05)(p),'높은 바위에 못 올랐다 '+[p.x,p.y,p.z]);
  assert.equal(ice.near(p),1);
}
// 4. 가라앉은 우체통은 얼려야 떠오르고, 녹이면 다시 가라앉는다.
{
  const {blocks,ice}=lake(),q=posts[2],p=swimmer(q.x+4,q.z);
  walk(p,blocks,q.x+2.6,q.z,{seconds:1});assert.equal(ice.near(p),-1);
  face(p,q.x,q.z);assert(ice.aim(p).lifts);assert.equal(ice.cast(p),'freeze');assert(ice.raised());
  assert.deepEqual([ice.floes[0].x,ice.floes[0].z],[q.x,q.z]);
  assert.equal(ice.near(p),-1,'물속에서 열렸다');
  walk(p,blocks,q.x+.9,q.z,{seconds:2});assert.equal(ice.near(p),2);
  const s=swimmer(q.x+2.6,q.z);face(s,q.x,q.z);assert.equal(ice.cast(s),'melt');assert(!ice.raised());
}
{
  // 옆에 언 얼음에 바짝 붙어도 우체통이 가라앉아 있으면 못 연다.
  const {blocks,ice}=lake(),q=posts[2],p=swimmer(q.x+4.6,q.z);
  face(p,q.x,q.z);ice.cast(p);const f=ice.floes[0];assert(!f.lifts&&!ice.raised());
  walk(p,blocks,f.x-1.4,q.z,{seconds:2});assert(on(TOP)(p)&&Math.hypot(p.x-q.x,p.z-q.z)<2.1,'우체통 옆까지 못 갔다 '+p.x);
  assert.equal(ice.near(p),-1,'가라앉은 우체통이 열렸다');
}
{
  // 한 얼음에 서서 사방을 얼려도 발밑은 남는다.
  const {blocks,ice}=lake(),p=swimmer(-26,14);
  face(p,-26,20);ice.cast(p);const mine=ice.floes[0];walk(p,blocks,mine.x,mine.z,{seconds:2});
  for(const [x,z] of [[-20,16.4],[-32,16.4],[-26,30],[-26,8]]){face(p,x,z);assert.equal(ice.cast(p),'freeze')}
  assert(ice.floes.includes(mine)&&ice.floes.length===3);advance(p,{x:0,z:0},blocks,1/90);assert(on(TOP)(p),'발밑의 얼음이 녹았다');
}
// 5. 발판은 셋. 넷째를 얼리면 오래된 것이 녹지만 딛고 선 얼음은 남는다. 편지를 다 찾으면 다섯.
for(const [saved,limit] of [[undefined,3],[[true,true,false],3],[[true,true,true],5],['x',3]]){
  const {blocks,ice}=lake(saved),p=swimmer(-26,12),rocks=blocks.length;
  let z=12,wet=false;
  for(let i=0;i<7;i++){
    face(p,-26,z+4);assert.equal(ice.cast(p),'freeze');
    const f=ice.floes.at(-1);
    const step=walk(p,blocks,f.x,f.z,{seconds:1.5});if(i)wet||=step.wet;
    assert(on(TOP)(p),'이어 얼린 길에서 빠졌다');z=p.z;
    assert(ice.floes.length<=limit);
  }
  assert(!wet,'발판 사이에서 물에 빠졌다');
  assert.equal(ice.floes.length,limit);assert.equal(blocks.length,rocks+limit);
  ice.clear();assert.equal(blocks.length,rocks);
}
// 6. 땅과 선착장은 얼지 않는다.
for(const [x,z,to] of [[0,94,[0,90]],[0,51,[0,40]],[3,0,[3,-8]],[25,25,[25,30]]]){
  const {ice}=lake(),p={...explorer(),x,z};face(p,...to);assert.equal(ice.aim(p),undefined);
}
console.log('PASS 헤엄 불가 24방향 · 바위 셋 · 떠오르는 우체통 · 발판 한도 · 땅 제외');
